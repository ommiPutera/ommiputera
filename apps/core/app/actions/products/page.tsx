import type { Handle } from 'remix/component'

import { conversion, type Health, type Status } from '../../data/products.ts'
import { LOW, MAX_TOPUP, type Credit } from '../../data/email-credit.ts'
import { slug } from '../../data/queue.ts'
import { routes } from '../../routes.ts'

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
            {stats.site ? <div><dt>Dari ommiputera.com</dt><dd>{num(stats.site.signups)}<small>pendaftar lewat tautan di situs · {num(stats.site.paid)} pernah bayar</small></dd></div> : null}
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

// SumoPod sells email credit with no balance API: top-ups are recorded here by hand, YangBiasa counts what it sends.
function EmailCredit(handle: Handle<{ credit: Credit; canRecord: boolean; error?: string; value?: string }>) {
  return () => {
    let { credit, canRecord, error, value } = handle.props
    let left = credit.remaining
    return (
      <section class="box card" id="email-credit">
        <div class="head">
          <h2>Kredit email SumoPod</h2>
          <span class="ver">dipakai YangBiasa</span>
        </div>
        <dl>
          <div>
            <dt>Sisa</dt>
            <dd class={left !== null && left < LOW ? 'bad' : undefined}>
              {left === null ? '—' : num(Math.max(0, left))}
              <small>{left === null ? (credit.topups.length ? 'angka YangBiasa tidak terbaca' : 'catat top up pertama di bawah') : `email · diingatkan di bawah ${num(LOW)}`}</small>
            </dd>
          </div>
          <div>
            <dt>Gagal kirim</dt>
            <dd class={credit.failed7 ? 'bad' : undefined}>{credit.failed7 === null ? '—' : num(credit.failed7)}<small>7 hari terakhir</small></dd>
          </div>
          {credit.topups.length > 0 && (
            <div>
              <dt>Top up terakhir</dt>
              <dd>{num(credit.topups.at(-1)!.emails)}<small>{new Date(credit.topups.at(-1)!.at).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' })}</small></dd>
            </div>
          )}
        </dl>
        {canRecord ? (
          <form method="post" action={`${routes.emailTopup.href()}#email-credit`} class="topup">
            <label for="emails">Catat top up (jumlah email)</label>
            <div>
              <input id="emails" name="emails" type="number" inputMode="numeric" min="1" max={String(MAX_TOPUP)} step="1" required value={value}
                aria-invalid={error ? 'true' : undefined} aria-describedby={error ? 'emails-error' : undefined} />
              <button type="submit" class="btn">Simpan</button>
            </div>
            {error && <p id="emails-error" class="error">{error}</p>}
          </form>
        ) : (
          <p class="note">Isi CORE_DATA_DIR di .env untuk mencatat top up.</p>
        )}
      </section>
    )
  }
}

export function ProductsPage(handle: Handle<{ statuses: Status[]; credit: Credit; canRecord: boolean; error?: string; value?: string }>) {
  return () => (
    <>
      <h1>Produk</h1>
      {handle.props.statuses.map((status) => <Card key={status.name} status={status} />)}
      <EmailCredit credit={handle.props.credit} canRecord={handle.props.canRecord} error={handle.props.error} value={handle.props.value} />
      <p class="foot">Diambil langsung dari tiap produk saat halaman dibuka. Hanya jumlah, tanpa nama atau nominal.</p>
    </>
  )
}
