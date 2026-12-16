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

// Everyday words a real story about a business problem almost always contains (plus the products' keywords).
const COMMON = new Set(['saya', 'aku', 'kami', 'kita', 'anda', 'tidak', 'nggak', 'gak', 'ga', 'belum', 'sudah', 'udah', 'sering', 'susah', 'sulit', 'bisa', 'mau', 'ingin', 'perlu', 'punya', 'ada', 'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'buat', 'karena', 'kalau', 'kalo', 'tapi', 'setiap', 'tiap', 'hari', 'bulan', 'minggu', 'banyak', 'sedikit', 'jadi', 'masih', 'harus', 'gimana', 'bagaimana', 'cara', 'usaha', 'bisnis', 'warung', 'pegawai', 'karyawan', 'staf', 'barang', 'stok', 'gudang', 'jual', 'beli', 'bayar', 'catat', 'catatan', 'hilang', 'lupa', 'lama', 'mahal', 'rugi', 'untung', 'masuk', 'keluar', 'dengan', 'sama', 'tahu', 'tau', 'pakai', 'pake', 'halo', 'tanya', 'harga', 'berapa', 'apa', 'apakah', 'bunyibos', 'yangbiasa', 'aplikasi', 'coba', 'daftar', 'terima', 'kasih', 'tolong', 'mohon', 'bantu', 'kak', 'pak', 'bu', 'mas', 'bang'])
const KNOWN = new Set([...COMMON, ...SOLUTIONS.flatMap((p) => p.words)])

// A word that looks typed at random: no vowel, 4+ consonants in a row, or a chunk repeated ("asdasd", "kmkmkm").
const mashed = (w: string) => !/[aiueo]/.test(w) || /[^aiueo]{4,}/.test(w) || /(.{2,4})\1/.test(w) || /(..).*\1.*\1/.test(w)

// true when the text reads like a sentence about a problem, so it is worth asking the AI or saving as an idea.
export function isStory(text: string): boolean {
  let words = text.toLowerCase().match(/[a-z]+/g) ?? []
  if (words.length < 3) return false
  let odd = words.filter((w) => w.length > 2 && !KNOWN.has(w) && mashed(w)).length
  return odd * 3 <= words.length && words.some((w) => KNOWN.has(w))
}

// Looser than isStory for a message to Ommi ("Halo, berapa harga paketnya?"): no business word needed, just not random typing.
export function isMessage(text: string): boolean {
  let words = text.toLowerCase().match(/[a-z]+/g) ?? []
  if (words.length < 2) return false
  return words.filter((w) => w.length > 2 && !KNOWN.has(w) && mashed(w)).length * 3 <= words.length
}

export const NOT_A_MESSAGE = 'Pesannya belum bisa saya pahami. Tulis dalam kalimat biasa, ya.'
export const NOT_A_STORY = 'Ceritanya belum bisa saya pahami. Tulis masalah usaha Anda dalam kalimat biasa, misalnya: "stok gudang sering tidak cocok".'
