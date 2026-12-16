import { clientEntry, ref, type Handle } from 'remix/component'

import { isMessage, isStory, NOT_A_MESSAGE, NOT_A_STORY, type Match } from './shared.ts'

// Which device "Ikuti ..." names; null keeps the server's "Ikuti perangkat".
export function deviceName(ua: string, touchPoints: number, mobileHint: boolean | undefined, finePointer: boolean): 'HP' | 'tablet' | 'laptop' | null {
  if (mobileHint) return 'HP'
  if (/iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1) || (/Android/i.test(ua) && !/Mobi/i.test(ua))) return 'tablet'
  if (/Mobi|iPhone|Android/i.test(ua)) return 'HP'
  if (finePointer) return 'laptop'
  return null
}

// Homepage hero behaviour: remembers the Terang/Gelap/Ikuti perangkat choice (colours switch in CSS via :has(), so it works before this loads),
// names the device in "Ikuti ...", and fades the "Gulir ke bawah" hint once the visitor scrolls, opens the sheets, and runs the "Ceritakan masalah" chat.
// Same localStorage key as the theme button on /tentang, so one choice holds for both pages.
export const HeroBehavior = clientEntry(import.meta.url, function HeroBehavior(handle: Handle) {
  return () => (
    <span
      hidden
      mix={ref(() => {
        let saved = document.getElementById(`mode-${localStorage.getItem('tema')}`)
        if (saved instanceof HTMLInputElement) saved.checked = true
        let device = deviceName(navigator.userAgent, navigator.maxTouchPoints, (navigator as { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile, matchMedia('(pointer: fine)').matches)
        let label = document.querySelector('[data-out="device"]')
        if (device && label) label.textContent = `Ikuti ${device}`
        document.querySelectorAll<HTMLInputElement>('input[name="mode"]').forEach((radio) =>
          radio.addEventListener('change', () => localStorage.setItem('tema', radio.value), { signal: handle.signal }))
        let hint = document.querySelector('.more')
        let sync = () => hint?.classList.toggle('gone', scrollY > 40)
        addEventListener('scroll', sync, { passive: true, signal: handle.signal })
        sync()
        // Sheets open from buttons, including the ones the AI reply adds later, so the listener is delegated.
        document.addEventListener('click', (e) => {
          let b = (e.target as Element).closest<HTMLElement>('[data-open]')
          if (b) (document.getElementById(b.dataset.open!) as HTMLDialogElement | null)?.showModal()
        }, { signal: handle.signal })
        storyChat(handle.signal)
        heroChat(handle.signal)
        openChat(handle.signal)
        pauseWall(handle.signal)
        jumpMenu(handle.signal)
        // A click outside the sheet closes it. On desktop the page beside the sheet stays visible, so the click
        // also reaches what was under the pointer: another "Baca selengkapnya" opens its sheet in one click.
        let beside = matchMedia('(min-width: 801px)')
        for (let d of document.querySelectorAll('dialog'))
          d.addEventListener('click', (e) => {
            if (e.target !== d) return
            d.close()
            if (!beside.matches) return
            let hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('a,button,summary,label')
            hit?.click()
          }, { signal: handle.signal })
      })}
    />
  )
})


// "Ceritakan masalah": the AI (POST /cocokkan) answers first. A fitting product is offered with its sheet;
// otherwise the visitor may send the story as a product idea (POST /ide), which shows up in core.
function storyChat(signal: AbortSignal) {
  let $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T | null
  let input = $<HTMLTextAreaElement>('cerita-isi'), ask = $<HTMLButtonElement>('cerita-tanya'), sheet = document.getElementById('d-cerita') as HTMLDialogElement | null
  if (!input || !ask || !sheet) return
  let quote = $('cerita-kutip')!
  let text = $('cerita-teks')!, source = $('cerita-sumber')!, list = $<HTMLUListElement>('cerita-cocok')!, wa = $<HTMLAnchorElement>('cerita-wa')!
  let openIdea = $<HTMLButtonElement>('cerita-ide-buka')!, form = $<HTMLFormElement>('cerita-ide')!, phone = $<HTMLInputElement>('cerita-nomor')!, nameInput = $<HTMLInputElement>('cerita-nama')!, msg = $('cerita-pesan')!
  let reply = $('cerita-balas')!, steps = [...$('cerita-proses')!.children] as HTMLLIElement[]
  let asked = '', answeredAt = 0
  // One process step: state (pending/active/done/fail) and the real detail under its label.
  let step = (i: number, state: 'pending' | 'active' | 'done' | 'fail', detail = '') => {
    steps[i].dataset.s = state
    steps[i].querySelector('small')!.textContent = detail
  }
  // Short pause so each step can be read; the times shown are measured, not this pause.
  let beat = () => new Promise((r) => setTimeout(r, 350))
  let secs = (ms: number) => `${(ms / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} dtk`
  let reset = (line: string) => {
    text.textContent = line
    list.replaceChildren(); source.textContent = ''; openIdea.hidden = true; form.hidden = true; msg.textContent = ''
  }

  input.addEventListener('input', () => {
    input.setCustomValidity('')
    let t = input.value.trim()
    wa.dataset.chat = t ? `Masalah usaha saya: ${t}` : ''
  }, { signal })

  ask.addEventListener('click', async () => {
    let story = input.value.trim()
    input.setCustomValidity(story.length < 6 ? 'Ceritakan sedikit lebih panjang dulu, minimal satu kalimat.' : !isStory(story) ? NOT_A_STORY : '')
    if (!input.reportValidity()) return
    ask.setAttribute('aria-busy', 'true'); ask.disabled = true
    quote.textContent = story
    reset('')
    reply.hidden = true
    steps[3].hidden = true
    steps.forEach((_, i) => step(i, 'pending'))
    if (!sheet.open) sheet.showModal()
    step(0, 'active')
    await beat()
    step(0, 'done', `${story.length} huruf`)
    step(1, 'active', 'Menunggu jawaban asisten…')
    let started = performance.now()
    let result: { source: string; matches: Match[] } = { source: 'kata', matches: [] }
    let failed = false
    try {
      let res = await fetch('/cocokkan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ story }), signal })
      if (res.ok) result = await res.json()
      else failed = true
    } catch {
      if (signal.aborted) return
      failed = true
    }
    let took = secs(performance.now() - started)
    await beat()
    step(1, 'done', failed ? `Asisten tidak terjangkau, jadi tidak ada yang dicocokkan · ${took}`
      : result.source === 'ai' ? `Dibaca AI · ${took}` : `AI sedang tidak tersedia, dicocokkan lewat kata kunci · ${took}`)
    step(2, 'active')
    await beat()
    let names = result.matches.map((m) => m.name)
    step(2, 'done', names.length ? `${names.length} aplikasi cocok: ${names.join(' dan ')}` : 'Belum ada aplikasi yang cocok')
    reply.hidden = false
    asked = story
    answeredAt = performance.now()
    ask.removeAttribute('aria-busy'); ask.disabled = false
    source.textContent = result.source === 'ai' ? 'dijawab AI' : 'dicocokkan otomatis'
    if (result.matches.length) {
      text.textContent = result.matches.length > 1 ? 'Dua aplikasi saya bisa membantu:' : 'Ini yang menurut saya cocok:'
      list.replaceChildren(...result.matches.map(matchItem))
      openIdea.hidden = false
    } else {
      text.textContent = 'Belum ada aplikasi saya yang cocok untuk masalah ini. Boleh saya catat sebagai ide aplikasi berikutnya? Ommi membacanya sendiri.'
      form.hidden = false
    }
  }, { signal })

  openIdea.addEventListener('click', () => { openIdea.hidden = true; form.hidden = false; nameInput.focus() }, { signal })

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    let button = form.querySelector('button')!
    button.disabled = true; button.setAttribute('aria-busy', 'true')
    msg.textContent = ''
    let contact = phone.value.trim(), name = nameInput.value.trim()
    steps[3].hidden = false
    step(3, 'active')
    try {
      let res = await fetch('/ide', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: asked || input.value.trim(), name, contact, website: $<HTMLInputElement>('cerita-web')!.value, ms: Math.round(performance.now() - answeredAt) }), signal })
      let body = await res.json().catch(() => ({})) as { error?: string }
      if (!res.ok) throw new Error(body.error ?? 'Belum terkirim. Coba lagi sebentar lagi.')
      step(3, 'done', contact ? `Tersimpan, dengan ${name ? 'nama dan ' : ''}nomor WhatsApp Anda` : name ? 'Tersimpan, dengan nama Anda' : 'Tersimpan, tanpa nama dan nomor')
      // The form stays (hidden) so a second story can be sent the same way.
      form.hidden = true; list.replaceChildren(); openIdea.hidden = true; phone.value = ''; nameInput.value = ''
      text.textContent = `Terima kasih${name ? `, ${name}` : ''}, idenya sudah sampai ke saya.${contact ? ' Kalau saya kerjakan, saya kabari lewat WhatsApp.' : ''}`
      button.disabled = false; button.removeAttribute('aria-busy')
    } catch (error) {
      if (signal.aborted) return
      step(3, 'fail', 'Belum tersimpan')
      msg.textContent = error instanceof TypeError ? 'Belum terkirim. Coba lagi sebentar lagi.' : String((error as Error).message)
      button.disabled = false; button.removeAttribute('aria-busy')
    }
  }, { signal })
}

