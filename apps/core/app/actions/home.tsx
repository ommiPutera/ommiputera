import type { Handle } from 'remix/component'

import { conversion, type Health, type Status } from '../data/products.ts'
import { staticUrl } from '../static-url.ts'

const num = (v: number) => v.toLocaleString('id-ID')
const pct = (v: number) => `${v.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
const when = (d: Date) =>
  `${d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} WIB`
const HEALTH: Record<Health, string> = { ok: 'sehat', down: 'mati', unset: 'belum disambungkan' }

// Conclusion first: health of every product, then the money question.
export function lead(statuses: Status[]) {
  let down = statuses.filter((s) => s.health === 'down').map((s) => s.name)
  let ok = statuses.filter((s) => s.health === 'ok').length
  let unset = statuses.length - ok - down.length
  let health = down.length ? `${down.join(' dan ')} mati.` : unset ? `${ok} produk sehat, ${unset} belum disambungkan.` : 'Semua sehat.'
  let stats = statuses.flatMap((s) => (s.stats ? [s.stats] : []))
  let sum = (k: 'paying' | 'signups') => num(stats.reduce((a, s) => a + s[k], 0))
  //   keeps each number on the same line as its noun.
  return { health, bad: down.length > 0, money: stats.length ? `${sum('paying')} pembayar dari ${sum('signups')} pendaftar.` : '' }
}

function Card(handle: Handle<{ status: Status }>) {
  return () => {
    let { name, health, stats, problem } = handle.props.status
    let c = stats ? conversion(stats) : null
    return (
      <section class="card">
        <div class="head">
          <h2>{name}</h2>
          {stats && <span class="ver">v{stats.version}</span>}
          <span class={`dot ${health}`}>{HEALTH[health]}</span>
        </div>
        {stats && (
          <dl>
            <div><dt>Pendaftar</dt><dd>{num(stats.signups)}<small>total · +{num(stats.new7)} dalam 7×24 jam terakhir</small></dd></div>
            <div><dt>Pembayar</dt><dd>{num(stats.paying)}<small>yang aktif sekarang</small></dd></div>
            <div><dt>Konversi</dt><dd>{c === null ? '—' : pct(c)}<small>{c === null ? 'belum ada pendaftar 30 hari' : 'pendaftar ≥30 hari, cek 30 Jun ≥5%'}</small></dd></div>
            {stats.closed ? <div><dt>Tutup akun</dt><dd>{num(stats.closed)}</dd></div> : null}
          </dl>
        )}
        {stats?.plans && (
          <div class="plans">
            {Object.entries(stats.plans).map(([label, n]) => (
              <div key={label}><b>{num(n)}</b><span>{label}</span></div>
            ))}
          </div>
        )}
        {problem && <p class="note">Angka tidak terbaca: {problem}.</p>}
        {health === 'unset' && <p class="note">Alamatnya belum diisi di .env.</p>}
      </section>
    )
  }
}

export function HomePage(handle: Handle<{ statuses: Status[]; now: Date; local: boolean }>) {
  return () => {
    let { statuses, now, local } = handle.props
    let summary = lead(statuses)
    return (
      <html lang="id">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <meta name="robots" content="noindex, nofollow" />
          <title>core</title>
          <link rel="stylesheet" href={staticUrl('/fonts/fonts.css')} />
          <link rel="stylesheet" href={staticUrl('/core.css')} />
        </head>
        <body>
          <main>
            <header>
              <b>core</b>
              <time dateTime={now.toISOString()}>{when(now)}</time>
            </header>
            {local && <p class="local">Mode lokal: tanpa Cloudflare Access.</p>}
            <p class="lead">
              <span class={summary.bad ? 'bad' : undefined}>{summary.health}</span> {summary.money}
            </p>
            {statuses.map((status) => <Card key={status.name} status={status} />)}
            <footer>Diambil langsung dari tiap produk saat halaman dibuka. Hanya jumlah, tanpa nama atau nominal.</footer>
          </main>
        </body>
      </html>
    )
  }
}
