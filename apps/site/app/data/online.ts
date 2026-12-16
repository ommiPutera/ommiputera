// Whether Ommi has core open right now, from core's public GET /api/online. Cached 30 s so visitors never load core.
let cache: { at: number; online: boolean } | null = null

export async function readOnline(env = process.env, now = Date.now(), send: typeof fetch = fetch): Promise<boolean> {
  if (cache && now - cache.at < 30_000) return cache.online
  let online = false
  try {
    let res = await send(`${(env.CORE_URL || 'https://core.ommiputera.com').replace(/\/+$/, '')}/api/online`, { signal: AbortSignal.timeout(1500), redirect: 'error' })
    online = res.ok && (await res.json() as { online?: unknown }).online === true
  } catch {}
  cache = { at: now, online }
  return online
}

export const resetOnline = () => { cache = null }
