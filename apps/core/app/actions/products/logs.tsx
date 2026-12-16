import type { Handle } from 'remix/component'

import { LIMIT, type Logs } from '../../data/logs.ts'
import { slug } from '../../data/queue.ts'
import { routes } from '../../routes.ts'
import type { AppRow } from './page.tsx'

const time = (d: Date) =>
  d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' })

// Runtime log of one app, newest first. Read-only: restarting or changing env stays in the terminal for now.
export function LogsPage(handle: Handle<{ row: AppRow; logs: Logs; onlyBad: boolean }>) {
  return () => {
    let { row, logs, onlyBad } = handle.props
    let here = routes.appLogs.href({ app: slug(row.name) })
    return (
      <>
        <header class="page-head">
          <div class="title-line">
            <h1>Log</h1>
            <div class="head-actions">
              <nav class="segmented" aria-label="Saring log">
                <a href={here} aria-current={onlyBad ? undefined : 'page'}>Semua</a>
                <a href={`${here}?q=err`} aria-current={onlyBad ? 'page' : undefined}>Hanya galat</a>
              </nav>
              <a class="btn-2 sm" href={onlyBad ? `${here}?q=err` : here}>Muat ulang</a>
            </div>
          </div>
          <p class="summary">
            <span class="mono">journalctl -u {row.unit}</span> · {LIMIT} baris terakhir, terbaru di atas, waktu WIB.
          </p>
        </header>
        {'problem' in logs ? (
          <p class="empty">{logs.problem}</p>
        ) : logs.lines.length === 0 ? (
          <p class="empty">{onlyBad ? 'Tidak ada galat di log terakhir.' : 'Log kosong.'}</p>
        ) : (
          <ol class="log">
            {logs.lines.map((l) => (
              <li class={l.bad ? 'bad' : undefined}>
                <time datetime={l.at.toISOString()}>{time(l.at)}</time>
                <span>{l.text}</span>
              </li>
            ))}
          </ol>
        )}
      </>
    )
  }
}
