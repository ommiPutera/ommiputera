import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { profile, resetProfiles } from './customer.ts'

const env = { BUNYIBOS_URL: 'https://bb.test', BUNYIBOS_TOKEN: 't'.repeat(32), YANGBIASA_URL: 'https://yb.test', YANGBIASA_TOKEN: 't'.repeat(32) }

describe('profile', () => {
  it('asks both products with the token and the +62 number, one line each', async () => {
    resetProfiles()
    let asked: string[] = []
    let send = (async (url: string, init: RequestInit) => {
      asked.push(`${url} ${(init.headers as Record<string, string>).Authorization}`)
      return url.startsWith('https://bb.test')
        ? Response.json({ found: true, name: 'Bu Tes', orgs: [{ name: 'Resto Tes', role: 'OWNER', plan: 'BUSINESS', paying: true, paidUntil: '2027-01-06T00:00:00.000Z', units: 2 }] })
        : Response.json({ found: false })
    }) as typeof fetch
    let lines = await profile('6281234567890', env, 0, send)
    assert.deepEqual(asked, [`https://bb.test/internal/pelanggan?nomor=%2B6281234567890 Bearer ${'t'.repeat(32)}`, `https://yb.test/internal/pelanggan?nomor=%2B6281234567890 Bearer ${'t'.repeat(32)}`])
    assert.deepEqual(lines, ['BunyiBos: Bu Tes · Resto Tes (owner, berbayar s.d. 6 Jan 2027, 2 unit)', 'YangBiasa: belum terdaftar'])
  })

  it('skips numbers that are not Indonesian mobiles, and products without a token', async () => {
    resetProfiles()
    assert.deepEqual(await profile('0812', env), [])
    assert.deepEqual(await profile('6281234567890', {}, 0, (() => { throw new Error('no call') }) as typeof fetch), [])
  })
})
