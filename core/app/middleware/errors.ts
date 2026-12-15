import type { Middleware } from 'remix/router'

// Plain HTML (no component runtime) so it still renders when rendering itself is what failed.
function page(status: number, title: string) {
  return new Response(
    `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<title>${title} · core</title></head><body><p>${title}.</p></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  )
}

export const notFoundPage = () => page(404, 'Halaman ini tidak ada')

// One JSON line per error, searchable in the host's logs. Path without query.
export function logError(error: unknown, where: Record<string, unknown> = {}) {
  let e = error instanceof Error ? error : new Error(String(error))
  console.error(JSON.stringify({ time: new Date().toISOString(), level: 'error', ...where, message: e.message, stack: e.stack }))
}

export const errors: Middleware = async (context, next) => {
  try {
    return await next()
  } catch (error) {
    logError(error, { method: context.request.method, path: context.url.pathname })
    return page(500, 'Halaman gagal dimuat, coba lagi sebentar lagi')
  }
}
