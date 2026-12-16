import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

// public/ URL with a content fingerprint (?v=…): changes whenever the file does, so it can be cached forever
// and a release never serves stale CSS. Production hashes once; dev on every request.
const memo = new Map<string, string>()
const prod = process.env.NODE_ENV === 'production'

export function staticUrl(path: string): string {
  let hit = prod ? memo.get(path) : undefined
  if (hit) return hit
  let hash = createHash('sha256').update(readFileSync(new URL(`../public${path}`, import.meta.url))).digest('hex').slice(0, 10)
  let url = `${path}?v=${hash}`
  memo.set(path, url)
  return url
}
