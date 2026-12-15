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
  // municipio: solo lo toma en cuenta el SuperAdmin; una cuenta del municipio siempre ve el suyo
  estadisticas: (municipio) => api.get('/municipio/estadisticas', { params: limpiar({ municipio }) }).then((r) => r.data),
}

export const municipiosApi = {
  listar: () => api.get('/municipios').then((r) => r.data),
  limites: () => api.get('/municipios/limites').then((r) => r.data),
  ubicar: (lat, lng) => api.get('/municipios/ubicar', { params: { lat, lng } }).then((r) => r.data),
}

export const tiposApi = {
  listar: () => api.get('/tipos').then((r) => r.data),
}

export const adminApi = {
  tipos: () => api.get('/admin/tipos').then((r) => r.data),
  crearTipo: (datos) => api.post('/admin/tipos', datos).then((r) => r.data),
  editarTipo: (id, datos) => api.put(`/admin/tipos/${id}`, datos).then((r) => r.data),
  activarTipo: (id, activo) => api.patch(`/admin/tipos/${id}/activo`, { activo }).then((r) => r.data),
  eliminarTipo: (id) => api.delete(`/admin/tipos/${id}`),
  usuarios: (rol = 'MUNICIPIO') => api.get('/admin/usuarios', { params: { rol } }).then((r) => r.data),
  crearUsuario: (datos) => api.post('/admin/usuarios', datos).then((r) => r.data),
  editarUsuario: (id, datos) => api.put(`/admin/usuarios/${id}`, datos).then((r) => r.data),
  activarUsuario: (id, activo) => api.patch(`/admin/usuarios/${id}/activo`, { activo }).then((r) => r.data),
  municipios: () => api.get('/admin/municipios').then((r) => r.data),
}
