// The inbox (a small CRM): messages from ommiputera.com's chat box and product ideas from "Ceritakan masalah".
// The site appends one JSON line per entry to the shared file (site: INBOX_FILE); core only reads it (CORE_INBOX_FILE).
// What Ommi has handled is core's own record: one line per id in <CORE_DATA_DIR>/inbox-done.jsonl, append-only.
import { appendFile, mkdir, readFile } from 'node:fs/promises'

export type Kind = 'pesan' | 'ide'
export type Entry = { id: string; at: Date; kind: Kind; text: string; name: string | null; contact: string | null; email?: string | null; done: boolean; thread: string | null }
export type Reply = { thread: string; at: Date; text: string }
export type Line = { from: 'tamu' | 'ommi'; at: string; text: string }
export const THREAD = /^[A-Za-z0-9_-]{22}$/

export const inboxConfigured = (env = process.env) => Boolean(env.CORE_INBOX_FILE)
const dataFile = (name: string, env = process.env) => (env.CORE_DATA_DIR ? `${env.CORE_DATA_DIR.replace(/\/+$/, '')}/${name}` : null)
const doneFile = (env = process.env) => dataFile('inbox-done.jsonl', env)
const lines = async (path: string) => (await readFile(path, 'utf8').catch(() => '')).split('\n').filter(Boolean)

// Newest first. A half-written last line (the site is appending) is skipped.
export async function inbox(env = process.env): Promise<Entry[]> {
  if (!env.CORE_INBOX_FILE) return []
  let doneIds = new Set<string>()
  let df = doneFile(env)
  if (df) for (let line of await lines(df)) try { doneIds.add((JSON.parse(line) as { id: string }).id) } catch {}
  return (await lines(env.CORE_INBOX_FILE)).flatMap((line) => {
    try {
      let x = JSON.parse(line) as { id?: unknown; at?: string; kind?: unknown; text?: unknown; story?: unknown; name?: unknown; contact?: unknown; email?: unknown; thread?: unknown }
      let at = new Date(String(x.at))
      let text = typeof x.text === 'string' ? x.text : x.story // early ideas used "story"
      if (typeof text !== 'string' || isNaN(at.getTime())) return []
      let id = typeof x.id === 'string' ? x.id : String(x.at)
      return [{
        id, at, text, kind: x.kind === 'pesan' ? 'pesan' : 'ide',
        name: typeof x.name === 'string' && x.name ? x.name : null,
        contact: typeof x.contact === 'string' ? x.contact : null,
        email: typeof x.email === 'string' && x.email ? x.email : null,
        done: doneIds.has(id),
        thread: typeof x.thread === 'string' && THREAD.test(x.thread) ? x.thread : null,
      } satisfies Entry]
    } catch {
      return []
    }
  }).reverse()
}

export async function markDone(id: string, now = new Date(), env = process.env) {
  let path = doneFile(env)
  if (!path) throw new Error('CORE_DATA_DIR belum diisi')
  await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true })
  await appendFile(path, JSON.stringify({ id, at: now.toISOString() }) + '\n')
}

// Ommi's replies on the site, one line each in <CORE_DATA_DIR>/inbox-replies.jsonl. The visitor sees them via the thread token.
export async function replies(env = process.env): Promise<Reply[]> {
  let path = dataFile('inbox-replies.jsonl', env)
  if (!path) return []
  return (await lines(path)).flatMap((line) => {
    try {
      let x = JSON.parse(line) as { thread?: unknown; at?: string; text?: unknown }
      let at = new Date(String(x.at))
      return typeof x.thread === 'string' && typeof x.text === 'string' && !isNaN(at.getTime()) ? [{ thread: x.thread, at, text: x.text }] : []
    } catch {
      return []
    }
  })
}

export async function addReply(thread: string, text: string, now = new Date(), env = process.env) {
  let path = dataFile('inbox-replies.jsonl', env)
  if (!path) throw new Error('CORE_DATA_DIR belum diisi')
  await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true })
  await appendFile(path, JSON.stringify({ thread, at: now.toISOString(), text }) + '\n')
}

// One conversation, oldest first: what the visitor sent and what Ommi answered. Names and numbers are left out.
export function conversation(thread: string, entries: Entry[], said: Reply[]): Line[] {
  return [
    ...entries.filter((e) => e.thread === thread).map((e) => ({ from: 'tamu' as const, at: e.at, text: e.text })),
    ...said.filter((r) => r.thread === thread).map((r) => ({ from: 'ommi' as const, at: r.at, text: r.text })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime()).map((l) => ({ ...l, at: l.at.toISOString() }))
}
