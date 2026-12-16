// The only script in core: asks the device for a passkey, puts the answer in hidden fields, submits the form.
// The server checks everything (app/data/passkeys.ts).
const enc = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const dec = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

const form = document.querySelector('form[data-passkey]')
const status = document.getElementById('passkey-status')

if (form && window.PublicKeyCredential) {
  form.querySelector('button').hidden = false
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    let d = form.dataset
    let ids = d.ids ? d.ids.split(' ').map((id) => ({ type: 'public-key', id: dec(id) })) : []
    let set = (name, value) => (form.elements[name].value = value)
    try {
      let c
      if (d.passkey === 'add') {
        c = await navigator.credentials.create({
          publicKey: {
            challenge: dec(d.challenge),
            rp: { name: 'core', id: d.rp },
            user: { id: new TextEncoder().encode('ommi'), name: d.user, displayName: d.user },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
            authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
            excludeCredentials: ids,
            timeout: 120000,
          },
        })
        set('id', enc(c.rawId))
        set('key', enc(c.response.getPublicKey()))
        set('alg', c.response.getPublicKeyAlgorithm())
        set('authenticatorData', enc(c.response.getAuthenticatorData()))
      } else {
        c = await navigator.credentials.get({
          publicKey: { challenge: dec(d.challenge), rpId: d.rp, allowCredentials: ids, userVerification: 'required', timeout: 120000 },
        })
        set('id', enc(c.rawId))
        set('authenticatorData', enc(c.response.authenticatorData))
        set('signature', enc(c.response.signature))
      }
      set('clientDataJSON', enc(c.response.clientDataJSON))
      form.submit()
    } catch {
      status.textContent = 'Dibatalkan atau gagal. Muat ulang halaman, lalu coba lagi.'
    }
  })
}
