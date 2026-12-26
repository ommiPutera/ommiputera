// Which homepage a visitor of "/" should get. null = stay on "/" (Indonesian), 'en' = redirect to /en.
// A saved choice (cookie "bahasa") wins; crawlers always see "/" so each language is indexed at its own address;
// otherwise Cloudflare's CF-IPCountry decides: anything but Indonesia gets English.
const CRAWLER = /Googlebot|bingbot|DuckDuckBot|Applebot|YandexBot|Baiduspider|GPTBot|ClaudeBot|PerplexityBot|facebookexternalhit|Twitterbot|WhatsApp|LinkedInBot/i

export const isCrawler = (userAgent: string | null) => CRAWLER.test(userAgent ?? '')

export function homeLanguage(country: string | null, cookie: string | null, userAgent: string | null): 'en' | null {
  let saved = /(?:^|;\s*)bahasa=(id|en)\b/.exec(cookie ?? '')?.[1]
  if (saved) return saved === 'en' ? 'en' : null
  if (isCrawler(userAgent)) return null
  if (!country || country.toUpperCase() === 'ID') return null
  return 'en'
}
