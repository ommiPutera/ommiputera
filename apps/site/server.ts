import { serve } from 'remix/node-fetch-server'

import { assets } from './app/assets.ts'
import { router } from './app/router.ts'
import { rememberClient } from './app/data/rate-limit.ts'

const port = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : 44300
const hmrProxyPort = process.env.HMR_PROXY_PORT
  ? Number.parseInt(process.env.HMR_PROXY_PORT, 10)
  : null
const isHmr = process.env.REMIX_NODE_HMR === '1'

const server = await serve({
  port,
  // TRUST_PROXY=1 behind an HTTPS proxy so the real client address is read (rate limits per IP).
  trustProxy: isHmr || process.env.TRUST_PROXY === '1',
  fetch: (request, client) => {
    // Behind Cloudflare the visitor's address is CF-Connecting-IP (Cloudflare overwrites it; X-Forwarded-For can be prefixed by the client).
    // shortcut: the origin still answers on 443 without Cloudflare, so a direct caller can set this header; limit 443 to Cloudflare IPs on the VPS.
    rememberClient(request, request.headers.get('CF-Connecting-IP') || client.address)
    return router.fetch(request)
  },
})

if (isHmr) {
  let nodeHmr = await import('remix/node-hmr/runtime')
  nodeHmr.emitServerReady()
}

console.log(`Server listening on http://localhost:${hmrProxyPort ?? server.port}`)

let shuttingDown = false

async function shutdown() {
  if (shuttingDown) {
    await server.stop(true)
    return
  }
  shuttingDown = true
  if (process.env.NODE_ENV === 'development') {
    await server.stop(true)
  } else {
    let timeout = setTimeout(() => {
      console.warn('Closing remaining server connections after 30 seconds')
      void server.stop(true)
    }, 30_000)
    timeout.unref()
    await server.stop()
    clearTimeout(timeout)
  }
  try {
    await assets.close()
  } catch (error) {
    console.error('Failed to close asset server:', error)
    process.exitCode = 1
  }
}

process.on('SIGINT', () => void shutdown())
process.on('SIGTERM', () => void shutdown())
