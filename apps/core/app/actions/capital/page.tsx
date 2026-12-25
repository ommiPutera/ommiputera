import type { Handle } from 'remix/component'

import { MAX_WHAT, total, type Spend } from '../../data/capital.ts'
import { routes } from '../../routes.ts'

const rp = (n: number) => `Rp${n.toLocaleString('id-ID')}`
const day = (on: string) => new Date(`${on}T00:00:00Z`).toLocaleDateString('id-ID', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })

export type SpendForm = { on: string; what: string; amount: string }

export function CapitalPage(handle: Handle<{ list: Spend[]; today: string; canRecord: boolean; error?: string; form?: SpendForm }>) {
  return () => {
    let { list, today, canRecord, error, form } = handle.props
    let month = list.filter((s) => s.on.startsWith(today.slice(0, 7)))
    return (
      <>
        <header class="page-head">
          <h1>Modal</h1>
          <p class="summary">
            {list.length ? <>Sudah keluar <b>{rp(total(list))}</b> dari <b>{list.length}</b> pembayaran. Bulan ini <b>{rp(total(month))}</b>.</> : 'Belum ada pengeluaran yang dicatat.'}
          </p>
        </header>
        {list.length > 0 && (
          <section class="table-card">
            <div class="table-head"><h2>Pengeluaran <span>{list.length}</span></h2></div>
            <table class="apps capital">
              <thead>
                <tr><th>Untuk apa</th><th>Tanggal</th><th class="num">Jumlah</th><th aria-label="Batalkan"></th></tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id}>
                    <td>{s.what}</td>
                    <td class="muted">{day(s.on)}</td>
                    <td class="num">{rp(s.amount)}</td>
                    <td class="num">
                      <form method="post" action={routes.capitalCancel.href()}>
                        <input type="hidden" name="id" value={s.id} />
                        <button type="submit" class="btn-2 sm" aria-label={`Batalkan ${s.what}, ${rp(s.amount)}`}>Batalkan</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
        <section class="box">
          <h2>Catat pengeluaran</h2>
          {canRecord ? (
            <form method="post" action={routes.capitalAdd.href()} class="topup spend">
              <label for="what">Untuk apa</label>
              <div><input id="what" name="what" required maxLength={MAX_WHAT} placeholder="misalnya: domain, server" value={form?.what} aria-describedby={error ? 'spend-error' : undefined} /></div>
              <label for="amount">Jumlah yang dibayar, termasuk pajak (Rp)</label>
              <div><input id="amount" name="amount" required inputMode="numeric" placeholder="150.000" value={form?.amount} aria-describedby={error ? 'spend-error' : undefined} /></div>
              <label for="on">Tanggal bayar</label>
              <div>
                <input id="on" name="on" type="date" required max={today} value={form?.on ?? today} aria-describedby={error ? 'spend-error' : undefined} />
                <button type="submit" class="btn">Simpan</button>
              </div>
              {error && <p id="spend-error" class="error" role="alert">{error}</p>}
            </form>
          ) : (
            <p class="note">Isi CORE_DATA_DIR di .env untuk mencatat pengeluaran.</p>
          )}
        </section>
        <p class="foot">Dicatat sendiri, bukan dari bank. Isi saldo dihitung sekali saat diisi, jadi pemakaiannya tidak dicatat lagi.</p>
      </>
    )
  }
}
