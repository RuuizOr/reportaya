import api from './client'

// Quita parámetros vacíos para no mandar ?tipo=&estado=
const limpiar = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined))

// Página pública de transparencia (no necesita sesión)
export const publicoApi = {
  transparencia: () => api.get('/publico/transparencia').then((r) => r.data),
}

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
  // { quedoBien: true|false, comentario }
  calificar: (id, datos) => api.post(`/reportes/${id}/calificacion`, datos).then((r) => r.data),
}

export const municipioApi = {
  reportes: (filtros) => api.get('/municipio/reportes', { params: limpiar(filtros) }).then((r) => r.data),
  cambiarEstado: (id, datos) => api.patch(`/municipio/reportes/${id}/estado`, datos).then((r) => r.data),
  // "Este reporte no le corresponde a mi municipio"
  solicitarReasignacion: (id, motivo) => api.post(`/municipio/reportes/${id}/reasignacion`, { motivo }).then((r) => r.data),
  // municipio: solo lo toma en cuenta el SuperAdmin; una cuenta del municipio siempre ve el suyo
  estadisticas: (municipio) => api.get('/municipio/estadisticas', { params: limpiar({ municipio }) }).then((r) => r.data),
}

// Fotos: se mandan como multipart (campo "foto"), una por petición
const subirFoto = (url, archivo) => {
  const datos = new FormData()
  datos.append('foto', archivo, 'foto.jpg')
  return api.post(url, datos, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }).then((r) => r.data)
}

export const fotosApi = {
  listar: (reporteId) => api.get(`/reportes/${reporteId}/fotos`).then((r) => r.data),
  subirAntes: (reporteId, archivo) => subirFoto(`/reportes/${reporteId}/fotos`, archivo),
  subirDespues: (reporteId, archivo) => subirFoto(`/municipio/reportes/${reporteId}/fotos`, archivo),
  // La imagen requiere el token, por eso se pide como blob y no con <img src>
  imagen: (id) => api.get(`/fotos/${id}`, { responseType: 'blob' }).then((r) => r.data),
}

export const notificacionesApi = {
  listar: () => api.get('/notificaciones').then((r) => r.data),
  marcarLeida: (id) => api.patch(`/notificaciones/${id}/leida`),
  marcarTodas: () => api.post('/notificaciones/leidas'),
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
  reasignar: (id, municipioId, comentario) =>
    api.patch(`/admin/reportes/${id}/municipio`, { municipioId, comentario }).then((r) => r.data),
  descartarReasignacion: (id) => api.delete(`/admin/reportes/${id}/reasignacion`).then((r) => r.data),
}
