import type { Middleware } from 'remix/router'

import { staticUrl } from '../static-url.ts'

// Friendly pages without technical traces; the full error stays in the server log.
// Plain HTML (no component runtime) so it still renders when rendering itself is what failed.
function page(status: number, title: string, body: string, action: { href: string; label: string }) {
  return new Response(
    `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<title>${title} · Ommi Putera</title><link rel="stylesheet" href="${staticUrl('/fonts/fonts.css')}"><link rel="stylesheet" href="${staticUrl('/galat.css')}"></head>` +
      `<body><main><b>Ommi Putera</b><h1>${title}</h1><p>${body}</p><a href="${action.href}">${action.label}</a>` +
      `<p class="wa">Butuh bantuan? <a href="https://wa.me/6281539234966">Chat saya di WhatsApp</a></p></main></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  )
}

export const notFoundPage = () =>
  page(404, 'Halaman ini tidak ada', 'Tautannya mungkin terpotong saat disalin.', { href: '/', label: 'Ke halaman utama' })

export const serverErrorPage = (path: string) =>
  page(500, 'Maaf, halaman gagal dimuat', 'Ada yang salah di sisi saya. Coba lagi sebentar lagi.', { href: path, label: 'Coba lagi' })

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
