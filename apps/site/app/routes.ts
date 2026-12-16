import { get, post, route } from 'remix/routes'

export const routes = route({
  assets: get('/assets/*path'),
  home: get('/'),
  homeEn: get('/en'),
  match: post('/cocokkan'),
  idea: post('/ide'),
  message: post('/pesan'),
  thread: get('/pesan/:thread'),
  online: get('/online'),
  health: get('/sehat'),
})
