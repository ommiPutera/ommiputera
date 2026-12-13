// Simple sliding-window rate limiter per key (e.g. IP address), in memory.
// shortcut: single-process memory; move to a shared store if the site ever runs more than one process.
const hits = new Map<string, number[]>()

// true = allowed (and recorded), false = over the limit in this window.
export function allow(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  if (DEV_LOCAL.test(key)) return true
  let list = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (list.length >= limit) {
    hits.set(key, list)
    return false
  }
  list.push(now)
  hits.set(key, list)
  if (hits.size > 50_000) for (let [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k)
  return true
}

// Local development (test tools, repeated logins) is not limited.
const DEV_LOCAL = process.env.NODE_ENV === 'production' ? /$^/ : /:(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/

// Client address from server.ts; behind a proxy only correct when TRUST_PROXY=1.
const clients = new WeakMap<Request, string>()
export const rememberClient = (request: Request, address: string) => clients.set(request, address)
export const clientAddress = (request: Request) => clients.get(request) ?? 'unknown'

// Peek without recording: for limits that only count failures (wrong passwords).
export function over(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  if (DEV_LOCAL.test(key)) return false
  return (hits.get(key) ?? []).filter((t) => now - t < windowMs).length >= limit
}
