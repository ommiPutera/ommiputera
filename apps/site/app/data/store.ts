// Two small JSON files next to each other: votes on Ommi's ideas, and visits per source. Nothing else about a visitor is kept.
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { MAX_NAME, MAX_TEXT, PICKS, type Pick } from '../actions/pages/public/ideas.ts'

export type Vote = { id: string; at: string; idea: 'yangbiasa'; pick: Pick; reasons: string[]; text: string; name: string | null; lang: 'id' | 'en' }
type Visits = Record<string, Record<string, number>>

// INBOX_FILE is what the VPS already sets, from the old chat box: its folder is outside the release and writable.
const dir = () => process.env.DATA_DIR || (process.env.INBOX_FILE ? dirname(process.env.INBOX_FILE) : '')
export const canStore = () => dir() !== ''

// A missing file is an empty one; a broken or unreadable file throws, so it is never overwritten with nothing.
async function read<T>(file: string, empty: T): Promise<T> {
  try {
    return JSON.parse(await readFile(join(dir(), file), 'utf8')) as T
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return empty
    throw error
  }
}

// One change at a time, written beside the file and moved over it, so a crash cannot leave half a file.
// shortcut: rewrites the whole file per change; move to a database past a few thousand votes.
let queue: Promise<unknown> = Promise.resolve()
function change<T, R>(file: string, empty: T, edit: (data: T) => R): Promise<R> {
  let run = queue.then(async () => {
    await mkdir(dir(), { recursive: true })
    let data = await read(file, empty)
    let result = edit(data)
    let path = join(dir(), file)
    await writeFile(`${path}.tmp`, JSON.stringify(data, null, 1), { mode: 0o640 })
    await rename(`${path}.tmp`, path)
    return result
  })
  queue = run.catch(() => {})
  return run
}

const VOTES = 'suara.json'
const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim() : undefined)

export type VoteInput = { id?: string; pick: Pick; reasons?: string[]; text?: string; name?: string | null; lang: 'id' | 'en' }

// null = not something this page sends.
export function parseVote(body: unknown): VoteInput | null {
  let b = (body ?? {}) as Record<string, unknown>
  if (typeof b.pick !== 'string' || !Object.hasOwn(PICKS, b.pick)) return null
  let pick = b.pick as Pick
  let text = clean(b.text), name = clean(b.name)?.replace(/\s+/g, ' ')
  if ((text?.length ?? 0) > MAX_TEXT || (name?.length ?? 0) > MAX_NAME) return null
  let reasons = Array.isArray(b.reasons) ? PICKS[pick].reasons.filter((_, i) => (b.reasons as unknown[]).includes(i)).map((r) => r.id) : undefined
  return { id: typeof b.id === 'string' ? b.id : undefined, pick, reasons, text, name: name === undefined ? undefined : name || null, lang: b.lang === 'en' ? 'en' : 'id' }
}

// The random id lives only in the visitor's browser: with it they change or remove their own vote. Fields not sent stay as they were.
export const saveVote = ({ id, ...input }: VoteInput) => change(VOTES, [] as Vote[], (votes) => {
  let old = votes.find((v) => v.id === id)
  if (!old) votes.push(old = { id: randomUUID(), at: '', idea: 'yangbiasa', reasons: [], text: '', name: null, pick: input.pick, lang: input.lang })
  if (old.pick !== input.pick) old.reasons = []
  Object.assign(old, Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined)), { at: new Date().toISOString() })
  return old.id
})

export const deleteVote = (id: string) => change(VOTES, [] as Vote[], (votes) => {
  let i = votes.findIndex((v) => v.id === id)
  if (i >= 0) votes.splice(i, 1)
})

export const countVotes = async () => (canStore() ? (await read(VOTES, [] as Vote[])).length : 0)

// "threads" from ?utm_source=threads. The same rule as bunyibos.id (apps/site/app/source.ts), so both count the same word.
export function sourceOf(url: URL, key = 'utm_source') {
  let s = (url.searchParams.get(key) ?? '').trim().toLowerCase().slice(0, 60)
  return /^[a-z0-9._ -]+$/.test(s) ? s : ''
}

// Per day in Jakarta, only the source's name. At most 50 names a day, so made-up links cannot fill the file.
export const countVisit = (source: string, now = new Date()) => change('kunjungan.json', {} as Visits, (visits) => {
  let day = visits[now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })] ??= {}
  if (Object.hasOwn(day, source) || Object.keys(day).length < 50) day[source] = (Object.hasOwn(day, source) ? day[source] : 0) + 1
})
