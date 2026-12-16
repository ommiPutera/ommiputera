import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { backTo, nextPrefs, prefsOf } from './prefs.ts'

const req = (cookie: string) => new Request('http://x/', { headers: { Cookie: cookie } })

describe('pengaturan tampilan', () => {
  it('cookie dibaca, nilai asing diganti bawaan', () => {
    assert.deepEqual(prefsOf(req('a=1; core_pref=dark.large')), { theme: 'dark', size: 'large' })
    assert.deepEqual(prefsOf(req('core_pref=pink.huge')), { theme: 'system', size: 'default' })
    assert.deepEqual(prefsOf(req('')), { theme: 'system', size: 'default' })
  })
  it('form mengganti satu nilai, yang lain tetap', () => {
    assert.deepEqual(nextPrefs({ theme: 'dark', size: 'large' }, { theme: 'light' }), { theme: 'light', size: 'large' })
    assert.deepEqual(nextPrefs({ theme: 'dark', size: 'large' }, { size: 'x' }), { theme: 'dark', size: 'large' })
  })
  it('kembali hanya ke halaman core sendiri', () => {
    assert.equal(backTo('/products/yangbiasa'), '/products/yangbiasa')
    assert.equal(backTo('//evil.example'), '/')
    assert.equal(backTo('https://evil.example'), '/')
  })
})
