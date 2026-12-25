import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import type { AddressInfo } from 'node:net'

import * as assert from 'remix/assert'
import { after, before, describe, it } from 'remix/test'

import { router } from '../router.ts'
import { resetOtp, useSender } from '../data/otp.ts'
import { forget } from '../data/snapshot.ts'
import { authenticator } from '../test/authenticator.ts'
import { AUD, claims, EMAIL, jwk, jwt } from '../test/jwt.ts'

const TOKEN = 'token-produk-yang-panjangnya-lebih-dari-32-karakter'
const BUNYIBOS = { version: '0.27.4', signups: 12, new7: 3, paying: 2, cohort: 8, cohortPaid: 1 }
const YANGBIASA = { version: '0.2.23', signups: 10, new7: 4, paying: 1, cohort: 0, cohortPaid: 0, plans: { Coba: 6, Aktif: 1, 'Menunggu bayar': 1, Habis: 2 }, closed: 0, email: { sent: 40, failed7: 0 } }

// One local server stands in for Cloudflare Access (/cdn-cgi/access/certs) and the three products.
let server: Server
let team = ''
// Each request reads afresh: the tests change env and files between requests, faster than the 60 s snapshot.
const open = (path: string, token?: string) =>
  forget() ?? router.fetch(new Request(`http://localhost${path}`, { headers: token ? { 'Cf-Access-Jwt-Assertion': token } : {} }))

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

  it('/api/quota menjawab tanpa masuk, hanya angka kuota', async () => {
    let res = await open('/api/quota')
    assert.equal(res.status, 200)
    let body = await res.json()
    assert.deepEqual(Object.keys(body), ['bunyibos', 'yangbiasa'])
    assert.equal(typeof body.bunyibos.max, 'number')
  })

  it('tanpa JWT, atau JWT untuk email lain: halaman dialihkan ke /login, kiriman form 404', async () => {
    for (let res of [await open('/'), await open('/server'), await open('/', jwt(claims(team, { email: 'orang@lain.id' })))]) {
      assert.equal(res.status, 303)
      assert.equal(res.headers.get('Location'), '/login')
    }
    assert.equal((await router.fetch(new Request('http://localhost/passkey', { method: 'POST' }))).status, 404)
    let login = await open('/login')
    assert.equal(login.status, 200)
    assert.doesNotMatch(await login.text(), /pendaftar|pembayar|\d+%/) // no numbers before login
    assert.equal((await open('/core.css')).status, 200)
    assert.equal((await open('/passkey.js')).status, 200)
    assert.equal((await open('/logos/bunyibos-logo.webp')).status, 200)
  })

  it('Cloudflare Access belum diisi: JWT sah pun tidak masuk', async () => {
    let aud = process.env.CF_ACCESS_AUD
    delete process.env.CF_ACCESS_AUD
    try {
      assert.equal((await open('/', jwt(claims(team)))).status, 303)
    } finally {
      process.env.CF_ACCESS_AUD = aud
    }
  })

  it('Dashboard: kesimpulan dulu, lalu antrean; produk mati ditulis merah', async () => {
    let res = await open('/', jwt(claims(team)))
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('Cache-Control'), 'no-store')
    assert.match(res.headers.get('Content-Security-Policy') ?? '', /default-src 'none'/)
    assert.match(res.headers.get('Content-Security-Policy') ?? '', /connect-src 'self'/)
    let html = await res.text()
    // only the failing part is red
    assert.match(html, /<h1>Dashboard<\/h1>.*?<p class="summary">Saat ini: <span class="bad">ommiputera.com mati<\/span>, <b>3<\/b>\spembayar dari <b>22<\/b>\spendaftar, <b>\d+<\/b>\shal menunggu Anda.<\/p>/)
    assert.match(html, /<b title="ommiputera.com mati" class="bad">/)
    assert.match(html, /1 kedai minta cara bayar/)
    assert.match(html, /<a href="\/" aria-current="page">/)
    assert.doesNotMatch(html.replace(/<script src="\/presence\.js[^>]*><\/script>/, ""), /<script|<form method="post" action="(?!\/(logout|settings)")/) // only the online heartbeat
  })

  it('Detail app: breadcrumb ke Apps, nama, status; app tak dikenal 404', async () => {
    let html = await (await open('/products/yangbiasa', jwt(claims(team)))).text()
    assert.match(html, /<a href="\/products">Apps<\/a>/)
    assert.match(html, /<h1>yangbiasa\.id/)
    assert.equal((await open('/products/tidak-ada', jwt(claims(team)))).status, 404)
  })

  it('Produk: angka tiap produk, konversi, dan paket YangBiasa', async () => {
    let html = await (await open('/products', jwt(claims(team)))).text()
    assert.match(html, /<a href="\/products" aria-current="page">/)
    assert.match(html, /id="bunyibos"/)
    assert.match(html, /v0.27.4/)
    assert.match(html, /12,5%/) // BunyiBos: 1 of 8 signups older than 30 days paid
    assert.match(html, /belum ada pendaftar 30 hari/) // YangBiasa cohort is still empty
    assert.match(html, /<b>1<\/b><span>Menunggu bayar<\/span>/)
  })

  it('Pesan: kotak masuk dari situs, terbaru di atas, bisa ditandai selesai', async () => {
    let dir = await mkdtemp(`${tmpdir()}/core-pesan-`)
    let dataDir = process.env.CORE_DATA_DIR
    process.env.CORE_INBOX_FILE = `${dir}/inbox.jsonl`
    process.env.CORE_DATA_DIR = dir
    let at = new Date().toISOString()
    await writeFile(process.env.CORE_INBOX_FILE, [
      JSON.stringify({ at, story: 'Ide lama <b>bukan html</b>', contact: null }), // early format: no id, no kind
      JSON.stringify({ id: 'p-1', at, kind: 'pesan', text: 'Halo, berapa harga BunyiBos?', name: 'Bu Rina', contact: '6281234567890' }),
      '{"at":"potong',
    ].join('\n'))
    try {
      let html = await (await open('/inbox', jwt(claims(team)))).text()
      assert.match(html, /2 dari situs/)
      assert.ok(html.indexOf('berapa harga') < html.indexOf('Ide lama'))
      assert.match(html, /&lt;b&gt;bukan html/)
      assert.match(html, /wa\.me\/6281234567890/)
      assert.match(html, /Bu Rina · \+6281234567890/)
      assert.match(await (await open('/', jwt(claims(team)))).text(), /1 pesan menunggu dibalas/)

      let done = await router.fetch(new Request('http://localhost/inbox/done', {
        method: 'POST', body: new URLSearchParams({ id: 'p-1' }),
        headers: { 'Cf-Access-Jwt-Assertion': jwt(claims(team)), 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'http://localhost', 'Sec-Fetch-Site': 'same-origin' },
      }))
      assert.equal(done.status, 303)
      html = await (await open('/inbox', jwt(claims(team)))).text()
      assert.match(html, /1 dari situs/)
      assert.match(html, /Selesai<span>1 terakhir/)
      assert.doesNotMatch(await (await open('/', jwt(claims(team)))).text(), /pesan menunggu dibalas/)

      // A message with a thread token: Ommi replies on the site, the visitor reads it with the token, without logging in.
      let T = 'AbCdEfGhIjKlMnOpQrStUv'
      await writeFile(process.env.CORE_INBOX_FILE, '\n' + JSON.stringify({ id: 'p-2', at, kind: 'pesan', text: 'Mau ajak kerja sama', name: 'Dina', contact: '6281111111111', thread: T }) + '\n', { flag: 'a' })
      assert.equal((await router.fetch(new Request(`http://localhost/api/thread/${T}`))).status, 200)
      let reply = await router.fetch(new Request('http://localhost/inbox/reply', {
        method: 'POST', body: new URLSearchParams({ thread: T, text: 'Boleh, kabari detailnya.' }),
        headers: { 'Cf-Access-Jwt-Assertion': jwt(claims(team)), 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'http://localhost', 'Sec-Fetch-Site': 'same-origin' },
      }))
      assert.equal(reply.status, 303)
      let { lines } = await (await router.fetch(new Request(`http://localhost/api/thread/${T}`))).json() as { lines: { from: string; text: string }[] }
      assert.deepEqual(lines.map((l) => [l.from, l.text]), [['tamu', 'Mau ajak kerja sama'], ['ommi', 'Boleh, kabari detailnya.']])
      assert.doesNotMatch(JSON.stringify(lines), /Dina|6281111111111/)
      assert.equal((await router.fetch(new Request('http://localhost/api/thread/zzzzzzzzzzzzzzzzzzzzzz'))).status, 404)
      // Ommi just opened /pesan, so the public status says online; nothing else is in it.
      assert.deepEqual(await (await router.fetch(new Request('http://localhost/api/online'))).json(), { online: true })
    } finally {
      delete process.env.CORE_INBOX_FILE
      process.env.CORE_DATA_DIR = dataDir
      await rm(dir, { recursive: true })
    }
  })

  it('Server: hanya baca, tanpa tombol', async () => {
    let res = await open('/server', jwt(claims(team)))
    assert.equal(res.status, 200)
    let html = await res.text()
    assert.match(html, /Server Jakarta/)
    assert.match(html, /Isi CORE_UNITS di .env./)
    assert.doesNotMatch(html, /<form method="post" action="(?!\/(logout|settings)")/) // only the account menu (Keluar, Pengaturan) posts
  })

  it('token produk ditolak atau alamat kosong: angka tidak terbaca, produk lain tetap jalan', async () => {
    let { YANGBIASA_TOKEN, OMMIPUTERA_URL } = process.env
    process.env.YANGBIASA_TOKEN = 'token-salah-yang-panjangnya-lebih-dari-32-karakter'
    delete process.env.OMMIPUTERA_URL
    try {
      let html = await (await open('/', jwt(claims(team)))).text()
      assert.match(html, /<span><b>2<\/b> produk sehat, <b>1<\/b> belum disambungkan<\/span>, <b>2<\/b>\spembayar dari <b>12<\/b>\spendaftar \(<b>1<\/b>\sdari <b>2<\/b>\sproduk terbaca\)/)
      assert.match(html, /Angka yangbiasa\.id tidak terbaca/)
      html = await (await open('/products', jwt(claims(team)))).text()
      assert.match(html, /Angka tidak terbaca: token ditolak/)
      assert.match(html, /Alamatnya belum diisi/)
    } finally {
      Object.assign(process.env, { YANGBIASA_TOKEN, OMMIPUTERA_URL })
    }
  })

  it('Kredit email: top up dicatat, sisa = top up dikurangi email sejak dicatat, salah isi dijawab 400', async () => {
    let post = (body: string, headers: Record<string, string> = {}) =>
      router.fetch(new Request('http://localhost/products/email-credit', {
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
    assert.equal(ok.headers.get('Location'), '/products#email-credit')

    YANGBIASA.email.sent = 900 // 860 sent since the top-up: 140 left, below the 200 warning line
    try {
      let html = await (await open('/products', jwt(claims(team)))).text()
      assert.match(html, /<dd class="bad">140<small>/)
      html = await (await open('/', jwt(claims(team)))).text()
      assert.match(html, /Kredit email tinggal 140/)
    } finally {
      YANGBIASA.email.sent = 40
    }
  })

  it('modal: dicatat, dijumlah, dan bisa dibatalkan; tanpa masuk tidak terlihat', async () => {
    let before = process.env.CORE_DATA_DIR
    let dir = (process.env.CORE_DATA_DIR = await mkdtemp(`${tmpdir()}/core-tes-`))
    let token = jwt(claims(team))
    let post = (path: string, fields: Record<string, string>, headers: Record<string, string> = { 'Cf-Access-Jwt-Assertion': token }) =>
      router.fetch(new Request(`http://localhost${path}`, { method: 'POST', body: new URLSearchParams(fields), headers: { 'Sec-Fetch-Site': 'same-origin', ...headers } }))
    let html = async () => (await open('/capital', token)).text()
    try {
      assert.equal((await open('/capital')).status, 303) // to /login
      assert.equal((await post('/capital', { on: '2026-12-01', what: 'Curian', amount: '1' }, {})).status, 404)
      assert.match(await html(), /Belum ada pengeluaran/)

      let bad = await post('/capital', { on: '2026-12-01', what: '<b>Domain</b>', amount: '12,5' })
      assert.equal(bad.status, 400)
      assert.match(await bad.text(), /role="alert"[^>]*>Isi jumlah dalam rupiah bulat/)

      assert.equal((await post('/capital', { on: '2026-12-01', what: '<b>Domain</b>', amount: '12.345' })).status, 303)
      await post('/capital', { on: '2026-12-02', what: 'Server', amount: '1000' })
      let page = await html()
      assert.match(page, /Rp13\.345/)
      assert.doesNotMatch(page, /<b>Domain<\/b>/) // escaped

      let id = /name="id" value="([\w-]+)"/.exec(page)![1] // newest first: Server
      await post('/capital/cancel', { id })
      assert.match(await html(), /Sudah keluar <b>Rp12\.345<\/b> dari <b>1<\/b>/)
    } finally {
      process.env.CORE_DATA_DIR = before
      if (before === undefined) delete process.env.CORE_DATA_DIR
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('passkey: ditambah lewat Access, lalu masuk dengan passkey tanpa Access', async () => {
    process.env.CORE_DATA_DIR ??= await mkdtemp(`${tmpdir()}/core-tes-`)
    let hp = authenticator()
    let origin = 'http://localhost'
    let challenge = async (path: string, token?: string) => /data-challenge="([\w-]+)"/.exec(await (await open(path, token)).text())![1]
    let post = (path: string, fields: Record<string, string | number>, headers: Record<string, string> = {}) =>
      router.fetch(new Request(`http://localhost${path}`, {
        method: 'POST',
        body: new URLSearchParams(Object.entries(fields).map(([k, v]) => [k, String(v)])),
        headers: { 'Sec-Fetch-Site': 'same-origin', ...headers },
      }))
    let access = { 'Cf-Access-Jwt-Assertion': jwt(claims(team)) }

    assert.match(await (await open('/login')).text(), /tambahkan passkey di menu Passkey/)
    let added = await post('/passkeys', hp.create(await challenge('/passkeys', access['Cf-Access-Jwt-Assertion']), origin), access)
    assert.equal(added.status, 303)
    assert.match(await (await open('/passkeys', access['Cf-Access-Jwt-Assertion'])).text(), /Passkey 1/)

    let wrong = await post('/login', authenticator().get(await challenge('/login'), origin))
    assert.equal(wrong.status, 400)
    assert.match(await wrong.text(), /Passkey tidak cocok/)

    let ok = await post('/login', hp.get(await challenge('/login'), origin))
    assert.equal(ok.status, 303)
    let cookie = ok.headers.get('Set-Cookie') ?? ''
    assert.match(cookie, /^core_sesi=\d+\.[\w-]+; Path=\/; HttpOnly; SameSite=Strict; Max-Age=43200$/)
    let home = await router.fetch(new Request('http://localhost/', { headers: { Cookie: cookie.split(';')[0] } }))
    assert.equal(home.status, 200)
    assert.match(await home.text(), /pendaftar/)

    let out = await post('/logout', {}, { Cookie: cookie.split(';')[0] })
    assert.equal(out.status, 303)
    assert.equal(out.headers.get('Location'), '/login')
    assert.match(out.headers.get('Set-Cookie') ?? '', /^core_sesi=; .*Max-Age=0$/)
    assert.equal((await post('/logout', {})).status, 404) // not logged in
  })

  it('kode email: dikirim ke CORE_EMAIL, lalu masuk tanpa passkey', async () => {
    let mails: string[] = []
    useSender(async (_to, subject) => void mails.push(subject))
    resetOtp()
    let post = (path: string, fields: Record<string, string>) =>
      router.fetch(new Request(`http://localhost${path}`, { method: 'POST', body: new URLSearchParams(fields), headers: { 'Sec-Fetch-Site': 'same-origin' } }))
    let page = await (await open('/login')).text()
    assert.match(page, /Kirim kode masuk ke email/)
    assert.doesNotMatch(page, /contoh\.id|p\*\*\*/) // the address is never shown
    let sent = await post('/login/code', { email: 'penyerang@lain.id' }) // an address in the form is ignored
    assert.equal(sent.status, 303)
    assert.equal(mails.length, 1)
    assert.match(await (await open('/login')).text(), /name="kode"/)
    let wrong = await post('/login/verify', { kode: '00000000' })
    assert.equal(wrong.status, 400)
    assert.match(await wrong.text(), /Kode salah/)
    let ok = await post('/login/verify', { kode: /(\d{8})$/.exec(mails[0])![1] })
    assert.equal(ok.status, 303)
    assert.match(ok.headers.get('Set-Cookie') ?? '', /^core_sesi=\d+\./)
  })
})
