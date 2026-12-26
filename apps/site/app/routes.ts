import { get, post, route } from 'remix/routes'

export const routes = route({
  assets: get('/assets/*path'),
  home: get('/'),
  homeEn: get('/en'),
  vote: post('/suara'),
  health: get('/sehat'),
})
