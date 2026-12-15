import { useEffect, useMemo, useRef } from 'react'
import L from 'leaflet'
import { GeoJSON, useMap } from 'react-leaflet'

/**
 * Dibuja los 36 municipios de Morelos sobre el mapa.
 * - seleccionado: id del municipio elegido (se resalta y los demás se atenúan).
 * - onSeleccionar(municipio, latlng): clic sobre un municipio. Sin él, la capa no recibe clics.
 * - soloBordes: solo líneas finas, para mapas donde lo importante son los pines.
 * - colorear(props): color de relleno propio por municipio (por ejemplo, según sus pendientes).
 * - etiqueta(props): texto del recuadro al pasar el cursor (por defecto, el nombre).
 */
export default function CapaMunicipios({ geojson, seleccionado = null, onSeleccionar, soloBordes = false, colorear, etiqueta }) {
  const capa = useRef(null)
  const interactiva = !!onSeleccionar
  // Referencias estables para los manejadores que Leaflet registra una sola vez
  const estado = useRef({ seleccionado, onSeleccionar, etiqueta })
  estado.current = { seleccionado, onSeleccionar, etiqueta }

  const estilo = useMemo(
    () => (feature) => {
      const { id, color } = feature.properties
      if (soloBordes) {
        return { color: '#161925', weight: 1, opacity: 0.35, fill: false, interactive: false }
      }
      if (colorear) {
        const elegido = id === seleccionado
        return {
          color: '#161925',
          weight: elegido ? 3 : 0.8,
          opacity: elegido ? 1 : 0.5,
          fillColor: colorear(feature.properties),
          fillOpacity: 0.85,
        }
      }
      if (seleccionado == null) {
        return { color: '#161925', weight: 1, opacity: 0.55, fillColor: color, fillOpacity: 0.18 }
      }
      if (id === seleccionado) {
        return { color: '#20438E', weight: 3, opacity: 1, fillColor: color, fillOpacity: 0.04 }
      }
      return { color: '#161925', weight: 0.8, opacity: 0.4, fillColor: '#161925', fillOpacity: 0.22 }
    },
    [seleccionado, soloBordes, colorear],
  )

  // Al cambiar la selección se vuelve a aplicar el estilo y el elegido queda arriba
  useEffect(() => {
    const l = capa.current
    if (!l) return
    // resetStyle (al quitar el cursor) usa options.style: se mantiene al día
    l.options.style = estilo
    l.setStyle(estilo)
    l.eachLayer((sub) => {
      if (sub.feature.properties.id === seleccionado) sub.bringToFront()
    })
  }, [estilo, seleccionado])

  const alCrear = (feature, layer) => {
    if (soloBordes) return
    layer.bindTooltip(() => (estado.current.etiqueta ? estado.current.etiqueta(feature.properties) : feature.properties.nombre), { sticky: true, direction: 'top', className: 'tooltip-municipio' })
    if (!interactiva) return
    layer.on({
      mouseover: () => {
        if (feature.properties.id !== estado.current.seleccionado) layer.setStyle({ weight: 2.5, color: '#161925', opacity: 1 })
      },
      mouseout: () => capa.current?.resetStyle(layer),
      click: (e) => {
        // Evita que el clic llegue también al mapa (ese clic significa "fuera de Morelos")
        L.DomEvent.stopPropagation(e)
        estado.current.onSeleccionar?.(
          { id: feature.properties.id, clave: feature.properties.clave, nombre: feature.properties.nombre },
          e.latlng,
        )
      },
    })
  }

  return <GeoJSON ref={capa} data={geojson} style={estilo} onEachFeature={alCrear} interactive={interactiva} />
}

/**
 * Mueve el mapa cuando cambia "objetivo":
 * - { bounds }: encuadra un área (un municipio o todo el estado).
 * - { punto: [lat, lng], zoom }: vuela a un punto (por ejemplo, el GPS).
 * Cada objetivo nuevo debe ser un objeto nuevo para que se vuelva a aplicar.
 */
export function Enfocar({ objetivo, maxZoom = 15 }) {
  const map = useMap()
  const primera = useRef(true)
  useEffect(() => {
    if (!objetivo) return
    // La primera vez se acomoda sin animación (al abrir la página)
    const animar = !primera.current
    primera.current = false
    if (objetivo.bounds) {
      const opciones = { padding: [24, 24], maxZoom }
      if (animar) map.flyToBounds(objetivo.bounds, { ...opciones, duration: 0.7 })
      else map.fitBounds(objetivo.bounds, opciones)
    } else if (objetivo.punto) {
      const zoom = objetivo.zoom || 17
      if (animar) map.flyTo(objetivo.punto, zoom, { duration: 0.8 })
      else map.setView(objetivo.punto, zoom)
    }
  }, [objetivo, map, maxZoom])
  return null
}
