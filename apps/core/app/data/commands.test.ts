import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { commands } from './commands.ts'

describe('perintah siap salin', () => {
  it('produk mengubah .env di folder app', () => {
    assert.equal(commands('bunyibos')[2].command, "ssh -t vps 'sudo nano /srv/bunyibos/app/.env && sudo systemctl restart bunyibos'")
  })

  it('core menyalin .env sumber ke workspace sebelum restart', () => {
    assert.equal(
      commands('core')[2].command,
      "ssh -t vps 'sudo nano /srv/core/.env && sudo install -m 600 -o core -g core /srv/core/.env /srv/core/app/apps/core/.env && sudo systemctl restart core'",
    )
  })
})
