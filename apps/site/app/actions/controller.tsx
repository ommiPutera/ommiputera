import { createController } from 'remix/router'

import { assets } from '../assets.ts'
import { allow, clientAddress } from '../data/rate-limit.ts'
import { canSave, parseEntry, save, seenBefore, spamCheck, type Kind } from '../data/inbox.ts'
import { aiMatch } from '../data/match-ai.ts'
import { notify } from '../data/notify.ts'
import { homeLanguage } from '../data/language.ts'
import { readQuota } from '../data/quota.ts'
import type { AppContext } from '../router.ts'
import { routes } from '../routes.ts'
import { isMessage, isStory, keywordMatch, NOT_A_MESSAGE, NOT_A_MESSAGE_EN, NOT_A_STORY, NOT_A_STORY_EN } from './pages/public/shared.ts'
import { LandingPage } from './pages/page.tsx'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })

// Server errors for visitors of /en (the page sends lang: 'en'). Indonesian is the source; unknown text stays as is.
const EN: Record<string, string> = {
  [NOT_A_MESSAGE]: NOT_A_MESSAGE_EN,
  [NOT_A_STORY]: NOT_A_STORY_EN,
  'Cerita harus 6 sampai 1000 huruf.': 'Your story needs 6 to 1000 characters.',
  'Pesan harus 6 sampai 1000 huruf.': 'Your message needs 6 to 1000 characters.',
  'Nama paling panjang 60 huruf.': 'Your name can be at most 60 characters.',
  'Isi nomor WhatsApp supaya saya bisa membalas.': 'Add your WhatsApp number so I can reply.',
  'Nomor WhatsApp tidak valid.': 'That WhatsApp number does not look right. Include the country code.',
  'Nomor WhatsApp tidak valid. Kosongkan saja kalau tidak mau dihubungi.': 'That WhatsApp number does not look right. Leave it empty if you do not want a reply.',
  'Tulis tanpa tautan atau alamat email, ya.': 'Please write without links or email addresses.',
  'Kirim sedang tidak bisa. Coba lagi sebentar lagi.': 'Sending is not available right now. Please try again shortly.',
  'Sudah banyak kiriman dari Anda dalam sejam ini. Coba lagi nanti.': 'You have sent a lot in the past hour. Please try again later.',
  'Kotak masuk sedang penuh hari ini. Coba lagi besok.': 'My inbox is full for today. Please try again tomorrow.',
}
const isEn = (body: unknown) => (body as { lang?: unknown } | null)?.lang === 'en'
const fail = (body: unknown, error: string, status: number) => json({ error: isEn(body) ? EN[error] ?? error : error }, status)

// Stored only because the visitor pressed send. Spam checks run before anything is written.
async function receive(context: AppContext, kind: Kind) {
  let body = await context.request.json().catch(() => null)
  let parsed = parseEntry(body, kind)
  if ('error' in parsed) return fail(body, parsed.error, 400)
  if (kind === 'ide' ? !isStory(parsed.text) : !isMessage(parsed.text)) return fail(body, kind === 'ide' ? NOT_A_STORY : NOT_A_MESSAGE, 400)
  let spam = spamCheck(body, parsed.text, parsed.name)
  if (spam === 'bot') return json({ ok: true })
  if (spam === 'link') return fail(body, 'Tulis tanpa tautan atau alamat email, ya.', 400)
  if (!canSave()) return fail(body, 'Kirim sedang tidak bisa. Coba lagi sebentar lagi.', 503)
  if (!allow(`kirim:${clientAddress(context.request)}`, 5, 60 * 60_000)) return fail(body, 'Sudah banyak kiriman dari Anda dalam sejam ini. Coba lagi nanti.', 429)
  if (!allow('kirim:semua', 100, 24 * 60 * 60_000)) return fail(body, 'Kotak masuk sedang penuh hari ini. Coba lagi besok.', 429)
  if (seenBefore(parsed.text)) return json({ ok: true })
  await save(kind, parsed)
  void notify(kind)
  return json({ ok: true })
}

export default createController(routes, {
  actions: {
    async assets(context) {
      return (await assets.fetch(context.request)) ?? new Response('Not Found', { status: 404 })
    },
    // "/" stays Indonesian unless the visitor chose English or is outside Indonesia (see homeLanguage).
    home: async (context) => {
      let h = context.request.headers
      if (homeLanguage(h.get('CF-IPCountry'), h.get('Cookie'), h.get('User-Agent')) === 'en') {
        return new Response(null, { status: 302, headers: { Location: '/en', Vary: 'Cookie, CF-IPCountry', 'Cache-Control': 'no-cache, private' } })
      }
      return context.render(<LandingPage quota={await readQuota()} />)
    },
    homeEn: async (context) => context.render(<LandingPage quota={await readQuota()} lang="en" />),
    // "Ceritakan masalah": the story is matched and returned, never stored.
    async match(context) {
      let body = await context.request.json().catch(() => null) as { story?: unknown } | null
      let story = typeof body?.story === 'string' ? body.story.trim() : ''
      let lang: 'id' | 'en' = isEn(body) ? 'en' : 'id'
      if (story.length < 6 || story.length > 1000) return fail(body, 'Cerita harus 6 sampai 1000 huruf.', 400)
      if (!isStory(story)) return fail(body, NOT_A_STORY, 400)
      // Per visitor, and a ceiling for everyone together so a spread-out flood cannot run up the AI bill.
      if (!allow(`cocok:${clientAddress(context.request)}`, 20, 10 * 60_000) || !allow('cocok:semua', 300, 60 * 60_000)) {
        return json({ source: 'kata', matches: keywordMatch(story, lang) })
      }
      let ai = await aiMatch(story, lang)
      return ai ? json({ source: 'ai', matches: ai }) : json({ source: 'kata', matches: keywordMatch(story, lang) })
    },
    // A product idea (no product fit the story) or a message from the hero chat box. Both land in core's inbox.
    idea: (context) => receive(context, 'ide'),
    message: (context) => receive(context, 'pesan'),
    health() {
      return new Response('ok', { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } })
    },
  },
})
