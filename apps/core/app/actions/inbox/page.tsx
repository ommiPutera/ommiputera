import type { Handle } from 'remix/component'

import type { Entry } from '../../data/inbox.ts'
import { routes } from '../../routes.ts'
import { when } from '../../ui/document.tsx'

const waReply = (e: Entry) => {
  let hello = `Halo${e.name ? ` ${e.name}` : ''}, saya Ommi.`
  let quote = `"${e.text.slice(0, 200)}${e.text.length > 200 ? '…' : ''}"`
  let line = e.kind === 'pesan' ? `Terima kasih pesannya lewat ommiputera.com: ${quote}` : `Terima kasih sudah cerita lewat ommiputera.com: ${quote}`
  return `https://wa.me/${e.contact}?text=${encodeURIComponent(`${hello} ${line}`)}`
}

function Row(handle: Handle<{ entry: Entry }>) {
  return () => {
    let e = handle.props.entry
    return (
      <div class={`row inbox${e.done ? ' done' : ''}`}>
        <span class="what">
          <span class="inbox-text"><span class={`kind ${e.kind}`}>{e.kind === 'pesan' ? 'Pesan' : 'Ide'}</span>{e.text}</span>
          <small>{[e.name ?? 'Tanpa nama', e.contact ? `+${e.contact}` : 'tanpa nomor', when(e.at)].join(' · ')}</small>
        </span>
        <span class="inbox-actions">
          {e.contact && <a class="btn" href={waReply(e)}>Balas</a>}
          {!e.done && (
            <form method="post" action={routes.inboxDone.href()}>
              <input type="hidden" name="id" value={e.id} />
              <button type="submit" class="btn">Selesai</button>
            </form>
          )}
        </span>
      </div>
    )
  }
}

// The inbox: what still needs Ommi on top, handled entries below. Entries come only from the site; core never edits them.
export function InboxPage(handle: Handle<{ entries: Entry[]; configured: boolean; canMark: boolean }>) {
  return () => {
    let { entries, configured, canMark } = handle.props
    let open = entries.filter((e) => !e.done)
    let done = entries.filter((e) => e.done).slice(0, 30)
    return (
      <>
        <h1>Pesan</h1>
        <section class="box">
          <h2>Menunggu<span>{open.length} dari situs</span></h2>
          {!configured && <p class="empty">Isi CORE_INBOX_FILE di .env, sama dengan INBOX_FILE situs.</p>}
          {configured && !canMark && <p class="empty">Isi CORE_DATA_DIR supaya pesan bisa ditandai selesai.</p>}
          {configured && open.length === 0 && <p class="empty">Semua sudah ditangani.</p>}
          {open.map((e) => <Row key={e.id} entry={e} />)}
        </section>
        {done.length > 0 && (
          <section class="box">
            <h2>Selesai<span>{done.length} terakhir</span></h2>
            {done.map((e) => <Row key={e.id} entry={e} />)}
          </section>
        )}
      </>
    )
  }
}
