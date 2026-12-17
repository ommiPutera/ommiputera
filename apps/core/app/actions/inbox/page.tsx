import type { Handle } from 'remix/component'

import type { Entry, Reply } from '../../data/inbox.ts'
import { routes } from '../../routes.ts'
import { when } from '../../ui/document.tsx'

const waReply = (e: Entry) => {
  let hello = `Halo${e.name ? ` ${e.name}` : ''}, saya Ommi.`
  let quote = `"${e.text.slice(0, 200)}${e.text.length > 200 ? '…' : ''}"`
  let line = e.kind === 'pesan' ? `Terima kasih pesannya lewat ommiputera.com: ${quote}` : `Terima kasih sudah cerita lewat ommiputera.com: ${quote}`
  return `https://wa.me/${e.contact}?text=${encodeURIComponent(`${hello} ${line}`)}`
}

// One row per conversation: the newest entry carries the name and number, earlier messages and replies show above the reply box.
type Talk = { entry: Entry; earlier: Entry[]; said: Reply[] }

function Row(handle: Handle<{ talk: Talk; canMark: boolean; who?: string[]; others?: number }>) {
  return () => {
    let { talk, canMark, who = [], others = 0 } = handle.props
    let e = talk.entry
    let lines = [...talk.earlier.map((x) => ({ at: x.at, text: x.text, ommi: false })), ...talk.said.map((r) => ({ at: r.at, text: r.text, ommi: true }))]
      .sort((a, b) => a.at.getTime() - b.at.getTime())
    return (
      <div class={`row inbox${e.done ? ' done' : ''}`}>
        <span class="what">
          {lines.map((l) => <small class={l.ommi ? 'said ommi' : 'said'}>{l.ommi ? 'Anda: ' : ''}{l.text} · {when(l.at)}</small>)}
          <span class="inbox-text"><span class={`kind ${e.kind}`}>{e.kind === 'pesan' ? 'Pesan' : 'Ide'}</span>{e.text}</span>
          <small>{[e.name ?? 'Tanpa nama', e.contact ? `+${e.contact}` : 'tanpa nomor', e.email, when(e.at)].filter(Boolean).join(' · ')}</small>
          {(who.length > 0 || others > 0) && <small class="who">Nomor ditulis pengirim, belum diverifikasi{others > 0 ? ` · dipakai juga di ${others} percakapan lain` : ''}</small>}
          {who.map((line) => <small class="who">{line}</small>)}
          {e.thread && canMark && (
            <form method="post" action={routes.inboxReply.href()} class="reply">
              <input type="hidden" name="thread" value={e.thread} />
              <textarea name="text" rows={2} maxLength={2000} required placeholder="Balas di situs (muncul di kotak chat pengunjung)" aria-label="Balasan" />
              <button type="submit" class="btn">Kirim balasan</button>
            </form>
          )}
        </span>
        <span class="inbox-actions">
          {e.contact && <a class="btn" href={waReply(e)}>WhatsApp</a>}
          {e.email && <a class="btn" href={`mailto:${e.email}`}>Email</a>}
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

// One conversation per thread (the visitor's private token). Not per phone number: numbers are typed by the sender and never
// verified, so joining by number would let anyone who knows a customer's number take over the conversation and receive the
// reply. A customer on another phone carries the same thread via the private "Buka chat ini di HP lain" link.
export function talkKey(e: Entry) {
  return e.thread ? `utas:${e.thread}` : null
}

export function talks(entries: Entry[], replies: Reply[]): Talk[] {
  let seen = new Set<string>()
  return entries.flatMap((entry) => {
    let key = talkKey(entry)
    if (!key) return [{ entry, earlier: [], said: [] }]
    if (seen.has(key)) return []
    seen.add(key)
    let group = entries.filter((x) => talkKey(x) === key)
    let threads = new Set(group.map((x) => x.thread))
    return [{ entry, earlier: group.filter((x) => x !== entry), said: replies.filter((r) => threads.has(r.thread)) }]
  })
}

// The inbox: what still needs Ommi on top, handled entries below. Entries come only from the site; core never edits them.
export function InboxPage(handle: Handle<{ entries: Entry[]; replies: Reply[]; configured: boolean; canMark: boolean; profiles?: Record<string, string[]> }>) {
  return () => {
    let { entries, replies, configured, canMark, profiles = {} } = handle.props
    let all = talks(entries, replies)
    // Same number in several conversations: shown as a warning, never merged (see talkKey).
    let threadsOf = new Map<string, Set<string>>()
    for (let e of entries) if (e.contact && e.thread) threadsOf.set(e.contact, (threadsOf.get(e.contact) ?? new Set()).add(e.thread))
    let others = (e: Entry) => (e.contact ? (threadsOf.get(e.contact)?.size ?? 1) - 1 : 0)
    let open = all.filter((t) => !t.entry.done)
    let done = all.filter((t) => t.entry.done).slice(0, 30)
    return (
      <>
        <h1>Pesan</h1>
        <section class="box">
          <h2>Menunggu<span>{open.length} dari situs</span></h2>
          {!configured && <p class="empty">Isi CORE_INBOX_FILE di .env, sama dengan INBOX_FILE situs.</p>}
          {configured && !canMark && <p class="empty">Isi CORE_DATA_DIR supaya pesan bisa ditandai selesai dan dibalas.</p>}
          {configured && open.length === 0 && <p class="empty">Semua sudah ditangani.</p>}
          {open.map((t) => <Row key={t.entry.id} talk={t} canMark={canMark} who={profiles[t.entry.contact ?? '']} others={others(t.entry)} />)}
        </section>
        {done.length > 0 && (
          <section class="box">
            <h2>Selesai<span>{done.length} terakhir</span></h2>
            {done.map((t) => <Row key={t.entry.id} talk={t} canMark={canMark} who={profiles[t.entry.contact ?? '']} others={others(t.entry)} />)}
          </section>
        )}
      </>
    )
  }
}
