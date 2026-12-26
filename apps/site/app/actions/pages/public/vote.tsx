import { clientEntry, on, type Handle } from 'remix/component'

import { MAX_NAME, MAX_TEXT, PICKS, type Pick } from './ideas.ts'

const WORDS = {
  id: {
    ask: 'Menurut Anda, ide ini layak saya lanjutkan?', why: 'Apa alasannya?', skip: 'boleh dilewati', next: 'Lanjut',
    more: 'Mau menambahkan pendapat?', read: 'Saya baca semuanya, tapi tidak bisa membalas dari sini.', write: 'Tulis di sini…', opinion: 'Pendapat Anda',
    name: 'Nama', anon: 'kosong = anonim', send: 'Kirim pendapat',
    thanks: 'Terima kasih.', done: 'Ini ikut menentukan apa yang saya bangun berikutnya.', edit: 'Ubah pilihan', remove: 'Hapus suara saya',
    gone: 'Suara Anda sudah dihapus.', fail: 'Belum tersimpan. Periksa internet Anda, lalu coba lagi.', busy: 'Terlalu banyak percobaan. Coba lagi 10 menit lagi.',
  },
  en: {
    ask: 'Do you think this idea is worth building?', why: 'What makes you say that?', skip: 'you can skip this', next: 'Next',
    more: 'Want to add your opinion?', read: 'I read everything, but I can’t reply from here.', write: 'Write here…', opinion: 'Your opinion',
    name: 'Name', anon: 'empty = anonymous', send: 'Send opinion',
    thanks: 'Thank you.', done: 'This helps decide what I build next.', edit: 'Change my choice', remove: 'Delete my vote',
    gone: 'Your vote has been deleted.', fail: 'Not saved yet. Check your internet and try again.', busy: 'Too many tries. Please try again in 10 minutes.',
  },
}
const KEY = 'suara-yangbiasa'

// One vote per browser on the idea in the P.S. The first tap is already saved; everything after it is optional.
export const Vote = clientEntry(import.meta.url, function Vote(handle: Handle<{ lang: 'id' | 'en' }>) {
  let step: 'ask' | 'say' | 'done' = 'ask'
  let mine: { id: string; pick: Pick } | null = null
  let pick: Pick | null = null
  let reasons = new Set<number>()
  let text = '', name = '', note = '', busy = false

  handle.queueTask(() => {
    try {
      let saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
      if (typeof saved?.id !== 'string' || !Object.hasOwn(PICKS, saved.pick)) return
      mine = saved
      pick = saved.pick
      step = 'done'
      void handle.update()
    } catch { /* storage switched off: voting still works, it is only not remembered */ }
  })

  let remember = () => {
    try { mine ? localStorage.setItem(KEY, JSON.stringify(mine)) : localStorage.removeItem(KEY) } catch { /* as above */ }
  }
  async function send(body: object): Promise<{ id?: string } | null> {
    busy = true
    note = ''
    void handle.update()
    let words = WORDS[handle.props.lang]
    try {
      let res = await fetch('/suara', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (res.ok) return await res.json()
      note = res.status === 429 ? words.busy : words.fail
    } catch {
      note = words.fail
    } finally {
      busy = false
    }
    return null
  }
  // Each step replaces the last, so the new heading gets the focus: keyboard and screen reader users land where the page changed.
  async function go(to: typeof step) {
    step = to
    await handle.update()
    document.getElementById('suara-judul')?.focus({ preventScroll: true })
  }

  async function choose(next: Pick) {
    if (busy) return
    let before = pick
    if (next !== pick) reasons.clear()
    pick = next
    let saved = await send({ id: mine?.id, pick, lang: handle.props.lang })
    if (saved?.id) {
      mine = { id: saved.id, pick }
      remember()
    } else pick = before
    void handle.update()
  }
  async function save(extra: object, to: typeof step) {
    if (busy || !mine) return
    let saved = await send({ id: mine.id, pick: mine.pick, lang: handle.props.lang, ...extra })
    if (!saved?.id) return void handle.update()
    mine.id = saved.id
    remember()
    await go(to)
  }
  async function remove() {
    if (busy || !mine || !(await send({ remove: mine.id }))) return void handle.update()
    mine = pick = null
    reasons.clear()
    text = name = ''
    remember()
    note = WORDS[handle.props.lang].gone
    await go('ask')
  }

  return () => {
    let { lang } = handle.props
    let w = WORDS[lang]
    return (
      <section class="vote" aria-labelledby="suara-judul" aria-busy={busy ? 'true' : undefined}>
        {step === 'ask' && <div key="ask">
          <h3 id="suara-judul" tabIndex={-1}>{w.ask}</h3>
          <div class="picks">
            {(Object.keys(PICKS) as Pick[]).map((p) => (
              <button key={p} type="button" aria-pressed={pick === p ? 'true' : 'false'} mix={on('click', () => void choose(p))}><span aria-hidden="true">{PICKS[p].emoji}</span> {PICKS[p][lang]}</button>
            ))}
          </div>
          {pick && mine && <div class="why" key={pick}>
            <p class="ask"><b id="suara-alasan">{w.why}</b> <small>{w.skip}</small></p>
            <div class="reasons" role="group" aria-labelledby="suara-alasan">
              {PICKS[pick].reasons.map((r, i) => (
                <button key={r.id} type="button" aria-pressed={reasons.has(i) ? 'true' : 'false'} mix={on('click', () => { if (!reasons.delete(i)) reasons.add(i); void handle.update() })}>{r[lang]}</button>
              ))}
            </div>
            <button type="button" class="btn" mix={on('click', () => void save({ reasons: [...reasons] }, 'say'))}>{w.next}</button>
          </div>}
        </div>}
        {step === 'say' && <form key="say" mix={on('submit', (event) => { event.preventDefault(); void save({ text, name }, 'done') })}>
          <h3 id="suara-judul" tabIndex={-1}>{w.more}</h3>
          <p id="suara-info" class="info">{w.read}</p>
          <div class="field">
            <textarea aria-label={w.opinion} aria-describedby="suara-info" maxLength={MAX_TEXT} rows={5} placeholder={w.write} defaultValue={text} mix={on('input', (event) => { text = event.currentTarget.value; void handle.update() })}></textarea>
            <small aria-hidden="true">{text.length}/{MAX_TEXT}</small>
          </div>
          <label class="ask" for="suara-nama"><b>{w.name}</b> <small>{w.anon}</small></label>
          <input id="suara-nama" type="text" maxLength={MAX_NAME} autoComplete="name" defaultValue={name} mix={on('input', (event) => { name = event.currentTarget.value })} />
          <button type="submit" class="btn">{w.send}</button>
        </form>}
        {step === 'done' && pick && <div key="done" class="thanks">
          <span class="voted" aria-hidden="true">{PICKS[pick].emoji}</span>
          <h3 id="suara-judul" tabIndex={-1}>{w.thanks}</h3>
          <p>{w.done}</p>
          <p class="after">
            <button type="button" class="link" mix={on('click', () => void go('ask'))}>{w.edit}</button>
            <button type="button" class="link quiet" mix={on('click', () => void remove())}>{w.remove}</button>
          </p>
        </div>}
        <p class="note" role="status">{note}</p>
      </section>
    )
  }
})
