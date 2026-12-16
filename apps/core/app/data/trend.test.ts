import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import type { Status } from './products.ts'
import { niceMax, periodOf, trend } from './trend.ts'

const now = new Date('2026-12-17T03:00:00Z') // 10.00 WIB
const stats = { version: '1', signups: 9, new7: 2, paying: 1, cohort: 0, cohortPaid: 0 }
const daily = Array.from({ length: 30 }, (_, i) => ({ day: new Date(Date.UTC(2026, 10, 18 + i)).toISOString().slice(0, 10), signups: 1, paying: i }))

describe('tren grafik', () => {
  it('7 hari: satu batang per hari, berakhir hari ini WIB', () => {
    let t = trend([{ name: 'A', health: 'ok', stats: { ...stats, daily } }], '7d', now)
    assert.equal(t.days.length, 7)
    assert.equal(t.days.at(-1), '2026-12-17')
    assert.deepEqual(t.buckets.map((b) => b.values[0]), [1, 1, 1, 1, 1, 1, 1])
    assert.deepEqual(t.lines[0].paying, [23, 24, 25, 26, 27, 28, 29])
  })

  it('4 minggu: empat batang mingguan, label rentang tanggal', () => {
    let t = trend([{ name: 'A', health: 'ok', stats: { ...stats, daily } }], '4w', now)
    assert.deepEqual(t.buckets.map((b) => b.values[0]), [7, 7, 7, 7])
    assert.equal(t.buckets.at(-1)!.label, '11–17 Des')
    assert.equal(t.buckets[0].label, '20–26 Nov')
  })

  it('produk tanpa riwayat dilewati; hari tanpa data jadi 0', () => {
    let statuses: Status[] = [{ name: 'Mati', health: 'down' }, { name: 'B', health: 'ok', stats: { ...stats, daily: [{ day: '2026-12-17', signups: 3 }] } }]
    let t = trend(statuses, '7d', now)
    assert.deepEqual(t.lines.map((l) => l.name), ['B'])
    assert.deepEqual(t.lines[0].signups, [0, 0, 0, 0, 0, 0, 3])
    assert.equal(t.lines[0].paying, null)
  })

  it('periode tak dikenal jadi 4 minggu; sumbu y bulat', () => {
    assert.equal(periodOf('3m'), '4w')
    assert.deepEqual([0, 3, 7, 12, 55, 101, 230, 1000].map(niceMax), [2, 4, 8, 12, 60, 120, 250, 1000])
  })
})
