import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import type { Entry } from '../../data/inbox.ts'
import { talks } from './page.tsx'

const A = 'AAAAAAAAAAAAAAAAAAAAAA', B = 'BBBBBBBBBBBBBBBBBBBBBB'
const entry = (id: string, thread: string, contact: string | null, min: number): Entry =>
  ({ id, at: new Date(Date.UTC(2026, 11, 17, 8, min)), kind: 'pesan', text: id, name: null, contact, done: false, thread })

describe('talks', () => {
  it('one conversation per thread; the same number on another thread is NOT merged (numbers are not verified)', () => {
    let entries = [entry('baru', B, '628123', 9), entry('lanjut', A, '628123', 3), entry('lama', A, '628123', 1)]
    let out = talks(entries, [{ thread: A, at: new Date(Date.UTC(2026, 11, 17, 8, 2)), text: 'balasan' }])
    assert.equal(out.length, 2)
    assert.equal(out[0].entry.id, 'baru')
    assert.deepEqual(out[0].earlier, [])
    assert.equal(out[0].said.length, 0) // a reply to thread A never shows up in, or goes to, thread B
    assert.deepEqual(out[1].earlier.map((e) => e.id), ['lama'])
    assert.equal(out[1].said.length, 1)
  })
})
