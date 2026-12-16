import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { quota, resetQuotaCache } from './quota.ts'

describe('quota', () => {
  it('memakai batas bawaan dan jumlah pembayar dari produk', async () => {
    resetQuotaCache()
    let q = await quota({}, 0, async (p) => ({ name: p.name, health: 'ok', stats: p.name === 'BunyiBos' ? { version: '1', signups: 9, new7: 1, paying: 7, cohort: 0, cohortPaid: 0 } : undefined }))
    assert.deepEqual(q, { bunyibos: { max: 30, paying: 7 }, yangbiasa: { max: 50, paying: null } })
  })

  it('batas bisa diubah lewat env, dan hasil disimpan 5 menit', async () => {
    resetQuotaCache()
    let calls = 0
    let read = async (p: { name: string }) => (calls++, { name: p.name, health: 'down' as const })
    let q = await quota({ BUNYIBOS_KUOTA: '10', YANGBIASA_KUOTA: '20' }, 0, read)
    assert.equal(q.bunyibos.max, 10)
    await quota({}, 60_000, read)
    assert.equal(calls, 2)
  })
})
