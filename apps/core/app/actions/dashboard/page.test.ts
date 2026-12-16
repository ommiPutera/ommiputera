import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { lead } from './page.tsx'

const stats = { version: '1', signups: 5, new7: 1, paying: 2, cohort: 0, cohortPaid: 0 }

describe('kalimat kesimpulan', () => {
  it('menyebut cakupan bila ada produk yang angkanya tak terbaca', () => {
    let s = lead([{ name: 'A', health: 'down', problem: 'galat 502' }, { name: 'B', health: 'ok', stats }, { name: 'C', health: 'ok' }], 0)
    assert.equal(s.money, '2 pembayar dari 5 pendaftar (1 dari 2 produk terbaca)')
  })

  it('tanpa catatan bila semua terbaca', () => {
    assert.equal(lead([{ name: 'B', health: 'ok', stats }], 0).money, '2 pembayar dari 5 pendaftar')
  })
})
