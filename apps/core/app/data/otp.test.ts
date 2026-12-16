import * as assert from 'remix/assert'
import { beforeEach, describe, it } from 'remix/test'

import { checkCode, codeSent, masked, resetOtp, sendCode, useSender } from './otp.ts'

const ENV = { CORE_EMAIL: 'pemilik@contoh.id' }
let mails: { to: string; subject: string }[] = []
const code = () => /(\d{8})$/.exec(mails[mails.length - 1].subject)![1]

describe('kode email', () => {
  beforeEach(() => {
    resetOtp()
    mails = []
    useSender(async (to, subject) => void mails.push({ to, subject }))
  })

  it('dikirim hanya ke CORE_EMAIL, 8 digit, sekali pakai', async () => {
    let t = Date.now()
    assert.equal(await sendCode(t, ENV), null)
    assert.equal(mails[0].to, 'pemilik@contoh.id')
    assert.equal(codeSent(t), true)
    assert.equal(checkCode('00000000', t), false)
    assert.equal(checkCode(code().replace(/^(\d{4})/, '$1 '), t), true) // a space from copy-paste is fine
    assert.equal(checkCode(code(), t), false) // used
    assert.equal(codeSent(t), false)
  })

  it('3 tebakan salah membuang kode; kode lewat 10 menit ditolak', async () => {
    let t = Date.now()
    await sendCode(t, ENV)
    for (let i = 0; i < 3; i++) assert.equal(checkCode('12345678', t), false)
    assert.equal(checkCode(code(), t), false)
    await sendCode(t + 61_000, ENV)
    assert.equal(checkCode(code(), t + 61_000 + 10 * 60_000 + 1), false)
  })

  it('jeda satu menit, paling banyak 10 kode sehari, tanpa CORE_EMAIL tidak dikirim', async () => {
    let t = Date.now()
    await sendCode(t, ENV)
    assert.match((await sendCode(t + 1000, ENV)) ?? '', /satu menit/)
    for (let i = 1; i < 10; i++) assert.equal(await sendCode(t + i * 61_000, ENV), null)
    assert.match((await sendCode(t + 10 * 61_000, ENV)) ?? '', /10 kode/)
    assert.equal(await sendCode(t + 86_400_000 + 1000, ENV), null)
    assert.match((await sendCode(t, {})) ?? '', /CORE_EMAIL/)
  })

  it('email gagal: tidak ada kode yang bisa dipakai', async () => {
    useSender(async () => {
      throw new Error('smtp mati')
    })
    let t = Date.now()
    assert.match((await sendCode(t, ENV)) ?? '', /gagal/)
    assert.equal(codeSent(t), false)
  })

  it('alamat disamarkan di halaman', () => {
    assert.equal(masked('ommi@contoh.id'), 'o***@contoh.id')
  })
})
