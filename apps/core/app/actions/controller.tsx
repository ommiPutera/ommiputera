import type { RemixNode } from 'remix/component'
import { redirect } from 'remix/response/redirect'
import { createController } from 'remix/router'

import { addPasskey, canRecord as canKeep, newChallenge, newSession, passkeys, SESSION_S, verifyLogin, verifyRegistration } from '../data/passkeys.ts'
import { addTopup, canRecord, credit, MAX_TOPUP, parseEmails, topups } from '../data/email-credit.ts'
import { addSpend, cancelSpend, parseSpend, spends, today } from '../data/capital.ts'
import { addReply, conversation, inbox, inboxConfigured, markDone, replies, THREAD } from '../data/inbox.ts'
import { check, products, type Status } from '../data/products.ts'
import { forget, snapshot } from '../data/snapshot.ts'
import { activeSince, server } from '../data/server.ts'
import { VERSION } from '../version.ts'
import { BUILD } from '../data/build.ts'
import { readLogs } from '../data/logs.ts'
import { periodOf } from '../data/trend.ts'
import { LogsPage } from './products/logs.tsx'
import { backTo, nextPrefs, prefsCookie, prefsOf } from '../data/prefs.ts'
import { slug } from '../data/queue.ts'
import { AppPage } from './products/detail.tsx'
import { readEnvNames } from '../data/env-names.ts'
import { readDeployLog } from '../data/deploy-log.ts'
import type { AppRow } from './products/page.tsx'
import { notFoundPage } from '../middleware/errors.ts'
import { localBypass } from '../middleware/access.ts'
import { routes } from '../routes.ts'
import { Document, type Crumb, type Page } from '../ui/document.tsx'
import type { AppContext } from '../router.ts'
import { CapitalPage, type SpendForm } from './capital/page.tsx'
import { DashboardPage } from './dashboard/page.tsx'
import { LoginPage } from './login/page.tsx'
import { quota } from '../data/quota.ts'
import { isOnline } from '../data/presence.ts'
import { PasskeysPage } from './passkeys/page.tsx'
import { checkCode, codeSent, sendCode } from '../data/otp.ts'
import { InboxPage, talkKey } from './inbox/page.tsx'
import { profile } from '../data/customer.ts'
import { ProductsPage } from './products/page.tsx'
import { ServerPage } from './server/page.tsx'

// Behind Cloudflare the app sees plain http, so production names its public address (CORE_ORIGIN).
const originOf = (context: AppContext) => process.env.CORE_ORIGIN?.replace(/\/+$/, '') || context.url.origin
const field = (context: AppContext, name: string) => String(context.get(FormData).get(name) ?? '')

async function loginPage(context: AppContext, error?: string, codeError?: string) {
  let ids = (await passkeys()).map((p) => p.id)
  let rp = new URL(originOf(context)).hostname
  return context.render(
    <LoginPage challenge={newChallenge()} rp={rp} ids={ids} error={error} byEmail={!!process.env.CORE_EMAIL} codeSent={codeSent()} codeError={codeError} now={new Date()} />,
    { status: error || codeError ? 400 : 200 },
  )
}

function signedIn() {
  let secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return new Response(null, {
    status: 303,
    headers: { Location: routes.home.href(), 'Set-Cookie': `core_sesi=${newSession()}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_S}${secure}` },
  })
}

const passkeysPage = async (context: AppContext, error?: string) => {
  let list = await passkeys()
  let rp = new URL(originOf(context)).hostname
  let user = process.env.CORE_EMAIL || 'ommi'
  return page(context, 'passkeys', 'Passkey', () => <PasskeysPage list={list} challenge={newChallenge()} rp={rp} user={user} canRecord={canKeep()} error={error} />, error ? 400 : 200)
}

const emailOf = (statuses: Status[]) => statuses.find((s) => s.name === 'YangBiasa')?.stats?.email

// Every page shows the product list in the sidebar, red dots and the right-rail panels: all from one snapshot a minute old
// at most (?fresh=1, the "Muat ulang" button, reads again). The top bar shows when it was taken.
async function page(context: AppContext, page: Page, title: string, body: (statuses: Status[]) => Promise<RemixNode> | RemixNode, status = 200, crumbs: Crumb[] = []) {
  let snap = await snapshot({ fresh: context.url.searchParams.has('fresh') })
  let statuses = snap.statuses
  let alert: Page | undefined = statuses.some((s) => s.health === 'down') ? 'products' : undefined
  return context.render(
    <Document title={title} crumbs={crumbs} page={page} now={snap.at} local={localBypass(context.request)} statuses={statuses} alert={alert} items={snap.items} messages={snap.inbox.filter((e) => !e.done)} prefs={prefsOf(context.request)} path={context.url.pathname} passkeys={(await passkeys()).length}>
      {await body(statuses)}
    </Document>,
    { status },
  )
}

