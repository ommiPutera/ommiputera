import type { Handle } from 'remix/component'

import { routes } from '../../routes.ts'
import { staticUrl } from '../../static-url.ts'

// Standalone page, no shell: it is shown before login, so it shows no product or server number.
export function LoginPage(
  handle: Handle<{ challenge: string; rp: string; ids: string[]; error?: string; email?: string; codeSent: boolean; codeError?: string }>,
) {
  return () => {
    let { challenge, rp, ids, error, email, codeSent, codeError } = handle.props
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
          <main class="main">
            <p class="brand"><span class="mark">c</span>core</p>
            <h1>Masuk</h1>
            {ids.length === 0 ? (
              <p class="note">Belum ada passkey. Masuk dengan kode email, lalu tambahkan passkey di halaman Passkey.</p>
            ) : (
              <form method="post" action={routes.loginCheck.href()} data-passkey="login" data-challenge={challenge} data-rp={rp} data-ids={ids.join(' ')} class="topup">
                {['id', 'clientDataJSON', 'authenticatorData', 'signature'].map((n) => <input key={n} type="hidden" name={n} />)}
                <button type="submit" class="btn" hidden>Masuk dengan passkey</button>
                <p id="passkey-status" class="error" role="status">{error}</p>
                <noscript><p class="error">Passkey perlu JavaScript.</p></noscript>
              </form>
            )}
            {email &&
              (codeSent ? (
                <form method="post" action={routes.codeCheck.href()} class="topup">
                  <label for="kode">Kode dari email {email}</label>
                  <div>
                    <input id="kode" name="kode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{8,9}" required
                      aria-invalid={codeError ? 'true' : undefined} aria-describedby={codeError ? 'kode-error' : undefined} />
                    <button type="submit" class="btn">Masuk</button>
                  </div>
                  {codeError && <p id="kode-error" class="error">{codeError}</p>}
                </form>
              ) : (
                <form method="post" action={routes.codeSend.href()} class="topup">
                  <p class="note">Tidak ada perangkat passkey? Kode dikirim hanya ke {email}.</p>
                  <div><button type="submit" class="btn">Kirim kode ke email</button></div>
                  {codeError && <p class="error">{codeError}</p>}
                </form>
              ))}
          </main>
        </body>
      </html>
    )
  }
}
