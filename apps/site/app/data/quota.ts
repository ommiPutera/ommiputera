// Paid seats per product, read from core's public GET /api/kuota (only counts, nothing about a customer).
export type Seat = { max: number; paying: number | null }
export type Quota = { bunyibos: Seat; yangbiasa: Seat }

let cache: { at: number; body: Quota | null } | null = null
const FRESH = 5 * 60_000

const isSeat = (v: any): v is Seat => Number.isInteger(v?.max) && (v.paying === null || Number.isInteger(v.paying))

// Never blocks the page for long: 1.5 s at most, then the cards render without the quota line.
export async function readQuota(env = process.env, now = Date.now(), send: typeof fetch = fetch): Promise<Quota | null> {
  if (cache && now - cache.at < FRESH) return cache.body
  let body: Quota | null = null
  try {
    let res = await send(`${(env.CORE_URL || 'https://core.ommiputera.com').replace(/\/+$/, '')}/api/kuota`, { signal: AbortSignal.timeout(1500), redirect: 'error' })
    let json = res.ok ? await res.json() : null
    if (isSeat(json?.bunyibos) && isSeat(json?.yangbiasa)) body = { bunyibos: json.bunyibos, yangbiasa: json.yangbiasa }
  } catch {}
  // A failed read is remembered too, so a slow core does not slow every visit.
  cache = { at: now, body: body ?? cache?.body ?? null }
  return cache.body
}

export const resetQuota = () => { cache = null }

// What a product card draws: a bar from 0 to the cap.
// shortcut: an unknown count (product not answering core) shows as 0 taken; fine while both apps are pre-launch, revisit once they have paying users.
export function seats(s: Seat) {
  let taken = Math.min(s.paying ?? 0, s.max)
  return { taken, max: s.max, left: s.max - taken, pct: s.max ? Math.round((taken / s.max) * 100) : 0 }
}
