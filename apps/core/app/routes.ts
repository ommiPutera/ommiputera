import { get, post, route } from 'remix/routes'

export const routes = route({
  home: get('/'),
  products: get('/produk'),
  emailTopup: post('/produk/kredit-email'),
  server: get('/server'),
  health: get('/health'),
})
