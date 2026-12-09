// Utilidades del catálogo de tipos de incidencia (viene de /api/tipos)

// Íconos disponibles para los tipos. Son SVG en texto porque Leaflet trabaja con HTML.
const TRAZOS = {
  ALERTA: '<path d="M10.3 4.2 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 10v4M12 17.5h.01"/>',
  GOTA: '<path d="M12 2.7c-.4 0-.7.2-.9.5C9.4 6 6 10.6 6 14a6 6 0 0 0 12 0c0-3.4-3.4-8-5.1-10.8-.2-.3-.5-.5-.9-.5z" fill="currentColor" stroke="none"/>',
  FOCO: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  BASURA: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  ARBOL: '<path d="M12 3 6 11h3l-4 6h14l-4-6h3z"/><path d="M12 17v4"/>',
  SEMAFORO: '<rect x="8" y="2.5" width="8" height="16" rx="3"/><circle cx="12" cy="7" r="1.4" fill="currentColor"/><circle cx="12" cy="11.5" r="1.4" fill="currentColor"/><circle cx="12" cy="16" r="1.4" fill="currentColor" /><path d="M12 18.5V22"/>',
  CONO: '<path d="M10 4h4l4.5 15h-13z"/><path d="M8.2 10h7.6M6.6 15h10.8M3 21h18"/>',
  PIN: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
}

export const ICONOS = [
  { valor: 'ALERTA', nombre: 'Alerta' },
  { valor: 'GOTA', nombre: 'Gota' },
  { valor: 'FOCO', nombre: 'Foco' },
  { valor: 'BASURA', nombre: 'Basura' },
  { valor: 'ARBOL', nombre: 'Árbol' },
  { valor: 'SEMAFORO', nombre: 'Semáforo' },
  { valor: 'CONO', nombre: 'Cono' },
  { valor: 'PIN', nombre: 'Punto' },
]

export const COLOR_DESCONOCIDO = '#7A7F8C'

// SVG del ícono como texto (para pines de Leaflet o dangerouslySetInnerHTML)
export function svgIcono(icono, color = '#fff', tam = 16) {
  const trazo = TRAZOS[icono] || TRAZOS.PIN
  return `<svg width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" color="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${trazo}</svg>`
}

// Tipo genérico para códigos que ya no existen en el catálogo
export function tipoDesconocido(codigo) {
  const nombre = (codigo || 'Sin tipo').toLowerCase().replace(/_/g, ' ')
  return { codigo, nombre: nombre.charAt(0).toUpperCase() + nombre.slice(1), color: COLOR_DESCONOCIDO, icono: 'PIN', activo: false }
}

// Fondo suave (12 % de opacidad) para insignias
export const fondoDe = (color) => `${color}1F`

// Colores claros (amarillos, verdes limón) se oscurecen para que el texto se lea
export function textoDe(color) {
  const n = parseInt(color.slice(1), 16)
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  const luz = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  if (luz < 0.55) return color
  const f = 0.55
  r = Math.round(r * f); g = Math.round(g * f); b = Math.round(b * f)
  return `rgb(${r}, ${g}, ${b})`
}
