// Login by email code, the fallback when no passkey device is at hand. The code only ever goes to CORE_EMAIL:
// the login page has no address field. One code at a time, in memory (a restart drops it; ask for a new one).
import { createHash, randomInt, timingSafeEqual } from 'node:crypto'
import { createTransport } from 'nodemailer'

const CODE_MS = 10 * 60_000
const GAP_MS = 60_000 // between two codes
const PER_DAY = 10 // codes
const TRIES = 3 // guesses per code; with 8 digits a guesser gets 30 tries a day out of 100 million

let pending: { hash: Buffer; exp: number; tries: number } | undefined
let sent: number[] = []

export type Send = (to: string, subject: string, text: string) => Promise<unknown>

// SumoPod SMTP, the same account YangBiasa uses.
const smtp: Send = (to, subject, text) => {
  let { SMTP_USER: user, SMTP_PASS: pass } = process.env
  if (!user || !pass) throw new Error('SMTP belum diisi')
  let transport = createTransport({
    host: process.env.SMTP_HOST || 'smtp.sumopod.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: true,
    auth: { user, pass },
    connectionTimeout: 10_000,
    socketTimeout: 20_000,
  })
  return transport.sendMail({ from: process.env.EMAIL_FROM, to, subject, text })
}

let send: Send = smtp
export const useSender = (fn: Send) => void (send = fn) // tests
export const resetOtp = () => void ((pending = undefined), (sent = [])) // tests

const hash = (code: string) => createHash('sha256').update(code).digest()

// "o***@contoh.id": shown on the login page so Ommi knows where to look, without spelling out the address.
export const masked = (email: string) => email.replace(/^(.)[^@]*/, '$1***')

// null = sent; otherwise the reason, for the page.
export async function sendCode(now = Date.now(), env = process.env): Promise<string | null> {
  let to = env.CORE_EMAIL
  if (!to) return 'CORE_EMAIL belum diisi.'
  sent = sent.filter((t) => t > now - 86_400_000)
  if (sent.length && now - sent[sent.length - 1] < GAP_MS) return 'Tunggu satu menit sebelum minta kode baru.'
  if (sent.length >= PER_DAY) return 'Sudah 10 kode dalam sehari. Coba lagi besok.'
  sent.push(now)
  let code = String(randomInt(0, 100_000_000)).padStart(8, '0')
  try {
    await send(to, `Kode masuk core: ${code}`, `Kode masuk core: ${code}\n\nBerlaku 10 menit dan hanya sekali pakai.\nKalau Anda tidak memintanya, abaikan email ini.`)
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', msg: 'kode email gagal dikirim', error: String(error) }))
    return 'Email gagal dikirim. Coba lagi nanti.'
  }
  pending = { hash: hash(code), exp: now + CODE_MS, tries: 0 }
  return null
}

export const codeSent = (now = Date.now()) => !!pending && pending.exp >= now

export function checkCode(code: string, now = Date.now()) {
  let p = pending
  if (!p || p.exp < now) return ((pending = undefined), false)
  p.tries++
  let ok = timingSafeEqual(hash(code.replace(/\s/g, '')), p.hash)
  if (ok || p.tries >= TRIES) pending = undefined
  return ok
}
