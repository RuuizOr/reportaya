// Catálogos compartidos por toda la interfaz

export const TIPOS = {
  BACHE: { valor: 'BACHE', nombre: 'Bache', color: '#C52E36', fondo: '#FBE9EA' },
  FUGA_AGUA: { valor: 'FUGA_AGUA', nombre: 'Fuga de agua', color: '#20438E', fondo: '#E6EDF8' },
  LUMINARIA: { valor: 'LUMINARIA', nombre: 'Luminaria', color: '#D99A16', fondo: '#FBF1DC' },
}

export const ESTADOS = {
  PENDIENTE: { valor: 'PENDIENTE', nombre: 'Pendiente', clase: 'bg-arena/40 text-madera' },
  EN_PROCESO: { valor: 'EN_PROCESO', nombre: 'En proceso', clase: 'bg-azul-claro/20 text-azul' },
  RESUELTO: { valor: 'RESUELTO', nombre: 'Resuelto', clase: 'bg-tinta/8 text-tinta/70' },
}

export const LISTA_TIPOS = Object.values(TIPOS)
export const LISTA_ESTADOS = Object.values(ESTADOS)

// Centro por defecto: Cuernavaca, Morelos
export const CENTRO_MAPA = [18.9242, -99.2216]
export const ZOOM_MAPA = 13

export const MAX_DESCRIPCION = 500

export const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
