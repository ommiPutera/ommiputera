import { clientEntry, on, type Handle } from 'remix/component'

// Opens the phone's own share menu; where there is none, copies the link. The link never carries where this visitor came from.
export const Share = clientEntry(import.meta.url, function Share(handle: Handle<{ label: string; copied: string; url: string }>) {
  let copied = false
  async function share() {
    let { url } = handle.props
    if (navigator.share) return void navigator.share({ title: document.title, url }).catch(() => { /* closed without sharing */ })
    try { await navigator.clipboard.writeText(url) } catch { return }
    copied = true
    void handle.update()
  }
  return () => (
    <button type="button" class="link share" mix={on('click', () => void share())}>
      <svg class="pen" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14.8c.2-3.8.2-7.6 0-11.4M7.6 7.6C9.3 6.4 10.8 5 12 3.3c1.2 1.7 2.7 3.1 4.4 4.3M7.5 11.2c-.9 0-1.7.1-2.5.2-.3 3-.3 6 0 9 4.7.4 9.3.4 14 0 .3-3 .3-6 0-9-.8-.1-1.6-.2-2.5-.2" /></svg>
      <span aria-live="polite">{copied ? handle.props.copied : handle.props.label}</span>
    </button>
  )
})
