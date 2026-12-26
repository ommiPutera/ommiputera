// The three answers to "is this idea worth building?" and the reasons offered under each. Shared by the page and the server,
// which stores the Indonesian reason whatever language the visitor reads.
export type Pick = 'mau' | 'menarik' | 'ragu'
type Text = { id: string; en: string }

export const PICKS: Record<Pick, Text & { emoji: string; reasons: Text[] }> = {
  mau: { emoji: '🔥', id: 'Saya mau pakai', en: 'I would use it', reasons: [
    { id: 'Pelanggan saya sering hilang', en: 'My customers drift away' },
    { id: 'Kartu kertas merepotkan', en: 'Paper cards are a hassle' },
    { id: 'Barista sering berganti', en: 'My baristas keep changing' },
  ] },
  menarik: { emoji: '👍', id: 'Menarik', en: 'Interesting', reasons: [
    { id: 'Idenya segar', en: 'It is a fresh idea' },
    { id: 'Cocok untuk kenalan saya', en: 'It suits someone I know' },
    { id: 'Ingin lihat perkembangannya', en: 'I want to see where it goes' },
  ] },
  ragu: { emoji: '🤔', id: 'Belum yakin', en: 'Not sure yet', reasons: [
    { id: 'Belum paham', en: 'I do not get it yet' },
    { id: 'Tidak butuh', en: 'I do not need it' },
    { id: 'Sudah pakai yang lain', en: 'I use something else' },
    { id: 'Harganya', en: 'The price' },
  ] },
}
export const MAX_TEXT = 280
export const MAX_NAME = 60
