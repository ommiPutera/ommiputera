import { unsafeHTML, type Handle, type RemixNode } from 'remix/component'
import { ImportMap } from 'remix/component/server'
import { getContext } from 'remix/middleware/async-context'
import { getCspNonce } from 'remix/middleware/csp'

import { scriptEntry } from '../assets.ts'
import { readFileSync } from 'node:fs'


// Inlined: 1 KB of @font-face is cheaper than a render-blocking request.
const FONT_CSS = readFileSync(new URL('../../public/fonts/fonts.css', import.meta.url), 'utf8')

export interface DocumentProps {
  children?: RemixNode
  title: string
  description: string
  path?: string
  font?: string
  jsonLd?: object
  lang?: 'id' | 'en'
}

export const SITE = 'https://ommiputera.com'

export function Document(handle: Handle<DocumentProps>) {
  return () => {
    let { children, title, description, path = '/', font = 'dm-sans-latin', jsonLd, lang = 'id' } = handle.props
    let url = SITE + path
    let { href, importMap, preloads } = scriptEntry
    let nonce = getCspNonce(getContext())
    return (
      <html lang={lang}>
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light dark" />
          <meta name="theme-color" content="#ffffff" />
          <link rel="icon" type="image/png" href="/img/favicon.png" />
          <link rel="apple-touch-icon" href="/img/ommi-putera-192.png" />
          {/* Self-hosted font (public/fonts): no Google request. */}
          <link rel="preload" href={`/fonts/${font}.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />
          <style innerHTML={unsafeHTML(FONT_CSS)} />
          <title>{title}</title>
          <meta name="description" content={description} />
          <link rel="canonical" href={url} />
          {/* Both language versions of the homepage point at each other; other pages have one language. */}
          {(path === '/' || path === '/en') && <>
            <link rel="alternate" hrefLang="id" href={`${SITE}/`} />
            <link rel="alternate" hrefLang="en" href={`${SITE}/en`} />
            <link rel="alternate" hrefLang="x-default" href={`${SITE}/`} />
          </>}
          <meta property="og:type" content="website" />
          <meta property="og:locale" content={lang === 'en' ? 'en_US' : 'id_ID'} />
          <meta property="og:site_name" content="Ommi Putera" />
          <meta property="og:url" content={url} />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta property="og:image" content={`${SITE}/img/og.jpg`} />
          <meta property="og:image:width" content="1200" />
          <meta property="og:image:height" content="630" />
          <meta property="og:image:alt" content={lang === 'en' ? 'Ommi Putera, maker of BunyiBos and YangBiasa' : 'Ommi Putera, pembuat BunyiBos dan YangBiasa'} />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="author" content="Ommi Putera" />
          {/* Data terstruktur untuk mesin pencari dan asisten AI; isinya fakta yang sama dengan halaman. */}
          {jsonLd && <script type="application/ld+json" nonce={nonce} innerHTML={unsafeHTML(JSON.stringify(jsonLd).replace(/</g, '\\u003c'))} />}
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
