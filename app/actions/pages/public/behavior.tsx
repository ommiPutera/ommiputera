import { clientEntry, ref, type Handle } from 'remix/component'

import { DOT_OFF, DOT_ON, WA, keywordMatch, type Match } from './shared.ts'

// The boards' logic, bound to the data-* hooks scripts/halaman.ts leaves in the markup.
// Without JavaScript the page still reads fine: demos stay as drawn, WhatsApp links still work.
const THEMES = [['light', 'Terang'], ['dark', 'Gelap'], ['system', 'Sistem']] as const
type Theme = (typeof THEMES)[number][0]
const FEED: [string, number][] = [['Resto Padang', 1250000], ['Apotek Panam', 420000], ['Kebun Kampar', 28400000], ['Laundry Bersih', 85000], ['Kos Melati', 1500000]]
const rp = (n: number) => 'Rp' + n.toLocaleString('id-ID')
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const waText = (q: string, tail: string) => `${WA}?text=${encodeURIComponent(`Halo Ommi, masalah di usaha saya: ${q}\n\n${tail}`)}`

export const PageBehavior = clientEntry(import.meta.url, function PageBehavior(handle: Handle) {
  return () => (
    <span
      hidden
      mix={ref(() => {
        let signal = handle.signal
        let roots = [...document.querySelectorAll<HTMLElement>('.st[data-theme]')]
        for (let root of roots) bindDemos(root, signal)
        bindTheme(roots, signal)
        bindPhoneAnchors(signal)
      })}
    />
  )
})

function bindTheme(roots: HTMLElement[], signal: AbortSignal) {
  let saved = localStorage.getItem('tema')
  let theme: Theme = THEMES.some(([id]) => id === saved) ? (saved as Theme) : 'light'
  let paint = () => {
    let label = THEMES.find(([id]) => id === theme)![1]
    for (let root of roots) root.dataset.theme = theme
    document.querySelectorAll<HTMLElement>('[data-out="theme-label"]').forEach((el) => (el.textContent = label))
    document.querySelectorAll<HTMLElement>('[data-act="cycle-theme"]').forEach((el) => el.setAttribute('aria-label', `Tampilan: ${label}. Ketuk untuk ganti.`))
    // The page background behind the boards follows the theme too.
    document.body.style.background = getComputedStyle(roots[0] ?? document.body).getPropertyValue('--bg')
  }
  document.querySelectorAll('[data-act="cycle-theme"]').forEach((button) =>
    button.addEventListener('click', () => {
      theme = THEMES[(THEMES.findIndex(([id]) => id === theme) + 1) % THEMES.length][0]
      localStorage.setItem('tema', theme)
      paint()
    }, { signal }))
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint, { signal })
  paint()
}

// The phone copy has "-hp" ids; a link to /#harga from another page lands on the copy that is visible.
function bindPhoneAnchors(signal: AbortSignal) {
  let jump = () => {
    let id = location.hash.slice(1)
    if (!id || id.endsWith('-hp') || !matchMedia('(max-width: 899px)').matches) return
    document.getElementById(`${id}-hp`)?.scrollIntoView()
  }
  addEventListener('hashchange', jump, { signal })
  jump()
}

