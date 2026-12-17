import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { parseDeployLog } from './deploy-log.ts'

describe('log deploy', () => {
  it('membaca hasil dari baris selesai', () => {
    assert.equal(parseDeployLog('mulai x\n== core\ncore ok\nselesai 2026-12-17 03:24:29 WIB kode 0\n').ok, true)
    assert.equal(parseDeployLog('mulai x\ncore tidak sehat\nselesai 2026-12-17 03:24:29 WIB kode 1\n').ok, false)
  })

  it('belum selesai berarti hasil belum diketahui, dan warna terminal dibuang', () => {
    let log = parseDeployLog('mulai x\n\x1b[31mnpm warn\x1b[0m\n\n')
    assert.equal(log.ok, null)
    assert.deepEqual(log.lines, ['mulai x', 'npm warn'])
  })
})
