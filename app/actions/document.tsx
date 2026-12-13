import type { Handle, RemixNode } from 'remix/component'
import { ImportMap } from 'remix/component/server'
import { getContext } from 'remix/middleware/async-context'
import { getCspNonce } from 'remix/middleware/csp'

import { scriptEntry } from '../assets.ts'
import { staticUrl } from '../static-url.ts'

export interface DocumentProps {
  children?: RemixNode
  title: string
  description: string
}

export function Document(handle: Handle<DocumentProps>) {
  return () => {
    let { children, title, description } = handle.props
    let { href, importMap, preloads } = scriptEntry
    let nonce = getCspNonce(getContext())
    return (
      <html lang="id">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light dark" />
          <meta name="theme-color" content="#DADAD5" />
          <link rel="icon" type="image/jpeg" href="/img/ommi-putera.jpg" />
          {/* Self-hosted font (public/fonts): no Google request. */}
          <link rel="preload" href="/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
          <link rel="stylesheet" href={staticUrl('/fonts/fonts.css')} />
          <link rel="stylesheet" href={staticUrl('/halaman.css')} />
          <title>{title}</title>
          <meta name="description" content={description} />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:image" content="/img/ommi-putera.jpg" />
          <ImportMap value={importMap} nonce={nonce} />
          {preloads.map((preloadHref) => (
            <link key={preloadHref} rel="modulepreload" href={preloadHref} nonce={nonce} />
          ))}
          <script type="module" src={href} nonce={nonce}></script>
        </head>
        <body>{children}</body>
      </html>
    )
  }
}
