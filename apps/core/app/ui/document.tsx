import type { Handle, RemixNode } from 'remix/component'

import { slug } from '../data/queue.ts'
import type { Entry } from '../data/inbox.ts'
import { domain, type Status } from '../data/products.ts'
import type { Item } from '../data/queue.ts'
import { QueueRow } from './queue-row.tsx'
import { Settings } from './settings.tsx'
import type { Prefs } from '../data/prefs.ts'
import { BUILD } from '../data/build.ts'
import { routes } from '../routes.ts'
import { staticUrl } from '../static-url.ts'
import { VERSION } from '../version.ts'
import { Icon, type IconName } from './icons.tsx'

export type Crumb = { label: string; href: string }
export type Page = 'home' | 'products' | 'server' | 'passkeys' | 'inbox' | 'capital'

type Link = { page: Page; label: string; icon: IconName; href: string }
const DASHBOARD: Link = { page: 'home', label: 'Dashboard', icon: 'dashboard', href: routes.home.href() }
const APPS: Link = { page: 'products', label: 'Apps', icon: 'store', href: routes.products.href() }
const CAPITAL: Link = { page: 'capital', label: 'Modal', icon: 'wallet', href: routes.capital.href() }
const SERVER: Link = { page: 'server', label: 'Server', icon: 'server', href: routes.server.href() }
const INBOX: Link = { page: 'inbox', label: 'Pesan', icon: 'inbox', href: routes.inbox.href() }
const PASSKEY: Link = { page: 'passkeys', label: 'Passkey', icon: 'key', href: routes.passkeys.href() }
// Phone tabs keep all five main pages.
const NAV = [DASHBOARD, APPS, CAPITAL, SERVER, INBOX]
// Left rail = workspaces (as in Core-MIA); each one swaps what the sidebar lists.
const SPACES = [
  { key: 'main', label: 'Utama', icon: 'dashboard' as IconName, href: routes.home.href(), links: [DASHBOARD, APPS, CAPITAL] },
  { key: 'system', label: 'Sistem', icon: 'gear' as IconName, href: routes.server.href(), links: [SERVER, PASSKEY] },
]
// Right rail = side panels that open beside the page without leaving it (Core-MIA: Giliran, Catatan). Native popover: no JS.
const count = (n: number) => (n > 99 ? '99+' : String(n))

export const gb = (bytes: number) => (bytes / 1024 ** 3).toLocaleString('id-ID', { maximumFractionDigits: 1 })

export const when = (d: Date) =>
  `${d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} WIB`

