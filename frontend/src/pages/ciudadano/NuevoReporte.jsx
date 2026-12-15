import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Marker } from 'react-leaflet'
import { ArrowLeft, LoaderCircle, LocateFixed, MapPin, ThumbsUp } from 'lucide-react'
import toast from 'react-hot-toast'
import MapaReportes from '../../components/MapaReportes'
import CapaMunicipios, { Enfocar } from '../../components/CapaMunicipios'
import useLimites from '../../hooks/useLimites'
import Modal from '../../components/Modal'
import { EstadoBadge, TipoBadge } from '../../components/Insignias'
import { fotosApi, municipiosApi, reportesApi } from '../../api/servicios'
import SelectorFotos from '../../components/SelectorFotos'
import { MAX_DESCRIPCION } from '../../utils/constantes'
import { useTipos } from '../../context/TiposContext'
import { svgIcono } from '../../utils/tipos'
import { iconoNuevo } from '../../utils/pines'
import { obtenerDireccion } from '../../utils/nominatim'
import { mensajeError } from '../../utils/errores'
import { textoVotos } from '../../utils/formato'

export default function NuevoReporte() {
  const { activos, info } = useTipos()
  const navigate = useNavigate()
  const { limites, error: errorLimites } = useLimites()
  // Municipio que el ciudadano eligió en el mapa (para acercarse)
  const [municipio, setMunicipio] = useState(null)
  // Municipio al que el backend asigna el punto marcado (límites oficiales)
  const [municipioPunto, setMunicipioPunto] = useState(null)
  const [ubicandoPunto, setUbicandoPunto] = useState(false)
  const [objetivo, setObjetivo] = useState(null)
  const [posicion, setPosicion] = useState(null)
  const [porGps, setPorGps] = useState(false)
  const [direccion, setDireccion] = useState('')
  const [buscandoDireccion, setBuscandoDireccion] = useState(false)
  const [localizando, setLocalizando] = useState(false)
  const [tipo, setTipo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [fotos, setFotos] = useState([])
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [existentes, setExistentes] = useState([])
  const [cercanos, setCercanos] = useState(null)
  const [votandoId, setVotandoId] = useState(null)
  const peticionActual = useRef(0)
  const peticionMunicipio = useRef(0)

  // Al cargar los límites se muestra todo el estado de Morelos
  useEffect(() => {
    if (limites) setObjetivo({ bounds: limites.estado })
  }, [limites])

  // Cada vez que se mueve el pin se pregunta al backend a qué municipio pertenece
  useEffect(() => {
    if (!posicion) return
    const id = ++peticionMunicipio.current
    setUbicandoPunto(true)
    municipiosApi
      .ubicar(posicion.lat, posicion.lng)
      .then((m) => {
        if (id !== peticionMunicipio.current) return
        setMunicipioPunto(m)
        setMunicipio((actual) => (actual?.id === m.id ? actual : m))
      })
      .catch(() => {
        if (id !== peticionMunicipio.current) return
        setMunicipioPunto(null)
        setErrores((e) => ({ ...e, posicion: 'Ese punto está fuera de Morelos. Marca un lugar dentro del estado.' }))
      })
      .finally(() => {
        if (id === peticionMunicipio.current) setUbicandoPunto(false)
      })
  }, [posicion])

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

  const elegirPunto = (latlng, gps = false) => {
    setPosicion({ lat: latlng.lat, lng: latlng.lng })
    setPorGps(gps)
    setErrores((e) => ({ ...e, posicion: undefined }))
  }

  // Elegir un municipio acerca el mapa a sus límites
  const elegirMunicipio = (m) => {
    setMunicipio(m)
    // Si el pin estaba en otro municipio, se quita para marcarlo de nuevo
    if (municipioPunto && municipioPunto.id !== m.id) {
      setPosicion(null)
      setMunicipioPunto(null)
    }
    if (limites?.bounds[m.id]) setObjetivo({ bounds: limites.bounds[m.id] })
    setErrores((e) => ({ ...e, posicion: undefined }))
  }

  // Primer clic: elige el municipio y se acerca. Ya dentro del municipio: coloca el pin.
  const clicEnMunicipio = (m, latlng) => {
    if (municipio?.id === m.id) elegirPunto(latlng)
    else elegirMunicipio(m)
  }

  const verTodoElEstado = () => {
    setMunicipio(null)
    setPosicion(null)
    setMunicipioPunto(null)
    if (limites) setObjetivo({ bounds: limites.estado })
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
        elegirPunto(p, true)
        setObjetivo({ punto: [p.lat, p.lng], zoom: 17 })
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
    if (!posicion) e.posicion = municipio ? `Haz clic en el mapa donde está la falla en ${municipio.nombre}` : 'Elige tu municipio y marca la ubicación en el mapa'
    else if (ubicandoPunto) e.posicion = 'Espera un momento, estamos ubicando el municipio'
    else if (!municipioPunto) e.posicion = 'Ese punto está fuera de Morelos. Marca un lugar dentro del estado.'
    if (!tipo) e.tipo = 'Elige el tipo de falla'
    if (!descripcion.trim()) e.descripcion = 'Describe la falla'
    else if (descripcion.length > MAX_DESCRIPCION) e.descripcion = `Máximo ${MAX_DESCRIPCION} caracteres`
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const crear = async () => {
    setGuardando(true)
    try {
      const creado = await reportesApi.crear({
        tipo,
        descripcion: descripcion.trim(),
        latitud: posicion.lat,
        longitud: posicion.lng,
        direccion: direccion || null,
      })
      // Las fotos se suben una por una después de crear el reporte
      let fallidas = 0
      for (const f of fotos) {
        try {
          await fotosApi.subirAntes(creado.id, f.blob)
        } catch {
          fallidas++
        }
      }
      if (fallidas) toast.error(`El reporte se creó, pero ${fallidas === 1 ? 'una foto no se pudo subir' : `${fallidas} fotos no se pudieron subir`}.`)
      toast.success('Reporte creado. Te avisaremos de cada cambio en "Mis reportes".')
      navigate(`/mis-reportes/${creado.id}`)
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

          <div className="mt-3">
            <label htmlFor="municipio" className="mb-1 block text-xs text-madera">O elige tu municipio</label>
            <select
              id="municipio"
              className="campo"
              value={municipio?.id ?? ''}
              disabled={!limites}
              onChange={(e) => {
                const m = limites.municipios.find((x) => String(x.id) === e.target.value)
                if (m) elegirMunicipio(m)
                else verTodoElEstado()
              }}
            >
              <option value="">{limites ? 'Los 36 municipios de Morelos' : 'Cargando municipios…'}</option>
              {limites?.municipios.map((m) => (
                <option key={m.id} value={m.id}>{m.nombre}</option>
              ))}
            </select>
            {errorLimites && <p className="mt-1 text-xs text-rojo">No se pudo cargar el mapa de municipios. Recarga la página.</p>}
          </div>

          <div
            className={`mt-3 flex min-h-[44px] items-start gap-2 rounded-lg px-3 py-2.5 text-sm ${
              errores.posicion ? 'bg-rojo/10 text-rojo-oscuro' : 'bg-fondo text-madera'
            }`}
          >
            <MapPin size={15} className="mt-0.5 shrink-0" />
            {!posicion && (errores.posicion || (municipio ? `Haz clic en el mapa donde está la falla en ${municipio.nombre}.` : 'Haz clic en tu municipio en el mapa para acercarte.'))}
            {posicion && errores.posicion && <span>{errores.posicion}</span>}
            {posicion && !errores.posicion && (
              <span className="min-w-0">
                {municipioPunto && (
                  <span className="block font-semibold text-tinta">
                    {porGps ? 'Estás en ' : 'Municipio: '}
                    {municipioPunto.nombre}
                  </span>
                )}
                {ubicandoPunto && !municipioPunto && <span className="block">Ubicando el municipio…</span>}
                <span className="block">
                  {buscandoDireccion ? 'Buscando dirección…' : direccion || 'No se encontró la dirección; se guardarán las coordenadas.'}
                </span>
              </span>
            )}
          </div>
          {posicion && (
            <p className="numero mt-1 text-xs text-madera">
              {posicion.lat.toFixed(5)}, {posicion.lng.toFixed(5)} ·{' '}
              {porGps ? 'si la falla no está justo aquí, arrastra el pin' : 'puedes arrastrar el pin'}
            </p>
          )}
          {municipio && (
            <button type="button" onClick={verTodoElEstado} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-azul hover:underline">
              <ArrowLeft size={13} /> Ver todo el estado
            </button>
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

        <div className="mt-6">
          <p className="etiqueta">Fotos <span className="font-normal text-madera">(opcional)</span></p>
          <SelectorFotos fotos={fotos} onCambiar={setFotos} ayuda="Hasta 3 fotos de cómo está la falla. Ayudan al municipio a entender el problema." />
        </div>

        <button type="submit" className="btn-primario mt-6 w-full" disabled={guardando}>
          {guardando && <LoaderCircle size={16} className="animate-spin" />}
          Enviar reporte
        </button>
      </form>

      {/* Mapa: Morelos dividido en sus 36 municipios */}
      <div className="relative h-80 shrink-0 md:h-auto md:flex-1">
        <MapaReportes
          reportes={municipio ? (tipo ? existentes.filter((r) => r.tipo === tipo) : existentes).filter((r) => r.municipioId === municipio.id) : []}
          zoom={9}
          onClickMapa={() => toast.error('Ese lugar está fuera de Morelos. Elige uno de sus municipios.')}
        >
          {limites && <CapaMunicipios geojson={limites.geojson} seleccionado={municipio?.id ?? null} onSeleccionar={clicEnMunicipio} />}
          <Enfocar objetivo={objetivo} />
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
          <div className="pointer-events-none absolute left-1/2 top-4 z-[1000] max-w-[90%] -translate-x-1/2 rounded-lg bg-tinta px-3 py-2 text-center text-xs font-medium text-white shadow">
            {!limites
              ? 'Cargando los municipios de Morelos…'
              : municipio
                ? `Haz clic donde está la falla en ${municipio.nombre}`
                : 'Elige tu municipio en el mapa'}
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
