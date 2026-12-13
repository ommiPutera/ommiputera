import { createController } from 'remix/router'

import { assets } from '../assets.ts'
import { allow, clientAddress } from '../data/rate-limit.ts'
import { aiMatch } from '../data/match-ai.ts'
import { routes } from '../routes.ts'
import { keywordMatch } from './pages/public/shared.ts'
import { AboutPage, LandingPage } from './pages/page.tsx'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })

export default createController(routes, {
  actions: {
    async assets(context) {
      return (await assets.fetch(context.request)) ?? new Response('Not Found', { status: 404 })
    },
    home: (context) => context.render(<LandingPage />),
    about: (context) => context.render(<AboutPage />),
    // "Ceritakan masalah": the story is matched and returned, never stored.
    async match(context) {
      let body = await context.request.json().catch(() => null) as { story?: unknown } | null
      let story = typeof body?.story === 'string' ? body.story.trim() : ''
      if (story.length < 6 || story.length > 1000) return json({ error: 'Cerita harus 6 sampai 1000 huruf.' }, 400)
      if (!allow(`cocok:${clientAddress(context.request)}`, 20, 10 * 60_000)) {
        return json({ source: 'kata', matches: keywordMatch(story) })
      }
      let ai = await aiMatch(story)
      return ai ? json({ source: 'ai', matches: ai }) : json({ source: 'kata', matches: keywordMatch(story) })
    },
    health() {
      return new Response('ok', { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } })
    },
  },
})
