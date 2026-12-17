// The inbox: messages from the hero chat box and product ideas from "Ceritakan masalah", one JSON line each,
// appended to INBOX_FILE. Core reads the same file (CORE_INBOX_FILE) on the same VPS and shows it as a CRM queue.
import { randomBytes, randomUUID } from 'node:crypto'
import { appendFile, mkdir, readFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export type Kind = 'pesan' | 'ide'
export type Entry = { id: string; at: string; kind: Kind; text: string; name: string | null; contact: string | null; email?: string | null; thread?: string }

// A conversation's key, kept only in the visitor's browser: whoever holds it can read the replies, so it is random and long.
export const THREAD = /^[A-Za-z0-9_-]{22}$/
export const newThread = () => randomBytes(16).toString('base64url')
export const threadOf = (body: unknown) => { let t = (body as { thread?: unknown } | null)?.thread; return typeof t === 'string' && THREAD.test(t) ? t : null }
type Fields = Pick<Entry, 'text' | 'name' | 'contact' | 'email'>

export const canSave = (env = process.env) => Boolean(env.INBOX_FILE)

const clean = (v: unknown) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim() : '')

// Validated at the boundary. A chat message needs a name (Ommi replies in the chat box itself); the WhatsApp number and
// email are optional extras. An idea may come with no name at all.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export function parseEntry(body: unknown, kind: Kind): Fields | { error: string } {
  let b = (body ?? {}) as { text?: unknown; name?: unknown; contact?: unknown; email?: unknown }
  let text = clean(b.text)
  if (text.length < 6 || text.length > 1000) return { error: kind === 'ide' ? 'Cerita harus 6 sampai 1000 huruf.' : 'Pesan harus 6 sampai 1000 huruf.' }
  let name = clean(b.name).replace(/\s+/g, ' ') || null
  if (name && name.length > 60) return { error: 'Nama paling panjang 60 huruf.' }
  if (kind === 'pesan' && !name) return { error: 'Isi nama Anda dulu.' }
  let mail = clean(b.email).toLowerCase() || null
  if (mail && (mail.length > 120 || !EMAIL.test(mail))) return { error: 'Email tidak valid. Kosongkan saja kalau tidak mau.' }
  let raw = clean(b.contact)
  if (!raw) return { text, name, contact: null, email: mail }
  let digits = raw.replace(/[\s+\-().]/g, '').replace(/^0/, '62')
  if (!/^\d{9,15}$/.test(digits)) return { error: 'Nomor WhatsApp tidak valid. Kosongkan saja kalau tidak mau dihubungi.' }
  return { text, name, contact: digits, email: mail }
}

// Spam checks, cheapest first. 'bot' is answered as if saved, so a bot learns nothing.
//  - honeypot: the hidden "website" field only a bot fills in;
//  - speed: a person needs a few seconds to write (the browser sends ms since it started);
//  - links: real messages need no URL, and spam almost always carries one.
const LINK = /https?:\/\/|www\.|\.(com|net|org|xyz|io|id|link|site)\b|@[a-z0-9-]+\./i
export function spamCheck(body: unknown, text: string, name: string | null): 'bot' | 'link' | null {
  let b = (body ?? {}) as { website?: unknown; ms?: unknown }
  if (typeof b.website === 'string' && b.website.trim()) return 'bot'
  if (typeof b.ms !== 'number' || b.ms < 2000) return 'bot'
  if (LINK.test(text) || (name && LINK.test(name))) return 'link'
  return null
}

// The same text sent again within a day is not stored twice.
// shortcut: in process memory, so a restart forgets; read the file instead if duplicates ever slip through.
const recent = new Map<string, number>()
export function seenBefore(text: string, now = Date.now()): boolean {
  let key = text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  for (let [k, t] of recent) if (now - t > 86_400_000) recent.delete(k)
  if (recent.has(key)) return true
  recent.set(key, now)
  return false
}

// Was this token issued here? Checked in the same inbox file the site writes (and core reads), so no network and no core needed.
// shortcut: reads the whole file per follow-up message; index tokens in memory if the file ever grows past a few MB.
export async function knownThread(thread: string, env = process.env) {
  let text = env.INBOX_FILE ? await readFile(env.INBOX_FILE, 'utf8').catch(() => '') : ''
  return text.includes(`"thread":"${thread}"`)
}

export async function save(kind: Kind, fields: Fields, thread?: string, now = new Date(), env = process.env) {
  let path = env.INBOX_FILE
  if (!path) throw new Error('INBOX_FILE belum diisi')
  await mkdir(dirname(path), { recursive: true })
  let entry: Entry = { id: randomUUID(), at: now.toISOString(), kind, ...fields, ...(thread && { thread }) }
  await appendFile(path, JSON.stringify(entry) + '\n', { mode: 0o640 })
}
