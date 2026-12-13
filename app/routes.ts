import { get, post, route } from 'remix/routes'

export const routes = route({
  assets: get('/assets/*path'),
  home: get('/'),
  about: get('/tentang'),
  match: post('/cocokkan'),
  health: get('/sehat'),
})
