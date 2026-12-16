import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { greeting, VERSION } from './page.tsx'

describe('sapaan halaman Masuk', () => {
  it('mengikuti jam Jakarta', () => {
    let at = (h: number) => new Date(Date.UTC(2026, 11, 16, h - 7)) // WIB = UTC+7
    assert.equal(greeting(at(7)), 'Selamat pagi')
    assert.equal(greeting(at(12)), 'Selamat siang')
    assert.equal(greeting(at(16)), 'Selamat sore')
    assert.equal(greeting(at(21)), 'Selamat malam')
    assert.equal(greeting(at(2)), 'Selamat malam')
  })
})

describe('versi core', () => {
  it('dibaca dari package.json', () => {
    assert.match(VERSION, /^\d+\.\d+\.\d+$/)
  })
})
