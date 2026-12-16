import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { queue } from './queue.ts'
import type { ServerInfo } from './server.ts'

const NOW = new Date('2026-12-16T09:00:00+07:00')
const base: ServerInfo = { units: [], load: 0, memUsed: 1, memTotal: 4, diskUsed: 10, diskTotal: 100, uptime: 0, backups: [], vpsUntil: null }

describe('antrean Menunggu', () => {
  it('kotak pesan: yang belum selesai masuk antrean, pesan di atas ide', () => {
    let e = (kind: 'pesan' | 'ide', done = false) => ({ id: kind + done, at: NOW, kind, text: 'Stok gudang sering tidak cocok', name: null, contact: null, done, thread: null })
    let items = queue([{ name: 'BunyiBos', health: 'ok' }], base, NOW, undefined, {}, [e('ide'), e('pesan'), e('pesan', true)])
    assert.deepEqual(items.map((i) => i.title), ['1 pesan menunggu dibalas', '1 ide produk baru'])
  })

  it('kosong saat semua beres', () => {
    assert.deepEqual(queue([{ name: 'BunyiBos', health: 'ok' }], base, NOW), [])
  })

  it('yang merah selalu di atas', () => {
    let items = queue(
      [{ name: 'BunyiBos', health: 'ok', problem: 'tidak terjangkau' }],
      { ...base, diskUsed: 85, backups: [{ name: 'yangbiasa', at: null, note: null }] },
      NOW,
    )
    assert.deepEqual(items.map((i) => i.tone), ['bad', 'wait', 'wait'])
    assert.equal(items[0].title, 'Disk server hampir penuh')
  })

  it('cadangan lebih dari 36 jam dianggap terlambat', () => {
    let at = new Date(NOW.getTime() - 40 * 3_600_000)
    let [item] = queue([], { ...base, backups: [{ name: 'yangbiasa', at, note: 'ok' }] }, NOW)
    assert.equal(item.title, 'Cadangan yangbiasa terlambat')
    assert.deepEqual(queue([], { ...base, backups: [{ name: 'yangbiasa', at: NOW, note: 'ok' }] }, NOW), [])
  })

  it('sewa VPS diingatkan 30 hari sebelum habis, merah 7 hari terakhir', () => {
    let until = new Date('2027-01-16T00:00:00+07:00')
    let [item] = queue([], { ...base, vpsUntil: until }, new Date('2026-12-27T09:00:00+07:00'))
    assert.equal(item.tone, 'wait')
    assert.match(item.detail, /^20 hari lagi/)
    assert.equal(queue([], { ...base, vpsUntil: until }, new Date('2027-01-12T09:00:00+07:00'))[0].tone, 'bad')
    assert.deepEqual(queue([], { ...base, vpsUntil: until }, new Date('2026-12-01T09:00:00+07:00')), [])
  })

  it('harga perkenalan diingatkan 3 minggu sebelum 28 Feb 2027, merah 7 hari terakhir, hilang 2 minggu sesudahnya', () => {
    let at = (d: string) => queue([], base, new Date(`${d}T09:00:00+07:00`)).filter((i) => i.title.startsWith('Harga perkenalan'))
    assert.deepEqual(at('2027-02-01'), [])
    assert.equal(at('2027-02-10')[0].tone, 'wait')
    assert.equal(at('2027-02-25')[0].tone, 'bad')
    assert.match(at('2027-03-05')[0].detail, /^Sudah lewat/)
    assert.deepEqual(at('2027-03-20'), [])
  })
})
