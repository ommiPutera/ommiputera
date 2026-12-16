import type { Handle } from 'remix/component'

import type { Build } from '../../data/build.ts'
import { domain } from '../../data/products.ts'
import { Tile } from '../../ui/tile.tsx'

import { conversion, type Health, type Status } from '../../data/products.ts'
import { LOW, MAX_TOPUP, type Credit } from '../../data/email-credit.ts'
import { slug } from '../../data/queue.ts'
import { routes } from '../../routes.ts'

const num = (v: number) => v.toLocaleString('id-ID')
const pct = (v: number) => `${v.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
const HEALTH: Record<Health, string> = { ok: 'sehat', down: 'mati', unset: 'belum disambungkan' }
const BADGE: Record<Health, string> = { ok: 'Live', down: 'Mati', unset: 'Belum diatur' }

// One row of the Apps table: what the product reports, plus where it runs (url, unit, repo) and since when.
export type AppRow = { name: string; domain: string; unit: string; health: Health; version?: string; url: string; repo: string; since: Date | null; status?: Status; build?: Build | null }
export const BADGE_LABEL = BADGE

// "3 hari 4 jam", "5 jam 12 mnt", "23 mnt"; null = the unit is stopped or unreadable (a laptop).
export function uptime(since: Date | null, now: Date) {
  if (!since) return '—'
  let m = Math.max(0, Math.floor((now.getTime() - since.getTime()) / 60_000))
  let d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60)
  return d ? `${d} hari ${h} jam` : h ? `${h} jam ${m % 60} mnt` : `${m % 60} mnt`
}

// Down rows first, then in the order core lists them.
export const sortRows = (rows: AppRow[]) => [...rows].sort((a, b) => Number(b.health === 'down') - Number(a.health === 'down'))

function AppsTable(handle: Handle<{ rows: AppRow[]; now: Date }>) {
  return () => {
    let { rows, now } = handle.props
    let live = rows.filter((r) => r.health === 'ok').length
    let down = rows.filter((r) => r.health === 'down')
    return (
      <>
        <header class="page-head">
          <h1>Apps</h1>
          <p class="summary">
            Saat ini: <b>{rows.length}</b> app, <b>{live}</b> live
            {down.length > 0 && <>, <span class="bad"><b>{down.length}</b> mati ({down.map((r) => r.domain).join(', ')})</span></>}.
          </p>
        </header>
        <section class="table-card">
          <div class="table-head">
            <h2>Apps <span>{rows.length}</span></h2>
            <a class="btn-2 sm" href={`${routes.products.href()}?fresh=1`}>Muat ulang</a>
          </div>
          <table class="apps">
            <thead>
              <tr><th>App</th><th>Status</th><th>Versi</th><th class="num">Uptime</th><th>Source</th></tr>
            </thead>
            <tbody>
              {sortRows(rows).map((r) => (
                <tr key={r.name}>
                  <td>
                    <a class="row-link" href={routes.app.href({ app: slug(r.name) })}>{r.domain}</a>
                    {new URL(r.url).host !== r.domain && <small class="mono">{new URL(r.url).host}</small>}
                  </td>
                  <td><span class={`badge ${r.health}`}>{BADGE[r.health]}</span></td>
                  <td>{r.version ? <span class="ver-badge">v{r.version}</span> : <span class="muted">—</span>}</td>
                  <td class="num mono">{uptime(r.since, now)}</td>
                  <td class="mono muted">{r.repo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </>
    )
  }
}

export function Card(handle: Handle<{ status: Status; bare?: boolean }>) {
  return () => {
    let { name, health, stats, problem } = handle.props.status
    let c = stats ? conversion(stats) : null
    return (
      <section class={handle.props.bare ? 'card' : 'box card'} id={slug(name)}>
        {!handle.props.bare && <div class="head">
          <h2>{domain(name)}</h2>
          {stats && <span class="ver">v{stats.version}</span>}
          <span class={`dot ${health}`}>{HEALTH[health]}</span>
        </div>}
        {stats && (
          <div class="tiles">
            <Tile label="Pendaftar" value={num(stats.signups)} note={`total · +${num(stats.new7)} dalam 7×24 jam`} />
            <Tile label="Pembayar" value={num(stats.paying)} note="yang aktif sekarang" />
            <Tile label="Konversi" value={c === null ? '—' : pct(c)} note={c === null ? 'belum ada pendaftar 30 hari' : 'pendaftar ≥30 hari, cek 30 Jun ≥5%'} />
            {stats.site ? <Tile label="Dari ommiputera.com" value={num(stats.site.signups)} note={`pendaftar lewat tautan di situs · ${num(stats.site.paid)} pernah bayar`} /> : null}
            {stats.closed ? <Tile label="Tutup akun" value={num(stats.closed)} /> : null}
          </div>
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

export function ProductsPage(handle: Handle<{ statuses: Status[]; rows: AppRow[]; now: Date; credit: Credit; canRecord: boolean; error?: string; value?: string }>) {
  return () => (
    <>
      <AppsTable rows={handle.props.rows} now={handle.props.now} />
      <h2 class="section-title">Angka</h2>
      {handle.props.statuses.map((status) => <Card key={status.name} status={status} />)}
      <EmailCredit credit={handle.props.credit} canRecord={handle.props.canRecord} error={handle.props.error} value={handle.props.value} />
      <p class="foot">Diambil langsung dari tiap produk saat halaman dibuka. Hanya jumlah, tanpa nama atau nominal.</p>
    </>
  )
}
