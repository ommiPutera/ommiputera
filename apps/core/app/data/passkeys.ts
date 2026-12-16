// Passkey login (WebAuthn) checked on the server with node:crypto, no library. Only Ommi uses core, so:
// keys live in one JSON-lines file, challenges and sessions live in memory.
import { createHash, createPublicKey, randomBytes, timingSafeEqual, verify } from 'node:crypto'
import { appendFile, mkdir, readFile } from 'node:fs/promises'

export type Passkey = { id: string; key: string; alg: number; at: string } // id, SPKI key: base64url
export type Signed = { clientDataJSON: string; authenticatorData: string } // base64url, as the browser gave them

const ALGS = [-7, -257] // ES256, RS256: what phones, laptops and security keys offer
const CHALLENGE_MS = 5 * 60_000
export const SESSION_S = 12 * 3600

const challenges = new Map<string, number>()
// shortcut: sessions in memory, so a restart or deploy logs Ommi out; move to a file if that gets annoying.
const sessions = new Map<string, number>()

const sweep = (m: Map<string, number>, now: number) => m.forEach((exp, k) => exp < now && m.delete(k))

export function newChallenge(now = Date.now()) {
  sweep(challenges, now)
  let c = randomBytes(32).toString('base64url')
  challenges.set(c, now + CHALLENGE_MS)
  return c
}

// One use only: a replayed answer finds its challenge gone.
function takeChallenge(c: unknown, now: number) {
  if (typeof c !== 'string') return false
  let exp = challenges.get(c)
  challenges.delete(c)
  return exp !== undefined && exp >= now
}

export function newSession(now = Date.now()) {
  sweep(sessions, now)
  let token = randomBytes(32).toString('base64url')
  sessions.set(token, now + SESSION_S * 1000)
  return token
}

export const hasSession = (token: string | undefined, now = Date.now()) => !!token && (sessions.get(token) ?? 0) > now

const file = (env = process.env) => (env.CORE_DATA_DIR ? `${env.CORE_DATA_DIR.replace(/\/+$/, '')}/passkeys.jsonl` : null)

export const canRecord = (env = process.env) => file(env) !== null

export const sessionOf = (request: Request) => /(?:^|;\s*)core_sesi=([\w-]+)/.exec(request.headers.get('Cookie') ?? '')?.[1]

export async function passkeys(env = process.env): Promise<Passkey[]> {
  let path = file(env)
  if (!path) return []
  let text = await readFile(path, 'utf8').catch(() => '')
  return text.split('\n').filter(Boolean).map((line) => JSON.parse(line) as Passkey)
}

export async function addPasskey(p: Passkey, env = process.env) {
  let path = file(env)
  if (!path) throw new Error('CORE_DATA_DIR belum diisi')
  await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true })
  await appendFile(path, JSON.stringify(p) + '\n', { mode: 0o600 })
}

const bytes = (s: unknown) => (typeof s === 'string' && s ? Buffer.from(s, 'base64url') : null)
const sha256 = (b: Buffer | string) => createHash('sha256').update(b).digest()

// What every ceremony must show: our challenge (unused, fresh), our origin, our rp id, the user present and verified
// (fingerprint, face or PIN, not just a tap).
function checkSigned(s: Signed, type: string, origin: string, now: number) {
  let raw = bytes(s.clientDataJSON), auth = bytes(s.authenticatorData)
  if (!raw || !auth || auth.length < 37) return null
  let client = JSON.parse(raw.toString('utf8'))
  if (client.type !== type || client.origin !== origin || !takeChallenge(client.challenge, now)) return null
  let flags = auth[32]
  if (!timingSafeEqual(auth.subarray(0, 32), sha256(new URL(origin).hostname)) || !(flags & 0x01) || !(flags & 0x04)) return null
  return { raw, auth }
}

export function verifyRegistration(r: Signed & { id: string; key: string; alg: number }, origin: string, now = Date.now()): Passkey | null {
  try {
    if (!checkSigned(r, 'webauthn.create', origin, now) || !ALGS.includes(r.alg) || !bytes(r.id)) return null
    createPublicKey({ key: bytes(r.key)!, format: 'der', type: 'spki' }) // throws on a broken key
    return { id: r.id, key: r.key, alg: r.alg, at: new Date(now).toISOString() }
  } catch {
    return null
  }
}

export function verifyLogin(a: Signed & { id: string; signature: string }, list: Passkey[], origin: string, now = Date.now()) {
  try {
    let pk = list.find((p) => p.id === a.id)
    let sig = bytes(a.signature)
    let signed = pk && sig && checkSigned(a, 'webauthn.get', origin, now)
    if (!pk || !sig || !signed) return false
    let key = createPublicKey({ key: Buffer.from(pk.key, 'base64url'), format: 'der', type: 'spki' })
    return verify('sha256', Buffer.concat([signed.auth, sha256(signed.raw)]), key, sig)
  } catch {
    return false
  }
}
