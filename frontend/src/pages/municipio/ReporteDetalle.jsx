import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, LoaderCircle, MapPin, ThumbsUp, User } from 'lucide-react'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import toast from 'react-hot-toast'
import { municipioApi, reportesApi } from '../../api/servicios'
import { Cargando } from '../../components/Estados'
import { EstadoBadge, TipoBadge } from '../../components/Insignias'
import Historial from '../../components/Historial'
import { ESTADOS, TILE_ATTRIBUTION, TILE_URL } from '../../utils/constantes'
import { formatearFechaHora, textoVotos } from '../../utils/formato'
import { iconoReporte } from '../../utils/pines'
import { useTipos } from '../../context/TiposContext'
import usePanel from '../../hooks/usePanel'
import { mensajeError } from '../../utils/errores'

function CambioEstado({ reporte, onCambiado }) {
  // El flujo solo avanza: PENDIENTE → EN_PROCESO → RESUELTO
  const orden = Object.keys(ESTADOS)
  const opciones = Object.values(ESTADOS).filter((e) => orden.indexOf(e.valor) > orden.indexOf(reporte.estado))
  const [estadoNuevo, setEstadoNuevo] = useState(opciones[0]?.valor || '')
  const [comentario, setComentario] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  if (reporte.estado === 'RESUELTO') {
    return (
      <div className="flex items-start gap-3 rounded-lg bg-fondo p-4 text-sm">
        <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
        <p>Este reporte ya está resuelto y no admite más cambios de estado.</p>
      </div>
    )
  }

  const guardar = async (e) => {
    e.preventDefault()
    if (!comentario.trim()) {
      setError('Escribe un comentario para el vecino')
      return
    }
    setGuardando(true)
    try {
      await municipioApi.cambiarEstado(reporte.id, { estadoNuevo, comentario: comentario.trim() })
      toast.success(`Reporte marcado como ${ESTADOS[estadoNuevo].nombre.toLowerCase()}`)
      setComentario('')
      onCambiado()
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo cambiar el estado'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4" noValidate>
      <fieldset>
        <legend className="etiqueta">Nuevo estado</legend>
        <div className="flex flex-wrap gap-2">
          {opciones.map((o) => (
            <label
              key={o.valor}
              className={`cursor-pointer rounded-lg border-2 px-3 py-2 text-sm font-medium ${
                estadoNuevo === o.valor ? 'border-tinta bg-fondo' : 'border-arena/60 text-madera hover:border-arena'
              }`}
            >
              <input type="radio" name="estado" className="sr-only" value={o.valor} checked={estadoNuevo === o.valor} onChange={() => setEstadoNuevo(o.valor)} />
              {o.nombre}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="comentario" className="etiqueta">Comentario para el vecino</label>
        <textarea
          id="comentario"
          rows={3}
          maxLength={500}
          className={`campo resize-none ${error ? 'border-rojo' : ''}`}
          placeholder="Ej. Se programó la reparación para el lunes."
          value={comentario}
          onChange={(e) => {
            setComentario(e.target.value)
            setError('')
          }}
        />
        {error && <p className="mt-1 text-xs text-rojo">{error}</p>}
      </div>
      {estadoNuevo === 'RESUELTO' && (
        <p className="text-xs text-madera">Al marcarlo como resuelto ya no se podrá cambiar de nuevo.</p>
      )}
      <button type="submit" className="btn-primario w-full" disabled={guardando}>
        {guardando && <LoaderCircle size={16} className="animate-spin" />}
        Guardar cambio
      </button>
    </form>
  )
}

export default function ReporteDetalle() {
  const { info } = useTipos()
  const { base } = usePanel()
  const { id } = useParams()
  const navigate = useNavigate()
  const [reporte, setReporte] = useState(null)
  const [historial, setHistorial] = useState([])

  const cargar = useCallback(async () => {
    try {
      const [r, h] = await Promise.all([reportesApi.detalle(id), reportesApi.historial(id)])
      setReporte(r)
      setHistorial(h)
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo cargar el reporte'))
      if (e.response?.status === 404 || e.response?.status === 400) navigate(`${base}/reportes`, { replace: true })
    }
  }, [id, navigate, base])

  useEffect(() => {
    cargar()
  }, [cargar])

  if (!reporte) return <Cargando className="flex-1" />

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <button onClick={() => navigate(-1)} className="btn-fantasma -ml-3 px-3 py-1.5">
          <ArrowLeft size={16} /> Regresar
        </button>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <TipoBadge tipo={reporte.tipo} />
          <EstadoBadge estado={reporte.estado} />
          <span className="numero text-xs text-madera">Reporte #{reporte.id}</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold">{reporte.direccion}</h1>
        <p className="mt-1 text-sm text-madera">Municipio de {reporte.municipioNombre || 'fuera de Morelos'}</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <section className="panel overflow-hidden">
              <div className="h-64">
                <MapContainer center={[reporte.latitud, reporte.longitud]} zoom={17} className="h-full w-full" scrollWheelZoom={false}>
                  <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
                  <Marker position={[reporte.latitud, reporte.longitud]} icon={iconoReporte(info(reporte.tipo), reporte.estado)} />
                </MapContainer>
              </div>
              <div className="p-5">
                <p className="leading-relaxed">{reporte.descripcion}</p>
                <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-madera">Votos</dt>
                    <dd className="numero mt-0.5 flex items-center gap-1.5 font-semibold"><ThumbsUp size={14} /> {textoVotos(reporte.totalVotos)}</dd>
                  </div>
                  <div>
                    <dt className="text-madera">Reportado por</dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-semibold"><User size={14} /> {reporte.autorNombre}</dd>
                  </div>
                  <div>
                    <dt className="text-madera">Fecha del reporte</dt>
                    <dd className="mt-0.5">{formatearFechaHora(reporte.fechaCreacion)}</dd>
                  </div>
                  <div>
                    <dt className="text-madera">Coordenadas</dt>
                    <dd className="numero mt-0.5 flex items-center gap-1.5">
                      <MapPin size={14} /> {reporte.latitud.toFixed(5)}, {reporte.longitud.toFixed(5)}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-2">
            <section className="panel p-5">
              <h2 className="mb-4 font-bold">Cambiar estado</h2>
              <CambioEstado key={reporte.estado} reporte={reporte} onCambiado={cargar} />
            </section>
            <section className="panel p-5">
              <h2 className="mb-4 font-bold">Historial</h2>
              <Historial items={historial} fechaCreacion={reporte.fechaCreacion} />
            </section>
          </div>
        </div>

        <Link to={`${base}/reportes`} className="mt-8 inline-block text-sm font-semibold text-azul hover:underline">
          Ir a la tabla de reportes
        </Link>
      </div>
    </div>
  )
}
