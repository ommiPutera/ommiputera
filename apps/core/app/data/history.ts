// Core's own daily record of each product's numbers, for the Dashboard charts (products keep no history core can read yet).
// One line per day in CORE_DATA_DIR/history.jsonl, written by the first snapshot of that day (WIB).
// shortcut: the day's first reading, not its close; good enough for daily trend lines, switch to a cron at 23:59 if a day's end matters.
import { appendFile, mkdir, readFile } from 'node:fs/promises'

import type { Status } from './products.ts'

export type Day = { day: string; products: Record<string, { signups: number; paying: number; new7: number }> }

const file = (env = process.env) => (env.CORE_DATA_DIR ? `${env.CORE_DATA_DIR.replace(/\/+$/, '')}/history.jsonl` : null)
export const dayOf = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }) // 2026-12-17

export const dayRecord = (statuses: Status[], at: Date): Day => ({
  day: dayOf(at),
  products: Object.fromEntries(statuses.flatMap((s) => (s.stats ? [[s.name, { signups: s.stats.signups, paying: s.stats.paying, new7: s.stats.new7 }]] : []))),
})

// Lines in file order, one per day (a repeated day keeps its first line); broken lines are skipped.
export function parseHistory(text: string): Day[] {
  let seen = new Set<string>()
  return text.split('\n').flatMap((line) => {
    try {
      let d = JSON.parse(line) as Day
      if (typeof d?.day !== 'string' || seen.has(d.day)) return []
      seen.add(d.day)
      return [d]
    } catch {
      return []
    }
  })
}

export async function history(env = process.env): Promise<Day[]> {
  let path = file(env)
  return path ? parseHistory(await readFile(path, 'utf8').catch(() => '')) : []
}

let written: string | null = null
// Records today once; skipped without CORE_DATA_DIR or when no product answered (nothing worth a point).
export async function recordDay(statuses: Status[], at = new Date(), env = process.env) {
  let path = file(env)
  let rec = dayRecord(statuses, at)
  if (!path || written === rec.day || !Object.keys(rec.products).length) return
  if ((await history(env)).some((d) => d.day === rec.day)) return void (written = rec.day)
  await mkdir(path.replace(/\/[^/]+$/, ''), { recursive: true })
  await appendFile(path, JSON.stringify(rec) + '\n')
  written = rec.day
}
