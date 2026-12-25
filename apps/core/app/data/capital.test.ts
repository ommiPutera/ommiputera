import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'

import * as assert from 'remix/assert'
import { describe, it } from 'remix/test'

import { addSpend, cancelSpend, parseSpend, spends, total } from './capital.ts'

const NOW = new Date('2026-12-25T18:00:00Z') // already 26 Dec in Jakarta

describe('modal', () => {
  it('isian: rupiah bulat, titik ribuan boleh, tanggal nyata dan tidak di masa depan', () => {
    let form = { on: '2026-12-26', what: ' Domain ', amount: 'Rp 12.345' }
    assert.deepEqual(parseSpend(form, NOW), { on: '2026-12-26', what: 'Domain', amount: 12345 })
    for (let amount of ['', '0', '-5', '12.5', '1,5', '1.2345', 'abc', '1000000001']) assert.equal(typeof parseSpend({ ...form, amount }, NOW), 'string', amount)
    for (let on of ['', '2026-12-27', '2026-02-30', '26-12-2026']) assert.equal(typeof parseSpend({ ...form, on }, NOW), 'string', on)
    for (let what of [' ', 'x'.repeat(81)]) assert.equal(typeof parseSpend({ ...form, what }, NOW), 'string')
  })

  it('terbaru di atas; yang dibatalkan tidak dihitung tapi barisnya tetap ada di berkas', async () => {
    let env = { CORE_DATA_DIR: await mkdtemp(`${tmpdir()}/core-modal-`) } as NodeJS.ProcessEnv
    try {
      assert.deepEqual(await spends(env), [])
      await addSpend({ on: '2026-12-20', what: 'B', amount: 200 }, env)
      await addSpend({ on: '2026-12-01', what: 'A', amount: 100 }, env)
      assert.deepEqual((await spends(env)).map((s) => s.what), ['B', 'A'])
      assert.equal(total(await spends(env)), 300)
      await cancelSpend((await spends(env))[0].id, env)
      assert.equal(total(await spends(env)), 100)
      assert.match(await readFile(`${env.CORE_DATA_DIR}/capital.jsonl`, 'utf8'), /"what":"B"/)
      await writeFile(`${env.CORE_DATA_DIR}/capital.jsonl`, 'rusak')
      let failed = await spends(env).then(() => false, () => true)
      assert.equal(failed, true) // a damaged file is an error, never "Rp0"
    } finally {
      await rm(env.CORE_DATA_DIR!, { recursive: true, force: true })
    }
  })
})
