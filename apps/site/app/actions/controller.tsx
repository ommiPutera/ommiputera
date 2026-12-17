import { createController } from 'remix/router'

import { assets } from '../assets.ts'
import { allow, clientAddress } from '../data/rate-limit.ts'
import { canSave, newThread, parseEntry, save, seenBefore, spamCheck, THREAD, threadOf, type Kind } from '../data/inbox.ts'
import { readThread } from '../data/thread.ts'
import { readOnline } from '../data/online.ts'
import { aiMatch } from '../data/match-ai.ts'
import { notify } from '../data/notify.ts'
import { homeLanguage, savedTheme } from '../data/language.ts'
import type { AppContext } from '../router.ts'
import { routes } from '../routes.ts'
import { isMessage, isStory, keywordMatch, NOT_A_MESSAGE, NOT_A_MESSAGE_EN, NOT_A_STORY, NOT_A_STORY_EN } from './pages/public/shared.ts'
import { LandingPage } from './pages/page.tsx'
import { deviceName } from './pages/public/mode.tsx'

// What the browser would otherwise fix after it paints (theme, "Ikuti laptop/HP", the online dot), decided here so a reload does not blink.
async function prefs(h: Headers) {
  return {
    theme: savedTheme(h.get('Cookie')),
    device: deviceName(h.get('User-Agent') ?? '', 0, h.get('Sec-CH-UA-Mobile') === '?1' || undefined, true),
    online: await readOnline(),
  }
}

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

// Public POST bodies are a few hundred bytes; anything over 8 KB is refused before it is read into memory.
const MAX_BODY = 8192
async function smallJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) return null
  let text = await request.text().catch(() => '')
  if (text.length > MAX_BODY) return null
  try { return JSON.parse(text) } catch { return null }
}

// Stored only because the visitor pressed send. Spam checks run before anything is written.
async function receive(context: AppContext, kind: Kind) {
  let body = await smallJson(context.request)
  let parsed = parseEntry(body, kind)
  if ('error' in parsed) return fail(body, parsed.error, 400)
  if (kind === 'ide' ? !isStory(parsed.text) : !isMessage(parsed.text)) return fail(body, kind === 'ide' ? NOT_A_STORY : NOT_A_MESSAGE, 400)
  let spam = spamCheck(body, parsed.text, parsed.name)
  if (spam === 'bot') return json({ ok: true })
  if (spam === 'link') return fail(body, 'Tulis tanpa tautan atau alamat email, ya.', 400)
  if (!canSave()) return fail(body, 'Kirim sedang tidak bisa. Coba lagi sebentar lagi.', 503)
  // A reply in an open conversation gets more room than a first message.
  let thread = kind === 'pesan' ? threadOf(body) : null
  // Only a conversation core already knows counts as one; a made-up token starts a new conversation instead
  // (so a forged token gets neither the larger reply limit nor someone else's thread). Core down (null): keep it.
  if (thread && (await readThread(thread))?.length === 0) thread = null
  if (!allow(`${thread ? 'balas' : 'kirim'}:${clientAddress(context.request)}`, thread ? 30 : 5, 60 * 60_000)) return fail(body, 'Sudah banyak kiriman dari Anda dalam sejam ini. Coba lagi nanti.', 429)
  if (!allow('kirim:semua', 300, 24 * 60 * 60_000)) return fail(body, 'Kotak masuk sedang penuh hari ini. Coba lagi besok.', 429)
  if (kind === 'pesan') thread ??= newThread()
  if (seenBefore(parsed.text)) return json({ ok: true, thread })
  await save(kind, parsed, thread ?? undefined)
  void notify(kind)
  return json({ ok: true, thread })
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
      return context.render(<LandingPage {...await prefs(h)} />)
    },
    homeEn: async (context) => context.render(<LandingPage {...await prefs(context.request.headers)} lang="en" />),
    // "Ceritakan masalah": the story is matched and returned, never stored.
    async match(context) {
      let body = await smallJson(context.request) as { story?: unknown } | null
      let story = typeof body?.story === 'string' ? body.story.trim() : ''
      let lang: 'id' | 'en' = isEn(body) ? 'en' : 'id'
      if (story.length < 6 || story.length > 1000) return fail(body, 'Cerita harus 6 sampai 1000 huruf.', 400)
      if (!isStory(story)) return fail(body, NOT_A_STORY, 400)
      // Per visitor, and a ceiling for everyone together so a spread-out flood cannot run up the AI bill.
      if (!allow(`cocok:${clientAddress(context.request)}`, 20, 10 * 60_000) || !allow('cocok:semua', 60, 60 * 60_000)) {
        return json({ source: 'kata', matches: keywordMatch(story, lang) })
      }
      let ai = await aiMatch(story, lang)
      return ai ? json({ source: 'ai', matches: ai }) : json({ source: 'kata', matches: keywordMatch(story, lang) })
    },
    // A product idea (no product fit the story) or a message from the hero chat box. Both land in core's inbox.
    idea: (context) => receive(context, 'ide'),
    message: (context) => receive(context, 'pesan'),
    // The chat box asks for its conversation now and then; the token is the only key.
    async thread(context) {
      let token = context.params.thread
      if (!THREAD.test(token)) return json({ error: 'not found' }, 404)
      if (!allow(`utas:${clientAddress(context.request)}`, 120, 10 * 60_000)) return json({ error: 'slow down' }, 429)
      let lines = await readThread(token)
      return lines ? json({ lines }) : json({ error: 'core' }, 502)
    },
    online: async () => json({ online: await readOnline() }),
    health() {
      return new Response('ok', { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } })
    },
  },
})
