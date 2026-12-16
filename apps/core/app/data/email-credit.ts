// SumoPod email credit: SumoPod has no balance API, so Ommi records each top-up here and YangBiasa reports how
// many emails it has sent. Remaining = all top-ups minus what was sent since the first top-up was recorded.
import { appendFile, mkdir, readFile } from 'node:fs/promises'

export type Topup = { at: string; emails: number; sent: number } // sent = YangBiasa's counter at that moment
export type Credit = { topups: Topup[]; remaining: number | null; failed7: number | null }

export const LOW = 200 // queue row below this many emails left
export const MAX_TOPUP = 100_000

const file = (env = process.env) => (env.CORE_DATA_DIR ? `${env.CORE_DATA_DIR.replace(/\/+$/, '')}/email-topups.jsonl` : null)
export const canRecord = (env = process.env) => file(env) !== null

export async function topups(env = process.env): Promise<Topup[]> {
  let path = file(env)
  if (!path) return []
  let text = await readFile(path, 'utf8').catch(() => '')
  return text.split('\n').filter(Boolean).map((line) => JSON.parse(line) as Topup)
}

export function credit(list: Topup[], email?: { sent: number; failed7: number }): Credit {
  if (!list.length || !email) return { topups: list, remaining: null, failed7: email?.failed7 ?? null }
  let bought = list.reduce((a, t) => a + t.emails, 0)
  return { topups: list, remaining: bought - (email.sent - list[0].sent), failed7: email.failed7 }
}

// One JSON line per top-up, appended: nothing is ever rewritten, so a crash cannot lose earlier records.
export async function addTopup(emails: number, sent: number, now = new Date(), env = process.env) {
  let path = file(env)
  if (!path) throw new Error('CORE_DATA_DIR belum diisi')
  await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true })
  await appendFile(path, JSON.stringify({ at: now.toISOString(), emails, sent } satisfies Topup) + '\n')
}

// The form field, validated at the boundary: a whole number of emails, as SumoPod sells them.
export function parseEmails(value: FormDataEntryValue | null): number | null {
  let n = Number(String(value ?? '').replace(/[.\s]/g, ''))
  return Number.isInteger(n) && n > 0 && n <= MAX_TOPUP ? n : null
}
