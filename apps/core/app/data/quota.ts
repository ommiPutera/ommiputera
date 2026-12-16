import { check, products, type Status } from './products.ts'

// Paid seats per product. Ommi replies to every paying customer himself, so the cap is how many he can answer
// within the promised 2–3 hours outside office hours. Change it in .env without a deploy of the code.
export type Seat = { max: number; paying: number | null }
export type Quota = { bunyibos: Seat; yangbiasa: Seat }

export const limits = (env = process.env) => ({
  bunyibos: Number(env.BUNYIBOS_KUOTA) || 30,
  yangbiasa: Number(env.YANGBIASA_KUOTA) || 50,
})

let cache: { at: number; body: Quota } | null = null
const FRESH = 5 * 60_000

// Public numbers only: how many seats exist and how many are taken. Null when the product did not answer.
export async function quota(env = process.env, now = Date.now(), read: (p: ReturnType<typeof products>[number]) => Promise<Status> = check) {
  if (cache && now - cache.at < FRESH) return cache.body
  let [bb, yb] = products(env)
  let [b, y] = await Promise.all([read(bb), read(yb)])
  let max = limits(env)
  let body: Quota = {
    bunyibos: { max: max.bunyibos, paying: b.stats?.paying ?? null },
    yangbiasa: { max: max.yangbiasa, paying: y.stats?.paying ?? null },
  }
  cache = { at: now, body }
  return body
}

export const resetQuotaCache = () => { cache = null }
