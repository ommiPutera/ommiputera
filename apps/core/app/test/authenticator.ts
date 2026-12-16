import { createHash, generateKeyPairSync, sign } from 'node:crypto'

// A test stand-in for a phone's passkey: one P-256 key, answering create() and get() the way a browser does.
const b = (x: Buffer | string) => Buffer.from(x).toString('base64url')
const sha = (x: Buffer | string) => createHash('sha256').update(x).digest()

export function authenticator(id = 'kunci-hp') {
  let { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  let authData = (rp: string, flags: number) => Buffer.concat([sha(rp), Buffer.from([flags, 0, 0, 0, 0])])
  let client = (type: string, challenge: string, origin: string) => Buffer.from(JSON.stringify({ type, challenge, origin }))
  return {
    id: b(id),
    create: (challenge: string, origin: string, { flags = 0x05 } = {}) => ({
      id: b(id),
      key: b(publicKey.export({ format: 'der', type: 'spki' })),
      alg: -7,
      clientDataJSON: b(client('webauthn.create', challenge, origin)),
      authenticatorData: b(authData(new URL(origin).hostname, flags)),
    }),
    get: (challenge: string, origin: string, { flags = 0x05, rp = new URL(origin).hostname } = {}) => {
      let auth = authData(rp, flags), cd = client('webauthn.get', challenge, origin)
      return { id: b(id), clientDataJSON: b(cd), authenticatorData: b(auth), signature: b(sign('sha256', Buffer.concat([auth, sha(cd)]), privateKey)) }
    },
  }
}
