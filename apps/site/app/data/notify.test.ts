import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { notify } from './notify.ts'

describe('notify', () => {
  it('diam kalau Telegram belum disetel', async () => {
    let called = false
    assert.equal(await notify('pesan', {}, async () => { called = true; return new Response() }), false)
    assert.equal(called, false)
  })

  it('mengirim jenisnya saja, tanpa isi pesan pengunjung', async () => {
    let url = '', body = ''
    let ok = await notify('ide', { TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_ID: '42' }, async (u, init) => {
      url = String(u); body = String(init?.body); return new Response('{}')
    })
    assert.equal(ok, true)
    assert.equal(url, 'https://api.telegram.org/bott/sendMessage')
    assert.equal(JSON.parse(body).chat_id, '42')
    assert.match(JSON.parse(body).text, /^Ide produk baru/)
  })

  it('gagal kirim tidak melempar error', async () => {
    assert.equal(await notify('pesan', { TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_ID: '1' }, async () => { throw new Error('offline') }), false)
  })
})
