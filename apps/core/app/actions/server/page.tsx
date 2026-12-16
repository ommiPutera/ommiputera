import type { Handle } from 'remix/component'

import type { ServerInfo } from '../../data/server.ts'
import { gb, when } from '../../ui/document.tsx'
import { Tile } from '../../ui/tile.tsx'

const pct = (used: number, total: number) => (total ? Math.round((used / total) * 100) : 0)
// One rule for every red number on this page.
const HOT = 90
const days = (seconds: number) => `${Math.floor(seconds / 86_400)} hari`

// Read only on purpose: no restart or deploy button. Changes to the server go through ssh.
export function ServerPage(handle: Handle<{ server: ServerInfo }>) {
  return () => {
    let s = handle.props.server
    let disk = pct(s.diskUsed, s.diskTotal), mem = pct(s.memUsed, s.memTotal), load = Math.round(s.load * 100)
    return (
      <>
        <h1>Server Jakarta</h1>
        <h2 class="section-title">Mesin <span>saat halaman dibuka · merah bila ≥ {HOT}%</span></h2>
        <div class="tiles">
          <Tile label="Disk" value={`${gb(s.diskUsed)} / ${gb(s.diskTotal)} GB`} note={`${disk}% terpakai`} bad={disk >= HOT} />
          <Tile label="Memori" value={`${gb(s.memUsed)} / ${gb(s.memTotal)} GB`} note={`${mem}% terpakai, tanpa cache`} bad={mem >= HOT} />
          <Tile label="Beban" value={`${load}%`} note="rata-rata 5 menit, semua inti" bad={load >= HOT} />
          <Tile label="Menyala" value={days(s.uptime)} note={s.vpsUntil ? `sewa VPS sampai ${when(s.vpsUntil).replace(/,? \d\d[.:]\d\d WIB$/, '')}` : 'sewa VPS: isi CORE_VPS_UNTIL di .env'} />
        </div>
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