// One offered product: logo, the AI's reason, and buttons to its sheet and site. Built with textContent: the reason is AI output.
function matchItem(m: Match) {
  let li = document.createElement('li')
  let id = m.name.toLowerCase()
  for (let [cls, file] of [['on-light', `${id}-logo.webp`], ['on-dark', `${id}-logo-gelap.webp`]]) {
    li.append(Object.assign(document.createElement('img'), { className: cls, src: `/img/logo/${file}`, alt: m.name }))
  }
  li.append(Object.assign(document.createElement('p'), { textContent: m.why }))
  let row = document.createElement('div')
  let more = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Baca selengkapnya' })
  more.dataset.open = `d-${id}`
  row.append(more, Object.assign(document.createElement('a'), { href: m.url, textContent: `Buka ${m.url.replace('https://', '')} →` }))
  li.append(row)
  return li
}

// Hero chat box: the message goes to core's inbox (POST /pesan), not straight to WhatsApp; Ommi replies there.
// Name and number fields appear once the visitor starts typing; a sent message stays as a bubble on the right.
function heroChat(signal: AbortSignal) {
  let form = document.getElementById('chat-form') as HTMLFormElement | null
  if (!form) return
  let $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  let text = $<HTMLTextAreaElement>('chat-isi'), more = $('chat-more'), name = $<HTMLInputElement>('chat-nama')
  let phone = $<HTMLInputElement>('chat-nomor'), status = $('chat-status'), log = $('chat-log'), send = form.querySelector<HTMLButtonElement>('.send')!
  let startedAt = 0
  let fail = (el: HTMLElement, message: string) => { status.textContent = message; el.setAttribute('aria-invalid', 'true'); el.focus() }

  // Safari and Firefox lack field-sizing: grow the box with its text here instead.
  let grow = CSS.supports('field-sizing', 'content') ? () => {} : () => { text.style.height = 'auto'; text.style.height = `${Math.min(text.scrollHeight, 160)}px` }
  text.addEventListener('input', () => {
    grow()
    text.removeAttribute('aria-invalid'); phone.removeAttribute('aria-invalid')
    if (!startedAt) startedAt = performance.now()
    more.hidden = false
    status.textContent = ''
  }, { signal })
  // Enter sends, Shift+Enter makes a new line, as in chat apps.
  text.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit() }
  }, { signal })

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    let body = text.value.trim()
    if (!body) return fail(text, 'Tulis pesannya dulu.')
    if (!isMessage(body)) return fail(text, NOT_A_MESSAGE)
    more.hidden = false
    if (!phone.value.trim()) return fail(phone, 'Isi nomor WhatsApp supaya saya bisa membalas.')
    send.disabled = true
    status.textContent = ''
    try {
      let res = await fetch('/pesan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
        body: JSON.stringify({ text: body, name: name.value, contact: phone.value, website: $<HTMLInputElement>('chat-web').value, ms: Math.round(performance.now() - startedAt) }),
      })
      let reply = await res.json().catch(() => ({})) as { error?: string }
      if (!res.ok) throw new Error(reply.error ?? 'Belum terkirim. Coba lagi sebentar lagi.')
      log.append(
        Object.assign(document.createElement('p'), { className: 'msg me', textContent: body }),
        Object.assign(document.createElement('span'), { className: 'me-meta', textContent: `Terkirim ✓ · saya balas lewat WhatsApp ke ${phone.value.trim()}` }),
      )
      text.value = ''
      grow()
      startedAt = 0
      more.hidden = true
      status.textContent = 'Pesan sudah masuk ke saya. Belum ada balasan dalam 1 hari? Kirim lagi di sini.'
    } catch (error) {
      if (signal.aborted) return
      status.textContent = error instanceof TypeError ? 'Belum terkirim. Periksa koneksi, lalu coba lagi.' : (error as Error).message
    } finally {
      send.disabled = false
    }
  }, { signal })
}

