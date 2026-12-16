import { unsafeHTML, type Handle } from 'remix/component'

import { Document } from '../document.tsx'
import { ABOUT_DESK, ABOUT_HP, LANDING_DESK, LANDING_HP } from './markup.ts'
import { PageBehavior } from './public/behavior.tsx'

// Boards "Ommiputera.com · desktop/HP" and "Tentang saya · desktop/HP": both copies ship, CSS shows one by width.
function Page(handle: Handle<{ title: string; description: string; desk: string; hp: string }>) {
  return () => {
    let { title, description, desk, hp } = handle.props
    return (
      <Document title={title} description={description}>
        <div class="v-desk" innerHTML={unsafeHTML(desk)} />
        <div class="v-hp" innerHTML={unsafeHTML(hp)} />
        <PageBehavior />
      </Document>
    )
  }
}

export function LandingPage() {
  return () => (
    <Page
      title="Ommi Putera · pembuat BunyiBos dan YangBiasa"
      description="Aplikasi kecil untuk usaha Anda, dibuat dan dirawat sendiri oleh Ommi Putera dari Kota Bengkulu. Yang membalas pesan Anda langsung saya."
      desk={LANDING_DESK}
      hp={LANDING_HP}
    />
  )
}

export function AboutPage() {
  return () => (
    <Page
      title="Tentang saya · Ommi Putera"
      description="Siapa Ommi Putera, apa yang saya kejar, dan janji yang saya pegang kepada pemilik usaha yang memakai aplikasi saya."
      desk={ABOUT_DESK}
      hp={ABOUT_HP}
    />
  )
}
