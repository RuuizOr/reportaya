import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRightLeft, CheckCircle2, LoaderCircle, MapPin, RotateCcw, ThumbsUp, User } from 'lucide-react'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import toast from 'react-hot-toast'
import { adminApi, fotosApi, municipioApi, reportesApi } from '../../api/servicios'
import SelectorFotos from '../../components/SelectorFotos'
import GaleriaEvidencia from '../../components/GaleriaEvidencia'
import useLimites from '../../hooks/useLimites'
import { Cargando } from '../../components/Estados'
import { EstadoBadge, TipoBadge } from '../../components/Insignias'
import Historial from '../../components/Historial'
import { ESTADOS, TILE_ATTRIBUTION, TILE_URL } from '../../utils/constantes'
import { formatearFechaHora, textoVotos } from '../../utils/formato'
import { iconoReporte } from '../../utils/pines'
import { useTipos } from '../../context/TiposContext'
import usePanel from '../../hooks/usePanel'
import { mensajeError } from '../../utils/errores'

// fotosDespues: cuántas fotos del trabajo terminado ya tiene (para resolver se necesita al menos una)
function CambioEstado({ reporte, fotosDespues, onCambiado }) {
  // El flujo solo avanza: PENDIENTE → EN_PROCESO → RESUELTO
  const orden = Object.keys(ESTADOS)
  const opciones = Object.values(ESTADOS).filter((e) => orden.indexOf(e.valor) > orden.indexOf(reporte.estado))
  const [estadoNuevo, setEstadoNuevo] = useState(opciones[0]?.valor || '')
  const [comentario, setComentario] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [fotos, setFotos] = useState([])
  const pideFotos = estadoNuevo === 'RESUELTO'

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
    if (pideFotos && fotosDespues + fotos.length === 0) {
      setError('Agrega al menos una foto del trabajo terminado')
      return
    }
    setGuardando(true)
    try {
      if (pideFotos) {
        for (const f of fotos) await fotosApi.subirDespues(reporte.id, f.blob)
        setFotos([])
      }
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
      {pideFotos && (
        <div>
          <p className="etiqueta">Fotos del trabajo terminado</p>
          <SelectorFotos
            fotos={fotos}
            onCambiar={(f) => {
              setFotos(f)
              setError('')
            }}
            max={Math.max(0, 3 - fotosDespues)}
            ayuda={
              fotosDespues
                ? `Ya hay ${fotosDespues} foto(s) del arreglo; puedes agregar más.`
                : 'Obligatoria: al menos una foto que muestre que quedó arreglado.'
            }
          />
          <p className="mt-2 text-xs text-madera">El vecino verá el antes y el después y podrá decir si quedó bien. Si dice que no, el reporte se reabre.</p>
        </div>
      )}
      <button type="submit" className="btn-primario w-full" disabled={guardando}>
        {guardando && <LoaderCircle size={16} className="animate-spin" />}
        Guardar cambio
      </button>
    </form>
  )
}

