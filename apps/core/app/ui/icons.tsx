import type { Handle } from 'remix/component'

// Two-tone icons drawn for core: full-color strokes over a 22% fill of the same color (currentColor).
const TONE = { fill: 'currentColor', 'fill-opacity': '0.22', stroke: 'none' } as const

const PATHS = {
  dashboard: (
    <>
      <rect x="3.5" y="3.5" width="7" height="9" rx="2" {...TONE} />
      <rect x="13.5" y="11.5" width="7" height="9" rx="2" {...TONE} />
      <rect x="3.5" y="3.5" width="7" height="9" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="5" rx="2" />
      <rect x="13.5" y="11.5" width="7" height="9" rx="2" />
      <rect x="3.5" y="15.5" width="7" height="5" rx="2" />
    </>
  ),
  store: (
    <>
      <path d="M4 9a2.67 2.67 0 0 0 5.33 0a2.67 2.67 0 0 0 5.34 0a2.67 2.67 0 0 0 5.33 0z" {...TONE} />
      <path d="M4 9l1.5-5h13L20 9M4 9a2.67 2.67 0 0 0 5.33 0a2.67 2.67 0 0 0 5.34 0a2.67 2.67 0 0 0 5.33 0M5.5 11.5V20h13v-8.5M10 20v-4.5h4V20" />
    </>
  ),
  server: (
    <>
      <rect x="3.5" y="4" width="17" height="7" rx="2" {...TONE} />
      <rect x="3.5" y="4" width="17" height="7" rx="2" />
      <rect x="3.5" y="13" width="17" height="7" rx="2" />
      <path d="M11 7.5h5.5M11 16.5h5.5" />
      <circle cx="7.5" cy="7.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="7.5" cy="16.5" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 8h14.5a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" {...TONE} />
      <path d="M17 8V6a1.5 1.5 0 0 0-1.5-1.5H6A2 2 0 0 0 4 6.5v11a2 2 0 0 0 2 2h12.5a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2H6a2 2 0 0 1-2-1.5" />
      <circle cx="16.5" cy="13.75" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  inbox: (
    <>
      <path d="M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" {...TONE} />
      <path d="M4 13.5 6.5 5.5a1.5 1.5 0 0 1 1.4-1h8.2a1.5 1.5 0 0 1 1.4 1L20 13.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 13.5h4.5l1.5 2.5h4l1.5-2.5H20" />
    </>
  ),
  list: (
    <>
      <rect x="3.5" y="4.5" width="4" height="4" rx="1" {...TONE} />
      <rect x="3.5" y="4.5" width="4" height="4" rx="1" />
      <rect x="3.5" y="15.5" width="4" height="4" rx="1" />
      <path d="M11 6.5h9.5M11 17.5h9.5M11 12h6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" {...TONE} />
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.6-1-2.6 0-1 .8-1.7 1.9-1.7h2.1a3.7 3.7 0 0 0 3.7-3.7C20.5 7 16.7 3.5 12 3.5z" {...TONE} />
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.6-1-2.6 0-1 .8-1.7 1.9-1.7h2.1a3.7 3.7 0 0 0 3.7-3.7C20.5 7 16.7 3.5 12 3.5z" />
      <circle cx="8" cy="11" r="1" fill="currentColor" stroke="none" />
      <circle cx="11" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="8.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" {...TONE} />
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  logout: (
    <>
      <path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14" {...TONE} />
      <path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14M10 12h10M16.5 8.5 20 12l-3.5 3.5" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" {...TONE} />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" {...TONE} />
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 8.5-8.5M16.5 6.5l2.5 2.5M14 9l2 2" />
    </>
  ),
}

export type IconName = keyof typeof PATHS

export function Icon(handle: Handle<{ name: IconName }>) {
  return () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {PATHS[handle.props.name]}
    </svg>
  )
}
