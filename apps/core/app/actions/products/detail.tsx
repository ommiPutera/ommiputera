import type { Handle } from 'remix/component'

import { slug } from '../../data/queue.ts'
import { routes } from '../../routes.ts'
import { when } from '../../ui/document.tsx'
import { BADGE_LABEL, Card, uptime, type AppRow } from './page.tsx'

// One app, as stacked cards (Tukang Utama: no tabs while the page is under two screens).
export function AppPage(handle: Handle<{ row: AppRow; now: Date }>) {
  return () => {
    let { row, now } = handle.props
    let host = row.url.replace(/^https?:\/\//, '')
    return (
      <>
        <header class="app-head">
          <div>
            <h1>
              {row.domain}
              <span class={`badge ${row.health}`}>{BADGE_LABEL[row.health]}</span>
              {row.version && <span class="ver-badge">v{row.version}</span>}
            </h1>
            {row.domain !== host && <p class="mono muted">{host}</p>}
          </div>
          <div class="actions">
            <a class="btn-2 sm" href={routes.appLogs.href({ app: slug(row.name) })}>Log</a>
            <button type="button" class="btn-2 sm" data-copy={row.url}>Salin URL</button>
            <a class="btn-2 sm" href={row.url} target="_blank" rel="noopener">Buka ↗</a>
          </div>
        </header>
        <div class="two">
          <section class="panel">
            <h2>Deploy aktif</h2>
            <dl class="facts">
              <div><dt>Source</dt><dd class="mono">{row.repo}</dd></div>
              <div><dt>Uptime</dt>{row.since ? <dd class="mono">{uptime(row.since, now)}</dd> : <dd class="muted">belum tercatat</dd>}</div>
              {row.build ? (
                <div><dt>Commit</dt><dd><span class="mono">{row.build.sha.slice(0, 7)}</span> · {row.build.subject}<small>{when(row.build.at)}</small></dd></div>
              ) : (
                <div><dt>Commit</dt><dd class="muted">belum tercatat</dd></div>
              )}
            </dl>
            {row.build === undefined && <p class="note">App ini di-deploy manual, jadi commit-nya belum tercatat.</p>}
          </section>
          <section class="panel">
            <h2>Domain</h2>
            <ul class="domains">
              {row.domain !== host && <li><span class="mono">{row.domain}</span><span class="badge-plain">belum aktif</span></li>}
              <li><span class="mono">{host}</span><span class="badge-plain">{row.domain === host ? 'utama' : 'aktif sekarang'}</span></li>
            </ul>
          </section>
        </div>
        {row.status && (
          <>
            <h2 class="section-title">Angka <span>saat halaman dibuka</span></h2>
            <Card status={row.status} bare />
          </>
        )}
      </>
    )
  }
}
