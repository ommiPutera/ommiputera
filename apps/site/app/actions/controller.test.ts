import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { COPY, daughterMonths } from './pages/copy.ts'

process.env.DATA_DIR = await mkdtemp(join(tmpdir(), 'situs-'))
const { router } = await import('../router.ts')
const { rememberClient } = await import('../data/rate-limit.ts')

const B = 'http://localhost'
const get = (path: string, headers: Record<string, string> = {}) => router.fetch(new Request(new URL(path, B), { headers }))
const html = async (path: string) => (await get(path)).text()
// Every call is another visitor, unless a test names one.
const post = (body: unknown, headers: Record<string, string> = {}, visitor: string = crypto.randomUUID()) => {
  let request = new Request(`${B}/suara`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', Origin: B, ...headers },
    body: JSON.stringify(body),
  })
  rememberClient(request, visitor)
  return router.fetch(request)
}
const file = (name: string) => join(process.env.DATA_DIR!, name)
const votes = async () => JSON.parse(await readFile(file('suara.json'), 'utf8'))
const visits = async () => Object.values(JSON.parse(await readFile(file('kunjungan.json'), 'utf8').catch(() => '{}')))[0] as Record<string, number> | undefined

describe('halaman', () => {
  it('GET / dan /en menampilkan surat', async () => {
    let id = await html('/'), en = await html('/en')
    assert.match(id, /<h1[^>]*>Saya Ommi, <span>pembuat <em>BunyiBos\./)
    assert.match(en, /<html lang="en"/)
    assert.match(en, /<link rel="canonical" href="https:\/\/ommiputera.com\/en"/)
    assert.match(en, /I made <em>BunyiBos\./)
    for (let html of [id, en]) for (let sheet of ['misi', 'privasi', 'ketentuan', 'kode-etik']) {
      assert.match(html, new RegExp(`popovertarget="${sheet}" aria-haspopup`))
      assert.match(html, new RegExp(`id="${sheet}"[^>]*popover="auto"`))
    }
    for (let page of [id, en]) assert.doesNotMatch(page, new RegExp('omies' + 'labs', 'i')) // old brand must never ship
  })

  it('umur anak dihitung, bukan ditulis tetap', () => {
    assert.equal(daughterMonths(new Date('2026-12-27')), 8)
    assert.equal(daughterMonths(new Date('2027-01-19')), 8)
    assert.equal(daughterMonths(new Date('2027-01-20')), 9)
    assert.match(COPY.id.family(23), /23 bulan/)
    assert.match(COPY.id.family(24), /2 tahun/)
  })

  it('situs tidak menerima pesan dan tidak meminta kontak', async () => {
    for (let path of ['/', '/en']) assert.doesNotMatch(await html(path), /wa\.me\/|type="(tel|email)"|chat saya|message me/i, path)
    for (let path of ['/pesan', '/ide', '/cocokkan', '/tentang']) assert.equal((await get(path)).status, 404, path)
  })

  it('tidak menautkan yangbiasa.id, yang belum terdaftar', async () => {
    for (let path of ['/', '/en']) assert.doesNotMatch(await html(path), /yangbiasa\.id/, path)
  })

  it('kedua halaman saling menunjuk lewat hreflang', async () => {
    for (let path of ['/', '/en']) {
      let page = await html(path)
      assert.match(page, /hreflang="id" href="https:\/\/ommiputera.com\/"/i, path)
      assert.match(page, /hreflang="en" href="https:\/\/ommiputera.com\/en"/i, path)
    }
  })

  it('pengunjung luar Indonesia diarahkan ke /en, kecuali sudah memilih', async () => {
    let us = await get('/', { 'CF-IPCountry': 'US' })
    assert.equal(us.status, 302)
    assert.equal(us.headers.get('Location'), '/en')
    assert.equal((await get('/', { 'CF-IPCountry': 'US', Cookie: 'bahasa=id' })).status, 200)
  })

  it('gambar bersidik disimpan setahun, yang tidak bersidik seminggu', async () => {
    let cache = async (path: string) => (await get(path)).headers.get('Cache-Control')
    let hashed = (await html('/')).match(/\/img\/surat\/ommi\.webp\?v=\w+/)![0]
    assert.equal(await cache(hashed), 'public, max-age=31536000, immutable')
    assert.equal(await cache('/img/surat/ommi.webp'), 'public, max-age=604800')
  })
  it('halaman tidak dikenal memberi 404 yang ramah', async () => {
    let res = await get('/tidak-ada')
    assert.equal(res.status, 404)
    assert.match(await res.text(), /Halaman ini tidak ada/)
  })
})

