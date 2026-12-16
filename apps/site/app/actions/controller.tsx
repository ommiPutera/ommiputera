import { createController } from 'remix/router'

import { assets } from '../assets.ts'
import { allow, clientAddress } from '../data/rate-limit.ts'
import { canSave, parseEntry, save, seenBefore, spamCheck, type Kind } from '../data/inbox.ts'
import { aiMatch } from '../data/match-ai.ts'
import { notify } from '../data/notify.ts'
import { readQuota } from '../data/quota.ts'
import type { AppContext } from '../router.ts'
import { routes } from '../routes.ts'
import { isMessage, isStory, keywordMatch, NOT_A_MESSAGE, NOT_A_STORY } from './pages/public/shared.ts'
import { LandingPage } from './pages/page.tsx'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })

// Stored only because the visitor pressed send. Spam checks run before anything is written.
async function receive(context: AppContext, kind: Kind) {
  let body = await context.request.json().catch(() => null)
  let parsed = parseEntry(body, kind)
  if ('error' in parsed) return json({ error: parsed.error }, 400)
  if (kind === 'ide' ? !isStory(parsed.text) : !isMessage(parsed.text)) return json({ error: kind === 'ide' ? NOT_A_STORY : NOT_A_MESSAGE }, 400)
  let spam = spamCheck(body, parsed.text, parsed.name)
  if (spam === 'bot') return json({ ok: true })
  if (spam === 'link') return json({ error: 'Tulis tanpa tautan atau alamat email, ya.' }, 400)
  if (!canSave()) return json({ error: 'Kirim sedang tidak bisa. Coba lagi sebentar lagi.' }, 503)
  if (!allow(`kirim:${clientAddress(context.request)}`, 5, 60 * 60_000)) return json({ error: 'Sudah banyak kiriman dari Anda dalam sejam ini. Coba lagi nanti.' }, 429)
  if (!allow('kirim:semua', 100, 24 * 60 * 60_000)) return json({ error: 'Kotak masuk sedang penuh hari ini. Coba lagi besok.' }, 429)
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
    home: async (context) => context.render(<LandingPage quota={await readQuota()} />),
    // "Ceritakan masalah": the story is matched and returned, never stored.
    async match(context) {
      let body = await context.request.json().catch(() => null) as { story?: unknown } | null
      let story = typeof body?.story === 'string' ? body.story.trim() : ''
      if (story.length < 6 || story.length > 1000) return json({ error: 'Cerita harus 6 sampai 1000 huruf.' }, 400)
      if (!isStory(story)) return json({ error: NOT_A_STORY }, 400)
      // Per visitor, and a ceiling for everyone together so a spread-out flood cannot run up the AI bill.
      if (!allow(`cocok:${clientAddress(context.request)}`, 20, 10 * 60_000) || !allow('cocok:semua', 300, 60 * 60_000)) {
        return json({ source: 'kata', matches: keywordMatch(story) })
      }
      let ai = await aiMatch(story)
      return ai ? json({ source: 'ai', matches: ai }) : json({ source: 'kata', matches: keywordMatch(story) })
    },
    // A product idea (no product fit the story) or a message from the hero chat box. Both land in core's inbox.
    idea: (context) => receive(context, 'ide'),
    message: (context) => receive(context, 'pesan'),
    health() {
      return new Response('ok', { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } })
    },
  },
})
