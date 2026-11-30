import L from 'leaflet'
import { TIPOS } from './constantes'

// Iconos SVG en línea (no dependen de React porque Leaflet trabaja con HTML)
const GLIFOS = {
  BACHE:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 4.2 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 10v4M12 17.5h.01"/></svg>',
  FUGA_AGUA:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M12 2.7c-.4 0-.7.2-.9.5C9.4 6 6 10.6 6 14a6 6 0 0 0 12 0c0-3.4-3.4-8-5.1-10.8-.2-.3-.5-.5-.9-.5z"/></svg>',
  LUMINARIA:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
}

const RELOJ =
  '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'

const cache = new Map()

/**
 * Crea el icono del pin:
 * - El color indica el TIPO.
 * - EN_PROCESO: contorno oscuro y reloj.
 * - RESUELTO: semitransparente y en gris.
 */
export function iconoReporte(tipo, estado, seleccionado = false) {
  const clave = `${tipo}-${estado}-${seleccionado}`
  if (cache.has(clave)) return cache.get(clave)

  const color = TIPOS[tipo]?.color || '#161925'
  const clases = ['pin-ry']
  if (estado === 'EN_PROCESO') clases.push('en-proceso')
  if (estado === 'RESUELTO') clases.push('resuelto')
  if (seleccionado) clases.push('seleccion')

  const icono = L.divIcon({
    className: clases.join(' '),
    html: `<div class="pin-cuerpo" style="background:${color}">${GLIFOS[tipo] || ''}${
      estado === 'EN_PROCESO' ? `<span class="pin-reloj" style="transform:rotate(45deg)">${RELOJ}</span>` : ''
    }</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 41],
    popupAnchor: [0, -38],
  })
  cache.set(clave, icono)
  return icono
}

// Pin del reporte que se está creando
export function iconoNuevo(tipo) {
  return iconoReporte(tipo || 'BACHE', 'PENDIENTE', true)
}
