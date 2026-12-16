import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { readQuota, resetQuota, seats } from './quota.ts'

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

describe('seats', () => {
  it('bilah dari 0 sampai batas', () => {
    assert.deepEqual(seats({ max: 30, paying: 12 }), { taken: 12, max: 30, left: 18, pct: 40 })
    assert.deepEqual(seats({ max: 30, paying: 31 }), { taken: 30, max: 30, left: 0, pct: 100 })
    assert.deepEqual(seats({ max: 50, paying: null }), { taken: 0, max: 50, left: 50, pct: 0 })
  })
})
