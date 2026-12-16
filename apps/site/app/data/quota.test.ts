import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { readQuota, resetQuota, seatText } from './quota.ts'

const body = { bunyibos: { max: 30, paying: 12 }, yangbiasa: { max: 50, paying: null } }

describe('readQuota', () => {
  it('membaca kuota dari core', async () => {
    resetQuota()
    let url = ''
    let q = await readQuota({ CORE_URL: 'http://core.test/' }, 0, async (u) => (url = String(u), Response.json(body)))
    assert.equal(url, 'http://core.test/api/kuota')
    assert.deepEqual(q, body)
  })

  it('core mati atau jawaban aneh: null, tanpa error', async () => {
    resetQuota()
    assert.equal(await readQuota({}, 0, async () => { throw new Error('mati') }), null)
    resetQuota()
    assert.equal(await readQuota({}, 0, async () => Response.json({ bunyibos: 'x' })), null)
  })
})

describe('seatText', () => {
  it('sisa, penuh, dan jumlah pembayar yang belum diketahui', () => {
    assert.equal(seatText({ max: 30, paying: 12 }, 'akun'), 'Sisa 18 dari 30 akun')
    assert.equal(seatText({ max: 30, paying: 30 }, 'akun'), 'Penuh, tanya antrean lewat chat')
    assert.equal(seatText({ max: 50, paying: null }, 'outlet'), '50 outlet')
  })
})