function bindDemos(root: HTMLElement, signal: AbortSignal) {
  let $ = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)
  let on = (sel: string, fn: (el: HTMLElement) => void) =>
    root.querySelectorAll<HTMLElement>(sel).forEach((el) => el.addEventListener('click', () => fn(el), { signal }))

  // BunyiBos: each tap "receives" money and plays the chime.
  let n = 0, total = 0, audio: AudioContext | undefined
  on('[data-act="ring"]', () => {
    let [unit, amount] = FEED[n % FEED.length]
    n++
    total += amount
    $('[data-out="total"]')!.textContent = rp(total)
    $('[data-out="count"]')!.textContent = `+${rp(amount)} dari ${unit}`
    try {
      audio ??= new AudioContext()
      let t = audio.currentTime
      ;[0, 0.09].forEach((d, i) => {
        let o = audio!.createOscillator(), g = audio!.createGain()
        o.frequency.value = 660 * (i ? 1.5 : 1)
        g.gain.setValueAtTime(0.0001, t + d)
        g.gain.exponentialRampToValueAtTime(0.3, t + d + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.5)
        o.connect(g).connect(audio!.destination)
        o.start(t + d)
        o.stop(t + d + 0.55)
      })
    } catch {}
  })

  // YangBiasa: each tap adds a stamp; the eleventh starts a fresh card.
  let stamps = 3
  on('[data-act="stamp"]', () => {
    stamps = stamps >= 10 ? 0 : stamps + 1
    $('[data-out="stamps"]')!.textContent = String(stamps)
    root.querySelectorAll<HTMLElement>('[data-dot]').forEach((dot, i) => dot.setAttribute('style', i < stamps ? DOT_ON : DOT_OFF))
    $('[data-out="stamp-label"]')!.textContent = stamps >= 10 ? 'Penuh! Pelanggan dapat 1 kopi gratis.' : `Tinggal ${10 - stamps} lagi untuk 1 kopi gratis`
  })

  // "Ceritakan masalah".
  let input = $<HTMLTextAreaElement>('[data-in="q"]')
  if (!input) return
  let show = (name: string, visible: boolean) => {
    let el = $(`[data-show="${name}"]`)
    if (el) { el.hidden = !visible; el.style.display = visible ? 'contents' : '' }
  }
  let reqId = 0
  let run = async (q: string) => {
    let id = ++reqId
    let story = q.trim()
    show('showEmptyHint', story.length < 6)
    show('hasMatch', false)
    show('noMatch', false)
    if (story.length < 6) return
    let button = $<HTMLButtonElement>('[data-act="search"]')!
    button.disabled = true
    button.setAttribute('aria-busy', 'true')
    $('[data-out="search-label"]')!.textContent = 'Sedang mencari…'
    let result: { source: string; matches: Match[] }
    try {
      let res = await fetch('/cocokkan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ story }), signal })
      if (!res.ok) throw new Error(String(res.status))
      result = await res.json()
    } catch {
      if (signal.aborted) return
      result = { source: 'kata', matches: keywordMatch(story) }
    }
    if (id !== reqId) return
    button.disabled = false
    button.removeAttribute('aria-busy')
    $('[data-out="search-label"]')!.textContent = 'Carikan solusinya'
    let tpl = $<HTMLTemplateElement>('template[data-tpl="match"]')!.innerHTML
    $('[data-out="matches"]')!.innerHTML = result.matches
      .map((m) => tpl.replace(/%(\w+)%/g, (_, k: keyof Match) => esc(String(m[k] ?? ''))))
      .join('')
    $('[data-out="source"]')!.textContent = result.source === 'ai'
      ? 'Saran ini disusun otomatis dari cerita Anda. Kalau ragu, tanya saya langsung.'
      : 'Saran ini dari pencocokan kata kunci. Kalau ragu, tanya saya langsung.'
    let links: Record<string, string> = {
      ask: waText(story, 'Apakah produk Anda cocok untuk ini?'),
      pay: waText(story, 'Belum ada produk yang pas. Saya siap membayar untuk solusinya, mari bahas biayanya.'),
      use: waText(story, 'Belum ada produk yang pas. Saya mau ikut memakai solusinya kalau sudah ada.'),
    }
    root.querySelectorAll<HTMLAnchorElement>('[data-wa]').forEach((a) => (a.href = links[a.dataset.wa!] ?? WA))
    show('hasMatch', result.matches.length > 0)
    show('noMatch', result.matches.length === 0)
  }
  on('[data-act="search"]', () => void run(input.value))
  on('[data-example]', (el) => {
    input.value = el.dataset.example!
    void run(input.value)
  })
  input.addEventListener('input', () => {
    show('showEmptyHint', false)
    show('hasMatch', false)
    show('noMatch', false)
  }, { signal })
}
