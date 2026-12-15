import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarCheck, CalendarPlus, MapPin, ThumbsUp } from 'lucide-react'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import toast from 'react-hot-toast'
import { reportesApi } from '../../api/servicios'
import { Cargando } from '../../components/Estados'
import { EstadoBadge, TipoBadge } from '../../components/Insignias'
import Historial from '../../components/Historial'
import { useTipos } from '../../context/TiposContext'
import { TILE_ATTRIBUTION, TILE_URL } from '../../utils/constantes'
import { mensajeError } from '../../utils/errores'
import { formatearFechaHora, textoVotos } from '../../utils/formato'
import { iconoReporte } from '../../utils/pines'

// "3 días", "5 horas": cuánto tardó el municipio en terminarlo
function duracion(desde, hasta) {
  const horas = Math.max(0, (new Date(hasta) - new Date(desde)) / 3600000)
  if (horas < 1) return 'menos de una hora'
  if (horas < 24) return `${Math.round(horas)} ${Math.round(horas) === 1 ? 'hora' : 'horas'}`
  const dias = Math.round(horas / 24)
  return `${dias} ${dias === 1 ? 'día' : 'días'}`
}

export default function MiReporteDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { info } = useTipos()
  const [reporte, setReporte] = useState(null)
  const [historial, setHistorial] = useState([])

  useEffect(() => {
    Promise.all([reportesApi.detalle(id), reportesApi.historial(id)])
      .then(([r, h]) => {
        // Esta vista es solo para los reportes propios
        if (!r.esMio) {
          navigate('/mis-reportes', { replace: true })
          return
        }
        setReporte(r)
        setHistorial(h)
      })
      .catch((e) => {
        toast.error(mensajeError(e, 'No se pudo cargar el reporte'))
        navigate('/mis-reportes', { replace: true })
      })
  }, [id, navigate])

  if (!reporte) return <Cargando className="flex-1" />

  const cierre = historial.find((h) => h.estadoNuevo === 'RESUELTO')
  const fechaFin = cierre?.fecha || (reporte.estado === 'RESUELTO' ? reporte.fechaActualizacion : null)

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <button onClick={() => navigate('/mis-reportes')} className="btn-fantasma -ml-3 px-3 py-1.5">
          <ArrowLeft size={16} /> Mis reportes
        </button>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <TipoBadge tipo={reporte.tipo} />
          <EstadoBadge estado={reporte.estado} />
          <span className="numero text-xs text-madera">Reporte #{reporte.id}</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold">{reporte.direccion}</h1>
        {reporte.municipioNombre && (
          <p className="mt-1 text-sm text-madera">Lo atiende el municipio de {reporte.municipioNombre}</p>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <section className="panel overflow-hidden lg:col-span-3">
            <div className="h-72">
              <MapContainer center={[reporte.latitud, reporte.longitud]} zoom={17} className="h-full w-full" scrollWheelZoom={false}>
                <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
                <Marker position={[reporte.latitud, reporte.longitud]} icon={iconoReporte(info(reporte.tipo), reporte.estado)} />
              </MapContainer>
            </div>
            <div className="p-5">
              <p className="leading-relaxed">{reporte.descripcion}</p>
              <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-madera">Lo reportaste</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5"><CalendarPlus size={14} /> {formatearFechaHora(reporte.fechaCreacion)}</dd>
                </div>
                <div>
                  <dt className="text-madera">Terminado</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5">
                    <CalendarCheck size={14} />
                    {fechaFin ? (
                      <span>
                        {formatearFechaHora(fechaFin)}
                        <span className="block text-xs text-madera">Se atendió en {duracion(reporte.fechaCreacion, fechaFin)}</span>
                      </span>
                    ) : (
                      <span className="text-madera">Todavía no</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-madera">Apoyo de vecinos</dt>
                  <dd className="numero mt-0.5 flex items-center gap-1.5 font-semibold"><ThumbsUp size={14} /> {textoVotos(reporte.totalVotos)}</dd>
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

          <section className="panel p-5 lg:col-span-2">
            <h2 className="font-bold">Respuestas del municipio</h2>
            <p className="mb-5 mt-1 text-sm text-madera">Cada cambio de estado con el mensaje que dejó el municipio.</p>
            <Historial items={historial} fechaCreacion={reporte.fechaCreacion} />
          </section>
        </div>
      </div>
    </div>
  )
}
