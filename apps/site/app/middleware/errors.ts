import type { Middleware } from 'remix/router'

import { staticUrl } from '../static-url.ts'

// Friendly pages without technical traces; the full error stays in the server log.
// Plain HTML (no component runtime) so it still renders when rendering itself is what failed.
function page(status: number, title: string, body: string, action: { href: string; label: string }) {
  return new Response(
    `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<title>${title.slice(0, -1)} · Ommi Putera</title><link rel="stylesheet" href="${staticUrl('/surat.css')}"></head>` +
      `<body><header class="top"><img src="${staticUrl('/img/surat/ttd.svg')}" width="609" height="208" alt="Ommi Putera"></header><main class="letter lost"><svg class="lostway" viewBox="0 0 190 90" aria-hidden="true"><path class="trail" d="M4 78c30 8 52-4 50-22S30 40 34 58s50 14 78-12"/><path d="M122 44 184 8l-26 58-14-16zM144 50l40-42M144 50l-2 20 9-12"/></svg><h1>${title}</h1><p>${body}</p><a class="btn" href="${action.href}">${action.label}</a></main></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  )
}

export const notFoundPage = () =>
  page(404, 'Halaman ini tidak ada.', 'Tautannya mungkin terpotong saat disalin.', { href: '/', label: 'Ke halaman utama' })

export const serverErrorPage = (path: string) =>
  page(500, 'Maaf, halaman gagal dimuat.', 'Ada yang salah di sisi saya. Coba lagi sebentar lagi.', { href: path, label: 'Coba lagi' })

// One JSON line per error: searchable in the host's logs. Path without query (may hold data).
export function logError(error: unknown, where: Record<string, unknown> = {}) {
  let e = error instanceof Error ? error : new Error(String(error))
  console.error(JSON.stringify({ time: new Date().toISOString(), level: 'error', ...where, message: e.message, stack: e.stack }))
}

export const errors: Middleware = async (context, next) => {
  try {
    return await next()
  } catch (error) {
    let path = new URL(context.request.url).pathname
    logError(error, { method: context.request.method, path })
    return serverErrorPage(context.request.method === 'GET' ? path : '/')
  }
}
