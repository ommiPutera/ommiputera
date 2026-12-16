import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { isOnline, markSeen, ONLINE_MS } from './presence.ts'

describe('presence', () => {
  it('online sampai 3 menit setelah terakhir terlihat', () => {
    markSeen(1_000)
    assert.equal(isOnline(1_000 + ONLINE_MS - 1), true)
    assert.equal(isOnline(1_000 + ONLINE_MS), false)
  })
})
