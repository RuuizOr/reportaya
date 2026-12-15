import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarCheck, CalendarPlus, CheckCircle2, LoaderCircle, MapPin, ThumbsDown, ThumbsUp } from 'lucide-react'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import toast from 'react-hot-toast'
import { reportesApi } from '../../api/servicios'
import { Cargando } from '../../components/Estados'
import { EstadoBadge, TipoBadge } from '../../components/Insignias'
import Historial from '../../components/Historial'
import GaleriaEvidencia from '../../components/GaleriaEvidencia'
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

// "¿Quedó bien?": sí cierra el reporte; no lo reabre y el municipio recibe el comentario
function Calificar({ reporte, onCalificado }) {
  const [respuesta, setRespuesta] = useState(null) // null | 'no'
  const [comentario, setComentario] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const enviar = async (quedoBien) => {
    if (!quedoBien && !comentario.trim()) {
      setError('Cuéntanos qué no quedó bien')
      return
    }
    setEnviando(true)
    try {
      await reportesApi.calificar(reporte.id, { quedoBien, comentario: comentario.trim() || null })
      toast.success(quedoBien ? 'Gracias por confirmar' : 'Reabrimos tu reporte y avisamos al municipio')
      onCalificado()
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo enviar tu respuesta'))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="panel border-azul/40 p-5 ring-1 ring-azul/20">
      <h2 className="font-bold">¿Quedó bien?</h2>
      <p className="mt-1 text-sm text-madera">
        El municipio marcó tu reporte como resuelto. Revisa las fotos del después y dinos si se arregló.
      </p>
      {respuesta !== 'no' ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-primario" onClick={() => enviar(true)} disabled={enviando}>
            {enviando ? <LoaderCircle size={16} className="animate-spin" /> : <ThumbsUp size={16} />}
            Sí, quedó bien
          </button>
          <button className="btn-secundario" onClick={() => setRespuesta('no')} disabled={enviando}>
            <ThumbsDown size={16} /> No quedó bien
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <label htmlFor="que-fallo" className="etiqueta">¿Qué sigue mal?</label>
          <textarea
            id="que-fallo"
            rows={3}
            maxLength={400}
            className={`campo resize-none ${error ? 'border-rojo' : ''}`}
            placeholder="Ej. Taparon el bache pero ya se volvió a hundir."
            value={comentario}
            onChange={(e) => {
              setComentario(e.target.value)
              setError('')
            }}
          />
          {error && <p className="text-xs text-rojo">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button className="btn-fantasma" onClick={() => setRespuesta(null)}>Regresar</button>
            <button className="btn-oscuro" onClick={() => enviar(false)} disabled={enviando}>
              {enviando && <LoaderCircle size={16} className="animate-spin" />}
              Reabrir el reporte
            </button>
          </div>
          <p className="text-xs text-madera">El reporte vuelve a Pendiente y el municipio recibe tu comentario.</p>
        </div>
      )}
    </section>
  )
}

export default function MiReporteDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { info } = useTipos()
  const [reporte, setReporte] = useState(null)
  const [historial, setHistorial] = useState([])

  const [version, setVersion] = useState(0)

  const cargar = useCallback(() => {
    Promise.all([reportesApi.detalle(id), reportesApi.historial(id)])
      .then(([r, h]) => {
        // Esta vista es solo para los reportes propios
        if (!r.esMio) {
          navigate('/mis-reportes', { replace: true })
          return
        }
        setReporte(r)
        setHistorial(h)
        setVersion((v) => v + 1)
      })
      .catch((e) => {
        toast.error(mensajeError(e, 'No se pudo cargar el reporte'))
        navigate('/mis-reportes', { replace: true })
      })
  }, [id, navigate])

  useEffect(() => {
    cargar()
  }, [cargar])

  if (!reporte) return <Cargando className="flex-1" />

  // Fecha de la última vez que el municipio lo resolvió (si se reabrió, cuenta la más reciente)
  const cierre = [...historial].reverse().find((h) => h.tipo === 'CAMBIO_ESTADO' && h.estadoNuevo === 'RESUELTO')
  const fechaFin = reporte.estado === 'RESUELTO' ? cierre?.fecha || reporte.fechaActualizacion : null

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
          <div className="space-y-6 lg:col-span-3">
            <section className="panel overflow-hidden">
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
            <section className="panel p-5">
              <h2 className="mb-4 font-bold">Fotos: antes y después</h2>
              <GaleriaEvidencia reporteId={reporte.id} version={version} />
            </section>
          </div>

          <div className="space-y-6 lg:col-span-2">
            {reporte.estado === 'RESUELTO' && !reporte.calificacion && <Calificar reporte={reporte} onCalificado={cargar} />}
            {reporte.calificacion === 'POSITIVA' && (
              <p className="flex items-center gap-2 rounded-lg bg-fondo px-4 py-3 text-sm">
                <CheckCircle2 size={16} className="shrink-0" /> Confirmaste que quedó bien. Gracias por avisar.
              </p>
            )}
            <section className="panel p-5">
              <h2 className="font-bold">Respuestas del municipio</h2>
              <p className="mb-5 mt-1 text-sm text-madera">Cada cambio de estado con el mensaje que dejó el municipio.</p>
              <Historial items={historial} fechaCreacion={reporte.fechaCreacion} />
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
