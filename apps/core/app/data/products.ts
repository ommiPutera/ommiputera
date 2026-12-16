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
}

export type Product = { name: string; base?: string; health: string; stats?: string; token?: string }
export type Health = 'ok' | 'down' | 'unset'
export type Status = { name: string; health: Health; stats?: Stats; problem?: string }

export function products(env = process.env): Product[] {
  return [
    { name: 'BunyiBos', base: env.BUNYIBOS_URL, health: '/health', stats: '/internal/stats', token: env.BUNYIBOS_TOKEN },
    { name: 'YangBiasa', base: env.YANGBIASA_URL, health: '/health', stats: '/internal/stats', token: env.YANGBIASA_TOKEN },
    { name: 'ommiputera.com', base: env.OMMIPUTERA_URL, health: '/sehat' },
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
