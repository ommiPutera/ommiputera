import type { RemixNode } from 'remix/component'
import { redirect } from 'remix/response/redirect'
import { createController } from 'remix/router'

import { addTopup, canRecord, credit, MAX_TOPUP, parseEmails, topups } from '../data/email-credit.ts'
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

const emailOf = (statuses: Status[]) => statuses.find((s) => s.name === 'YangBiasa')?.stats?.email

// Every page shows the product list in the sidebar and a red dot on the rail, so every page checks the products.
async function page(context: AppContext, page: Page, title: string, body: (statuses: Status[]) => Promise<RemixNode> | RemixNode, status = 200) {
  let statuses = await Promise.all(products().map(check))
  let alert: Page | undefined = statuses.some((s) => s.health === 'down') ? 'products' : undefined
  return context.render(
    <Document title={title} page={page} now={new Date()} local={localBypass(context.request)} statuses={statuses} alert={alert}>
      {await body(statuses)}
    </Document>,
    { status },
  )
}

const productsPage = (context: AppContext, form: { error?: string; value?: string } = {}) =>
  page(
    context,
    'products',
    'Produk',
    async (statuses) => <ProductsPage statuses={statuses} credit={credit(await topups(), emailOf(statuses))} canRecord={canRecord()} {...form} />,
    form.error ? 400 : 200,
  )

export default createController(routes, {
  actions: {
    home: (context) =>
      page(context, 'home', 'Dashboard', async (statuses) => {
        let [info, list] = await Promise.all([server(), topups()])
        return <DashboardPage statuses={statuses} items={queue(statuses, info, new Date(), credit(list, emailOf(statuses)))} server={info} />
      }),
    products: (context) => productsPage(context),
    async emailTopup(context) {
      let raw = context.get(FormData).get('emails')
      let emails = parseEmails(raw)
      if (emails === null) return productsPage(context, { error: `Isi jumlah email, angka bulat 1 sampai ${MAX_TOPUP.toLocaleString('id-ID')}.`, value: String(raw ?? '') })
      if (!canRecord()) return productsPage(context, { error: 'CORE_DATA_DIR belum diisi.', value: String(emails) })
      // The counter is read now, so later sends are subtracted from this top-up and earlier ones are not.
      let email = emailOf(await Promise.all(products().filter((p) => p.name === 'YangBiasa').map(check)))
      if (!email) return productsPage(context, { error: 'Angka YangBiasa tidak terbaca, jadi top up belum dicatat. Coba lagi.', value: String(emails) })
      await addTopup(emails, email.sent)
      return redirect(`${routes.products.href()}#kredit-email`, 303)
    },
    server: (context) => page(context, 'server', 'Server', async () => <ServerPage server={await server()} />),
    health: () => new Response('ok', { headers: { 'Content-Type': 'text/plain' } }),
  },
})
