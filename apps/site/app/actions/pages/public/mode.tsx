import { clientEntry, ref, type Handle } from 'remix/component'

import { isMessage, isStory, NOT_A_MESSAGE, NOT_A_MESSAGE_EN, NOT_A_STORY, NOT_A_STORY_EN, type Match } from './shared.ts'

// The page's language (/en sets <html lang="en">) picks each client-side text: t(indonesian, english).
const t = (id: string, en: string) => document.documentElement.lang === 'en' ? en : id
const lang = () => document.documentElement.lang === 'en' ? 'en' : 'id'

// Which device "Ikuti ..." names; null keeps the server's "Ikuti perangkat".
export function deviceName(ua: string, touchPoints: number, mobileHint: boolean | undefined, finePointer: boolean): 'HP' | 'tablet' | 'laptop' | null {
  if (mobileHint) return 'HP'
  if (/iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1) || (/Android/i.test(ua) && !/Mobi/i.test(ua))) return 'tablet'
  if (/Mobi|iPhone|Android/i.test(ua)) return 'HP'
  if (finePointer) return 'laptop'
  return null
}

const keepTheme = (value: string) => { document.cookie = `tema=${value}; Max-Age=31536000; Path=/; SameSite=Lax` }

// Homepage hero behaviour: remembers the Terang/Gelap/Ikuti perangkat choice (colours switch in CSS via :has(), so it works before this loads),
// names the device in "Ikuti ...", and fades the "Gulir ke bawah" hint once the visitor scrolls, opens the sheets, and runs the "Ceritakan masalah" chat.
// The choice is kept in the "tema" cookie, which the server reads to render the right radio before paint.
export const HeroBehavior = clientEntry(import.meta.url, function HeroBehavior(handle: Handle) {
  return () => (
    <span
      hidden
      mix={ref(() => {
        // The theme now lives in a cookie the server reads; an older localStorage choice moves over once.
        let old = localStorage.getItem('tema'), saved = old && document.getElementById(`mode-${old}`)
        if (saved instanceof HTMLInputElement) { saved.checked = true; keepTheme(old!) }
        localStorage.removeItem('tema')
        let device = deviceName(navigator.userAgent, navigator.maxTouchPoints, (navigator as { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile, matchMedia('(pointer: fine)').matches)
        if (device) document.querySelectorAll('[data-out="device"]').forEach((label) => { label.textContent = t(`Ikuti ${device}`, `Match ${device === 'HP' ? 'phone' : device}`) })
        // A language link also remembers the choice for a year, so "/" stops guessing from the country.
        document.querySelectorAll<HTMLAnchorElement>('[data-bahasa]').forEach((a) =>
          a.addEventListener('click', () => { document.cookie = `bahasa=${a.dataset.bahasa}; Max-Age=31536000; Path=/; SameSite=Lax` }, { signal: handle.signal }))
        document.querySelectorAll<HTMLInputElement>('input[name="mode"]').forEach((radio) =>
          radio.addEventListener('change', () => keepTheme(radio.value), { signal: handle.signal }))
        let hint = document.querySelector('.more')
        let sync = () => hint?.classList.toggle('gone', scrollY > 40)
        addEventListener('scroll', sync, { passive: true, signal: handle.signal })
        sync()
        // Sheets open from buttons, including the ones the AI reply adds later, so the listener is delegated.
        document.addEventListener('click', (e) => {
          let b = (e.target as Element).closest<HTMLElement>('[data-open]')
          if (b) (document.getElementById(b.dataset.open!) as HTMLDialogElement | null)?.showModal()
        }, { signal: handle.signal })
        // Bagikan di sheet produk: menu bagikan bawaan HP; di laptop tautannya disalin.
        document.addEventListener('click', async (e) => {
          let b = (e.target as Element).closest<HTMLElement>('[data-share]')
          if (!b) return
          let url = b.dataset.share!
          if (navigator.share) return navigator.share({ title: b.dataset.title, url }).catch(() => {})
          await navigator.clipboard?.writeText(url).catch(() => {})
          let label = b.querySelector('span')!, was = label.textContent
          label.textContent = b.dataset.done!
          setTimeout(() => { label.textContent = was }, 1800)
        }, { signal: handle.signal })
        storyChat(handle.signal)
        heroChat(handle.signal)
        openChat(handle.signal)
        pauseWall(handle.signal)
        presence(handle.signal)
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
  let secs = (ms: number) => `${(ms / 1000).toLocaleString(t('id-ID', 'en-US'), { maximumFractionDigits: 1 })} ${t('dtk', 's')}`
  let reset = (line: string) => {
    text.textContent = line
    list.replaceChildren(); source.textContent = ''; openIdea.hidden = true; form.hidden = true; msg.textContent = ''
  }

  input.addEventListener('input', () => {
    input.setCustomValidity('')
    let v = input.value.trim()
    wa.dataset.chat = v ? t(`Masalah usaha saya: ${v}`, `My business problem: ${v}`) : ''
  }, { signal })

  ask.addEventListener('click', async () => {
    let story = input.value.trim()
    input.setCustomValidity(story.length < 6 ? t('Ceritakan sedikit lebih panjang dulu, minimal satu kalimat.', 'Tell me a little more first, at least one sentence.') : !isStory(story) ? t(NOT_A_STORY, NOT_A_STORY_EN) : '')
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
    step(0, 'done', t(`${story.length} huruf`, `${story.length} characters`))
    step(1, 'active', t('Menunggu jawaban asisten…', 'Waiting for the assistant…'))
    let started = performance.now()
    let result: { source: string; matches: Match[] } = { source: 'kata', matches: [] }
    let failed = false
    try {
      let res = await fetch('/cocokkan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ story, lang: lang() }), signal })
      if (res.ok) result = await res.json()
      else failed = true
    } catch {
      if (signal.aborted) return
      failed = true
    }
    let took = secs(performance.now() - started)
    await beat()
    step(1, 'done', failed ? t(`Asisten tidak terjangkau, jadi tidak ada yang dicocokkan · ${took}`, `Could not reach the assistant, so nothing was matched · ${took}`)
      : result.source === 'ai' ? t(`Dibaca AI · ${took}`, `Read by AI · ${took}`) : t(`AI sedang tidak tersedia, dicocokkan lewat kata kunci · ${took}`, `AI is unavailable right now, matched by keywords · ${took}`))
    step(2, 'active')
    await beat()
    let names = result.matches.map((m) => m.name)
    step(2, 'done', names.length ? t(`${names.length} aplikasi cocok: ${names.join(' dan ')}`, `${names.length} ${names.length > 1 ? 'apps fit' : 'app fits'}: ${names.join(' and ')}`) : t('Belum ada aplikasi yang cocok', 'No app fits yet'))
    reply.hidden = false
    asked = story
    answeredAt = performance.now()
    ask.removeAttribute('aria-busy'); ask.disabled = false
    source.textContent = result.source === 'ai' ? t('dijawab AI', 'answered by AI') : t('dicocokkan otomatis', 'matched automatically')
    if (result.matches.length) {
      text.textContent = result.matches.length > 1 ? t('Dua aplikasi saya bisa membantu:', 'Two of my apps can help:') : t('Ini yang menurut saya cocok:', 'This is the one I think fits:')
      list.replaceChildren(...result.matches.map(matchItem))
      openIdea.hidden = false
    } else {
      text.textContent = t('Belum ada aplikasi saya yang cocok untuk masalah ini. Boleh saya catat sebagai ide aplikasi berikutnya? Pak Ommi membacanya sendiri.', 'None of my apps fits this problem yet. May I note it as an idea for my next app? Ommi reads every one himself.')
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
      let res = await fetch('/ide', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: asked || input.value.trim(), name, contact, website: $<HTMLInputElement>('cerita-web')!.value, ms: Math.round(performance.now() - answeredAt), lang: lang() }), signal })
      let body = await res.json().catch(() => ({})) as { error?: string }
      if (!res.ok) throw new Error(body.error ?? t('Belum terkirim. Coba lagi sebentar lagi.', 'Not sent yet. Please try again shortly.'))
      step(3, 'done', contact ? t(`Tersimpan, dengan ${name ? 'nama dan ' : ''}nomor Anda`, `Saved, with your ${name ? 'name and ' : ''}number`) : name ? t('Tersimpan, dengan nama Anda', 'Saved, with your name') : t('Tersimpan, tanpa nama dan nomor', 'Saved, without a name or number'))
      // The form stays (hidden) so a second story can be sent the same way.
      form.hidden = true; list.replaceChildren(); openIdea.hidden = true; phone.value = ''; nameInput.value = ''
      text.textContent = t(`Terima kasih${name ? `, ${name}` : ''}, idenya sudah sampai ke saya.${contact ? ' Kalau saya kerjakan, saya kabari ke nomor Anda.' : ''}`, `Thank you${name ? `, ${name}` : ''}, your idea has reached me.${contact ? ' If I build it, I will let you know at your number.' : ''}`)
      button.disabled = false; button.removeAttribute('aria-busy')
    } catch (error) {
      if (signal.aborted) return
      step(3, 'fail', t('Belum tersimpan', 'Not saved'))
      msg.textContent = error instanceof TypeError ? t('Belum terkirim. Coba lagi sebentar lagi.', 'Not sent yet. Please try again shortly.') : String((error as Error).message)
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
  let more = Object.assign(document.createElement('button'), { type: 'button', textContent: t('Baca selengkapnya', 'Read more') })
  more.dataset.open = `d-${id}`
  row.append(more, Object.assign(document.createElement('a'), { href: m.url, textContent: `${t('Buka', 'Open')} ${m.url.replace('https://', '')} →` }))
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
  let fail = (el: HTMLElement, message: string) => { status.classList.remove('ok'); status.textContent = message; el.setAttribute('aria-invalid', 'true'); el.focus() }

  // The conversation lives in this browser only: the thread token (the key to Ommi's replies) plus name and number to reuse.
  type Saved = { thread: string; name: string; contact: string }
  let saved = (() => { try { return JSON.parse(localStorage.getItem('utas') ?? 'null') as Saved | null } catch { return null } })()
  // A private link from another phone (#utas=<token>) opens that conversation here; the fragment is dropped from the address at once.
  let fromLink = /^#utas=([A-Za-z0-9_-]{22})$/.exec(location.hash)?.[1]
  if (fromLink) {
    history.replaceState(null, '', location.pathname + location.search)
    // Never swap an existing conversation silently: a link from someone else could otherwise redirect this visitor's chat.
    let swap = !saved || saved.thread === fromLink || confirm(t('Tautan ini membuka percakapan lain. Ganti percakapan di HP ini dengan yang dari tautan?', 'This link opens a different conversation. Replace the conversation on this phone with the one from the link?'))
    if (swap && saved?.thread !== fromLink) saved = { thread: fromLink, name: '', contact: '' }
    if (swap) try { localStorage.setItem('utas', JSON.stringify(saved)) } catch {}
    document.getElementById('chat')?.scrollIntoView({ block: 'center' })
  }
  if (saved) { name.value = saved.name; phone.value = saved.contact }
  let link = $<HTMLButtonElement>('chat-link')
  link.hidden = !saved
  link.addEventListener('click', async () => {
    if (!saved) return
    let url = `${location.origin}${location.pathname}#utas=${saved.thread}`
    let ok = await navigator.clipboard?.writeText(url).then(() => true, () => false)
    status.classList.add('ok')
    status.textContent = ok ? link.dataset.copied! : `${link.dataset.manual} ${url}`
  }, { signal })
  let shown = ''
  let bubble = (who: 'me' | 'ommi', body: string) => Object.assign(document.createElement('p'), { className: `msg ${who}`, textContent: body })
  let meta = (cls: string, body: string) => Object.assign(document.createElement('span'), { className: cls, textContent: body })
  let draw = (lines: { from: 'tamu' | 'ommi'; at: string; text: string }[]) => {
    let key = JSON.stringify(lines)
    if (key === shown) return
    shown = key
    log.replaceChildren(...lines.flatMap((l) => l.from === 'ommi'
      ? [bubble('ommi', l.text), meta('ommi-meta', `${t('Pak Ommi', 'Ommi')} · ${new Date(l.at).toLocaleString(lang() === 'en' ? 'en-GB' : 'id-ID', { dateStyle: 'medium', timeStyle: 'short' })}`)]
      : [bubble('me', l.text)]))
    // Honest when Ommi is away (presence dot off): the message is kept, no reply time is promised.
    let away = !document.querySelector('.chat-top.on')
    if (lines.at(-1)?.from === 'tamu') log.append(meta('me-meta', away
      ? t('Terkirim ✓ · Pak Ommi sedang offline; pesan tersimpan, balasannya muncul di sini', 'Sent ✓ · Ommi is offline; your message is kept and his reply will show up here')
      : t('Terkirim ✓ · balasan saya muncul di sini', 'Sent ✓ · my reply will show up here')))
    let pane = log.parentElement!
    pane.scrollTop = pane.scrollHeight
  }
  let refresh = async (force = false) => {
    if (!saved || (!force && document.hidden)) return
    let res = await fetch(`/pesan/${saved.thread}`, { signal }).catch(() => null)
    let got = res?.ok ? await res.json().catch(() => null) as { lines?: [] } | null : null
    if (got?.lines?.length) draw(got.lines)
  }
  void refresh(true)
  // shortcut: polls every 20 s while the tab is visible; switch to server-sent events if many visitors keep the page open.
  let timer = setInterval(() => refresh(), 20_000)
  signal.addEventListener('abort', () => clearInterval(timer))
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh() }, { signal })

  // Safari and Firefox lack field-sizing: grow the box with its text here instead.
  let grow = CSS.supports('field-sizing', 'content') ? () => {} : () => { text.style.height = 'auto'; text.style.height = `${Math.min(text.scrollHeight, 160)}px` }
  text.addEventListener('input', () => {
    grow()
    text.removeAttribute('aria-invalid'); phone.removeAttribute('aria-invalid')
    if (!startedAt) startedAt = performance.now()
    if (!saved) more.hidden = false
    status.textContent = ''; status.classList.remove('ok')
  }, { signal })
  // Enter sends, Shift+Enter makes a new line, as in chat apps.
  text.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit() }
  }, { signal })

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    let body = text.value.trim()
    if (!body) return fail(text, t('Tulis pesannya dulu.', 'Write your message first.'))
    if (!isMessage(body)) return fail(text, t(NOT_A_MESSAGE, NOT_A_MESSAGE_EN))
    more.hidden = false
    if (!phone.value.trim()) return fail(phone, t('Isi nomor WhatsApp supaya saya bisa membalas.', 'Add your WhatsApp number so I can reply.'))
    send.disabled = true
    status.textContent = ''; status.classList.remove('ok')
    try {
      let res = await fetch('/pesan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
        body: JSON.stringify({ text: body, name: name.value, contact: phone.value, thread: saved?.thread, website: $<HTMLInputElement>('chat-web').value, ms: Math.round(performance.now() - startedAt), lang: lang() }),
      })
      let reply = await res.json().catch(() => ({})) as { error?: string; thread?: string }
      if (!res.ok) throw new Error(reply.error ?? t('Belum terkirim. Coba lagi sebentar lagi.', 'Not sent yet. Please try again shortly.'))
      if (reply.thread) {
        saved = { thread: reply.thread, name: name.value.trim(), contact: phone.value.trim() }
        try { localStorage.setItem('utas', JSON.stringify(saved)) } catch {}
        link.hidden = false
      }
      // Show it at once; the next refresh replaces this with the conversation as core has it.
      let past = shown ? JSON.parse(shown) : []
      draw([...past, { from: 'tamu', at: new Date().toISOString(), text: body }])
      text.value = ''
      grow()
      startedAt = 0
      more.hidden = true
    } catch (error) {
      if (signal.aborted) return
      status.textContent = error instanceof TypeError ? t('Belum terkirim. Periksa koneksi, lalu coba lagi.', 'Not sent yet. Check your connection, then try again.') : (error as Error).message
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
  // The menu's theme labels point at the corner radios; set them here so the page does not jump up to the corner.
  menu.querySelectorAll<HTMLLabelElement>('.jump-set label[for]').forEach((label) => label.addEventListener('click', (e) => {
    e.preventDefault()
    let radio = document.getElementById(label.htmlFor) as HTMLInputElement
    radio.checked = true
    radio.dispatchEvent(new Event('change', { bubbles: true }))
  }, { signal }))
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target as Node)) close() }, { signal })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) { close(); menu.querySelector('summary')!.focus() }
  }, { signal })
}

// The green dot next to Ommi's name: on while he has core open (checked once a minute while this tab is visible).
function presence(signal: AbortSignal) {
  let text = document.getElementById('presence'), head = text?.closest('.chat-top')
  if (!text || !head) return
  let check = async () => {
    if (document.hidden) return
    let res = await fetch('/online', { signal }).catch(() => null)
    let on = res?.ok ? (await res.json().catch(() => ({})) as { online?: boolean }).online === true : false
    head.classList.toggle('on', on)
    text.textContent = on ? text.dataset.on! : text.dataset.off!
  }
  void check()
  let timer = setInterval(check, 60_000)
  signal.addEventListener('abort', () => clearInterval(timer))
  document.addEventListener('visibilitychange', () => void check(), { signal })
}
