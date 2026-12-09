import L from 'leaflet'
import { COLOR_DESCONOCIDO, svgIcono } from './tipos'

const RELOJ =
  '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'

const cache = new Map()

/**
 * Crea el icono del pin a partir del tipo del catálogo ({ color, icono }):
 * - El color e ícono indican el TIPO.
 * - EN_PROCESO: contorno oscuro y reloj.
 * - RESUELTO: semitransparente y en gris.
 */
export function iconoReporte(tipo, estado, seleccionado = false) {
  const color = tipo?.color || COLOR_DESCONOCIDO
  const icono = tipo?.icono || 'PIN'
  const clave = `${color}-${icono}-${estado}-${seleccionado}`
  if (cache.has(clave)) return cache.get(clave)

  const clases = ['pin-ry']
  if (estado === 'EN_PROCESO') clases.push('en-proceso')
  if (estado === 'RESUELTO') clases.push('resuelto')
  if (seleccionado) clases.push('seleccion')

  const divIcon = L.divIcon({
    className: clases.join(' '),
    html: `<div class="pin-cuerpo" style="background:${color}">${svgIcono(icono)}${
      estado === 'EN_PROCESO' ? `<span class="pin-reloj" style="transform:rotate(45deg)">${RELOJ}</span>` : ''
    }</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 41],
    popupAnchor: [0, -38],
  })
  cache.set(clave, divIcon)
  return divIcon
}

// Pin del reporte que se está creando
export function iconoNuevo(tipo) {
  return iconoReporte(tipo || { color: '#161925', icono: 'PIN' }, 'PENDIENTE', true)
}
