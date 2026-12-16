import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { AUD, claims, EMAIL, jwk, jwt } from '../test/jwt.ts'
import { localBypass, rememberPeer, verifyAccess } from './access.ts'

const TEAM = 'https://omies.cloudflareaccess.com'
let refreshed = 0
const config = { team: TEAM, aud: AUD, email: EMAIL, keys: async (refresh: boolean) => (refresh && refreshed++, [jwk]) }

describe('verifyAccess', () => {
  it('JWT sah dari Cloudflare Access diterima, huruf besar di email tidak masalah', async () => {
    assert.equal(await verifyAccess(jwt(claims(TEAM)), config), true)
    assert.equal(await verifyAccess(jwt(claims(TEAM, { email: EMAIL.toUpperCase() })), config), true)
  })

  it('email lain, audiens lain, penerbit lain, kedaluwarsa, atau belum berlaku ditolak', async () => {
    let s = Math.floor(Date.now() / 1000)
    for (let extra of [{ email: 'orang@lain.id' }, { aud: ['aud-lain'] }, { iss: 'https://lain.cloudflareaccess.com' }, { exp: s - 1 }, { nbf: s + 600 }, { email: undefined }]) {
      assert.equal(await verifyAccess(jwt(claims(TEAM, extra)), config), false, JSON.stringify(extra))
    }
  })

  it('tanda tangan kunci lain, isi diubah, alg none, atau kid tak dikenal ditolak', async () => {
    assert.equal(await verifyAccess(jwt(claims(TEAM), undefined, { foreignKey: true }), config), false)
    let [h, , sig] = jwt(claims(TEAM)).split('.')
    let forged = Buffer.from(JSON.stringify(claims(TEAM, { email: 'orang@lain.id' }))).toString('base64url')
    assert.equal(await verifyAccess(`${h}.${forged}.${sig}`, config), false)
    assert.equal(await verifyAccess(jwt(claims(TEAM), { alg: 'none', kid: 'k1' }), config), false)
    let before = refreshed
    assert.equal(await verifyAccess(jwt(claims(TEAM), { alg: 'RS256', kid: 'k2' }), config), false)
    assert.equal(refreshed, before + 1) // an unknown kid asks Cloudflare for fresh keys once
  })

  it('token kosong atau rusak ditolak tanpa galat', async () => {
    for (let token of [null, '', 'abc', 'a.b.c', '..']) assert.equal(await verifyAccess(token, config), false)
  })
})

describe('mode lokal', () => {
  const req = (peer: string, headers: Record<string, string> = {}) => {
    let r = new Request('http://localhost/', { headers })
    rememberPeer(r, peer)
    return r
  }
  it('hanya untuk server development yang dibuka dari mesin ini atau LAN', () => {
    assert.equal(localBypass(req('127.0.0.1'), 'development'), true)
    assert.equal(localBypass(req('192.168.1.7'), 'development'), true)
    assert.equal(localBypass(req('::1'), 'development'), true)
  })
  it('alamat publik, lewat Cloudflare, tanpa alamat, atau bukan development selalu ditolak', () => {
    assert.equal(localBypass(req('104.16.0.1'), 'development'), false)
    assert.equal(localBypass(req('127.0.0.1', { 'cf-ray': 'abc' }), 'development'), false) // Cloudflare Tunnel arrives from localhost
    assert.equal(localBypass(new Request('http://localhost/'), 'development'), false)
    assert.equal(localBypass(req('127.0.0.1'), 'production'), false)
  })
})
