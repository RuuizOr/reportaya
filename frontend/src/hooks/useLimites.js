import { useEffect, useState } from 'react'
import L from 'leaflet'
import { municipiosApi } from '../api/servicios'

// Colores para distinguir municipios vecinos (ninguno igual a su vecino)
const PALETA = ['#6F99D7', '#D99A16', '#5E8C6A', '#9B6FA8', '#C9727A', '#4F9A9A', '#A58A5A']

// Los límites se piden una sola vez por sesión del navegador
let promesa = null

// Dos municipios son vecinos si comparten algún vértice del borde
function colorear(features) {
  const duenos = new Map()
  features.forEach((f, i) => {
    const anillos = f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat()
    for (const anillo of anillos) {
      for (const [x, y] of anillo) {
        const clave = `${x},${y}`
        if (!duenos.has(clave)) duenos.set(clave, new Set())
        duenos.get(clave).add(i)
      }
    }
  })
  const vecinos = features.map(() => new Set())
  for (const set of duenos.values()) {
    if (set.size < 2) continue
    for (const a of set) for (const b of set) if (a !== b) vecinos[a].add(b)
  }
  // Coloreo voraz: primero los que tienen más vecinos
  const orden = features.map((_, i) => i).sort((a, b) => vecinos[b].size - vecinos[a].size)
  const color = []
  for (const i of orden) {
    const usados = new Set([...vecinos[i]].map((v) => color[v]))
    color[i] = PALETA.find((c) => !usados.has(c)) || PALETA[i % PALETA.length]
  }
  features.forEach((f, i) => {
    f.properties.color = color[i]
  })
}

function cargar() {
  if (!promesa) {
    promesa = municipiosApi.limites().then((geojson) => {
      colorear(geojson.features)
      const capa = L.geoJSON(geojson)
      const bounds = {}
      capa.eachLayer((l) => {
        bounds[l.feature.properties.id] = l.getBounds()
      })
      const municipios = geojson.features
        .map((f) => ({ id: f.properties.id, clave: f.properties.clave, nombre: f.properties.nombre }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
      return { geojson, municipios, bounds, estado: capa.getBounds() }
    })
    promesa.catch(() => {
      promesa = null
    })
  }
  return promesa
}

/**
 * Límites oficiales de los 36 municipios de Morelos.
 * Devuelve { geojson, municipios, bounds: {id: LatLngBounds}, estado: LatLngBounds } o null mientras carga.
 */
export default function useLimites() {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let vivo = true
    cargar()
      .then((d) => vivo && setDatos(d))
      .catch(() => vivo && setError(true))
    return () => {
      vivo = false
    }
  }, [])
  return { limites: datos, error }
}
