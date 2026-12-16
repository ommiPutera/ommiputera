// Which homepage a visitor of "/" should get. null = stay on "/" (Indonesian), 'en' = redirect to /en.
// A saved choice (cookie "bahasa") wins; crawlers always see "/" so each language is indexed at its own address;
// otherwise Cloudflare's CF-IPCountry decides: anything but Indonesia gets English.
const CRAWLER = /Googlebot|bingbot|DuckDuckBot|Applebot|YandexBot|Baiduspider|GPTBot|ClaudeBot|PerplexityBot|facebookexternalhit|Twitterbot|WhatsApp|LinkedInBot/i

export function homeLanguage(country: string | null, cookie: string | null, userAgent: string | null): 'en' | null {
  let saved = /(?:^|;\s*)bahasa=(id|en)\b/.exec(cookie ?? '')?.[1]
  if (saved) return saved === 'en' ? 'en' : null
  if (CRAWLER.test(userAgent ?? '')) return null
  if (!country || country.toUpperCase() === 'ID') return null
  return 'en'
}

// The Terang/Gelap/Ikuti perangkat choice (cookie "tema"), read by the server so a reload paints the right colours at once.
export function savedTheme(cookie: string | null): 'light' | 'dark' | 'system' {
  let saved = /(?:^|;\s*)tema=(light|dark|system)\b/.exec(cookie ?? '')?.[1]
  return saved === 'dark' || saved === 'system' ? saved : 'light'
}
