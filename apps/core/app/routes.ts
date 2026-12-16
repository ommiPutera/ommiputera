import { get, post, route } from 'remix/routes'

export const routes = route({
  home: get('/'),
  products: get('/products'),
  emailTopup: post('/products/email-credit'),
  server: get('/server'),
  login: get('/login'),
  loginCheck: post('/login'),
  codeSend: post('/login/code'),
  codeCheck: post('/login/verify'),
  passkeys: get('/passkeys'),
  passkeyAdd: post('/passkeys'),
  logout: post('/logout'),
  inbox: get('/inbox'),
  inboxDone: post('/inbox/done'),
  inboxReply: post('/inbox/reply'),
  thread: get('/api/thread/:thread'),
  health: get('/health'),
  quota: get('/api/quota'),
  online: get('/api/online'),
  here: post('/presence'),
})
