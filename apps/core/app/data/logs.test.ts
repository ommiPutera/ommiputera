import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { parseJournal } from './logs.ts'

describe('log journal', () => {
  it('membaca waktu, teks, dan menandai galat', () => {
    let out = [
      JSON.stringify({ __REALTIME_TIMESTAMP: '1797400000000000', MESSAGE: 'listening on 44200', PRIORITY: '6' }),
      JSON.stringify({ __REALTIME_TIMESTAMP: '1797400001000000', MESSAGE: 'Error: WA_TOKEN wajib', PRIORITY: '6' }),
      JSON.stringify({ __REALTIME_TIMESTAMP: '1797400002000000', MESSAGE: [104, 105], PRIORITY: '3' }),
      'bukan json',
    ].join('\n')
    let lines = parseJournal(out)
    assert.equal(lines.length, 3)
    assert.equal(lines[0].at.getTime(), 1797400000000)
    assert.deepEqual(lines.map((l) => l.bad), [false, true, true])
    assert.equal(lines[2].text, 'hi')
  })
})
