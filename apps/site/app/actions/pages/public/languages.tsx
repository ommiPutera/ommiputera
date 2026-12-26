import { clientEntry, on, type Handle } from 'remix/component'

// The ID / EN links. A click also keeps the choice for a year, so "/" stops guessing from the country.
export const Languages = clientEntry(import.meta.url, function Languages(handle: Handle<{ lang: 'id' | 'en'; label: string; query: string }>) {
  handle.queueTask(() => {
    // The chat box and the theme choice are gone: clear the name, number and conversation key they left in this browser.
    try { localStorage.removeItem('utas'); localStorage.removeItem('tema') } catch { /* storage switched off: nothing was left */ }
  })
  return () => (
    <nav class="langs" aria-label={handle.props.label}>
      {(['id', 'en'] as const).map((l) => (
        <a key={l} href={(l === 'en' ? '/en' : '/') + handle.props.query} hrefLang={l} lang={l} aria-label={l === 'en' ? 'EN, English' : 'ID, Bahasa Indonesia'} aria-current={l === handle.props.lang ? 'true' : undefined}
          mix={on('click', () => { document.cookie = `bahasa=${l}; Max-Age=31536000; Path=/; SameSite=Lax` })}>{l.toUpperCase()}</a>
      ))}
    </nav>
  )
})