describe('asal kunjungan', () => {
  const THREADS = '/?utm_source=threads&utm_medium=social&utm_content=link_in_bio&fbclid=rahasia'
  it('diteruskan ke BunyiBos dan ke versi Inggris, tanpa fbclid', async () => {
    let page = (await html(THREADS)).replaceAll('&amp;', '&')
    assert.match(page, /https:\/\/bunyibos\.id\/\?utm_source=ommiputera&utm_campaign=threads"/)
    assert.match(page, /href="\/en\?asal=threads"/)
    assert.doesNotMatch(page, /rahasia/)
    assert.match((await html('/en?asal=threads')).replaceAll('&amp;', '&'), /utm_campaign=threads/)
    assert.match(await html('/'), /https:\/\/bunyibos\.id\/\?from=ommiputera"/)
    assert.equal((await get(THREADS, { 'CF-IPCountry': 'US' })).headers.get('Location'), '/en?utm_source=threads')
  })
  it('dihitung sekali per kunjungan, bukan untuk robot atau nama yang aneh', async () => {
    let before = (await visits())?.threads ?? 0
    await get(THREADS)
    await get('/en?asal=threads')
    await get(THREADS, { 'User-Agent': 'facebookexternalhit/1.1' })
    await get('/?utm_source=<script>')
    await new Promise((r) => setTimeout(r, 100))
    assert.deepEqual(await visits(), { threads: before + 1 })
  })
})

describe('suara', () => {
  it('tersimpan saat emoji ditekan, dilengkapi, diubah, lalu dihapus', async () => {
    let { id } = await (await post({ pick: 'ragu', lang: 'id' })).json() as { id: string }
    await post({ id, pick: 'ragu', reasons: [1, 3, 99], lang: 'id' })
    await post({ id, pick: 'ragu', text: ' Saya pakai buku. ', name: '', lang: 'id' })
    let [vote] = await votes()
    assert.deepEqual([vote.pick, vote.reasons, vote.text, vote.name], ['ragu', ['Tidak butuh', 'Harganya'], 'Saya pakai buku.', null])
    await post({ id, pick: 'mau', lang: 'id' }) // other choice: its reasons no longer apply, the opinion stays
    ;[vote] = await votes()
    assert.deepEqual([(await votes()).length, vote.pick, vote.reasons, vote.text], [1, 'mau', [], 'Saya pakai buku.'])
    await post({ remove: id })
    assert.equal((await votes()).length, 0)
  })
  it('menolak isi yang tidak dikirim halaman ini', async () => {
    for (let body of [null, {}, { pick: 'constructor' }, { pick: 'mau', text: 'a'.repeat(281) }, { pick: 'mau', name: 'a'.repeat(61) }, { pick: 'mau', text: 'a'.repeat(9000) }]) assert.equal((await post(body)).status, 400)
    assert.notEqual((await post({ pick: 'mau' }, { 'Sec-Fetch-Site': 'cross-site', Origin: 'https://jahat.example' })).status, 200)
  })
  it('kiriman bersamaan tidak saling menimpa, dan jumlahnya baru tampil setelah 20', async () => {
    await Promise.all(Array.from({ length: 19 }, () => post({ pick: 'mau' })))
    assert.equal((await votes()).length, 19)
    assert.doesNotMatch(await html('/'), /orang sudah memberi suara/)
    await post({ pick: 'menarik' })
    assert.match(await html('/'), /20 orang sudah memberi suara/)
  })
  it('menahan pengirim yang terlalu sering', async () => {
    let codes = []
    for (let i = 0; i < 31; i++) codes.push((await post({}, {}, 'spam')).status)
    assert.deepEqual([codes[29], codes[30]], [400, 429])
  })
  it('berkas rusak tidak ditimpa, dan halaman tetap terbuka', async () => {
    await writeFile(file('suara.json'), '{rusak')
    assert.equal((await post({ pick: 'mau' })).status, 500)
    assert.equal(await readFile(file('suara.json'), 'utf8'), '{rusak')
    assert.equal((await get('/')).status, 200)
  })
})
