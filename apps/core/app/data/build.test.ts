import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { parseBuild } from './build.ts'

describe('build.txt', () => {
  it('diisi git archive: sha, waktu, pesan commit; belum diisi: tidak tercatat', () => {
    let b = parseBuild('cae17c5738dce08ec0be576eea07004765306e3a\n2026-12-17T01:07:59+07:00\nCore 0.5.0: "kutip" dan baris\n')
    assert.equal(b?.sha.slice(0, 7), 'cae17c5')
    assert.equal(b?.subject, 'Core 0.5.0: "kutip" dan baris')
    assert.equal(b?.at.toISOString(), '2026-12-16T18:07:59.000Z')
    assert.equal(parseBuild('$Format:%H$\n$Format:%cI$\n$Format:%s$\n'), null)
  })
})
