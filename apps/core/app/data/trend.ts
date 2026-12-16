// Turns each product's 30-day `daily` list into what the Dashboard charts draw.
// shortcut: products send 30 days, so the longest period is 4 weeks and there is no ▲▼ against an equal earlier window; add 3m once they send 90.
import { dayOf } from './history.ts'
import type { Status } from './products.ts'

export type Period = '7d' | '4w'
export const PERIODS: Record<Period, { label: string; days: number; per: number; scope: string }> = {
  '7d': { label: '7 hari', days: 7, per: 1, scope: '7 hari terakhir · per hari' },
  '4w': { label: '4 minggu', days: 28, per: 7, scope: '4 minggu terakhir · per minggu' },
}
export const periodOf = (v: string | null): Period => (v === '7d' ? '7d' : '4w')

export type Line = { name: string; signups: number[]; paying: number[] | null } // one value per day, oldest first
export type Bucket = { label: string; values: number[] } // one value per product, same order as lines
export type Trend = { days: string[]; lines: Line[]; buckets: Bucket[] }

const DAY_MS = 86_400_000
const date = (day: string) => new Date(`${day}T00:00:00Z`)
const short = (day: string) => date(day).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const range = (a: string, b: string) => (a === b ? short(a) : a.slice(0, 7) === b.slice(0, 7) ? `${date(a).getUTCDate()}–${short(b)}` : `${short(a)}–${short(b)}`)

export function trend(statuses: Status[], period: Period, now = new Date()): Trend {
  let { days: n, per } = PERIODS[period]
  let today = date(dayOf(now)).getTime()
  let days = Array.from({ length: n }, (_, i) => new Date(today - (n - 1 - i) * DAY_MS).toISOString().slice(0, 10))
  let lines = statuses.flatMap((s) => {
    let daily = s.stats?.daily
    if (!daily?.length) return []
    let byDay = new Map(daily.map((d) => [d.day, d]))
    let hasPaying = daily.some((d) => d.paying !== undefined)
    return [{ name: s.name, signups: days.map((d) => byDay.get(d)?.signups ?? 0), paying: hasPaying ? days.map((d) => byDay.get(d)?.paying ?? 0) : null }]
  })
  let buckets = Array.from({ length: n / per }, (_, b) => {
    let from = b * per, to = from + per
    return { label: range(days[from], days[to - 1]), values: lines.map((l) => l.signups.slice(from, to).reduce((a, v) => a + v, 0)) }
  })
  return { days, lines, buckets }
}

// The y axis top: the next round number above the peak (55 → 60, 230 → 250), so the chart is not half empty.
// Below 10 it is the next even number, so the middle label stays whole.
export function niceMax(max: number) {
  if (max < 10) return Math.max(2, Math.ceil(max / 2) * 2)
  let p = 10 ** Math.floor(Math.log10(max))
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((f) => f * p).find((v) => v >= max)!
}
