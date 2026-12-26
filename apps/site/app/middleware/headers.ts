import type { Middleware } from 'remix/router'
import { csp } from 'remix/middleware/csp'

// Scripts only from this server or carrying the per-page nonce; nothing loads from or posts to other sites.
export const contentSecurity = csp({
  policy: ({ nonce }) => ({
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", `'nonce-${nonce}'`],
    styleSrc: ["'self'", "'unsafe-inline'"], // css() rules and a few dynamic style values
    imgSrc: ["'self'", 'data:'],
    fontSrc: ["'self'"],
    connectSrc: ["'self'"],
    objectSrc: ["'none'"],
    frameAncestors: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
  }),
})

const BASE: Record<string, string> = {
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

function cacheFor(url: URL, res: Response): string | null {
  let path = url.pathname
  if ((path.endsWith('.css') || path.startsWith('/img/')) && url.searchParams.has('v')) return 'public, max-age=31536000, immutable'
  if (path.startsWith('/fonts/') || path.startsWith('/img/')) return 'public, max-age=604800'
  if (res.headers.get('Content-Type')?.startsWith('text/html') && !res.headers.has('Cache-Control')) return 'no-cache'
  return null
}

export const securityHeaders: Middleware = async (context, next) => {
  let res = await next()
  let headers = new Headers(res.headers)
  let cache = cacheFor(context.url, res)
  if (cache) headers.set('Cache-Control', cache)
  for (let [k, v] of Object.entries(BASE)) if (!headers.has(k)) headers.set(k, v)
  if (!headers.has('Content-Security-Policy')) headers.set('Content-Security-Policy', "frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
  if (process.env.NODE_ENV === 'production') headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
}
