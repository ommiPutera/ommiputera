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
  inbox: (
    <>
      <path d="M4 13.5h4.5l1.5 2.5h4l1.5-2.5H20V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" {...TONE} />
      <path d="M4 13.5 6.5 5.5a1.5 1.5 0 0 1 1.4-1h8.2a1.5 1.5 0 0 1 1.4 1L20 13.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 13.5h4.5l1.5 2.5h4l1.5-2.5H20" />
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
