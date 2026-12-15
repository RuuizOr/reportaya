// Catálogos compartidos por toda la interfaz

// Los tipos de incidencia ya no son fijos: vienen del catálogo (/api/tipos, ver context/TiposContext)

export const ESTADOS = {
  PENDIENTE: { valor: 'PENDIENTE', nombre: 'Pendiente', clase: 'bg-arena/40 text-madera' },
  EN_PROCESO: { valor: 'EN_PROCESO', nombre: 'En proceso', clase: 'bg-azul-claro/20 text-azul' },
  RESUELTO: { valor: 'RESUELTO', nombre: 'Resuelto', clase: 'bg-tinta/8 text-tinta/70' },
}

export const LISTA_ESTADOS = Object.values(ESTADOS)

// Centro por defecto del mapa del ciudadano: Cuernavaca, Morelos
export const CENTRO_MAPA = [18.9242, -99.2216]
export const ZOOM_MAPA = 13

export const MAX_DESCRIPCION = 500

export const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
