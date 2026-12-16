import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { memAvailable, parseSince } from './server.ts'

describe('waktu nyala service', () => {
  it('dibaca dari systemctl show, service mati = kosong', () => {
    assert.equal(parseSince('ActiveState=active\nActiveEnterTimestamp=@1797441862')?.toISOString(), new Date(1797441862000).toISOString())
    assert.equal(parseSince('ActiveState=inactive\nActiveEnterTimestamp='), null)
    assert.equal(parseSince(''), null)
  })
})

describe('memori', () => {
  it('memakai MemAvailable dari /proc/meminfo, bukan MemFree', () => {
    assert.equal(memAvailable('MemTotal: 4000 kB\nMemFree: 100 kB\nMemAvailable: 3000 kB\n'), 3000 * 1024)
    assert.ok(Number.isNaN(memAvailable('')))
  })
})
