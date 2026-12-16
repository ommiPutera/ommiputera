import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { credit, parseEmails } from './email-credit.ts'

describe('kredit email', () => {
  it('jumlah email: angka bulat positif, titik ribuan boleh', () => {
    assert.equal(parseEmails('1.000'), 1000)
    assert.equal(parseEmails(' 250 '), 250)
    for (let v of ['', '0', '-5', '1,5', 'abc', '100001', null]) assert.equal(parseEmails(v), null)
  })

  it('sisa = semua top up dikurangi email sejak top up pertama', () => {
    let list = [{ at: '', emails: 1000, sent: 10 }, { at: '', emails: 1000, sent: 900 }]
    assert.equal(credit(list, { sent: 1010, failed7: 2 }).remaining, 1000)
    assert.equal(credit([], { sent: 5, failed7: 0 }).remaining, null) // nothing recorded yet
    assert.equal(credit(list).remaining, null) // YangBiasa unreadable
  })
})
