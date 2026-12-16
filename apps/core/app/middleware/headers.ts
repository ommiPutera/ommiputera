import type { Middleware } from 'remix/router'

// The page holds business numbers: nothing loads from other sites, the only scripts are our own (passkey.js, hadir.js),
// fetch goes only back here (hadir.js POSTs /hadir), and forms post only here.
const HEADERS: Record<string, string> = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
}

function cacheFor(url: URL) {
  if (url.pathname.endsWith('.css') && url.searchParams.has('v')) return 'public, max-age=31536000, immutable'
  // Fonts, logos and the login wall's screenshots hold no business data; no-store made the wall re-download and flicker.
  if (/^\/(fonts|logos|dinding)\//.test(url.pathname)) return 'public, max-age=604800'
  return 'no-store' // never kept by a browser or by Cloudflare
}

export const securityHeaders: Middleware = async (context, next) => {
  let res = await next()
  let headers = new Headers(res.headers)
  for (let [k, v] of Object.entries(HEADERS)) headers.set(k, v)
  headers.set('Cache-Control', cacheFor(context.url))
  if (process.env.NODE_ENV === 'production') headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
}
