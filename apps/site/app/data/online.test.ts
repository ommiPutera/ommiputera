import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { readOnline, resetOnline } from './online.ts'

describe('online', () => {
  it('membaca status dari core, disimpan 30 detik, gagal berarti offline', async () => {
    resetOnline()
    let calls = 0
    let core = (async () => { calls++; return Response.json({ online: true }) }) as typeof fetch
    assert.equal(await readOnline({}, 0, core), true)
    assert.equal(await readOnline({}, 10_000, core), true)
    assert.equal(calls, 1)
    let down = (async () => { throw new TypeError('down') }) as typeof fetch
    assert.equal(await readOnline({}, 40_000, down), false)
  })
})
