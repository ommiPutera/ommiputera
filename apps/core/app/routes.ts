import { get, route } from 'remix/routes'

export const routes = route({
  home: get('/'),
  products: get('/produk'),
  server: get('/server'),
  health: get('/health'),
})
