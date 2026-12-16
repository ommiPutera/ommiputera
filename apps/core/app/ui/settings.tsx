import type { Handle } from 'remix/component'

import type { Build } from '../data/build.ts'
import type { Prefs } from '../data/prefs.ts'
import { routes } from '../routes.ts'
import { VERSION } from '../version.ts'
import { when } from './document.tsx'
import { Icon, type IconName } from './icons.tsx'

// The settings dialog, after MMG's: left nav, one section at a time, rows of label + hint on the left and the control on
// the right. No JS: the native popover opens and closes it, radio buttons switch sections (CSS :has), and the
// display choices post to /settings, which sets a cookie and comes back with the dialog open (presence.js).
const SECTIONS: { key: string; label: string; icon: IconName }[] = [
  { key: 'account', label: 'Akun', icon: 'user' },
  { key: 'security', label: 'Keamanan', icon: 'key' },
  { key: 'look', label: 'Tampilan', icon: 'palette' },
  { key: 'about', label: 'Tentang', icon: 'info' },
]
const THEME_LABEL = { light: 'Terang', dark: 'Gelap', system: 'Ikut sistem' } as const
const SIZE_LABEL = { small: 'Kecil', default: 'Biasa', large: 'Besar' } as const

function Row(handle: Handle<{ label: string; hint?: string; children?: any }>) {
  return () => (
    <div class="set-row">
      <div>
        <p class="set-label">{handle.props.label}</p>
        {handle.props.hint && <p class="set-hint">{handle.props.hint}</p>}
      </div>
      <div class="set-control">{handle.props.children}</div>
    </div>
  )
}

export function Settings(handle: Handle<{ prefs: Prefs; back: string; email: string; passkeys: number; build: Build | null }>) {
  return () => {
    let { prefs, back, email, passkeys, build } = handle.props
    return (
      <section id="settings" class="settings" popover="auto" aria-label="Pengaturan">
        <header class="settings-head">
          <h2>Pengaturan</h2>
          <button type="button" class="btn-2 sm" popovertarget="settings" popovertargetaction="hide">Tutup</button>
        </header>
        <div class="settings-body">
          <nav class="settings-nav" aria-label="Bagian pengaturan">
            {SECTIONS.map((s, i) => (
              <label key={s.key} class="settings-tab">
                <input type="radio" name="settings-section" value={s.key} id={`set-${s.key}`} checked={i === 0} />
                <Icon name={s.icon} />
                {s.label}
              </label>
            ))}
          </nav>
          <div class="settings-panes">
            <div class="settings-pane" data-pane="account">
              <h3>Akun</h3>
              <Row label="Email" hint="Kode masuk cadangan dikirim ke sini.">
                <span class="mono">{email || '—'}</span>
              </Row>
              <Row label="Keluar" hint="Keluar di perangkat ini. Masuk lagi dengan passkey.">
                <form method="post" action={routes.logout.href()}>
                  <button type="submit" class="btn-2 danger">Keluar</button>
                </form>
              </Row>
            </div>
            <div class="settings-pane" data-pane="security">
              <h3>Keamanan</h3>
              <Row label="Passkey" hint={passkeys ? `${passkeys} perangkat boleh masuk. Simpan satu cadangan di perangkat kedua.` : 'Belum ada. Tambahkan HP dan laptop Anda.'}>
                <a class="btn-2" href={routes.passkeys.href()}>Kelola passkey</a>
              </Row>
            </div>
            <div class="settings-pane" data-pane="look">
              <h3>Tampilan</h3>
              <Row label="Tema" hint="Disimpan di perangkat ini.">
                <form method="post" action={routes.settings.href()} class="segmented">
                  <input type="hidden" name="back" value={back} />
                  {(['light', 'dark', 'system'] as const).map((t) => (
                    <button key={t} type="submit" name="theme" value={t} aria-pressed={prefs.theme === t ? 'true' : 'false'}>{THEME_LABEL[t]}</button>
                  ))}
                </form>
              </Row>
              <Row label="Ukuran teks" hint="Disimpan di perangkat ini.">
                <form method="post" action={routes.settings.href()} class="segmented">
                  <input type="hidden" name="back" value={back} />
                  {(['small', 'default', 'large'] as const).map((s) => (
                    <button key={s} type="submit" name="size" value={s} aria-pressed={prefs.size === s ? 'true' : 'false'}>{SIZE_LABEL[s]}</button>
                  ))}
                </form>
              </Row>
            </div>
            <div class="settings-pane" data-pane="about">
              <h3>Tentang</h3>
              <Row label="Versi core"><span class="ver-badge">v{VERSION}</span></Row>
              <Row label="Commit" hint={build ? when(build.at) : 'Tercatat setelah deploy.'}>
                <span class="mono">{build ? build.sha.slice(0, 7) : '—'}</span>
              </Row>
            </div>
          </div>
        </div>
      </section>
    )
  }
}
