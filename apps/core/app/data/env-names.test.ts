import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { parseEnvNames } from './env-names.ts'

describe('nama env', () => {
  it('membaca nama dan tanda terisi, membuang baris lain', () => {
    let names = parseEnvNames('DATABASE_URL 1\nWA_TOKEN 0\nrusak=nilai\n\nPORT 1\n')
    assert.deepEqual(names, [
      { name: 'DATABASE_URL', filled: true },
      { name: 'WA_TOKEN', filled: false },
      { name: 'PORT', filled: true },
    ])
  })
})
