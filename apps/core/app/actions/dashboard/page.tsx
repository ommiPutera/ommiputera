import type { Handle } from 'remix/component'

import type { Status } from '../../data/products.ts'
import { slug, type Item } from '../../data/queue.ts'
import type { ServerInfo } from '../../data/server.ts'
import { routes } from '../../routes.ts'
import { gb } from '../../ui/document.tsx'

const num = (v: number) => v.toLocaleString('id-ID')

// Conclusion first: health of every product, then the money question, then how much waits for Ommi.
export function lead(statuses: Status[], waiting: number) {
  let down = statuses.filter((s) => s.health === 'down').map((s) => s.name)
  let ok = statuses.filter((s) => s.health === 'ok').length
  let unset = statuses.length - ok - down.length
  let health = down.length ? `${down.join(' dan ')} mati.` : unset ? `${ok} produk sehat, ${unset} belum disambungkan.` : 'Semua sehat.'
  let stats = statuses.flatMap((s) => (s.stats ? [s.stats] : []))
  let sum = (k: 'paying' | 'signups') => num(stats.reduce((a, s) => a + s[k], 0))
  // \u00a0 keeps each number on the same line as its noun.
  let money = stats.length ? `${sum('paying')}\u00a0pembayar dari ${sum('signups')}\u00a0pendaftar.` : ''
  let rest = waiting ? `${waiting}\u00a0hal menunggu Anda.` : 'Tidak ada yang menunggu.'
  return { health, bad: down.length > 0, money, rest }
}

export function serverLine(s: ServerInfo) {
  let up = s.units.filter((u) => u.state === 'active').length
  let units = s.units.length ? `${up} dari ${s.units.length} layanan jalan` : 'daftar layanan belum diisi'
  let missing = s.backups.filter((b) => !b.at).length
  let backup = !s.backups.length ? 'cadangan belum diatur' : missing ? `${missing} cadangan belum jalan` : 'cadangan jalan'
  return `${units} · disk ${gb(s.diskUsed)}/${gb(s.diskTotal)} GB · ${backup}`
}

export function DashboardPage(handle: Handle<{ statuses: Status[]; items: Item[]; server: ServerInfo }>) {
  return () => {
    let { statuses, items, server } = handle.props
    let summary = lead(statuses, items.length)
    return (
      <>
        <section class="lead">
          <p>
            <span class={summary.bad ? 'bad' : undefined}>{summary.health}</span> {summary.money} {summary.rest}
          </p>
          <small>Angka langsung dari tiap produk saat halaman dibuka</small>
        </section>
        <div class="cols">
          <section class="box">
            <h2>
              Menunggu · {items.length}
              {items.length > 1 && <span>paling mendesak di atas</span>}
            </h2>
            {items.length === 0 && <p class="empty">Tidak ada yang menunggu.</p>}
            {items.map((item, i) => (
              <div key={i} class="row">
                <div class="what">
                  <b title={item.title} class={item.tone === 'bad' ? 'bad' : undefined}>{item.title}</b>
                  <small>{item.detail}</small>
                </div>
                {item.href && item.action && (
                  <a class={item.tone === 'bad' ? 'btn danger' : 'btn'} href={item.href} rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}>
                    {item.action}
                  </a>
                )}
              </div>
            ))}
          </section>
          <section class="box">
            <h2>Produk</h2>
            {statuses.map((s) => (
              <a key={s.name} class="row link" href={`${routes.products.href()}#${slug(s.name)}`}>
                <span class={`dot ${s.health}`} aria-hidden="true" />
                <span class="what">
                  <b>
                    {s.name}
                    {s.health === 'down' && <span class="bad"> · mati</span>}
                  </b>
                  <small>
                    {s.stats
                      ? `${num(s.stats.signups)} daftar · ${num(s.stats.paying)} bayar · +${num(s.stats.new7)} dalam 7 hari`
                      : s.health === 'unset' ? 'belum disambungkan' : 'angka tidak tersedia'}
                  </small>
                </span>
              </a>
            ))}
            <a class="row link" href={routes.server.href()}>
              <span class="what">
                <b>Server Jakarta</b>
                <small>{serverLine(server)}</small>
              </span>
              <span aria-hidden="true">›</span>
            </a>
          </section>
        </div>
      </>
    )
  }
}
