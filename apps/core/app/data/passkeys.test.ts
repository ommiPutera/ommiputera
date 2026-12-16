import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { authenticator } from '../test/authenticator.ts'
import { hasSession, newChallenge, newSession, SESSION_S, verifyLogin, verifyRegistration } from './passkeys.ts'

const ORIGIN = 'https://core.contoh.id'

describe('passkey', () => {
  let hp = authenticator()

  it('daftar: diterima sekali; tantangan bekas, situs lain, atau tanpa sidik jari ditolak', () => {
    let c = newChallenge()
    let pk = verifyRegistration(hp.create(c, ORIGIN), ORIGIN)
    assert.equal(pk?.id, hp.id)
    assert.equal(verifyRegistration(hp.create(c, ORIGIN), ORIGIN), null) // challenge already used
    assert.equal(verifyRegistration(hp.create(newChallenge(), 'https://lain.id'), ORIGIN), null)
    assert.equal(verifyRegistration(hp.create(newChallenge(), ORIGIN, { flags: 0x01 }), ORIGIN), null) // tap only, no fingerprint
    assert.equal(verifyRegistration(hp.create('tantangan-karangan', ORIGIN), ORIGIN), null)
  })

  it('masuk: tanda tangan kunci terdaftar diterima, kunci lain dan pengulangan ditolak', () => {
    let pk = verifyRegistration(hp.create(newChallenge(), ORIGIN), ORIGIN)!
    let c = newChallenge()
    assert.equal(verifyLogin(hp.get(c, ORIGIN), [pk], ORIGIN), true)
    assert.equal(verifyLogin(hp.get(c, ORIGIN), [pk], ORIGIN), false) // replay
    let other = authenticator() // same id, different key
    assert.equal(verifyLogin(other.get(newChallenge(), ORIGIN), [pk], ORIGIN), false)
    assert.equal(verifyLogin(hp.get(newChallenge(), ORIGIN, { rp: 'lain.id' }), [pk], ORIGIN), false)
    assert.equal(verifyLogin(hp.get(newChallenge(), ORIGIN, { flags: 0x01 }), [pk], ORIGIN), false)
    assert.equal(verifyLogin(hp.get(newChallenge(), ORIGIN), [], ORIGIN), false)
    let old = newChallenge(Date.now() - 6 * 60_000) // older than 5 minutes
    assert.equal(verifyLogin(hp.get(old, ORIGIN), [pk], ORIGIN), false)
  })

  it('sesi berlaku 12 jam', () => {
    let s = newSession()
    assert.equal(hasSession(s), true)
    assert.equal(hasSession(s, Date.now() + SESSION_S * 1000 + 1), false)
    assert.equal(hasSession('karangan'), false)
    let [exp, sig] = s.split('.')
    assert.equal(hasSession(`${Number(exp) + 3_600_000}.${sig}`), false) // longer expiry, old signature
    assert.equal(hasSession(`${exp}.${sig.slice(0, -2)}`), false)
    assert.equal(hasSession(undefined), false)
  })
})
