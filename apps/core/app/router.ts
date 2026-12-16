import { compression } from 'remix/middleware/compression'
import { cop } from 'remix/middleware/cop'
import { formData } from 'remix/middleware/form-data'
import { render } from 'remix/middleware/render'
import { staticFiles } from 'remix/middleware/static'
import { createRouter, type RouterContext } from 'remix/router'

import controller from './actions/controller.tsx'
import { access } from './middleware/access.ts'
import { errors, notFoundPage } from './middleware/errors.ts'
import { securityHeaders } from './middleware/headers.ts'
import { routes } from './routes.ts'

export const router = createRouter({
  defaultHandler: notFoundPage,
  // access before everything that serves content: only /health answers without Cloudflare Access.
  middleware: [securityHeaders, errors, access, compression(), staticFiles('./public', { index: false }), cop(), formData(), render()],
})

export type AppContext = RouterContext<typeof router>

declare module 'remix' {
  interface RouterTypes {
    context: AppContext
  }
}

router.map(routes, controller)
