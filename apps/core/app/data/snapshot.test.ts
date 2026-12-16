import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { cache, TTL_MS } from './snapshot.ts'

describe('snapshot', () => {
  it('kosong: menunggu; lewat 60 detik: isi lama langsung, baru dibaca di belakang; Muat ulang: baca lagi', async () => {
    let reads = 0
    let c = cache(async () => ({ at: new Date(1_000), n: ++reads }))
    let first = await c.get({ now: 1_000 })
    assert.equal(first.n, 1)
    assert.equal((await c.get({ now: 1_000 + TTL_MS - 1 })).n, 1)
    assert.equal((await c.get({ now: 1_000 + TTL_MS })).n, 1) // stale is served at once...
    await new Promise((r) => setTimeout(r, 0))
    assert.equal(reads, 2) // ...and one read ran behind it
    assert.equal((await c.get({ fresh: true })).n, 3)
  })

  it('pembacaan gagal: isi lama tetap dipakai', async () => {
    let fail = false
    let c = cache(async () => { if (fail) throw new Error('mati'); return { at: new Date(0) } })
    let old = await c.get()
    fail = true
    await assert.rejects(c.get({ fresh: true }))
    assert.equal(await c.get({ now: 1 }), old)
  })
})
