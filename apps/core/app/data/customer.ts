import { products } from './products.ts'

// Who is writing: the number from the ommiputera.com chat, looked up in BunyiBos and YangBiasa (GET /internal/pelanggan,
// same token as /internal/stats). One short line per product for the Pesan page; cached 5 min so a page load stays fast.
type Bb = { found: false } | { found: true; name: string | null; orgs: { name: string; role: string; plan: string; paying: boolean; paidUntil: string | null; units: number }[] }
type Yb = { found: false } | { found: true; name: string; kedai: { name: string; plan: string; until: string; outlets: number }[] }

const FRESH = 5 * 60_000
let cache = new Map<string, { at: number; lines: string[] }>()
const day = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' })

export function describeBb(b: Bb) {
  if (!b.found) return 'BunyiBos: belum terdaftar'
  let orgs = b.orgs.map((o) => `${o.name} (${o.role.toLowerCase()}, ${o.paying && o.paidUntil ? `berbayar s.d. ${day(o.paidUntil)}` : o.plan.toLowerCase()}, ${o.units} unit)`)
  return `BunyiBos: ${[b.name ?? 'tanpa nama', ...orgs].join(' · ')}`
}

export function describeYb(y: Yb) {
  if (!y.found) return 'YangBiasa: belum terdaftar'
  let kedai = y.kedai.map((k) => `${k.name} (${k.plan}${k.plan === 'Tutup' ? '' : ` s.d. ${day(k.until)}`}, ${k.outlets} outlet)`)
  return `YangBiasa: ${[y.name, ...kedai].join(' · ')}`
}

export async function profile(contact: string, env = process.env, now = Date.now(), send: typeof fetch = fetch): Promise<string[]> {
  if (!/^628\d{8,12}$/.test(contact)) return []
  let hit = cache.get(contact)
  if (hit && now - hit.at < FRESH) return hit.lines
  let [bb, yb] = products(env)
  let ask = async <T,>(p: typeof bb, describe: (v: T) => string) => {
    if (!p.base || !p.token) return null
    try {
      let res = await send(`${p.base.replace(/\/+$/, '')}/internal/pelanggan?nomor=%2B${contact}`, { headers: { Authorization: `Bearer ${p.token}` }, redirect: 'error', signal: AbortSignal.timeout(3000) })
      return res.ok ? describe(await res.json() as T) : `${p.name}: belum bisa dicek (${res.status === 404 ? 'endpoint atau token' : `galat ${res.status}`})`
    } catch {
      return `${p.name}: tidak terjangkau`
    }
  }
  let lines = (await Promise.all([ask(bb, describeBb), ask(yb, describeYb)])).filter((l): l is string => l !== null)
  cache.set(contact, { at: now, lines })
  return lines
}

export const resetProfiles = () => { cache = new Map() }
