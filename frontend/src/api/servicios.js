import api from './client'

// Quita parámetros vacíos para no mandar ?tipo=&estado=
const limpiar = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined))

export const authApi = {
  login: (datos) => api.post('/auth/login', datos).then((r) => r.data),
  registro: (datos) => api.post('/auth/registro', datos).then((r) => r.data),
}

export const reportesApi = {
  listar: (filtros) => api.get('/reportes', { params: limpiar(filtros) }).then((r) => r.data),
  detalle: (id) => api.get(`/reportes/${id}`).then((r) => r.data),
  cercanos: (lat, lng, tipo) => api.get('/reportes/cercanos', { params: { lat, lng, tipo } }).then((r) => r.data),
  crear: (datos) => api.post('/reportes', datos).then((r) => r.data),
  mios: () => api.get('/reportes/mios').then((r) => r.data),
  historial: (id) => api.get(`/reportes/${id}/historial`).then((r) => r.data),
  votar: (id) => api.post(`/reportes/${id}/votos`).then((r) => r.data),
  quitarVoto: (id) => api.delete(`/reportes/${id}/votos`).then((r) => r.data),
}

export const municipioApi = {
  reportes: (filtros) => api.get('/municipio/reportes', { params: limpiar(filtros) }).then((r) => r.data),
  cambiarEstado: (id, datos) => api.patch(`/municipio/reportes/${id}/estado`, datos).then((r) => r.data),
  estadisticas: () => api.get('/municipio/estadisticas').then((r) => r.data),
}
