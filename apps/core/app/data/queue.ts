// The "Menunggu" queue: everything that needs Ommi, most urgent first. Built only from what core already read.
import { LOW, type Credit } from './email-credit.ts'
import type { Entry } from './inbox.ts'
import { domain, type Status } from './products.ts'
import type { ServerInfo } from './server.ts'

export type Item = { tone: 'bad' | 'wait'; title: string; detail: string; href?: string; action?: string }

const DAY = 86_400_000
const PRICE_UNTIL = new Date('2027-03-01T00:00:00+07:00') // first day of normal prices
export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const date = (d: Date) => d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' })

export function queue(statuses: Status[], s: ServerInfo, now: Date, credit?: Credit, env = process.env, inbox: Entry[] = []): Item[] {
  let items: Item[] = []
  // Open inbox entries stay in the queue until Ommi marks them done; messages first, they wait for a reply.
  let messages = inbox.filter((e) => !e.done && e.kind === 'pesan').length
  let ideas = inbox.filter((e) => !e.done && e.kind === 'ide').length
  if (messages) items.push({ tone: 'wait', title: `${messages} pesan menunggu dibalas`, detail: 'Dari jendela chat ommiputera.com', href: '/inbox', action: 'Balas' })
  if (ideas) items.push({ tone: 'wait', title: `${ideas} ide produk baru`, detail: 'Dari kolom "Ceritakan masalah"', href: '/inbox', action: 'Baca' })
  if (credit?.failed7) items.push({ tone: 'bad', title: `${credit.failed7} email YangBiasa gagal terkirim`, detail: '7 hari terakhir · cek SMTP SumoPod', href: '/products#email-credit', action: 'Lihat' })
  if (credit && credit.remaining !== null && credit.remaining < LOW) {
    items.push({ tone: credit.remaining <= 0 ? 'bad' : 'wait', title: `Kredit email tinggal ${Math.max(0, credit.remaining)}`, detail: 'Top up di SumoPod, lalu catat di core', href: '/products#email-credit', action: 'Catat' })
  }
  for (let p of statuses) {
    if (p.health === 'down') items.push({ tone: 'bad', title: `${domain(p.name)} mati`, detail: 'Tidak menjawab saat dicek', href: `/products/${slug(p.name)}`, action: 'Lihat' })
    if (p.problem) items.push({ tone: 'wait', title: `Angka ${domain(p.name)} tidak terbaca`, detail: p.problem, href: `/products/${slug(p.name)}`, action: 'Lihat' })
    let unpaid = p.stats?.plans?.['Menunggu bayar'] ?? 0
    if (unpaid > 0) {
      let admin = p.name === 'YangBiasa' ? env.YANGBIASA_ADMIN_URL : undefined
      items.push({ tone: 'wait', title: `${unpaid} kedai minta cara bayar`, detail: `${domain(p.name)} · tandai lunas setelah uang masuk`, href: admin ?? `/products/${slug(p.name)}`, action: admin ? 'Buka' : 'Lihat' }) // every row keeps a button
    }
  }
  if (s.diskTotal && s.diskUsed / s.diskTotal >= 0.8) {
    items.push({ tone: 'bad', title: 'Disk server hampir penuh', detail: `Terpakai ${Math.round((s.diskUsed / s.diskTotal) * 100)}%`, href: '/server', action: 'Lihat' })
  }
  for (let b of s.backups) {
    if (!b.at) items.push({ tone: 'wait', title: `Cadangan ${b.name} belum pernah jalan`, detail: 'Pasang cron cadangan harian', href: '/server', action: 'Lihat' })
    else if (now.getTime() - b.at.getTime() > 1.5 * DAY) items.push({ tone: 'bad', title: `Cadangan ${b.name} terlambat`, detail: `Terakhir ${date(b.at)}`, href: '/server', action: 'Lihat' })
  }
  if (s.vpsUntil) {
    let days = Math.ceil((s.vpsUntil.getTime() - now.getTime()) / DAY)
    if (days <= 30) {
      items.push({ tone: days <= 7 ? 'bad' : 'wait', title: `Sewa VPS habis ${date(s.vpsUntil)}`, detail: days > 0 ? `${days} hari lagi · cek saldo SumoPod` : 'Sudah lewat', href: 'https://sumopod.com/dashboard/vps', action: 'Buka' })
    }
  }
  // Launch prices on ommiputera.com and in both apps end 28 Feb 2027; the copy says "perkenalan" until someone changes it.
  // Shown from 3 weeks before until 2 weeks after, so the struck-through prices never outlive the deadline unnoticed.
  let left = Math.ceil((PRICE_UNTIL.getTime() - now.getTime()) / DAY)
  if (left <= 21 && left > -14) {
    items.push({ tone: left <= 7 ? 'bad' : 'wait', title: 'Harga perkenalan berakhir 28 Feb 2027', detail: left > 0 ? `${left} hari lagi · ganti harga di situs, BunyiBos, dan YangBiasa` : 'Sudah lewat · hapus kata perkenalan dan harga coret' })
  }
  return items.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === 'bad' ? -1 : 1))
}
