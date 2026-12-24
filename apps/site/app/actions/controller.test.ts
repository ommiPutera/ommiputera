import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'

import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { router } from '../router.ts'
import { keywordMatch } from './pages/public/shared.ts'

const B = 'http://localhost'
const post = (path: string) => (body: unknown) =>
  router.fetch(new Request(`${B}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', Origin: B },
    body: JSON.stringify(body),
  }))
const ask = post('/cocokkan')
const idea = post('/ide')
const message = post('/pesan')

describe('batas ukuran kiriman', () => {
  it('body lebih dari 8 KB ditolak sebelum dibaca, di chat maupun Ceritakan masalah', async () => {
    let big = 'kata '.repeat(2000)
    assert.equal((await message({ text: big, contact: '081234567890' })).status, 400)
    assert.equal((await ask({ story: big })).status, 400)
  })
})

describe('halaman', () => {
  it('GET / menampilkan hero', async () => {
    let res = await router.fetch(new URL('/', B))
    assert.equal(res.status, 200)
    let html = await res.text()
    assert.match(html, /<h1[^>]*>Aplikasi usaha yang pembuatnya bisa Anda chat<\/h1>/)
    assert.doesNotMatch(html, /wa\.me\//) // semua kontak lewat jendela chat ke core
    assert.match(html, /id="chat"/)
    assert.doesNotMatch(html, new RegExp('omies' + 'labs', 'i')) // old brand must never ship
  })

  it('tautan produk memakai penanda asal yang dibaca produknya', async () => {
    for (let path of ['/', '/en']) {
      let html = await (await router.fetch(new URL(path, B))).text()
      let marks = (host: string) => [...new Set([...html.matchAll(new RegExp(`https://${host}/(?:install)?\\?(\\w+=\\w+)`, 'g'))].map(m => m[1]))]
      assert.deepEqual(marks('bunyibos.id'), ['from=ommiputera'])
      assert.deepEqual(marks('yangbiasa.id'), ['dari=ommiputera'])
    }
  })

  it('logo dan tangkapan layar memakai alamat bersidik, supaya gambar baru tidak tertahan cache', async () => {
    let html = await (await router.fetch(new URL('/', B))).text()
    let images = [...html.matchAll(/src="(\/img\/(?:logo|dinding)\/[^"]+)"/g)].map(m => m[1])
    assert.ok(images.length > 0)
    assert.deepEqual(images.filter(src => !/\?v=[0-9a-f]{10}$/.test(src)), [])
  })

  it('tidak ada halaman lain selain beranda', async () => {
    assert.equal((await router.fetch(new URL('/tentang', B))).status, 404)
  })

  it('halaman tidak dikenal memberi 404 yang ramah', async () => {
    let res = await router.fetch(new URL('/tidak-ada', B))
    assert.equal(res.status, 404)
    assert.match(await res.text(), /Halaman ini tidak ada/)
  })
})

describe('bahasa', () => {
  let get = (path: string, headers: Record<string, string> = {}) => router.fetch(new Request(new URL(path, B), { headers }))
  it('GET /en menampilkan versi Inggris', async () => {
    let res = await get('/en')
    assert.equal(res.status, 200)
    let html = await res.text()
    assert.match(html, /<html lang="en"/)
    assert.match(html, /<link rel="canonical" href="https:\/\/ommiputera.com\/en"/)
    assert.match(html, /<h1[^>]*>Business apps whose maker you can chat with<\/h1>/)
  })
  it('kedua halaman saling menunjuk lewat hreflang', async () => {
    for (let path of ['/', '/en']) {
      let html = await (await get(path)).text()
      assert.match(html, /hreflang="id" href="https:\/\/ommiputera.com\/"/i, path)
      assert.match(html, /hreflang="en" href="https:\/\/ommiputera.com\/en"/i, path)
      assert.match(html, /hreflang="x-default" href="https:\/\/ommiputera.com\/"/i, path)
    }
  })
  it('pengunjung luar Indonesia diarahkan ke /en, kecuali sudah memilih', async () => {
    let us = await get('/', { 'CF-IPCountry': 'US' })
    assert.equal(us.status, 302)
    assert.equal(us.headers.get('Location'), '/en')
    assert.match(us.headers.get('Vary') ?? '', /Cookie/)
    assert.equal((await get('/', { 'CF-IPCountry': 'ID' })).status, 200)
    assert.equal((await get('/', { 'CF-IPCountry': 'US', Cookie: 'bahasa=id' })).status, 200)
    assert.equal((await get('/en', { 'CF-IPCountry': 'ID', Cookie: 'bahasa=id' })).status, 200)
  })
  it('kesalahan dijawab dalam bahasa Inggris untuk /en', async () => {
    let res = await post('/pesan')({ text: 'asdasd qweqwe', name: 'Ali', lang: 'en' })
    assert.equal(res.status, 400)
    assert.match((await res.json() as { error: string }).error, /could not make sense/)
  })
})