// Every "chat me" link opens the hero chat box instead of WhatsApp: messages go to core's inbox, Ommi replies on WhatsApp.
// data-chat holds a starter text, used only when the visitor has not typed anything yet.
function openChat(signal: AbortSignal) {
  document.addEventListener('click', (e) => {
    let link = (e.target as Element).closest<HTMLElement>('[data-chat]')
    let box = document.getElementById('chat'), text = document.getElementById('chat-isi') as HTMLTextAreaElement | null
    if (!link || !box || !text) return
    e.preventDefault()
    document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close())
    let still = matchMedia('(prefers-reduced-motion: reduce)').matches
    box.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' })
    if (!text.value.trim() && link.dataset.chat) text.value = link.dataset.chat
    text.focus({ preventScroll: true })
    text.setSelectionRange(text.value.length, text.value.length)
    if (text.value) text.dispatchEvent(new Event('input'))
    box.classList.remove('ping'); void box.offsetWidth; box.classList.add('ping')
  }, { signal })
}

// The screenshot wall animates forever; stop it while it is scrolled out of view so phones do not spend battery on it.
function pauseWall(signal: AbortSignal) {
  let wall = document.querySelector<HTMLElement>('.wall')
  if (!wall || !('IntersectionObserver' in window)) return
  let watch = new IntersectionObserver(([e]) => wall.classList.toggle('still', !e.isIntersecting))
  watch.observe(wall)
  signal.addEventListener('abort', () => watch.disconnect())
}

// The section menu is a <details>: close it after a jump, on Escape, and on a click anywhere else.
function jumpMenu(signal: AbortSignal) {
  let menu = document.getElementById('jump') as HTMLDetailsElement | null
  if (!menu) return
  let close = () => { menu.open = false }
  menu.querySelector('nav')!.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) close() }, { signal })
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target as Node)) close() }, { signal })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) { close(); menu.querySelector('summary')!.focus() }
  }, { signal })
}
