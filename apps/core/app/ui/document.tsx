import type { Handle, RemixNode } from 'remix/component'

import { slug } from '../data/queue.ts'
import type { Status } from '../data/products.ts'
import { routes } from '../routes.ts'
import { staticUrl } from '../static-url.ts'
import { Icon, type IconName } from './icons.tsx'

export type Page = 'home' | 'products' | 'server' | 'passkeys' | 'inbox'

const NAV: { page: Page; label: string; icon: IconName; href: string }[] = [
  { page: 'home', label: 'Dashboard', icon: 'dashboard', href: routes.home.href() },
  { page: 'products', label: 'Produk', icon: 'store', href: routes.products.href() },
  { page: 'server', label: 'Server', icon: 'server', href: routes.server.href() },
  { page: 'inbox', label: 'Pesan', icon: 'inbox', href: routes.inbox.href() },
]

export const gb = (bytes: number) => (bytes / 1024 ** 3).toLocaleString('id-ID', { maximumFractionDigits: 1 })

export const when = (d: Date) =>
  `${d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} WIB`

// The app shell (rail, top bar, context sidebar, content card), the same layout on every page. Server HTML; only
// the passkey page loads a script, and every page loads hadir.js (the online heartbeat).
export function Document(
  handle: Handle<{ title: string; page: Page; now: Date; local: boolean; statuses: Status[]; alert?: Page; children?: RemixNode }>,
) {
  return () => {
    let { title, page, now, local, statuses, alert, children } = handle.props
    let initial = (process.env.CORE_EMAIL ?? 'O').charAt(0).toUpperCase()
    return (
      <html lang="id">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <meta name="robots" content="noindex, nofollow" />
          <title>{`${title} · core`}</title>
          <link rel="stylesheet" href={staticUrl('/fonts/fonts.css')} />
          <link rel="stylesheet" href={staticUrl('/core.css')} />
        </head>
        <body>
          <div class="app">
            <header class="top">
              <a class="brand" href={routes.home.href()}>
                <span class="mark">c</span>core
              </a>
              <time dateTime={now.toISOString()}>Dicek {when(now)}</time>
              <a class="avatar" href={routes.passkeys.href()} title="Passkey" aria-label="Passkey">{initial}</a>
            </header>
            <nav class="rail" aria-label="Aplikasi">
              <a class="mark rail-mark" href={routes.home.href()} aria-label="core">c</a>
              {NAV.map((n) => (
                <a key={n.page} href={n.href} aria-current={n.page === page ? 'page' : undefined}>
                  <span class="pill">
                    <Icon name={n.icon} />
                    {alert === n.page && <span class="alert-dot" aria-label="ada masalah" />}
                  </span>
                  {n.label}
                </a>
              ))}
            </nav>
            <aside class="side" aria-label="Produk">
              <p class="side-head">Produk</p>
              {statuses.map((s) => (
                <a key={s.name} href={`${routes.products.href()}#${slug(s.name)}`}>
                  <span class={`dot ${s.health}`} aria-hidden="true" />
                  {s.name}
                  {s.health === 'down' && <span class="side-bad">mati</span>}
                </a>
              ))}
            </aside>
            <main class="main">
              {local && <p class="local">Mode lokal: tanpa Cloudflare Access.</p>}
              {children}
            </main>
          </div>
          <script src={staticUrl('/presence.js')} defer />
        </body>
      </html>
    )
  }
}