// Municipio: avisar que el reporte no le corresponde. SuperAdmin: pasarlo a otro municipio.
function Reasignacion({ reporte, esAdmin, onCambiado }) {
  const { limites } = useLimites()
  const [abierta, setAbierta] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [destino, setDestino] = useState('')
  const [comentario, setComentario] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const ejecutar = async (accion, exito) => {
    setGuardando(true)
    try {
      await accion()
      toast.success(exito)
      setAbierta(false)
      setMotivo('')
      setComentario('')
      onCambiado()
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo completar la acción'))
    } finally {
      setGuardando(false)
    }
  }

  if (!esAdmin) {
    if (reporte.reasignacionSolicitada) {
      return (
        <p className="rounded-lg bg-ambar/15 px-3 py-2.5 text-sm">
          Pediste al administrador que revise este reporte: «{reporte.motivoReasignacion}». Mientras tanto sigue en tu municipio.
        </p>
      )
    }
    if (!abierta) {
      return (
        <button className="btn-secundario w-full" onClick={() => setAbierta(true)}>
          <ArrowRightLeft size={16} /> Este reporte no es de mi municipio
        </button>
      )
    }
    return (
      <form
        noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!motivo.trim()) return setError('Explica por qué no le corresponde a tu municipio')
          ejecutar(() => municipioApi.solicitarReasignacion(reporte.id, motivo.trim()), 'Se envió la solicitud al administrador')
        }}
      >
        <label htmlFor="motivo" className="etiqueta">¿Por qué no le corresponde?</label>
        <textarea
          id="motivo"
          rows={3}
          maxLength={300}
          className={`campo resize-none ${error ? 'border-rojo' : ''}`}
          placeholder="Ej. La calle está del lado de Jiutepec; el límite pasa por la avenida."
          value={motivo}
          onChange={(e) => {
            setMotivo(e.target.value)
            setError('')
          }}
        />
        {error && <p className="text-xs text-rojo">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-fantasma" onClick={() => setAbierta(false)}>Cancelar</button>
          <button type="submit" className="btn-oscuro" disabled={guardando}>
            {guardando && <LoaderCircle size={16} className="animate-spin" />}
            Enviar al administrador
          </button>
        </div>
      </form>
    )
  }

  return (
    <div className="space-y-3">
      {reporte.reasignacionSolicitada && (
        <div className="rounded-lg bg-ambar/15 px-3 py-2.5 text-sm">
          <p className="font-semibold">{reporte.municipioNombre} dice que no le corresponde</p>
          <p className="mt-0.5">«{reporte.motivoReasignacion}»</p>
          <button
            className="mt-2 text-xs font-semibold text-azul hover:underline"
            disabled={guardando}
            onClick={() => ejecutar(() => adminApi.descartarReasignacion(reporte.id), 'El reporte se queda en ' + reporte.municipioNombre)}
          >
            Sí le corresponde, dejarlo en {reporte.municipioNombre}
          </button>
        </div>
      )}
      <form
        noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!destino) return setError('Elige el municipio')
          const nombre = limites?.municipios.find((m) => String(m.id) === destino)?.nombre
          ejecutar(() => adminApi.reasignar(reporte.id, Number(destino), comentario.trim()), `El reporte ahora es de ${nombre}`)
        }}
      >
        <label htmlFor="destino" className="etiqueta">Pasar a otro municipio</label>
        <select
          id="destino"
          className={`campo ${error ? 'border-rojo' : ''}`}
          value={destino}
          onChange={(e) => {
            setDestino(e.target.value)
            setError('')
          }}
        >
          <option value="">Elige el municipio</option>
          {limites?.municipios
            .filter((m) => m.id !== reporte.municipioId)
            .map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
        </select>
        <input
          className="campo"
          maxLength={300}
          placeholder="Comentario (opcional)"
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          aria-label="Comentario de la reasignación"
        />
        {error && <p className="text-xs text-rojo">{error}</p>}
        <button type="submit" className="btn-oscuro w-full" disabled={guardando}>
          {guardando ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowRightLeft size={16} />}
          Reasignar
        </button>
        <p className="text-xs text-madera">Queda en el historial y se avisa al vecino y al municipio que lo recibe.</p>
      </form>
    </div>
  )
}

export default function ReporteDetalle() {
  const { info } = useTipos()
  const { base, esAdmin } = usePanel()
  const { id } = useParams()
  const navigate = useNavigate()
  const [reporte, setReporte] = useState(null)
  const [historial, setHistorial] = useState([])
  const [fotosDespues, setFotosDespues] = useState(0)
  const [version, setVersion] = useState(0)

  const cargar = useCallback(async () => {
    try {
      const [r, h, f] = await Promise.all([reportesApi.detalle(id), reportesApi.historial(id), fotosApi.listar(id)])
      setReporte(r)
      setHistorial(h)
      setFotosDespues(f.filter((x) => x.etapa === 'DESPUES').length)
      setVersion((v) => v + 1)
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
          {reporte.vecesReabierto > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-rojo/10 px-2 py-0.5 text-xs font-semibold text-rojo-oscuro">
              <RotateCcw size={12} /> Reabierto {reporte.vecesReabierto === 1 ? '1 vez' : `${reporte.vecesReabierto} veces`}
            </span>
          )}
          {reporte.calificacion === 'POSITIVA' && (
            <span className="inline-flex items-center gap-1 rounded-md bg-tinta/10 px-2 py-0.5 text-xs font-semibold">
              <CheckCircle2 size={12} /> El vecino confirmó que quedó bien
            </span>
          )}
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
            <section className="panel p-5">
              <h2 className="mb-4 font-bold">Fotos</h2>
              <GaleriaEvidencia reporteId={reporte.id} version={version} />
            </section>
          </div>

          <div className="space-y-6 lg:col-span-2">
            <section className="panel p-5">
              <h2 className="mb-4 font-bold">Cambiar estado</h2>
              <CambioEstado key={`${reporte.estado}-${version}`} reporte={reporte} fotosDespues={fotosDespues} onCambiado={cargar} />
            </section>
            {reporte.estado !== 'RESUELTO' && (
              <section className="panel p-5">
                <h2 className="mb-4 font-bold">Municipio</h2>
                <Reasignacion reporte={reporte} esAdmin={esAdmin} onCambiado={cargar} />
              </section>
            )}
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
