import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { router } from '../router.ts'
import { keywordMatch } from './pages/public/shared.ts'

const B = 'http://localhost'
const ask = (body: unknown) =>
  router.fetch(new Request(`${B}/cocokkan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', Origin: B },
    body: JSON.stringify(body),
  }))

describe('halaman', () => {
  it('GET / menampilkan landing dengan kedua salinan dan pengikat interaksi', async () => {
    let res = await router.fetch(new URL('/', B))
    assert.equal(res.status, 200)
    let html = await res.text()
    assert.match(html, /class="v-desk"/)
    assert.match(html, /class="v-hp"/)
    assert.match(html, /data-act="ring"/)
    assert.match(html, /id="karya-hp"/)
    assert.doesNotMatch(html, /\{\{|<sc-|_blob|fonts\.googleapis/i)
    assert.doesNotMatch(html, new RegExp('omies' + 'labs', 'i')) // old brand must never ship
  })

  it('GET /tentang menampilkan halaman tentang', async () => {
    let res = await router.fetch(new URL('/tentang', B))
    assert.equal(res.status, 200)
    assert.match(await res.text(), /Dari mana saya mulai/)
  })

  it('halaman tidak dikenal memberi 404 yang ramah', async () => {
    let res = await router.fetch(new URL('/tidak-ada', B))
    assert.equal(res.status, 404)
    assert.match(await res.text(), /Halaman ini tidak ada/)
  })
})

describe('cocokkan', () => {
  it('menolak cerita terlalu pendek', async () => {
    let res = await ask({ story: 'abc' })
    assert.equal(res.status, 400)
  })

  it('tanpa kunci AI memakai kata kunci', async () => {
    let res = await ask({ story: 'Setoran kasir sering selisih' })
    assert.equal(res.status, 200)
    let body = await res.json() as { source: string; matches: { name: string }[] }
    if (!process.env.ANTHROPIC_API_KEY) assert.equal(body.source, 'kata')
    assert.equal(body.matches[0]?.name, 'BunyiBos')
  })

  it('menolak POST dari situs lain', async () => {
    let res = await router.fetch(new Request(`${B}/cocokkan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'cross-site', Origin: 'https://jahat.example' },
      body: JSON.stringify({ story: 'Setoran kasir sering selisih' }),
    }))
    assert.notEqual(res.status, 200)
  })
})

describe('keywordMatch', () => {
  it('kedai kopi cocok dengan YangBiasa', () => {
    assert.equal(keywordMatch('Pelanggan kedai jarang balik lagi')[0]?.name, 'YangBiasa')
  })
  it('stok gudang tidak cocok dengan apa pun', () => {
    assert.equal(keywordMatch('Stok gudang sering tidak cocok').length, 0)
  })
})
