import { createController } from 'remix/router'

import { assets } from '../assets.ts'
import { homeLanguage, isCrawler } from '../data/language.ts'
import { allow, clientAddress } from '../data/rate-limit.ts'
import { canStore, countVisit, countVotes, deleteVote, parseVote, saveVote, sourceOf } from '../data/store.ts'
import { logError } from '../middleware/errors.ts'
import { routes } from '../routes.ts'
import type { Lang } from './pages/copy.ts'
import { LandingPage } from './pages/page.tsx'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })

// Public POST bodies are a few hundred bytes; anything over 8 KB is refused before it is read into memory.
const MAX_BODY = 8192
async function smallJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) return null
  let text = await request.text().catch(() => '')
  if (text.length > MAX_BODY) return null
  try { return JSON.parse(text) } catch { return null }
}

// What the page needs besides its words. Counting or reading a file may fail; the page still opens.
async function pageProps(request: Request, lang: Lang) {
  let url = new URL(request.url)
  let arrived = sourceOf(url)
  if (arrived && canStore() && !isCrawler(request.headers.get('User-Agent')) && allow(`kunjungan:${clientAddress(request)}`, 60, 60 * 60_000)) {
    void countVisit(arrived).catch((error) => logError(error, { where: 'kunjungan' }))
  }
  let votes = await countVotes().catch((error) => { logError(error, { where: 'suara' }); return 0 })
  // ?asal= is the same source carried by the language link: passed on, not counted twice.
  return { lang, source: arrived || sourceOf(url, 'asal'), votes, canVote: canStore() }
}

export default createController(routes, {
  actions: {
    async assets(context) {
      return (await assets.fetch(context.request)) ?? new Response('Not Found', { status: 404 })
    },
    // "/" stays Indonesian unless the visitor chose English or is outside Indonesia (see homeLanguage).
    async home(context) {
      let h = context.request.headers
      if (homeLanguage(h.get('CF-IPCountry'), h.get('Cookie'), h.get('User-Agent')) === 'en') {
        let source = sourceOf(new URL(context.request.url))
        let to = source ? `/en?${new URLSearchParams({ utm_source: source })}` : '/en'
        return new Response(null, { status: 302, headers: { Location: to, Vary: 'Cookie, CF-IPCountry', 'Cache-Control': 'no-cache, private' } })
      }
      return context.render(<LandingPage {...await pageProps(context.request, 'id')} />)
    },
    homeEn: async (context) => context.render(<LandingPage {...await pageProps(context.request, 'en')} />),
    // One vote per browser on the idea in the P.S.: saved on the first tap, then changed or removed with the id that browser got back.
    async vote(context) {
      if (!canStore()) return json({ error: 'tutup' }, 503)
      let body = await smallJson(context.request) as { remove?: unknown } | null
      if (!allow(`suara:${clientAddress(context.request)}`, 30, 10 * 60_000) || !allow('suara:semua', 600, 60 * 60_000)) return json({ error: 'penuh' }, 429)
      if (typeof body?.remove === 'string') {
        await deleteVote(body.remove)
        return json({ ok: true })
      }
      let vote = parseVote(body)
      if (!vote) return json({ error: 'tidak valid' }, 400)
      return json({ id: await saveVote(vote) })
    },
    health() {
      return new Response('ok', { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } })
    },
  },
})
