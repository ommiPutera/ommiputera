import { mkdtemp, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import type { AddressInfo } from 'node:net'

import * as assert from 'remix/assert'
import { after, before, describe, it } from 'remix/test'

import { router } from '../router.ts'
import { AUD, claims, EMAIL, jwk, jwt } from '../test/jwt.ts'

const TOKEN = 'token-produk-yang-panjangnya-lebih-dari-32-karakter'
const BUNYIBOS = { version: '0.27.4', signups: 12, new7: 3, paying: 2, cohort: 8, cohortPaid: 1 }
const YANGBIASA = { version: '0.2.23', signups: 10, new7: 4, paying: 1, cohort: 0, cohortPaid: 0, plans: { Coba: 6, Aktif: 1, 'Menunggu bayar': 1, Habis: 2 }, closed: 0, email: { sent: 40, failed7: 0 } }

// One local server stands in for Cloudflare Access (/cdn-cgi/access/certs) and the three products.
let server: Server
let team = ''
const open = (path: string, token?: string) =>
  router.fetch(new Request(`http://localhost${path}`, { headers: token ? { 'Cf-Access-Jwt-Assertion': token } : {} }))

describe('core', () => {
  before(async () => {
    server = createServer((req, res) => {
      let send = (status: number, body: unknown) => {
        res.writeHead(status, { 'Content-Type': typeof body === 'string' ? 'text/plain' : 'application/json' })
        res.end(typeof body === 'string' ? body : JSON.stringify(body))
      }
      let authed = req.headers.authorization === `Bearer ${TOKEN}`
      if (req.url === '/cdn-cgi/access/certs') return send(200, { keys: [jwk] })
      if (req.url === '/bb/health' || req.url === '/yb/health') return send(200, 'ok')
      if (req.url === '/bb/internal/stats') return authed ? send(200, BUNYIBOS) : send(404, 'Not Found')
      if (req.url === '/yb/internal/stats') return authed ? send(200, YANGBIASA) : send(404, 'Not Found')
      send(503, 'database tidak terjangkau') // ommiputera.com is down in this test
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    team = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    Object.assign(process.env, {
      CF_ACCESS_TEAM: team, CF_ACCESS_AUD: AUD, CORE_EMAIL: EMAIL,
      BUNYIBOS_URL: `${team}/bb`, BUNYIBOS_TOKEN: TOKEN, YANGBIASA_URL: `${team}/yb`, YANGBIASA_TOKEN: TOKEN, OMMIPUTERA_URL: `${team}/om`,
    })
  })
  after(async () => {
    server.close()
    if (process.env.CORE_DATA_DIR) await rm(process.env.CORE_DATA_DIR, { recursive: true, force: true })
  })

  it('/health menjawab tanpa Cloudflare Access', async () => {
    let res = await open('/health')
    assert.equal(res.status, 200)
    assert.equal(await res.text(), 'ok')
  })

  it('tanpa JWT, atau JWT untuk email lain, semua halaman dijawab 404', async () => {
    assert.equal((await open('/')).status, 404)
    assert.equal((await open('/core.css')).status, 404)
    assert.equal((await open('/', jwt(claims(team, { email: 'orang@lain.id' })))).status, 404)
  })

  it('Cloudflare Access belum diisi: JWT sah pun tidak masuk', async () => {
    let aud = process.env.CF_ACCESS_AUD
    delete process.env.CF_ACCESS_AUD
    try {
      assert.equal((await open('/', jwt(claims(team)))).status, 404)
    } finally {
      process.env.CF_ACCESS_AUD = aud
    }
  })

  it('Dashboard: kesimpulan dulu, lalu antrean; produk mati ditulis merah', async () => {
    let res = await open('/', jwt(claims(team)))
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('Cache-Control'), 'no-store')
    assert.match(res.headers.get('Content-Security-Policy') ?? '', /default-src 'none'/)
    let html = await res.text()
    // only the failing part is red
    assert.match(html, /<p><span class="bad">ommiputera.com mati.<\/span> 3\u00a0pembayar dari 22\u00a0pendaftar. \d+\u00a0hal menunggu Anda.<\/p>/)
    assert.match(html, /<b title="ommiputera.com mati" class="bad">/)
    assert.match(html, /1 kedai minta cara bayar/)
    assert.match(html, /<a href="\/" aria-current="page">/)
    assert.doesNotMatch(html, /<script|<form/)
  })

  it('Produk: angka tiap produk, konversi, dan paket YangBiasa', async () => {
    let html = await (await open('/produk', jwt(claims(team)))).text()
    assert.match(html, /<a href="\/produk" aria-current="page">/)
    assert.match(html, /id="bunyibos"/)
    assert.match(html, /v0.27.4/)
    assert.match(html, /12,5%/) // BunyiBos: 1 of 8 signups older than 30 days paid
    assert.match(html, /belum ada pendaftar 30 hari/) // YangBiasa cohort is still empty
    assert.match(html, /<b>1<\/b><span>Menunggu bayar<\/span>/)
  })

  it('Server: hanya baca, tanpa tombol', async () => {
    let res = await open('/server', jwt(claims(team)))
    assert.equal(res.status, 200)
    let html = await res.text()
    assert.match(html, /Server Jakarta/)
    assert.match(html, /Isi CORE_UNITS di .env./)
    assert.doesNotMatch(html, /<form|<button/)
  })

  it('token produk ditolak atau alamat kosong: angka tidak terbaca, produk lain tetap jalan', async () => {
    let { YANGBIASA_TOKEN, OMMIPUTERA_URL } = process.env
    process.env.YANGBIASA_TOKEN = 'token-salah-yang-panjangnya-lebih-dari-32-karakter'
    delete process.env.OMMIPUTERA_URL
    try {
      let html = await (await open('/', jwt(claims(team)))).text()
      assert.match(html, /<p><span>2 produk sehat, 1 belum disambungkan.<\/span> 2\u00a0pembayar dari 12\u00a0pendaftar./)
      assert.match(html, /Angka YangBiasa tidak terbaca/)
      html = await (await open('/produk', jwt(claims(team)))).text()
      assert.match(html, /Angka tidak terbaca: token ditolak/)
      assert.match(html, /Alamatnya belum diisi/)
    } finally {
      Object.assign(process.env, { YANGBIASA_TOKEN, OMMIPUTERA_URL })
    }
  })

  it('Kredit email: top up dicatat, sisa = top up dikurangi email sejak dicatat, salah isi dijawab 400', async () => {
    let post = (body: string, headers: Record<string, string> = {}) =>
      router.fetch(new Request('http://localhost/produk/kredit-email', {
        method: 'POST',
        body: new URLSearchParams({ emails: body }),
        headers: { 'Cf-Access-Jwt-Assertion': jwt(claims(team)), 'Sec-Fetch-Site': 'same-origin', ...headers },
      }))
    process.env.CORE_DATA_DIR = await mkdtemp(`${tmpdir()}/core-tes-`)

    let bad = await post('-5')
    assert.equal(bad.status, 400)
    assert.match(await bad.text(), /aria-invalid="true"/)
    assert.equal((await post('1000', { 'Sec-Fetch-Site': 'cross-site' })).status, 403) // posted from another site

    let ok = await post('1.000')
    assert.equal(ok.status, 303)
    assert.equal(ok.headers.get('Location'), '/produk#kredit-email')

    YANGBIASA.email.sent = 900 // 860 sent since the top-up: 140 left, below the 200 warning line
    try {
      let html = await (await open('/produk', jwt(claims(team)))).text()
      assert.match(html, /<dd class="bad">140<small>/)
      html = await (await open('/', jwt(claims(team)))).text()
      assert.match(html, /Kredit email tinggal 140/)
    } finally {
      YANGBIASA.email.sent = 40
    }
  })
})
