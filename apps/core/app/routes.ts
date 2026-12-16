import { get, post, route } from 'remix/routes'

export const routes = route({
  home: get('/'),
  products: get('/produk'),
  emailTopup: post('/produk/kredit-email'),
  server: get('/server'),
  login: get('/masuk'),
  loginCheck: post('/masuk'),
  codeSend: post('/masuk/kode'),
  codeCheck: post('/masuk/otp'),
  passkeys: get('/passkey'),
  passkeyAdd: post('/passkey'),
  logout: post('/keluar'),
  inbox: get('/pesan'),
  inboxDone: post('/pesan/selesai'),
  inboxReply: post('/pesan/balas'),
  thread: get('/api/utas/:thread'),
  health: get('/health'),
  quota: get('/api/kuota'),
  online: get('/api/online'),
  here: post('/hadir'),
})
