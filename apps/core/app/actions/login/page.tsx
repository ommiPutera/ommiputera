import { readFileSync } from 'node:fs'

import type { Handle } from 'remix/component'

import { routes } from '../../routes.ts'
import { staticUrl } from '../../static-url.ts'

// Version from apps/core/package.json, read once at start (the server has no .git). Bump it with each change, as in MMG.
export const VERSION: string = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')).version

// Ommi's own reminder, paraphrased: ask big, because asking small out of fear makes Allah small.
const LINE = 'Saya tidak minta yang kecil, saya minta yang besar. Karena kalau saya minta yang kecil, saya takut mengerdilkan Allah Yang Maha Besar.'

// Official logos, copied from apps/site/public/img/logo (core loads nothing from other sites).
const PRODUCTS = [
  { name: 'BunyiBos', logo: '/logos/bunyibos-logo.webp', dark: '/logos/bunyibos-logo-gelap.webp' },
  { name: 'YangBiasa', logo: '/logos/yangbiasa-logo.webp', dark: '/logos/yangbiasa-logo-gelap.webp' },
]

// "Selamat pagi" by the hour in Jakarta.
export function greeting(now: Date) {
  let h = Number(now.toLocaleString('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Jakarta' }))
  return h < 4 ? 'Selamat malam' : h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'
}

// Screenshots of the products, the same wall as the ommiputera.com homepage (copied from apps/site/public/img/dinding).
const SHOTS: [string, number][] = [
  ['bunyibos-beranda', 693], ['yangbiasa-kartu', 693], ['bunyibos-unit', 693], ['yangbiasa-pemilik', 693],
  ['bunyibos-catat', 693], ['yangbiasa-kasir', 693], ['bunyibos-notif', 399],
]

// Four tilted columns; each starts at a different shot and lists them twice so the -50% scroll loops without a seam.
function Wall() {
  return () => (
    <div class="plane">
      {[0, 1, 2, 3].map((c) => {
        let shots = [...SHOTS.slice(c * 2), ...SHOTS.slice(0, c * 2)]
        return (
          <div key={c} class="col">
            <div class="track">
              {[...shots, ...shots].map(([f, h], i) => <img key={i} src={staticUrl(`/dinding/${f}.webp`)} width={320} height={h} alt="" />)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// Standalone page, no shell: it is shown before login, so it shows no product or server number.
// One main action at a time: passkey if there is one, else the email code; the other is a quiet second choice.
export function LoginPage(
  handle: Handle<{ challenge: string; rp: string; ids: string[]; error?: string; byEmail: boolean; codeSent: boolean; codeError?: string; now: Date }>,
) {
  return () => {
    let { challenge, rp, ids, error, byEmail, codeSent, codeError, now } = handle.props
    let hasPasskey = ids.length > 0
    let passkey = hasPasskey && (
      <form method="post" action={routes.loginCheck.href()} data-passkey="login" data-challenge={challenge} data-rp={rp} data-ids={ids.join(' ')} class="auth-step">
        {['id', 'clientDataJSON', 'authenticatorData', 'signature'].map((n) => <input key={n} type="hidden" name={n} />)}
        <button type="submit" class={codeSent ? 'auth-btn quiet' : 'auth-btn'} hidden>Masuk dengan passkey</button>
        <p id="passkey-status" class="auth-alert" role="status">{error}</p>
        <noscript><p class="auth-alert">Passkey perlu JavaScript. Pakai kode email.</p></noscript>
      </form>
    )
    let sendCode = byEmail && (
      <form method="post" action={routes.codeSend.href()} class="auth-step">
        <button type="submit" class={hasPasskey ? 'auth-btn quiet' : 'auth-btn'}>Kirim kode masuk ke email</button>
        {codeError && <p class="auth-alert" role="alert">{codeError}</p>}
      </form>
    )
    let enterCode = (
      <>
        <form method="post" action={routes.codeCheck.href()} class="auth-step">
          <p class="auth-ok">Kode terkirim ke email Anda. Tidak ada di Kotak Masuk? Cek folder Spam.</p>
          <label for="kode">Kode 8 digit</label>
          <input id="kode" name="kode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{8,9}" maxLength={9} required autoFocus
            placeholder="00000000" aria-invalid={codeError ? 'true' : undefined} aria-describedby={codeError ? 'kode-error' : undefined} />
          {codeError && <p id="kode-error" class="auth-alert" role="alert">{codeError}</p>}
          <button type="submit" class="auth-btn">Masuk</button>
        </form>
        <form method="post" action={routes.codeSend.href()} class="auth-resend">
          <button type="submit" class="link">Kirim ulang kode</button>
        </form>
      </>
    )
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
            <div class="auth-body">
              <header class="auth-head">
                <ul class="auth-products" aria-label="Produk yang dipantau">
                  {PRODUCTS.map((p) => (
                    <li key={p.name}>
                      <picture>
                        <source srcSet={staticUrl(p.dark)} media="(prefers-color-scheme: dark)" />
                        <img src={staticUrl(p.logo)} alt={p.name} height={24} />
                      </picture>
                    </li>
                  ))}
                </ul>
                <h1>{greeting(now)}, Ommi</h1>
                <p class="lede">Kabar BunyiBos dan YangBiasa hari ini sudah menunggu.</p>
              </header>
              {codeSent && byEmail ? (
                <>
                  {enterCode}
                  {hasPasskey && <p class="or">atau</p>}
                  {passkey}
                </>
              ) : (
                <>
                  {passkey}
                  {hasPasskey && byEmail && <p class="or">atau</p>}
                  {sendCode}
                </>
              )}
              {!hasPasskey && <p class="auth-hint">Setelah masuk, tambahkan passkey di menu Passkey. Berikutnya cukup sidik jari atau wajah.</p>}
            </div>
            <p class="auth-foot">core v{VERSION}</p>
          </main>
          <aside class="auth-art">
            <div class="wall" aria-hidden="true"><Wall /></div>
            <p>{LINE}</p>
          </aside>
        </body>
      </html>
    )
  }
}