describe('cocokkan', () => {
  it('menolak cerita terlalu pendek', async () => {
    let res = await ask({ story: 'abc' })
    assert.equal(res.status, 400)
  })

  it('menolak ketikan asal tanpa memanggil AI', async () => {
    assert.equal((await ask({ story: 'hallo asdasd akmkmakmca' })).status, 400)
    assert.equal((await idea({ text: 'hallo asdasd akmkmakmca' })).status, 400)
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

describe('keywordMatch English', () => {
  it('cocok untuk cerita berbahasa Inggris, alasannya dalam bahasa Inggris', () => {
    let [m] = keywordMatch('Customers at my coffee shop rarely come back', 'en')
    assert.equal(m?.name, 'YangBiasa')
    assert.match(m!.why, /Stamp cards/)
    assert.equal(keywordMatch('My cashier deposits never match the revenue', 'en')[0]?.name, 'BunyiBos')
  })
})

describe('ide', () => {
  it('menolak cerita pendek, dan mati tanpa INBOX_FILE', async () => {
    delete process.env.INBOX_FILE
    assert.equal((await idea({ text: 'abc' })).status, 400)
    assert.equal((await idea({ text: 'Stok gudang sering tidak cocok', ms: 5000 })).status, 503)
  })

  it('menyimpan satu baris per ide', async () => {
    let dir = await mkdtemp(`${tmpdir()}/ide-`)
    process.env.INBOX_FILE = `${dir}/ide/ideas.jsonl`
    try {
      let res = await idea({ text: 'Stok gudang sering tidak cocok', name: 'Bu Rina', contact: '0812 3456 7890', ms: 5000 })
      assert.equal(res.status, 200)
      let saved = JSON.parse((await readFile(process.env.INBOX_FILE, 'utf8')).trim())
      assert.equal(saved.text, 'Stok gudang sering tidak cocok')
      assert.equal(saved.kind, 'ide')
      assert.equal(saved.contact, '6281234567890')
      assert.equal(saved.name, 'Bu Rina')
    } finally {
      delete process.env.INBOX_FILE
      await rm(dir, { recursive: true })
    }
  })
})

describe('pesan', () => {
  it('wajib nama; nomor WA dan email boleh kosong, lalu tersimpan sebagai pesan', async () => {
    let dir = await mkdtemp(`${tmpdir()}/pesan-`)
    process.env.INBOX_FILE = `${dir}/inbox.jsonl`
    try {
      assert.equal((await message({ text: 'Halo, berapa harga paket BunyiBos?', ms: 5000 })).status, 400)
      let res = await message({ text: 'Halo, berapa harga paket BunyiBos?', name: 'Pak Ali', contact: '0812 1111 2222', ms: 5000 })
      assert.equal(res.status, 200)
      let { thread } = await res.json() as { thread: string }
      assert.match(thread, /^[A-Za-z0-9_-]{22}$/)
      let saved = JSON.parse((await readFile(process.env.INBOX_FILE, 'utf8')).trim())
      assert.equal(saved.kind, 'pesan')
      assert.equal(saved.thread, thread)
      // A follow-up in the same conversation keeps the visitor's token.
      let next = await (await message({ text: 'Satu lagi, apakah bisa bayar tahunan?', name: 'Pak Ali', contact: '0812 1111 2222', thread, ms: 5000 })).json() as { thread: string }
      assert.equal(next.thread, thread)
      // A token the site never issued does not join anything: it gets a fresh conversation.
      let forged = await (await message({ text: 'Pesan dengan token karangan sendiri', name: 'Pak Ali', contact: '0812 1111 2222', thread: 'AAAAAAAAAAAAAAAAAAAAAA', ms: 5000 })).json() as { thread: string }
      assert.notEqual(forged.thread, 'AAAAAAAAAAAAAAAAAAAAAA')
      assert.equal((await router.fetch(new URL('/pesan/bukan-token', B))).status, 404)
      assert.equal(saved.contact, '6281211112222')
      // Name only (no number, no email) is enough; a bad email is refused, a good one is kept in lower case.
      assert.equal((await message({ text: 'Halo, saya cuma mau tanya singkat.', name: 'Bu Sari', ms: 5000 })).status, 200)
      assert.equal((await message({ text: 'Halo, saya mau tanya lagi ya.', name: 'Bu Sari', email: 'bukan-email', ms: 5000 })).status, 400)
      assert.equal((await message({ text: 'Halo, ini pakai email saya.', name: 'Bu Sari', email: 'Sari@Contoh.co.id', ms: 5000 })).status, 200)
      let last = JSON.parse((await readFile(process.env.INBOX_FILE, 'utf8')).trim().split('\n').at(-1)!)
      assert.equal(last.email, 'sari@contoh.co.id')
      assert.equal(last.contact, null)
      assert.match(saved.id, /^[0-9a-f-]{36}$/)
    } finally {
      delete process.env.INBOX_FILE
      await rm(dir, { recursive: true })
    }
  })
})
