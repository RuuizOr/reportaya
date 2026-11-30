/**
 * Geocodificación inversa con Nominatim (OpenStreetMap).
 * Su política de uso permite máximo 1 petición por segundo,
 * así que todas las llamadas pasan por una cola que respeta ese límite.
 */
const URL_BASE = 'https://nominatim.openstreetmap.org/reverse'
const INTERVALO_MS = 1100

let ultimaPeticion = 0
let cola = Promise.resolve()
const cache = new Map()

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

function armarDireccion(data) {
  const a = data?.address || {}
  const calle = [a.road || a.pedestrian || a.footway, a.house_number].filter(Boolean).join(' ')
  const colonia = a.neighbourhood || a.suburb || a.quarter || a.hamlet
  const ciudad = a.city || a.town || a.village || a.municipality
  const partes = [calle, colonia, ciudad].filter(Boolean)
  if (partes.length) return partes.join(', ')
  return data?.display_name || 'Dirección no disponible'
}

export function obtenerDireccion(lat, lng) {
  const clave = `${lat.toFixed(5)},${lng.toFixed(5)}`
  if (cache.has(clave)) return Promise.resolve(cache.get(clave))

  const tarea = cola.then(async () => {
    const espera = ultimaPeticion + INTERVALO_MS - Date.now()
    if (espera > 0) await esperar(espera)
    ultimaPeticion = Date.now()

    const url = `${URL_BASE}?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=es`
    const res = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!res.ok) throw new Error('Nominatim no respondió')
    const direccion = armarDireccion(await res.json())
    cache.set(clave, direccion)
    return direccion
  })

  // Si una petición falla, la cola sigue funcionando para las siguientes
  cola = tarea.catch(() => {})
  return tarea
}
