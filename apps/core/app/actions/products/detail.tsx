import type { Handle } from 'remix/component'

import { commands } from '../../data/commands.ts'
import type { DeployLog } from '../../data/deploy-log.ts'
import type { EnvNames } from '../../data/env-names.ts'
import { slug } from '../../data/queue.ts'
import { routes } from '../../routes.ts'
import { when } from '../../ui/document.tsx'
import { BADGE_LABEL, Card, uptime, type AppRow } from './page.tsx'

// One app, as stacked cards (Tukang Utama: no tabs while the page is under two screens).
export function AppPage(handle: Handle<{ row: AppRow; now: Date; env: EnvNames; deploy: DeployLog }>) {
  return () => {
    let { row, now, env, deploy } = handle.props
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
        <section class="panel">
          <h2>Env</h2>
          {env ? (
            <>
              <ul class="domains">
                {env.names.map((e) => (
                  <li><span class="mono">{e.name}</span><span class={e.filled ? 'badge-plain' : 'badge-plain empty'}>{e.filled ? 'terisi' : 'kosong'}</span></li>
                ))}
              </ul>
              <p class="note">Hanya nama, nilainya tidak pernah dibaca core. Dicek tiap 10 menit, terakhir {when(env.at)}. Ubah lewat <span class="mono">ssh vps</span>.</p>
            </>
          ) : (
            <p class="note">Daftar env belum ada. Job root <span class="mono">core-env-names</span> di VPS belum menulis file untuk app ini.</p>
          )}
        </section>
        <section class="panel">
          <h2>Perintah</h2>
          <ul class="domains cmds">
            {commands(row.unit).map((c) => (
              <li>
                <span><small>{c.label}</small><code class="mono">{c.command}</code></span>
                <button type="button" class="btn-2 sm" data-copy={c.command}>Salin</button>
              </li>
            ))}
          </ul>
          <p class="note">Jalankan di terminal laptop. Lewat tunnel, jadi sekali sehari minta login Access di browser.</p>
        </section>
        <section class="panel">
          <h2>
            Log deploy terakhir
            {deploy && <span class={`badge ${deploy.ok === false ? 'down' : deploy.ok ? 'ok' : ''}`}>{deploy.ok === false ? 'Gagal' : deploy.ok ? 'Berhasil' : 'Berjalan'}</span>}
          </h2>
          {deploy ? (
            <>
              <ol class="log plain">
                {deploy.lines.map((l) => <li class={/tidak sehat|error|ERR!/i.test(l) ? 'bad' : undefined}>{l}</li>)}
              </ol>
              <p class="note">Ditulis skrip deploy di VPS, terakhir {when(deploy.at)}. Log runtime ada di tombol Log.</p>
            </>
          ) : (
            <p class="note">Belum ada log deploy. Log tersimpan mulai deploy berikutnya lewat GitHub.</p>
          )}
        </section>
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