// The Apps table: each product's check plus where it runs, and core itself (always live when it answers).
async function appRows(statuses: Status[]): Promise<AppRow[]> {
  let list = products()
  let since = await activeSince([...list.map((p) => p.unit), 'core'])
  return [
    ...list.map((p, i) => ({ name: p.name, domain: p.domain, unit: p.unit, health: statuses[i].health, version: statuses[i].stats?.version, url: p.url, repo: p.repo, since: since[p.unit], status: statuses[i], build: p.unit === 'situs' ? BUILD : undefined })),
    { name: 'core', domain: 'core.ommiputera.com', unit: 'core', health: 'ok' as const, version: VERSION, url: process.env.CORE_ORIGIN || 'https://core.ommiputera.com', repo: 'ommiputera · main · apps/core', since: since.core, build: BUILD },
  ]
}

const productsPage = (context: AppContext, form: { error?: string; value?: string } = {}) =>
  page(
    context,
    'products',
    'Apps',
    async (statuses) => (
      <ProductsPage statuses={statuses} rows={await appRows(statuses)} now={new Date()} credit={credit(await topups(), emailOf(statuses))} canRecord={canRecord()} {...form} />
    ),
    form.error ? 400 : 200,
  )

const capitalPage = (context: AppContext, error?: string, form?: SpendForm) =>
  page(context, 'capital', 'Modal', async () => <CapitalPage list={await spends()} today={today()} canRecord={canRecord()} error={error} form={form} />, error ? 400 : 200)

