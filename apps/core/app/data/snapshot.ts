// What every page needs about the products (sidebar dots, rail counts, Dashboard queue), read at most once a minute,
// so a dead product never slows a page once core has read it once.
// shortcut: cache per proses 60 dtk, ganti ke penyimpanan bersama bila core jalan >1 proses
import { credit, topups } from './email-credit.ts'
import { recordDay } from './history.ts'
import { inbox, type Entry } from './inbox.ts'
import { check, products, type Status } from './products.ts'
import { queue, type Item } from './queue.ts'
import { server, type ServerInfo } from './server.ts'

export const TTL_MS = 60_000
export type Snapshot = { at: Date; statuses: Status[]; items: Item[]; server: ServerInfo; inbox: Entry[] }

async function take(): Promise<Snapshot> {
  let at = new Date()
  let [statuses, info, list, entries] = await Promise.all([Promise.all(products().map(check)), server(), topups(), inbox()])
  let email = statuses.find((s) => s.name === 'YangBiasa')?.stats?.email
  recordDay(statuses, at).catch(() => {}) // a full disk must not break the page
  return { at, statuses, items: queue(statuses, info, at, credit(list, email), process.env, entries), server: info, inbox: entries }
}

// A cache around one reader; core keeps one (below), tests make their own.
export function cache<T extends { at: Date }>(read: () => Promise<T>) {
  let cached: T | null = null
  let pending: Promise<T> | null = null
  // One read at a time, shared by every request that asks while it runs; a failed read keeps the old value.
  let refresh = () => (pending ??= read().then((v) => (cached = v)).finally(() => (pending = null)))
  return {
    // Stale-while-revalidate: older than 60 s, the old value is shown and a new one is read behind it. A page waits
    // only when there is none yet (once after start), or on "Muat ulang" (fresh).
    async get({ fresh = false, now = Date.now() } = {}): Promise<T> {
      if (fresh || !cached) return refresh()
      if (now - cached.at.getTime() >= TTL_MS) refresh().catch(() => {})
      return cached
    },
    // After Ommi changes something (marks a message done, records a top-up), the next page reads again.
    forget: () => void ((cached = null), (pending = null)),
  }
}

const shared = cache(take)
export const snapshot = shared.get
export const forget = shared.forget
