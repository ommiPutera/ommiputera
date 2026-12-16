// The visitor's conversation, read from core's GET /api/thread/:thread (their messages and Ommi's replies, no names or numbers).
export type Line = { from: 'tamu' | 'ommi'; at: string; text: string }

const isLine = (v: any): v is Line => (v?.from === 'tamu' || v?.from === 'ommi') && typeof v.at === 'string' && typeof v.text === 'string'

// null when core is slow or down; the chat box then keeps what it already shows.
export async function readThread(thread: string, env = process.env, send: typeof fetch = fetch): Promise<Line[] | null> {
  try {
    let res = await send(`${(env.CORE_URL || 'https://core.ommiputera.com').replace(/\/+$/, '')}/api/thread/${thread}`, { signal: AbortSignal.timeout(3000), redirect: 'error' })
    if (res.status === 404) return []
    let json = res.ok ? await res.json() as { lines?: unknown } : null
    return Array.isArray(json?.lines) ? json.lines.filter(isLine) : null
  } catch {
    return null
  }
}
