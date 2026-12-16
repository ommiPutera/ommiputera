// Display choices kept on this device in a cookie (Core-MIA/MMG: "disimpan di perangkat ini"); nothing on the server.
export const THEMES = ['system', 'light', 'dark'] as const
export const SIZES = ['small', 'default', 'large'] as const
export type Prefs = { theme: (typeof THEMES)[number]; size: (typeof SIZES)[number] }
export const DEFAULT_PREFS: Prefs = { theme: 'system', size: 'default' }

const pick = <T extends string>(list: readonly T[], v: unknown, fallback: T): T => (list.includes(v as T) ? (v as T) : fallback)

export function prefsOf(request: Request): Prefs {
  let raw = /(?:^|;\s*)core_pref=([a-z]+)\.([a-z]+)/.exec(request.headers.get('Cookie') ?? '')
  return { theme: pick(THEMES, raw?.[1], 'system'), size: pick(SIZES, raw?.[2], 'default') }
}

// A form sends one of the two; the other keeps its current value.
export function nextPrefs(current: Prefs, form: { theme?: unknown; size?: unknown }): Prefs {
  return { theme: pick(THEMES, form.theme, current.theme), size: pick(SIZES, form.size, current.size) }
}

export const prefsCookie = (p: Prefs) => `core_pref=${p.theme}.${p.size}; Path=/; SameSite=Lax; Max-Age=31536000`

// Only a path on core itself, so the form cannot send the browser elsewhere.
export const backTo = (v: unknown) => (typeof v === 'string' && /^\/(?!\/)[\w\-/]*$/.test(v) ? v : '/')
