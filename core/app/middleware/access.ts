import { createPublicKey, verify, type JsonWebKeyInput } from 'node:crypto'
import type { Middleware } from 'remix/router'

import { notFoundPage } from './errors.ts'

export type Jwk = JsonWebKeyInput['key'] & { kid?: string }
export type AccessConfig = { team: string; aud: string; email: string; keys: (refresh: boolean) => Promise<Jwk[]> }

const part = (s: string) => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'))

// Cloudflare Access sends a signed JWT in Cf-Access-Jwt-Assertion. Valid = RS256 signature by one of the team's
// keys, issuer = team, our application's audience, not expired, and the one allowed email
// (so a too-wide Access policy still does not let anyone else in).
export async function verifyAccess(token: string | null, config: AccessConfig, now = Date.now()) {
  try {
    let [h, p, s] = token?.split('.') ?? []
    if (!h || !p || !s) return false
    let header = part(h), claims = part(p)
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return false
    let find = async (refresh: boolean) => (await config.keys(refresh)).find((k) => k.kid === header.kid)
    let key = (await find(false)) ?? (await find(true)) // a new kid means Cloudflare rotated its keys
    if (!key || !verify('RSA-SHA256', Buffer.from(`${h}.${p}`), createPublicKey({ key, format: 'jwk' }), Buffer.from(s, 'base64url'))) return false
    let aud: unknown[] = Array.isArray(claims.aud) ? claims.aud : [claims.aud]
    return (
      claims.iss === config.team &&
      aud.includes(config.aud) &&
      typeof claims.exp === 'number' && claims.exp * 1000 > now &&
      (claims.nbf === undefined || claims.nbf * 1000 <= now + 60_000) &&
      typeof claims.email === 'string' && claims.email.toLowerCase() === config.email.toLowerCase()
    )
  } catch {
    return false
  }
}

let cache: { team: string; at: number; keys: Jwk[] } | undefined

async function teamKeys(team: string, refresh: boolean) {
  let age = cache?.team === team ? Date.now() - cache.at : Infinity
  // Refetch at most once a minute, so random kids cannot make core hammer Cloudflare.
  if (cache && (age < 60_000 || (!refresh && age < 3_600_000))) return cache.keys
  let res = await fetch(`${team}/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(3000) })
  if (!res.ok) throw new Error(`Cloudflare Access certs: ${res.status}`)
  cache = { team, at: Date.now(), keys: ((await res.json()) as { keys: Jwk[] }).keys }
  return cache.keys
}

// Socket address from server.ts (never from headers).
const peers = new WeakMap<Request, string>()
export const rememberPeer = (request: Request, address: string) => peers.set(request, address)
const LOCAL = /^(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^::1$/

// Local mode skips Access only for a dev server reached directly from this machine or the LAN (phone review).
// Anything that came through Cloudflare (cf-ray) or from a public address must pass, even in development.
export const localBypass = (request: Request, env = process.env.NODE_ENV) =>
  env === 'development' && LOCAL.test(peers.get(request) ?? '') && !request.headers.has('cf-ray')

export const access: Middleware = async (context, next) => {
  if (context.url.pathname === '/health') return next()
  if (localBypass(context.request)) return next()
  let team = process.env.CF_ACCESS_TEAM?.replace(/\/+$/, '')
  let { CF_ACCESS_AUD: aud, CORE_EMAIL: email } = process.env
  if (!team || !aud || !email) return notFoundPage() // not configured = nobody gets in
  let ok = await verifyAccess(context.request.headers.get('Cf-Access-Jwt-Assertion'), { team, aud, email, keys: (r) => teamKeys(team, r) })
  return ok ? next() : notFoundPage()
}
