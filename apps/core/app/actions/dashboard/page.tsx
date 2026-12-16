import type { Handle } from 'remix/component'

import { domain, type Status } from '../../data/products.ts'
import { slug, type Item } from '../../data/queue.ts'
import type { ServerInfo } from '../../data/server.ts'
import { routes } from '../../routes.ts'
import { gb } from '../../ui/document.tsx'
import { PERIODS, trend, type Period } from '../../data/trend.ts'
import { Bars, Legend } from '../../ui/chart.tsx'
import { QueueRow } from '../../ui/queue-row.tsx'
import { Tile } from '../../ui/tile.tsx'

const num = (v: number) => v.toLocaleString('id-ID')

// Conclusion first: health of every product, then the money question, then how much waits for Ommi.
export function lead(statuses: Status[], waiting: number) {
  let down = statuses.filter((s) => s.health === 'down').map((s) => domain(s.name))
  let ok = statuses.filter((s) => s.health === 'ok').length
  let unset = statuses.length - ok - down.length
  let health = down.length ? `${down.join(' dan ')} mati` : unset ? `${ok} produk sehat, ${unset} belum disambungkan` : 'semua sehat'
  let stats = statuses.flatMap((s) => (s.stats ? [s.stats] : []))
  let sum = (k: 'paying' | 'signups') => num(stats.reduce((a, s) => a + s[k], 0))
  // \u00a0 keeps each number on the same line as its noun.
  // Products that report numbers at all (ommiputera.com does not); say how many were read so a partial total is not taken as the whole.
  let counted = statuses.filter((s) => s.stats || s.problem).length
  let scope = stats.length < counted ? ` (${stats.length}\u00a0dari ${counted}\u00a0produk terbaca)` : ''
  let money = stats.length ? `${sum('paying')}\u00a0pembayar dari ${sum('signups')}\u00a0pendaftar${scope}` : counted ? 'angka produk tidak terbaca' : ''
  let rest = waiting ? `${waiting}\u00a0hal menunggu Anda` : 'tidak ada yang menunggu'
  return { health, bad: down.length > 0, money, rest }
}

export function serverLine(s: ServerInfo) {
  let up = s.units.filter((u) => u.state === 'active').length
  let units = s.units.length ? `${up} dari ${s.units.length} layanan jalan` : 'daftar layanan belum diisi'
  let missing = s.backups.filter((b) => !b.at).length
  let backup = !s.backups.length ? 'cadangan belum diatur' : missing ? `${missing} cadangan belum jalan` : 'cadangan jalan'
  return `${units} · disk ${gb(s.diskUsed)}/${gb(s.diskTotal)} GB · ${backup}`
}

// Numbers in bold, as in Core-MIA's summary sentences.
const bold = (text: string) => text.split(/(\d[\d.,]*)/).map((part, i) => (i % 2 ? <b>{part}</b> : part))

const serverOk = (s: ServerInfo) => s.units.every((u) => u.state === 'active') && s.backups.every((b) => b.at)

export function DashboardPage(handle: Handle<{ statuses: Status[]; items: Item[]; server: ServerInfo; period: Period }>) {
  return () => {
    let { statuses, items, server, period } = handle.props
    let summary = lead(statuses, items.length)
    let t = trend(statuses, period)
    let names = t.lines.map((l) => domain(l.name))
    let here = (p: Period) => `${routes.home.href()}?p=${p}`
    return (
      <>
        <header class="page-head">
          <div class="title-line">
            <h1>Dashboard</h1>
            <div class="head-actions">
              <nav class="segmented" aria-label="Periode">
                {(Object.keys(PERIODS) as Period[]).map((p) => (
                  <a href={here(p)} aria-current={p === period ? 'page' : undefined}>{PERIODS[p].label}</a>
                ))}
              </nav>
              <a class="btn-2 sm" href={`${here(period)}&fresh=1`}>Muat ulang</a>
            </div>
          </div>
          <p class="summary">
            Saat ini: <span class={summary.bad ? 'bad' : undefined}>{bold(summary.health)}</span>, {summary.money && <>{bold(summary.money)}, </>}
            {bold(summary.rest)}.
          </p>
        </header>
        {items.length > 0 && (
          <section class="box">
            <h2>
              Perlu tindakan · {items.length}
              {items.length > 1 && <span>paling mendesak di atas</span>}
            </h2>
            {items.map((item, i) => <QueueRow key={i} item={item} />)}
          </section>
        )}
        <section class="box products-box">
          <div class="prod-row prod-head" aria-hidden="true">
            <span />
            <h2>Produk</h2>
            <span>Daftar</span>
            <span>Bayar</span>
            <span>+7 hari</span>
          </div>
          {statuses.map((s) => (
            <a key={s.name} class="prod-row go" href={routes.app.href({ app: slug(s.name) })}>
              <span class={`dot ${s.health}`} aria-hidden="true" />
              <span class="what">
                <b>
                  {domain(s.name)}
                  {s.health === 'down' && <span class="bad"> · mati</span>}
                </b>
                {!s.stats && <small>{s.health === 'unset' ? 'belum disambungkan' : s.problem ? `angka tidak terbaca: ${s.problem}` : 'tidak punya angka'}</small>}
              </span>
              <span class="n" aria-label="daftar">{s.stats ? num(s.stats.signups) : '—'}</span>
              <span class="n" aria-label="bayar">{s.stats ? num(s.stats.paying) : '—'}</span>
              <span class="n" aria-label="baru 7 hari">{s.stats ? `+${num(s.stats.new7)}` : '—'}</span>
            </a>
          ))}
          <a class="prod-row go" href={routes.server.href()}>
            <span class={`dot ${serverOk(server) ? 'ok' : 'down'}`} aria-hidden="true" />
            <span class="what">
              <b>Server Jakarta</b>
              <small>{serverLine(server)}</small>
            </span>
          </a>
        </section>
        <h2 class="section-title">
          Tren<span>{PERIODS[period].scope}</span>
        </h2>
        {t.lines.length === 0 ? (
          <p class="empty">Belum ada riwayat: produk belum mengirim angka harian.</p>
        ) : (
          <>
            <div class="tiles">
              {t.lines.map((l, i) => (
                <>
                  <Tile label={`Pendaftar baru · ${names[i]}`} value={num(l.signups.reduce((a, v) => a + v, 0))} spark={l.signups} note={PERIODS[period].label + ' terakhir'} />
                  {l.paying && <Tile label={`Pembayar · ${names[i]}`} value={num(l.paying.at(-1)!)} spark={l.paying} note="aktif hari ini" />}
                </>
              ))}
            </div>
            <section class="chart-card">
              <h3>Pendaftar baru {PERIODS[period].per === 1 ? 'per hari' : 'per minggu'}</h3>
              <Bars series={names} buckets={t.buckets} unit="pendaftar" />
              {names.length > 1 && <Legend series={names} />}
            </section>
          </>
        )}
      </>
    )
  }
}
