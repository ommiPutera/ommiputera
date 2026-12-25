// Money already spent on the products, recorded by Ommi: one JSON line each in <CORE_DATA_DIR>/capital.jsonl, append-only.
// The amounts never go into the code: this repo is public.
import { randomUUID } from 'node:crypto'
import { appendFile, mkdir, readFile } from 'node:fs/promises'

export type Spend = { id: string; on: string; what: string; amount: number } // on = YYYY-MM-DD, amount in whole rupiah

export const MAX_AMOUNT = 1_000_000_000
export const MAX_WHAT = 80

const file = (env = process.env) => (env.CORE_DATA_DIR ? `${env.CORE_DATA_DIR.replace(/\/+$/, '')}/capital.jsonl` : null)
export const today = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })

// Newest first. A cancelled line stays in the file and is only left out here.
export async function spends(env = process.env): Promise<Spend[]> {
  let path = file(env)
  if (!path) return []
  let text = await readFile(path, 'utf8').catch((e: NodeJS.ErrnoException) => {
    if (e.code === 'ENOENT') return ''
    throw e // an unreadable file must not look like "nothing spent"
  })
  let all = text.split('\n').filter(Boolean).map((line) => JSON.parse(line) as Spend | { cancel: string })
  let cancelled = new Set(all.flatMap((x) => ('cancel' in x ? [x.cancel] : [])))
  return all.filter((x): x is Spend => 'id' in x && !cancelled.has(x.id)).reverse().sort((a, b) => b.on.localeCompare(a.on))
}

export const total = (list: Spend[]) => list.reduce((a, s) => a + s.amount, 0)

async function append(line: object, env: NodeJS.ProcessEnv) {
  let path = file(env)
  if (!path) throw new Error('CORE_DATA_DIR belum diisi')
  await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true })
  await appendFile(path, JSON.stringify(line) + '\n')
}
export const addSpend = (spend: Omit<Spend, 'id'>, env = process.env) => append({ id: randomUUID(), ...spend }, env)
export const cancelSpend = (id: string, env = process.env) => append({ cancel: id }, env)

// The form, validated at the boundary: a sentence for Ommi when something is wrong.
export function parseSpend(form: { on: string; what: string; amount: string }, now = new Date()): Omit<Spend, 'id'> | string {
  let what = form.what.trim(), amount = form.amount.replace(/^\s*rp/i, '').trim()
  if (!what || what.length > MAX_WHAT) return `Isi untuk apa uangnya, paling panjang ${MAX_WHAT} huruf.`
  let day = new Date(`${form.on}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.on) || isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== form.on || form.on > today(now)) return 'Isi tanggal bayar yang benar, tidak lewat dari hari ini.'
  // Whole rupiah, dots only as thousands separators: "210.789" is fine, "210.5" is not.
  let n = /^(\d+|\d{1,3}(\.\d{3})+)$/.test(amount) ? Number(amount.replaceAll('.', '')) : 0
  if (n < 1 || n > MAX_AMOUNT) return 'Isi jumlah dalam rupiah bulat, misalnya 150.000.'
  return { on: form.on, what, amount: n }
}
