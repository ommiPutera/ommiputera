import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { parseEntry, seenBefore, spamCheck } from './inbox.ts'

const text = 'Stok gudang sering tidak cocok'

describe('parseEntry', () => {
  it('ide boleh tanpa nama dan nomor, pesan wajib bernama', () => {
    assert.deepEqual(parseEntry({ text: `  ${text}  ` }, 'ide'), { text, name: null, contact: null, email: null })
    assert.ok('error' in parseEntry({ text }, 'pesan'))
  })
  it('merapikan nama dan menormalkan nomor 08 ke 62', () => {
    assert.deepEqual(parseEntry({ text, name: '  Bu   Rina ', contact: '0812-3456 7890' }, 'pesan'), { text, name: 'Bu Rina', contact: '6281234567890', email: null })
  })
  it('menolak teks pendek, nama panjang, dan nomor aneh', () => {
    assert.ok('error' in parseEntry({ text: 'abc' }, 'ide'))
    assert.ok('error' in parseEntry({ text, name: 'x'.repeat(61) }, 'ide'))
    assert.ok('error' in parseEntry({ text, contact: 'halo' }, 'ide'))
  })
})

describe('anti-spam', () => {
  it('perangkap dan kiriman terlalu cepat dianggap bot', () => {
    assert.equal(spamCheck({ website: 'http://x.co', ms: 9000 }, text, null), 'bot')
    assert.equal(spamCheck({ ms: 300 }, text, null), 'bot')
    assert.equal(spamCheck({}, text, null), 'bot')
  })
  it('menolak tautan, menerima teks biasa', () => {
    assert.equal(spamCheck({ ms: 9000 }, 'Murah cek www.promo-murah.xyz sekarang', null), 'link')
    assert.equal(spamCheck({ ms: 9000 }, text, 'Bu Rina'), null)
  })
  it('teks yang sama dalam sehari tidak disimpan dua kali', () => {
    let now = Date.now()
    assert.equal(seenBefore('Stok GUDANG sering tidak cocok!', now), false)
    assert.equal(seenBefore('stok gudang sering tidak cocok', now + 1000), true)
    assert.equal(seenBefore('stok gudang sering tidak cocok', now + 2 * 86_400_000), false)
  })
})