export default createController(routes, {
  actions: {
    home: (context) =>
      page(context, 'home', 'Dashboard', async () => {
        let snap = await snapshot()
        return <DashboardPage statuses={snap.statuses} items={snap.items} server={snap.server} period={periodOf(context.url.searchParams.get('p'))} />
      }),
    products: (context) => productsPage(context),
    async app(context) {
      let name = context.params.app
      let row = (await appRows((await snapshot()).statuses)).find((r) => slug(r.name) === name)
      if (!row) return notFoundPage()
      let [env, deploy] = await Promise.all([readEnvNames(row.unit), readDeployLog(row.repo.split(' ')[0])])
      return page(context, 'products', row.domain, () => <AppPage row={row} now={new Date()} env={env} deploy={deploy} />, 200, [{ label: 'Apps', href: routes.products.href() }])
    },
    async appLogs(context) {
      let name = context.params.app
      let row = (await appRows((await snapshot()).statuses)).find((r) => slug(r.name) === name)
      if (!row) return notFoundPage()
      let onlyBad = context.url.searchParams.get('q') === 'err'
      let logs = await readLogs(row.unit, onlyBad)
      return page(context, 'products', `Log · ${row.domain}`, () => <LogsPage row={row} logs={logs} onlyBad={onlyBad} />, 200, [
        { label: 'Apps', href: routes.products.href() },
        { label: row.domain, href: routes.app.href({ app: name }) },
      ])
    },
    async emailTopup(context) {
      let raw = context.get(FormData).get('emails')
      let emails = parseEmails(raw)
      if (emails === null) return productsPage(context, { error: `Isi jumlah email, angka bulat 1 sampai ${MAX_TOPUP.toLocaleString('id-ID')}.`, value: String(raw ?? '') })
      if (!canRecord()) return productsPage(context, { error: 'CORE_DATA_DIR belum diisi.', value: String(emails) })
      // The counter is read now, so later sends are subtracted from this top-up and earlier ones are not.
      let email = emailOf(await Promise.all(products().filter((p) => p.name === 'YangBiasa').map(check)))
      if (!email) return productsPage(context, { error: 'Angka YangBiasa tidak terbaca, jadi top up belum dicatat. Coba lagi.', value: String(emails) })
      await addTopup(emails, email.sent)
      forget()
      return redirect(`${routes.products.href()}#email-credit`, 303)
    },
    capital: (context) => capitalPage(context),
    async capitalAdd(context) {
      let form = { on: field(context, 'on'), what: field(context, 'what'), amount: field(context, 'amount') }
      let spend = parseSpend(form)
      if (typeof spend === 'string') return capitalPage(context, spend, form)
      if (!canRecord()) return capitalPage(context, 'CORE_DATA_DIR belum diisi.', form)
      await addSpend(spend)
      return redirect(routes.capital.href(), 303)
    },
    async capitalCancel(context) {
      let id = field(context, 'id')
      if (canRecord() && (await spends()).some((s) => s.id === id)) await cancelSpend(id)
      return redirect(routes.capital.href(), 303)
    },
    server: (context) => page(context, 'server', 'Server', async () => <ServerPage server={await server()} />),
    login: (context) => loginPage(context),
    async loginCheck(context) {
      let ok = verifyLogin(
        { id: field(context, 'id'), clientDataJSON: field(context, 'clientDataJSON'), authenticatorData: field(context, 'authenticatorData'), signature: field(context, 'signature') },
        await passkeys(),
        originOf(context),
      )
      return ok ? signedIn() : loginPage(context, 'Passkey tidak cocok. Coba lagi.')
    },
    async codeSend(context) {
      let problem = await sendCode()
      return problem ? loginPage(context, undefined, problem) : redirect(routes.login.href(), 303)
    },
    codeCheck: (context) => (checkCode(field(context, 'kode')) ? signedIn() : loginPage(context, undefined, 'Kode salah atau sudah tidak berlaku.')),
    passkeys: (context) => passkeysPage(context),
    // Ends the session in this browser only; other devices stay in until their cookie expires.
    settings(context) {
      let form = context.get(FormData)
      let prefs = nextPrefs(prefsOf(context.request), { theme: form.get('theme'), size: form.get('size') })
      return new Response(null, { status: 303, headers: { Location: `${backTo(form.get('back'))}#settings`, 'Set-Cookie': prefsCookie(prefs) } })
    },
    logout: () => new Response(null, { status: 303, headers: { Location: routes.login.href(), 'Set-Cookie': 'core_sesi=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0' } }),
    async passkeyAdd(context) {
      if (!canKeep()) return passkeysPage(context, 'CORE_DATA_DIR belum diisi.')
      let p = verifyRegistration(
        { id: field(context, 'id'), key: field(context, 'key'), alg: Number(field(context, 'alg')), clientDataJSON: field(context, 'clientDataJSON'), authenticatorData: field(context, 'authenticatorData') },
        originOf(context),
      )
      if (!p) return passkeysPage(context, 'Passkey tidak tersimpan. Coba lagi.')
      await addPasskey(p)
      return redirect(routes.passkeys.href(), 303)
    },
    inbox: (context) => page(context, 'inbox', 'Pesan', async () => {
      let entries = await inbox()
      // Who each number is in BunyiBos and YangBiasa, for the newest 40 people (chat messages only).
      let contacts = [...new Set(entries.filter((e) => e.kind === 'pesan' && e.contact).map((e) => e.contact!))].slice(0, 40)
      let profiles = Object.fromEntries(await Promise.all(contacts.map(async (c) => [c, await profile(c)] as const)))
      return <InboxPage entries={entries} replies={await replies()} configured={inboxConfigured()} canMark={canRecord()} profiles={profiles} />
    }),
    async inboxDone(context) {
      let id = String(context.get(FormData).get('id') ?? '')
      // Only ids that are really in the inbox are recorded, so the done file cannot be filled with junk.
      if (canRecord() && (await inbox()).some((e) => e.id === id && !e.done)) await markDone(id), forget()
      return redirect(routes.inbox.href(), 303)
    },
    // A reply on the site: shown to the visitor in the chat box, and the thread counts as handled.
    async inboxReply(context) {
      let thread = field(context, 'thread'), text = field(context, 'text').trim()
      let all = await inbox(), open = all.filter((e) => e.thread === thread)
      if (canRecord() && THREAD.test(thread) && open.length && text && text.length <= 2000) {
        await addReply(thread, text)
        // The reply answers this conversation (this thread only).
        let keys = new Set(open.map(talkKey))
        for (let e of all) if (!e.done && keys.has(talkKey(e))) await markDone(e.id)
        forget()
      }
      return redirect(routes.inbox.href(), 303)
    },
    // Public, but only for whoever holds the random thread token (the visitor's browser). No names or numbers.
    async thread(context) {
      let token = context.params.thread
      let lines = THREAD.test(token) ? conversation(token, await inbox(), await replies()) : []
      return Response.json({ lines }, { status: lines.length ? 200 : 404, headers: { 'Cache-Control': 'no-store' } })
    },
    health: () => new Response('ok', { headers: { 'Content-Type': 'text/plain' } }),
    // Public: only whether Ommi has core open right now. The login itself already marked him as seen.
    online: () => Response.json({ online: isOnline() }, { headers: { 'Cache-Control': 'no-store' } }),
    here: () => new Response(null, { status: 204 }),
    quota: async () => Response.json(await quota(), { headers: { 'Cache-Control': 'public, max-age=300' } }),
  },
})
