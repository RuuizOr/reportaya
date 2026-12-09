import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Marker, useMap } from 'react-leaflet'
import { LoaderCircle, LocateFixed, MapPin, ThumbsUp } from 'lucide-react'
import toast from 'react-hot-toast'
import MapaReportes from '../../components/MapaReportes'
import Modal from '../../components/Modal'
import { EstadoBadge, TipoBadge } from '../../components/Insignias'
import { reportesApi } from '../../api/servicios'
import { MAX_DESCRIPCION } from '../../utils/constantes'
import { useTipos } from '../../context/TiposContext'
import { svgIcono } from '../../utils/tipos'
import { iconoNuevo } from '../../utils/pines'
import { obtenerDireccion } from '../../utils/nominatim'
import { mensajeError } from '../../utils/errores'
import { textoVotos } from '../../utils/formato'

// Mueve el mapa cuando cambia la posición elegida con "Usar mi ubicación"
function Volar({ destino }) {
  const map = useMap()
  useEffect(() => {
    if (destino) map.flyTo(destino, Math.max(map.getZoom(), 17), { duration: 0.8 })
  }, [destino, map])
  return null
}

export default function NuevoReporte() {
  const { activos, info } = useTipos()
  const navigate = useNavigate()
  const [posicion, setPosicion] = useState(null)
  const [destino, setDestino] = useState(null)
  const [direccion, setDireccion] = useState('')
  const [buscandoDireccion, setBuscandoDireccion] = useState(false)
  const [localizando, setLocalizando] = useState(false)
  const [tipo, setTipo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [existentes, setExistentes] = useState([])
  const [cercanos, setCercanos] = useState(null)
  const [votandoId, setVotandoId] = useState(null)
  const peticionActual = useRef(0)

  // Reportes abiertos para dar contexto en el mapa
  useEffect(() => {
    reportesApi
      .listar()
      .then((lista) => setExistentes(lista.filter((r) => r.estado !== 'RESUELTO')))
      .catch(() => {})
  }, [])

  // Dirección automática con Nominatim (espera a que el pin deje de moverse)
  useEffect(() => {
    if (!posicion) return
    const id = ++peticionActual.current
    setBuscandoDireccion(true)
    const t = setTimeout(async () => {
      try {
        const dir = await obtenerDireccion(posicion.lat, posicion.lng)
        if (id === peticionActual.current) setDireccion(dir)
      } catch {
        if (id === peticionActual.current) setDireccion('')
      } finally {
        if (id === peticionActual.current) setBuscandoDireccion(false)
      }
    }, 600)
    return () => clearTimeout(t)
  }, [posicion])

  const elegirPunto = (latlng) => {
    setPosicion({ lat: latlng.lat, lng: latlng.lng })
    setErrores((e) => ({ ...e, posicion: undefined }))
  }

  const usarMiUbicacion = () => {
    if (!window.isSecureContext) {
      toast.error('Tu navegador solo comparte la ubicación en sitios con HTTPS. Marca el punto en el mapa.')
      return
    }
    if (!navigator.geolocation) {
      toast.error('Tu navegador no permite obtener la ubicación')
      return
    }
    setLocalizando(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const p = { lat: coords.latitude, lng: coords.longitude }
        elegirPunto(p)
        setDestino([p.lat, p.lng])
        setLocalizando(false)
      },
      (err) => {
        setLocalizando(false)
        toast.error(
          err.code === 1
            ? 'No diste permiso para usar tu ubicación. Marca el punto en el mapa.'
            : 'No se pudo obtener tu ubicación. Marca el punto en el mapa.',
        )
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const validar = () => {
    const e = {}
    if (!posicion) e.posicion = 'Marca la ubicación en el mapa'
    if (!tipo) e.tipo = 'Elige el tipo de falla'
    if (!descripcion.trim()) e.descripcion = 'Describe la falla'
    else if (descripcion.length > MAX_DESCRIPCION) e.descripcion = `Máximo ${MAX_DESCRIPCION} caracteres`
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const crear = async () => {
    setGuardando(true)
    try {
      await reportesApi.crear({
        tipo,
        descripcion: descripcion.trim(),
        latitud: posicion.lat,
        longitud: posicion.lng,
        direccion: direccion || null,
      })
      toast.success('Reporte creado. Te avisaremos de cada cambio en "Mis reportes".')
      navigate('/mis-reportes')
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo crear el reporte'))
    } finally {
      setGuardando(false)
    }
  }

  // Antes de guardar se buscan reportes iguales a menos de 50 m
  const guardar = async (e) => {
    e.preventDefault()
    if (!validar()) return
    setGuardando(true)
    try {
      const similares = await reportesApi.cercanos(posicion.lat, posicion.lng, tipo)
      if (similares.length > 0) {
        setCercanos(similares)
        setGuardando(false)
        return
      }
      await crear()
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo verificar si ya existe el reporte'))
      setGuardando(false)
    }
  }

  const votarExistente = async (reporte) => {
    setVotandoId(reporte.id)
    try {
      await reportesApi.votar(reporte.id)
      toast.success('Voto registrado. Gracias por no duplicar el reporte.')
      setCercanos(null)
      navigate('/mapa')
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo registrar el voto'))
    } finally {
      setVotandoId(null)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
      {/* Formulario */}
      <form onSubmit={guardar} className="w-full shrink-0 overflow-y-auto border-arena/60 bg-white p-5 md:w-[380px] md:border-r md:p-6" noValidate>
        <h1 className="text-xl font-bold">Reportar una falla</h1>
        <p className="mt-1 text-sm text-madera">Marca el lugar exacto, elige el tipo y cuéntanos qué pasa.</p>

        <section className="mt-6">
          <p className="etiqueta">Ubicación</p>
          <button type="button" onClick={usarMiUbicacion} className="btn-secundario w-full" disabled={localizando}>
            {localizando ? <LoaderCircle size={16} className="animate-spin" /> : <LocateFixed size={16} />}
            Usar mi ubicación
          </button>
          <div
            className={`mt-2 flex min-h-[44px] items-start gap-2 rounded-lg px-3 py-2.5 text-sm ${
              errores.posicion ? 'bg-rojo/10 text-rojo-oscuro' : 'bg-fondo text-madera'
            }`}
          >
            <MapPin size={15} className="mt-0.5 shrink-0" />
            {!posicion && (errores.posicion || 'O haz clic en el mapa para colocar el pin.')}
            {posicion && buscandoDireccion && <span>Buscando dirección…</span>}
            {posicion && !buscandoDireccion && (
              <span className="text-tinta">{direccion || 'No se encontró la dirección; se guardarán las coordenadas.'}</span>
            )}
          </div>
          {posicion && (
            <p className="numero mt-1 text-xs text-madera">
              {posicion.lat.toFixed(5)}, {posicion.lng.toFixed(5)} · puedes arrastrar el pin
            </p>
          )}
        </section>

        <fieldset className="mt-6">
          <legend className="etiqueta">Tipo de falla</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {activos.map((t) => (
              <label
                key={t.codigo}
                className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 px-2 py-3 text-center text-xs font-semibold transition-colors ${
                  tipo === t.codigo ? 'border-tinta bg-fondo' : 'border-arena/60 hover:border-arena'
                }`}
              >
                <input
                  type="radio"
                  name="tipo"
                  value={t.codigo}
                  checked={tipo === t.codigo}
                  onChange={() => {
                    setTipo(t.codigo)
                    setErrores((e) => ({ ...e, tipo: undefined }))
                  }}
                  className="sr-only"
                />
                <span
                  className="grid h-8 w-8 place-items-center rounded-lg"
                  style={{ background: t.color }}
                  dangerouslySetInnerHTML={{ __html: svgIcono(t.icono, '#fff', 16) }}
                />
                {t.nombre}
              </label>
            ))}
          </div>
          {errores.tipo && <p className="mt-1 text-xs text-rojo">{errores.tipo}</p>}
        </fieldset>

        <div className="mt-6">
          <label htmlFor="descripcion" className="etiqueta">Descripción</label>
          <textarea
            id="descripcion"
            rows={4}
            maxLength={MAX_DESCRIPCION}
            className={`campo resize-none ${errores.descripcion ? 'border-rojo' : ''}`}
            placeholder="Ej. Bache de casi un metro en el carril derecho, frente a la tienda."
            value={descripcion}
            onChange={(e) => {
              setDescripcion(e.target.value)
              setErrores((er) => ({ ...er, descripcion: undefined }))
            }}
          />
          <div className="mt-1 flex justify-between text-xs">
            <span className="text-rojo">{errores.descripcion}</span>
            <span className="numero text-madera">
              {descripcion.length}/{MAX_DESCRIPCION}
            </span>
          </div>
        </div>

        <button type="submit" className="btn-primario mt-6 w-full" disabled={guardando}>
          {guardando && <LoaderCircle size={16} className="animate-spin" />}
          Enviar reporte
        </button>
      </form>

      {/* Mapa */}
      <div className="relative h-72 shrink-0 md:h-auto md:flex-1">
        <MapaReportes reportes={tipo ? existentes.filter((r) => r.tipo === tipo) : existentes} onClickMapa={elegirPunto}>
          <Volar destino={destino} />
          {posicion && (
            <Marker
              position={[posicion.lat, posicion.lng]}
              icon={iconoNuevo(tipo ? info(tipo) : null)}
              draggable
              zIndexOffset={1000}
              eventHandlers={{ dragend: (e) => elegirPunto(e.target.getLatLng()) }}
            />
          )}
        </MapaReportes>
        {!posicion && (
          <div className="pointer-events-none absolute left-1/2 top-4 z-[1000] -translate-x-1/2 rounded-lg bg-tinta px-3 py-2 text-xs font-medium text-white shadow">
            Haz clic en el mapa donde está la falla
          </div>
        )}
      </div>

      {/* Posibles duplicados */}
      <Modal abierto={!!cercanos} titulo="¿Es alguno de estos?" onCerrar={() => setCercanos(null)}>
        <p className="text-sm text-madera">
          Ya hay {cercanos?.length === 1 ? 'un reporte parecido' : `${cercanos?.length} reportes parecidos`} a menos de 50 m.
          Puedes votar por él en lugar de crear uno nuevo; así sube su prioridad.
        </p>
        <ul className="mt-4 space-y-3">
          {cercanos?.map(({ reporte: r, distanciaMetros }) => (
            <li key={r.id} className="rounded-xl border border-arena/70 p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <TipoBadge tipo={r.tipo} />
                <EstadoBadge estado={r.estado} />
                <span className="numero ml-auto text-xs text-madera">a {Math.round(distanciaMetros)} m</span>
              </div>
              <p className="mt-2 text-sm">{r.descripcion}</p>
              <p className="mt-1 text-xs text-madera">{r.direccion}</p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="numero text-xs font-semibold">{textoVotos(r.totalVotos)}</span>
                {r.esMio ? (
                  <span className="text-xs text-madera">Es tu reporte</span>
                ) : r.votadoPorMi ? (
                  <span className="text-xs text-madera">Ya votaste por este</span>
                ) : (
                  <button className="btn-primario py-1.5" onClick={() => votarExistente(r)} disabled={!!votandoId}>
                    {votandoId === r.id ? <LoaderCircle size={14} className="animate-spin" /> : <ThumbsUp size={14} />}
                    Votar por este
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button className="btn-fantasma" onClick={() => setCercanos(null)}>Cancelar</button>
          <button
            className="btn-oscuro"
            disabled={guardando}
            onClick={async () => {
              setCercanos(null)
              await crear()
            }}
          >
            {guardando && <LoaderCircle size={16} className="animate-spin" />}
            No es ninguno, crear mi reporte
          </button>
        </div>
      </Modal>
    </div>
  )
}
