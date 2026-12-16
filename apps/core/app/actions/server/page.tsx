import type { Handle } from 'remix/component'

import type { ServerInfo } from '../../data/server.ts'
import { gb, when } from '../../ui/document.tsx'

const pct = (used: number, total: number) => (total ? Math.round((used / total) * 100) : 0)
const days = (seconds: number) => `${Math.floor(seconds / 86_400)} hari`

// Read only on purpose: no restart or deploy button. Changes to the server go through ssh.
export function ServerPage(handle: Handle<{ server: ServerInfo }>) {
  return () => {
    let s = handle.props.server
    let disk = pct(s.diskUsed, s.diskTotal)
    return (
      <>
        <h1>Server Jakarta</h1>
        <section class="box">
          <h2>Mesin</h2>
          <dl>
            <div><dt>Disk</dt><dd class={disk >= 80 ? 'bad' : undefined}>{gb(s.diskUsed)} / {gb(s.diskTotal)} GB<small>{disk}% terpakai</small></dd></div>
            <div><dt>Memori</dt><dd>{gb(s.memUsed)} / {gb(s.memTotal)} GB<small>{pct(s.memUsed, s.memTotal)}% terpakai</small></dd></div>
            <div><dt>Beban</dt><dd>{Math.round(s.load * 100)}%<small>rata-rata 5 menit, semua inti</small></dd></div>
            <div><dt>Menyala</dt><dd>{days(s.uptime)}</dd></div>
            <div><dt>Sewa VPS</dt><dd>{s.vpsUntil ? when(s.vpsUntil).replace(/,? \d\d[.:]\d\d WIB$/, '') : '—'}<small>{s.vpsUntil ? 'sampai' : 'isi CORE_VPS_UNTIL di .env'}</small></dd></div>
          </dl>
        </section>
        <section class="box">
          <h2>Layanan</h2>
          {s.units.length === 0 && <p class="empty">Isi CORE_UNITS di .env.</p>}
          {s.units.map((u) => (
            <div key={u.name} class="row">
              <span class={`dot ${u.state === 'active' ? 'ok' : 'down'}`} aria-hidden="true" />
              <span class="what"><b>{u.name}</b></span>
              <span class={u.state === 'active' ? 'state' : 'state bad'}>{u.state === 'active' ? 'jalan' : u.state}</span>
            </div>
          ))}
        </section>
        <section class="box">
          <h2>Cadangan</h2>
          {s.backups.length === 0 && <p class="empty">Isi CORE_BACKUPS di .env.</p>}
          {s.backups.map((b) => (
            <div key={b.name} class="row">
              <span class={`dot ${b.at ? 'ok' : 'down'}`} aria-hidden="true" />
              <span class="what">
                <b>{b.name}</b>
                <small>{b.note ?? 'belum ada catatan'}</small>
              </span>
              <span class={b.at ? 'state' : 'state bad'}>{b.at ? when(b.at) : 'belum pernah'}</span>
            </div>
          ))}
        </section>
      </>
    )
  }
}
