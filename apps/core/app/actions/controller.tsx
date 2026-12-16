import type { RemixNode } from 'remix/component'
import { redirect } from 'remix/response/redirect'
import { createController } from 'remix/router'

import { addPasskey, canRecord as canKeep, newChallenge, newSession, passkeys, SESSION_S, verifyLogin, verifyRegistration } from '../data/passkeys.ts'
import { addTopup, canRecord, credit, MAX_TOPUP, parseEmails, topups } from '../data/email-credit.ts'
import { addReply, conversation, inbox, inboxConfigured, markDone, replies, THREAD } from '../data/inbox.ts'
import { check, products, type Status } from '../data/products.ts'
import { queue } from '../data/queue.ts'
import { server } from '../data/server.ts'
import { localBypass } from '../middleware/access.ts'
import { routes } from '../routes.ts'
import { Document, type Page } from '../ui/document.tsx'
import type { AppContext } from '../router.ts'
import { DashboardPage } from './dashboard/page.tsx'
import { LoginPage } from './login/page.tsx'
import { quota } from '../data/quota.ts'
import { isOnline } from '../data/presence.ts'
import { PasskeysPage } from './passkeys/page.tsx'
import { checkCode, codeSent, masked, sendCode } from '../data/otp.ts'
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
  let email = process.env.CORE_EMAIL ? masked(process.env.CORE_EMAIL) : undefined
  return context.render(
    <LoginPage challenge={newChallenge()} rp={rp} ids={ids} error={error} email={email} codeSent={codeSent()} codeError={codeError} now={new Date()} />,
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

// Every page shows the product list in the sidebar and a red dot on the rail, so every page checks the products.
async function page(context: AppContext, page: Page, title: string, body: (statuses: Status[]) => Promise<RemixNode> | RemixNode, status = 200) {
  let statuses = await Promise.all(products().map(check))
  let alert: Page | undefined = statuses.some((s) => s.health === 'down') ? 'products' : undefined
  return context.render(
    <Document title={title} page={page} now={new Date()} local={localBypass(context.request)} statuses={statuses} alert={alert}>
      {await body(statuses)}
    </Document>,
    { status },
  )
}

const productsPage = (context: AppContext, form: { error?: string; value?: string } = {}) =>
  page(
    context,
    'products',
    'Produk',
    async (statuses) => <ProductsPage statuses={statuses} credit={credit(await topups(), emailOf(statuses))} canRecord={canRecord()} {...form} />,
    form.error ? 400 : 200,
  )

export default createController(routes, {
  actions: {
    home: (context) =>
      page(context, 'home', 'Dashboard', async (statuses) => {
        let [info, list, entries] = await Promise.all([server(), topups(), inbox()])
        return <DashboardPage statuses={statuses} items={queue(statuses, info, new Date(), credit(list, emailOf(statuses)), process.env, entries)} server={info} />
      }),
    products: (context) => productsPage(context),
    async emailTopup(context) {
      let raw = context.get(FormData).get('emails')
      let emails = parseEmails(raw)
      if (emails === null) return productsPage(context, { error: `Isi jumlah email, angka bulat 1 sampai ${MAX_TOPUP.toLocaleString('id-ID')}.`, value: String(raw ?? '') })
      if (!canRecord()) return productsPage(context, { error: 'CORE_DATA_DIR belum diisi.', value: String(emails) })
      // The counter is read now, so later sends are subtracted from this top-up and earlier ones are not.
      let email = emailOf(await Promise.all(products().filter((p) => p.name === 'YangBiasa').map(check)))
      if (!email) return productsPage(context, { error: 'Angka YangBiasa tidak terbaca, jadi top up belum dicatat. Coba lagi.', value: String(emails) })
      await addTopup(emails, email.sent)
      return redirect(`${routes.products.href()}#kredit-email`, 303)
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
      if (canRecord() && (await inbox()).some((e) => e.id === id && !e.done)) await markDone(id)
      return redirect(routes.inbox.href(), 303)
    },
    // A reply on the site: shown to the visitor in the chat box, and the thread counts as handled.
    async inboxReply(context) {
      let thread = field(context, 'thread'), text = field(context, 'text').trim()
      let all = await inbox(), open = all.filter((e) => e.thread === thread)
      if (canRecord() && THREAD.test(thread) && open.length && text && text.length <= 2000) {
        await addReply(thread, text)
        // The reply answers the whole conversation, including messages sent with the same number from another phone.
        let keys = new Set(open.map(talkKey))
        for (let e of all) if (!e.done && keys.has(talkKey(e))) await markDone(e.id)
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
