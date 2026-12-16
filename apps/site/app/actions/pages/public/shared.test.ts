import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { EXAMPLES, isMessage, isStory } from './shared.ts'

describe('isStory', () => {
  it('menolak ketikan asal', () => {
    for (let t of ['hallo asdasd akmkmakmca', 'asdf qwer zxcv', 'tes', 'kmkmkm jhjhjh saya', 'aaaa bbbb cccc']) assert.equal(isStory(t), false, t)
  })
  it('menerima cerita biasa, termasuk yang singkat', () => {
    for (let t of [...EXAMPLES, 'saya sering di tipu manager rumah makan saya terkait uang masuk setiap hari', 'omzet cabang susah dipantau', 'Stok gudang sering tidak cocok dengan catatan']) assert.equal(isStory(t), true, t)
  })
})

describe('isMessage', () => {
  it('menerima pertanyaan singkat, menolak ketikan asal', () => {
    for (let t of ['Halo, berapa harga BunyiBos?', 'Bisa demo minggu depan?', 'Saya mau daftar YangBiasa']) assert.equal(isMessage(t), true, t)
    for (let t of ['asdasd qweqwe', 'kmkmkm', 'hallo asdasd akmkmakmca']) assert.equal(isMessage(t), false, t)
  })
})
