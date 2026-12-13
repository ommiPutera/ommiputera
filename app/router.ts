import { asyncContext } from 'remix/middleware/async-context'
import { compression } from 'remix/middleware/compression'
import { cop } from 'remix/middleware/cop'
import { render } from 'remix/middleware/render'
import { staticFiles } from 'remix/middleware/static'
import { createRouter, type RouterContext } from 'remix/router'

import controller from './actions/controller.tsx'
import { assets } from './assets.ts'
import { errors, notFoundPage } from './middleware/errors.ts'
import { contentSecurity, securityHeaders } from './middleware/headers.ts'
import { routes } from './routes.ts'

export const router = createRouter({
  defaultHandler: notFoundPage,
  middleware: [
    securityHeaders,
    errors,
    compression(),
    staticFiles('./public', { index: false, cacheControl: 'public, max-age=3600' }),
    cop(),
    asyncContext(),
    contentSecurity,
    render({ assets }),
  ],
})

export type AppContext = RouterContext<typeof router>

declare module 'remix' {
  interface RouterTypes {
    context: AppContext
  }
}

router.map(routes, controller)
