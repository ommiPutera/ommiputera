import { serve } from 'remix/node-fetch-server'

import { rememberPeer } from './app/middleware/access.ts'
import { router } from './app/router.ts'

const port = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : 44400

// No trustProxy: core keeps no per-client state, so it never needs the client address.
const server = await serve({
  port,
  fetch: (request, client) => {
    rememberPeer(request, client.address)
    return router.fetch(request)
  },
})

console.log(`core listening on http://localhost:${server.port}`)

let stopping = false
function shutdown() {
  void server.stop(stopping || process.env.NODE_ENV === 'development') // second signal forces
  stopping = true
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
