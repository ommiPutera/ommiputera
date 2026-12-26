import { clientEntry, on, type Handle } from 'remix/component'

import { chime } from './chime.ts'

// The top of BunyiBos' Beranda in a phone, after bunyibos.id (apps/site .../device.tsx and home.tsx). Three sales come in silently when it
// is first seen; each tap records one more and rings the bell. The total, that business and the line climb together. Sizes are in --u (surat.css), so nothing wraps differently.
const UNITS = [
  { img: 'nasi-padang', name: 'Nasi Padang', today: 1_180_000, sale: 150_000, by: 'Sari' },
  { img: 'sawit', name: 'Kebun Sawit', today: 2_450_000, sale: 1_240_000, by: 'Yon' },
  { img: 'laundry', name: 'Laundry', today: 280_000, sale: 85_000, by: 'Dewi' },
  { img: 'kos', name: 'Kos', today: 650_000, sale: 650_000, by: 'Andi' },
]
const MORNING = [180, 420, 520, 910, 1180, 1650, 2240, 3050, 3620, 4010, 4310, 4560] // thousands of rupiah per half hour, 08.00 to 14.00
const SLOTS = 24
const rp = (n: number) => 'Rp' + n.toLocaleString('id-ID')

const thousands = (n: number) => rp(Math.round(n / 1000) * 1000) // while climbing, only whole thousands

const WORDS = {
  id: { ring: 'Dengar bunyinya', again: 'Bunyikan lagi', quiet: 'Tidak terdengar? Naikkan volume HP Anda.', note: 'Angka di layar ini hanya ilustrasi.', label: 'Gambar layar BunyiBos di HP' },
  en: { ring: 'Hear it ring', again: 'Ring it again', quiet: 'Can’t hear it? Turn your volume up.', note: 'The numbers on this screen are only an illustration.', label: 'Picture of the BunyiBos screen on a phone' },
}

export const Phone = clientEntry(import.meta.url, function Phone(handle: Handle<{ lang: 'id' | 'en'; logo: string }>) {
  let sold = 0 // sales so far, silent ones included
  let taps = 0
  let rise = 1 // how far the last sale has climbed, 0 to 1
  let frame = 0
  let silent: ReturnType<typeof setTimeout>[] = []

  let sell = () => {
    sold++
    cancelAnimationFrame(frame)
    rise = 0
    let start = performance.now()
    let climb = (now: number) => {
      rise = 1 - (1 - Math.min(1, Math.max(0, now - start) / 700)) ** 3
      void handle.update()
      if (rise < 1) frame = requestAnimationFrame(climb)
    }
    frame = requestAnimationFrame(climb)
    void handle.update()
  }
  let ring = () => {
    silent.forEach(clearTimeout)
    chime(taps++ % 5)
    sell()
  }
  handle.queueTask(() => {
    let phone = document.querySelector('.phone')
    if (!phone) return
    let seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      seen.disconnect()
      if (!taps) silent = [700, 2300, 3900].map((ms) => setTimeout(sell, ms))
    }, { threshold: 0.6 })
    seen.observe(phone)
  })
  return () => {
    let w = WORDS[handle.props.lang]
    let times = (i: number) => Math.floor((sold + UNITS.length - 1 - i) / UNITS.length) // how often business i has sold
    let line = MORNING.map((n) => n * 1000)
    for (let s = 0; s < sold; s++) line.push(line[line.length - 1] + UNITS[s % UNITS.length].sale * (s === sold - 1 ? rise : 1))
    let total = line[line.length - 1]
    let shown = line.slice(-SLOTS)
    let x = (i: number) => +(i * (300 / (SLOTS - 1)) + 8).toFixed(1)
    let y = (v: number) => +(92 - (v / total) * 82).toFixed(1)
    let end = `${x(shown.length - 1)},${y(total)} ${x(shown.length - 1)},${y(total)}`
    let last = UNITS[(sold + UNITS.length - 1) % UNITS.length]
    let news = sold ? last : UNITS[0]
    return (
      <div class="ring">
        <div class="stage">
          {[0, 1].map((side) => (
            <svg key={`${side}-${taps}`} class={`sound ${side ? 'right' : 'left'}${taps ? ' on' : ''}`} viewBox="0 0 60 160" aria-hidden="true">
              <path d="M46 52q-12 28 0 56" /><path d="M30 36q-20 44 0 88" /><path d="M14 20q-28 60 0 120" />
            </svg>
          ))}
          <div class={taps ? `phone buzz${taps % 2}` : 'phone'} role="group" aria-label={w.label} lang="id">
            <span class="frame"><i></i></span>
            <div class="glass">
              <div class="sbar" aria-hidden="true">
                <b>14.02</b><i></i>
                <svg viewBox="0 0 68 14" fill="currentColor">
                  <rect x="0" y="9" width="3.2" height="4.5" rx="1" /><rect x="4.8" y="6.6" width="3.2" height="6.9" rx="1" /><rect x="9.6" y="3.8" width="3.2" height="9.7" rx="1" /><rect x="14.4" y="1" width="3.2" height="12.5" rx="1" />
                  <path d="M31.5 13.6 28.9 10.9a3.8 3.8 0 0 1 5.2 0zM27.6 9.5l-1.7-1.8a8.2 8.2 0 0 1 11.2 0l-1.7 1.8a5.8 5.8 0 0 0-7.8 0zM24.5 6.3 22.8 4.5a12.8 12.8 0 0 1 17.4 0l-1.7 1.8a10.3 10.3 0 0 0-14 0z" />
                  <rect x="43.6" y="1.6" width="21" height="11.2" rx="3.4" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="1.1" /><rect x="45.4" y="3.4" width="17.4" height="7.6" rx="1.9" />
                </svg>
              </div>
              <p class="who"><img src={handle.props.logo} width="28" height="28" alt="" /><b>Usaha Anda</b></p>
              <p class="lbl">Omzet hari ini · 14.02</p>
              <p class="big">{thousands(total)}</p>
              <p class="lbl">4 unit mencatat</p>
              <svg class="wave" viewBox="0 0 326 100" aria-hidden="true">
                <polyline points={shown.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
                <polyline class="rim" points={end} /><polyline class="pip" points={end} />
              </svg>
              <div class="kabar" role={taps ? 'status' : undefined}>
                <p key={sold} class={sold ? 'new' : undefined}>
                  <img src={`/img/surat/unit-${news.img}.webp`} width="34" height="34" alt="" />
                  <span><small>Baru masuk</small><b>+{rp(news.sale)}</b><small>{news.name} · {news.by}</small></span>
                </p>
              </div>
              <ul class="units">
                {UNITS.map((u, i) => (
                  <li key={u.img} class={sold && u === last ? 'hot' : undefined}><img src={`/img/surat/unit-${u.img}.webp`} width="24" height="24" alt="" /><small>{u.name}</small><b>{thousands(u.today + u.sale * (times(i) - (sold && u === last ? 1 - rise : 0)))}</b></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <button type="button" class="btn" mix={on('click', ring)}>
          {!taps && <svg class="point" viewBox="0 0 120 70" aria-hidden="true"><path pathLength="1" d="M4 50C36 62 74 52 104 18" /><path pathLength="1" d="M83 19 105 16 108 38" /></svg>}
          <svg class="bell" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></svg>
          {taps ? w.again : w.ring}
        </button>
        <p class="fine">{taps ? w.quiet : w.note}</p>
      </div>
    )
  }
})
