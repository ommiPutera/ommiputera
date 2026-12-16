// What each product reports at GET /internal/stats (see that file in bunyibos.id and yangbiasa.id).
export type Stats = {
  version: string
  signups: number
  new7: number
  paying: number
  cohort: number // signups at least 30 days old
  cohortPaid: number // of those, ever paid
  plans?: Record<string, number> // YangBiasa: Coba, Aktif, Menunggu bayar, Habis
  closed?: number
  email?: { sent: number; failed7: number } // YangBiasa: emails sent ever, failed in the last 7 days
  site?: { signups: number; paid: number } // signups that arrived through ?dari=ommiputera, and of those, ever paid
  daily?: { day: string; signups: number; paying?: number }[] // last 30 days, Asia/Jakarta, oldest first
}

// base is where core reaches the app (127.0.0.1 on the VPS); url is the public address shown to Ommi.
export type Product = { name: string; domain: string; base?: string; health: string; stats?: string; token?: string; url: string; unit: string; repo: string }
export type Health = 'ok' | 'down' | 'unset'
export type Status = { name: string; health: Health; stats?: Stats; problem?: string }

export function products(env = process.env): Product[] {
  return [
    { name: 'BunyiBos', domain: 'bunyibos.id', base: env.BUNYIBOS_URL, health: '/health', stats: '/internal/stats', token: env.BUNYIBOS_TOKEN, url: 'https://bunyibos.ommiputera.com', unit: 'bunyibos', repo: 'bunyibos · main' },
    { name: 'YangBiasa', domain: 'yangbiasa.id', base: env.YANGBIASA_URL, health: '/health', stats: '/internal/stats', token: env.YANGBIASA_TOKEN, url: 'https://yangbiasa.ommiputera.com', unit: 'yangbiasa', repo: 'yangbiasa · main' },
    { name: 'ommiputera.com', domain: 'ommiputera.com', base: env.OMMIPUTERA_URL, health: '/sehat', url: 'https://ommiputera.com', unit: 'situs', repo: 'ommiputera · main · apps/site' },
  ]
}

const get = (url: string, token?: string) =>
  fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {}, redirect: 'error', signal: AbortSignal.timeout(3000) })

const isStats = (v: any): v is Stats =>
  typeof v?.version === 'string' && ['signups', 'new7', 'paying', 'cohort', 'cohortPaid'].every((k) => Number.isInteger(v[k]))

async function readStats(url: string, token?: string): Promise<Pick<Status, 'stats' | 'problem'>> {
  if (!token) return { problem: 'token belum diisi' }
  try {
    let res = await get(url, token)
    if (res.status === 404) return { problem: 'token ditolak, atau produk belum punya /internal/stats' }
    if (!res.ok) return { problem: `galat ${res.status}` }
    let body = await res.json()
    return isStats(body) ? { stats: body } : { problem: 'bentuk angka tidak dikenal' }
  } catch {
    return { problem: 'tidak terjangkau' }
  }
}

// Health decides the dot; stats are read separately, so a token problem never shows a product as down.
// What Ommi sees as an app's name: its own domain (bunyibos.id), even before that domain is live; links keep using url.
// The short name stays the id (routes, stats lookups, messages).
export const domain = (name: string, env = process.env) => products(env).find((p) => p.name === name)?.domain ?? name

export async function check(p: Product): Promise<Status> {
  if (!p.base) return { name: p.name, health: 'unset' }
  let base = p.base.replace(/\/+$/, '')
  let [ok, stats] = await Promise.all([
    get(base + p.health).then((r) => (void r.body?.cancel(), r.ok), () => false),
    p.stats ? readStats(base + p.stats, p.token) : {},
  ])
  return { name: p.name, health: ok ? 'ok' : 'down', ...stats }
}

// Conversion in percent with one decimal, or null while no signup is 30 days old yet.
export const conversion = (s: Stats) => (s.cohort ? Math.round((s.cohortPaid / s.cohort) * 1000) / 10 : null)
