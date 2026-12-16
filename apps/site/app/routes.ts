import { get, post, route } from 'remix/routes'

export const routes = route({
  assets: get('/assets/*path'),
  home: get('/'),
  match: post('/cocokkan'),
  idea: post('/ide'),
  message: post('/pesan'),
  health: get('/sehat'),
})