// The app shell as in Core-MIA (left rail, sidebar, top bar, content, right rail; tabs at the bottom on a phone), after Tukang Utama's spec, the same layout on every page. Server HTML; only
// the passkey page loads a script, and every page loads hadir.js (the online heartbeat).
export function Document(
  handle: Handle<{ title: string; crumbs?: Crumb[]; page: Page; now: Date; local: boolean; statuses: Status[]; alert?: Page; items: Item[]; messages: Entry[]; prefs: Prefs; path: string; passkeys: number; children?: RemixNode }>,
) {
  return () => {
    let { title, crumbs = [], page, now, local, statuses, alert, items, messages, prefs, path, passkeys, children } = handle.props
    let space = SPACES.find((s) => s.links.some((l) => l.page === page)) ?? SPACES[0] // Pesan (right rail) keeps Utama
    let initial = (process.env.CORE_EMAIL ?? 'O').charAt(0).toUpperCase()
    return (
      <html lang="id" data-theme={prefs.theme} data-size={prefs.size}>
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
            <nav class="rail" aria-label="Ruang kerja">
              {SPACES.map((s) => (
                <a key={s.key} class="rail-item" href={s.href} aria-current={s === space ? 'page' : undefined}>
                  <span class="rail-icon">
                    <Icon name={s.icon} />
                    {s.links.some((l) => l.page === alert) && <span class="alert-dot" aria-label="ada masalah" />}
                  </span>
                  {s.label}
                </a>
              ))}
              <p class="rail-ver">v{VERSION}</p>
            </nav>
            <nav class="side" aria-label="Menu">
              {space.links.map((n) => (
                <a key={n.page} class="nav" href={n.href} aria-current={n.page === page ? 'page' : undefined}>
                  <Icon name={n.icon} />
                  {n.label}
                  {alert === n.page && <span class="alert-dot" aria-label="ada masalah" />}
                </a>
              ))}
              {space.key === 'main' && (
                <>
                  <p class="side-head">Apps</p>
                  {statuses.map((s) => (
                    <a key={s.name} class="nav" href={routes.app.href({ app: slug(s.name) })}>
                      <span class={`dot ${s.health}`} aria-hidden="true" />
                      {domain(s.name)}
                    </a>
                  ))}
                </>
              )}
            </nav>
            <aside class="rail rail-right" aria-label="Panel samping">
              <button type="button" class="rail-item" popovertarget="panel-queue">
                <span class="rail-icon">
                  <Icon name="list" />
                  {items.length > 0 && <span class="count">{count(items.length)}</span>}
                </span>
                Antrean
              </button>
              <button type="button" class="rail-item" popovertarget="panel-inbox">
                <span class="rail-icon">
                  <Icon name="inbox" />
                  {messages.length > 0 && <span class="count">{count(messages.length)}</span>}
                </span>
                Pesan
              </button>
            </aside>
            <section id="panel-queue" class="side-panel" popover="auto" aria-label="Antrean">
              <h2>Antrean <span>{items.length} menunggu</span></h2>
              {items.length === 0 && <p class="empty">Tidak ada yang menunggu.</p>}
              {items.map((item, i) => <QueueRow key={i} item={item} />)}
            </section>
            <section id="panel-inbox" class="side-panel" popover="auto" aria-label="Pesan">
              <h2>Pesan <span>{messages.length} belum selesai</span></h2>
              {messages.length === 0 && <p class="empty">Semua sudah ditangani.</p>}
              {messages.slice(0, 20).map((e) => (
                <a key={e.id} class="row go" href={routes.inbox.href()}>
                  <span class="what">
                    <b>{e.name ?? 'Tanpa nama'}</b>
                    <small>{e.text.length > 90 ? `${e.text.slice(0, 90)}…` : e.text}</small>
                  </span>
                  <time dateTime={e.at.toISOString()}>{when(e.at)}</time>
                </a>
              ))}
              <a class="btn-2 sm panel-more" href={routes.inbox.href()}>Buka semua pesan</a>
            </section>
            <header class="top">
              <nav class="crumb" aria-label="Lokasi">
                {crumbs.map((c) => (
                  <><a href={c.href}>{c.label}</a><span aria-hidden="true">/</span></>
                ))}
                <span aria-current="page">{title}</span>
              </nav>
              <time dateTime={now.toISOString()}>dicek {when(now)}</time>
              <button type="button" class="avatar" popovertarget="account-menu" aria-label="Akun">{initial}</button>
              <div id="account-menu" class="menu" popover="auto">
                <button type="button" class="menu-item" popovertarget="settings">
                  <Icon name="gear" />
                  Pengaturan
                </button>
                <form method="post" action={routes.logout.href()}>
                  <button type="submit" class="menu-item">
                    <Icon name="logout" />
                    Keluar
                  </button>
                </form>
              </div>
            </header>
            <main class="main">
              {local && <p class="local">Mode lokal: tanpa Cloudflare Access.</p>}
              {children}
            </main>
            <nav class="tabs" aria-label="Aplikasi">
              {NAV.map((n) => (
                <a key={n.page} href={n.href} aria-current={n.page === page ? 'page' : undefined}>
                  <Icon name={n.icon} />
                  {n.label}
                  {alert === n.page && <span class="alert-dot" aria-label="ada masalah" />}
                </a>
              ))}
            </nav>
          </div>
          <Settings prefs={prefs} back={path} email={process.env.CORE_EMAIL ?? ''} passkeys={passkeys} build={BUILD} />
          <script src={staticUrl('/presence.js')} defer />
        </body>
      </html>
    )
  }
}
