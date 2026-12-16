import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import type { Entry } from '../../data/inbox.ts'
import { talks } from './page.tsx'

const A = 'AAAAAAAAAAAAAAAAAAAAAA', B = 'BBBBBBBBBBBBBBBBBBBBBB'
const entry = (id: string, thread: string, contact: string | null, min: number): Entry =>
  ({ id, at: new Date(Date.UTC(2026, 11, 17, 8, min)), kind: 'pesan', text: id, name: null, contact, done: false, thread })

describe('talks', () => {
  it('joins chats with the same number from two phones into one conversation', () => {
    let entries = [entry('baru', B, '628123', 9), entry('lama', A, '628123', 1), entry('lain', 'CCCCCCCCCCCCCCCCCCCCCC', '628999', 5)]
    let out = talks(entries, [{ thread: A, at: new Date(Date.UTC(2026, 11, 17, 8, 2)), text: 'balasan' }])
    assert.equal(out.length, 2)
    assert.equal(out[0].entry.id, 'baru') // the reply goes to the phone they wrote from last
    assert.deepEqual(out[0].earlier.map((e) => e.id), ['lama'])
    assert.equal(out[0].said.length, 1)
  })
})
