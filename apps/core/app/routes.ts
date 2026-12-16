import { get, post, route } from 'remix/routes'

export const routes = route({
  home: get('/'),
  products: get('/produk'),
  emailTopup: post('/produk/kredit-email'),
  server: get('/server'),
  login: get('/masuk'),
  loginCheck: post('/masuk'),
  passkeys: get('/passkey'),
  passkeyAdd: post('/passkey'),
  inbox: get('/pesan'),
  inboxDone: post('/pesan/selesai'),
  health: get('/health'),
  quota: get('/api/kuota'),
})
