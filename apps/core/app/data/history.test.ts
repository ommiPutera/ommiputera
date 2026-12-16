import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'

import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { dayOf, parseHistory, recordDay } from './history.ts'
import type { Status } from './products.ts'

const stats = { version: '1', signups: 12, new7: 3, paying: 2, cohort: 0, cohortPaid: 0 }
const up: Status[] = [{ name: 'BunyiBos', health: 'ok', stats }, { name: 'YangBiasa', health: 'down' }]

describe('riwayat harian', () => {
  it('hari menurut WIB', () => {
    assert.equal(dayOf(new Date('2026-12-16T18:30:00Z')), '2026-12-17')
  })

  it('satu baris per hari, produk mati tidak dicatat, baris rusak dilewati', async () => {
    let dir = await mkdtemp(`${tmpdir()}/core-history-`)
    let env = { CORE_DATA_DIR: dir }
    let at = new Date('2026-12-17T03:00:00Z')
    await recordDay(up, at, env)
    await recordDay(up, new Date('2026-12-17T09:00:00Z'), env) // same day: no second line
    let text = await readFile(`${dir}/history.jsonl`, 'utf8')
    assert.equal(text.trim().split('\n').length, 1)
    assert.deepEqual(parseHistory(text + 'rusak\n'), [{ day: '2026-12-17', products: { BunyiBos: { signups: 12, paying: 2, new7: 3 } } }])
    await rm(dir, { recursive: true })
  })
})
