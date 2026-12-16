import { createController } from 'remix/router'

import { check, products } from '../data/products.ts'
import { localBypass } from '../middleware/access.ts'
import { routes } from '../routes.ts'
import { HomePage } from './home.tsx'

export default createController(routes, {
  actions: {
    async home(context) {
      let statuses = await Promise.all(products().map(check))
      return context.render(<HomePage statuses={statuses} now={new Date()} local={localBypass(context.request)} />)
    },
    health: () => new Response('ok', { headers: { 'Content-Type': 'text/plain' } }),
  },
})
