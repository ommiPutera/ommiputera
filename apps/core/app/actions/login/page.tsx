import type { Handle } from 'remix/component'

import { routes } from '../../routes.ts'
import { staticUrl } from '../../static-url.ts'

// A different line each day beside the form: a small push every time Ommi opens core.
const LINES = [
  'Kecil hari ini, besar tahun depan.',
  'Satu pelanggan baru tetap kemenangan.',
  'Yang dijaga tiap hari, akan tumbuh.',
  'Mulai dari yang bisa dikerjakan hari ini.',
  'Pelan tidak apa-apa. Berhenti yang jangan.',
  'Tiga produk, satu orang, terus jalan.',
  'Hari ini cukup satu langkah yang benar.',
]

export const lineOf = (now: Date) => LINES[Math.floor(now.getTime() / 86_400_000) % LINES.length]

// Official logos, copied from apps/site/public/img/logo (core loads nothing from other sites). ommiputera.com has none yet.
const PRODUCTS = [
  { name: 'BunyiBos', logo: '/logos/bunyibos-logo.webp' },
  { name: 'YangBiasa', logo: '/logos/yangbiasa-logo.webp' },
  { name: 'ommiputera.com' },
]

// Standalone page, no shell: it is shown before login, so it shows no product or server number.
export function LoginPage(
  handle: Handle<{ challenge: string; rp: string; ids: string[]; error?: string; byEmail: boolean; codeSent: boolean; codeError?: string; now: Date }>,
) {
  return () => {
    let { challenge, rp, ids, error, byEmail, codeSent, codeError, now } = handle.props
    return (
      <html lang="id">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
          <meta name="robots" content="noindex, nofollow" />
          <title>Masuk · core</title>
          <link rel="stylesheet" href={staticUrl('/fonts/fonts.css')} />
          <link rel="stylesheet" href={staticUrl('/core.css')} />
          <script type="module" src={staticUrl('/passkey.js')} />
        </head>
        <body class="login">
          <main class="auth-form">
            <p class="brand"><span class="mark">c</span>core</p>
            <div class="auth-body">
              <div>
                <h1>Selamat datang kembali</h1>
                <p class="lede">Masuk untuk melihat kabar produk hari ini.</p>
              </div>
              {ids.length === 0 ? (
                <p class="note">Belum ada passkey. Masuk dengan kode email, lalu tambahkan passkey di halaman Passkey.</p>
              ) : (
                <form method="post" action={routes.loginCheck.href()} data-passkey="login" data-challenge={challenge} data-rp={rp} data-ids={ids.join(' ')} class="auth-step">
                  {['id', 'clientDataJSON', 'authenticatorData', 'signature'].map((n) => <input key={n} type="hidden" name={n} />)}
                  <button type="submit" class="auth-btn" hidden>Masuk dengan passkey</button>
                  <p id="passkey-status" class="error" role="status">{error}</p>
                  <noscript><p class="error">Passkey perlu JavaScript.</p></noscript>
                </form>
              )}
              {ids.length > 0 && byEmail && <p class="or"><span>atau</span></p>}
              {byEmail &&
                (codeSent ? (
                  <form method="post" action={routes.codeCheck.href()} class="auth-step">
                    <label for="kode">Kode 8 digit dari email Anda</label>
                    <input id="kode" name="kode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{8,9}" required autoFocus
                      aria-invalid={codeError ? 'true' : undefined} aria-describedby={codeError ? 'kode-error' : undefined} />
                    <button type="submit" class="auth-btn">Masuk</button>
                    {codeError && <p id="kode-error" class="error">{codeError}</p>}
                  </form>
                ) : (
                  <form method="post" action={routes.codeSend.href()} class="auth-step">
                    <button type="submit" class={ids.length ? 'auth-btn quiet' : 'auth-btn'}>Kirim kode ke email</button>
                    <p class="note">Kode dikirim ke email pemilik core.</p>
                    {codeError && <p class="error">{codeError}</p>}
                  </form>
                ))}
            </div>
            <ul class="auth-products" aria-label="Produk yang dipantau">
              {PRODUCTS.map((p) => <li key={p.name}>{p.logo ? <img src={staticUrl(p.logo)} alt={p.name} height={24} /> : p.name}</li>)}
            </ul>
          </main>
          <aside class="auth-art">
            <p>{lineOf(now)}</p>
          </aside>
        </body>
      </html>
    )
  }
}
