import type { Handle } from 'remix/component'

import type { Passkey } from '../../data/passkeys.ts'
import { routes } from '../../routes.ts'
import { staticUrl } from '../../static-url.ts'
import { when } from '../../ui/document.tsx'

export function PasskeysPage(handle: Handle<{ list: Passkey[]; challenge: string; rp: string; user: string; canRecord: boolean; error?: string }>) {
  return () => {
    let { list, challenge, rp, user, canRecord, error } = handle.props
    return (
      <>
        <script type="module" src={staticUrl('/passkey.js')} />
        <h1>Passkey</h1>
        <section class="box card">
          <h2>Perangkat yang boleh masuk <span>{list.length}</span></h2>
          {list.length === 0 && <p class="empty">Belum ada. Tambahkan HP dan laptop Anda.</p>}
          {list.map((p, i) => (
            <div key={p.id} class="row">
              <span>Passkey {i + 1}</span>
              <span class="soft">ditambah {when(new Date(p.at))}</span>
            </div>
          ))}
          {canRecord ? (
            <form method="post" action={routes.passkeyAdd.href()} data-passkey="add" data-challenge={challenge} data-rp={rp} data-user={user} data-ids={list.map((p) => p.id).join(' ')} class="topup">
              {['id', 'key', 'alg', 'clientDataJSON', 'authenticatorData'].map((n) => <input key={n} type="hidden" name={n} />)}
              <div><button type="submit" class="btn" hidden>Tambah passkey di perangkat ini</button></div>
              <p id="passkey-status" class="error" role="status">{error}</p>
            </form>
          ) : (
            <p class="note">Isi CORE_DATA_DIR di .env untuk menyimpan passkey.</p>
          )}
        </section>
        <form method="post" action={routes.logout.href()} class="logout">
          <button type="submit" class="btn danger">Keluar</button>
        </form>
        <p class="foot">Hanya kunci publik yang disimpan. Sidik jari atau wajah tidak pernah keluar dari perangkat.</p>
      </>
    )
  }
}
