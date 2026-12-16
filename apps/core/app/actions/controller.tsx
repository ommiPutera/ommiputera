import type { RemixNode } from 'remix/component'
import { createController } from 'remix/router'

import { check, products, type Status } from '../data/products.ts'
import { queue } from '../data/queue.ts'
import { server } from '../data/server.ts'
import { localBypass } from '../middleware/access.ts'
import { routes } from '../routes.ts'
import { Document, type Page } from '../ui/document.tsx'
import type { AppContext } from '../router.ts'
import { DashboardPage } from './dashboard/page.tsx'
import { ProductsPage } from './products/page.tsx'
import { ServerPage } from './server/page.tsx'

// Every page shows the product list in the sidebar and a red dot on the rail, so every page checks the products.
async function page(context: AppContext, page: Page, title: string, body: (statuses: Status[]) => Promise<RemixNode> | RemixNode) {
  let statuses = await Promise.all(products().map(check))
  let alert: Page | undefined = statuses.some((s) => s.health === 'down') ? 'products' : undefined
  return context.render(
    <Document title={title} page={page} now={new Date()} local={localBypass(context.request)} statuses={statuses} alert={alert}>
      {await body(statuses)}
    </Document>,
  )
}

export default createController(routes, {
  actions: {
    home: (context) =>
      page(context, 'home', 'Dashboard', async (statuses) => {
        let info = await server()
        return <DashboardPage statuses={statuses} items={queue(statuses, info, new Date())} server={info} />
      }),
    products: (context) => page(context, 'products', 'Produk', (statuses) => <ProductsPage statuses={statuses} />),
    server: (context) => page(context, 'server', 'Server', async () => <ServerPage server={await server()} />),
    health: () => new Response('ok', { headers: { 'Content-Type': 'text/plain' } }),
  },
})
