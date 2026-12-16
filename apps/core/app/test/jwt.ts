import { generateKeyPairSync, sign } from 'node:crypto'

import type { Jwk } from '../middleware/access.ts'

// A test stand-in for Cloudflare Access: one RSA key, published as a JWK, signing RS256 tokens.
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey

export const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1' } as Jwk
export const AUD = 'aud-core-tes'
export const EMAIL = 'pemilik@contoh.id'

const enc = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url')

export function jwt(claims: Record<string, unknown>, header: Record<string, unknown> = { alg: 'RS256', kid: 'k1' }, { foreignKey = false } = {}) {
  let data = `${enc(header)}.${enc(claims)}`
  return `${data}.${sign('RSA-SHA256', Buffer.from(data), foreignKey ? other : privateKey).toString('base64url')}`
}

export const claims = (team: string, extra: Record<string, unknown> = {}) => {
  let s = Math.floor(Date.now() / 1000)
  return { iss: team, aud: [AUD], email: EMAIL, iat: s, nbf: s - 5, exp: s + 600, ...extra }
}
