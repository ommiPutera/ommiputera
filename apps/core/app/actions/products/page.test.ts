import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { sortRows, uptime, type AppRow } from './page.tsx'

describe('tabel Apps', () => {
  it('uptime ditulis singkat, service mati = —', () => {
    let now = new Date('2026-12-17T10:00:00Z')
    let ago = (min: number) => new Date(now.getTime() - min * 60_000)
    assert.equal(uptime(ago(23), now), '23 mnt')
    assert.equal(uptime(ago(5 * 60 + 12), now), '5 jam 12 mnt')
    assert.equal(uptime(ago(3 * 1440 + 4 * 60), now), '3 hari 4 jam')
    assert.equal(uptime(null, now), '—')
  })

  it('app yang mati di paling atas, sisanya tetap urut', () => {
    let row = (name: string, health: AppRow['health']): AppRow => ({ name, domain: name, unit: name, health, url: '', repo: '', since: null })
    assert.deepEqual(sortRows([row('A', 'ok'), row('B', 'down'), row('C', 'ok')]).map((r) => r.name), ['B', 'A', 'C'])
  })
})
