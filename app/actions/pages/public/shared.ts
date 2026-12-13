// Shared by the server (AI route, build script) and the browser (page behaviour).
export const WA = 'https://wa.me/6281539234966'
export const EXAMPLES = ['Setoran kasir sering selisih', 'Pelanggan kedai jarang balik lagi', 'Saya tidak bisa pantau cabang dari rumah', 'Stok gudang sering tidak cocok']
export const DOT_ON = 'aspect-ratio:1;border-radius:50%;background:#e8913a'
export const DOT_OFF = 'aspect-ratio:1;border-radius:50%;border:2px dashed #A9876F;box-sizing:border-box'

export interface Solution {
  name: 'BunyiBos' | 'YangBiasa'
  url: string
  shot: string
  why: string
  words: string[]
}

export const SOLUTIONS: Solution[] = [
  {
    name: 'BunyiBos', url: 'https://bunyibos.id', shot: '/img/bunyibos-beranda.jpg',
    why: 'Pantau omzet semua usaha dari HP. Setiap setoran kasir tercatat dan berbunyi, jadi selisih cepat ketahuan.',
    words: ['omzet', 'setor', 'setoran', 'kasir', 'selisih', 'bocor', 'curang', 'uang', 'pantau', 'laporan', 'cabang', 'outlet', 'kebun', 'sawit', 'karet', 'apotek', 'laundry', 'kos', 'resto', 'toko', 'penjualan', 'pemasukan', 'laci', 'tunai', 'qris', 'transfer'],
  },
  {
    name: 'YangBiasa', url: 'https://yangbiasa.id', shot: '/img/yangbiasa-kartu.png',
    why: 'Kartu stamp tanpa install, dan setiap malam Anda tahu pelanggan lama mana yang perlu disapa.',
    words: ['pelanggan', 'langganan', 'kopi', 'kedai', 'kafe', 'cafe', 'stamp', 'kartu', 'member', 'loyal', 'balik', 'kembali', 'sepi', 'promo', 'diskon', 'barista', 'repeat', 'hilang'],
  },
]

export interface Match { name: Solution['name']; url: string; shot: string; why: string }

// Fallback when the AI is off or fails: words that start a word in the story, best first.
export function keywordMatch(story: string): Match[] {
  let text = ' ' + story.toLowerCase().replace(/[^a-z0-9 ]/g, ' ') + ' '
  return SOLUTIONS
    .map((p) => ({ p, score: p.words.filter((w) => text.includes(' ' + w)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ p }) => ({ name: p.name, url: p.url, shot: p.shot, why: p.why }))
}
