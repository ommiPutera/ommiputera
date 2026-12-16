import type { Handle } from 'remix/component'

import { conversion, type Health, type Status } from '../../data/products.ts'
import { slug } from '../../data/queue.ts'

const num = (v: number) => v.toLocaleString('id-ID')
const pct = (v: number) => `${v.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
const HEALTH: Record<Health, string> = { ok: 'sehat', down: 'mati', unset: 'belum disambungkan' }

function Card(handle: Handle<{ status: Status }>) {
  return () => {
    let { name, health, stats, problem } = handle.props.status
    let c = stats ? conversion(stats) : null
    return (
      <section class="box card" id={slug(name)}>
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

export function ProductsPage(handle: Handle<{ statuses: Status[] }>) {
  return () => (
    <>
      <h1>Produk</h1>
      {handle.props.statuses.map((status) => <Card key={status.name} status={status} />)}
      <p class="foot">Diambil langsung dari tiap produk saat halaman dibuka. Hanya jumlah, tanpa nama atau nominal.</p>
    </>
  )
}
