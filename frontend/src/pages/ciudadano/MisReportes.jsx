import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, History, MapPin, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { reportesApi } from '../../api/servicios'
import { Cargando, Vacio } from '../../components/Estados'
import { EstadoBadge, TipoBadge } from '../../components/Insignias'
import Historial from '../../components/Historial'
import { LISTA_ESTADOS } from '../../utils/constantes'
import { formatearFecha, textoVotos, tiempoRelativo } from '../../utils/formato'
import { mensajeError } from '../../utils/errores'

function TarjetaReporte({ reporte }) {
  const [abierto, setAbierto] = useState(false)
  const [historial, setHistorial] = useState(null)
  const [cargando, setCargando] = useState(false)

  const alternar = async () => {
    const abrir = !abierto
    setAbierto(abrir)
    if (abrir && historial === null) {
      setCargando(true)
      try {
        setHistorial(await reportesApi.historial(reporte.id))
      } catch (e) {
        toast.error(mensajeError(e, 'No se pudo cargar el historial'))
        setAbierto(false)
      } finally {
        setCargando(false)
      }
    }
  }

  return (
    <li className="panel">
      <div className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <TipoBadge tipo={reporte.tipo} />
          <EstadoBadge estado={reporte.estado} />
          <span className="ml-auto text-xs text-madera" title={formatearFecha(reporte.fechaCreacion)}>
            {tiempoRelativo(reporte.fechaCreacion)}
          </span>
        </div>
        <p className="mt-3 leading-snug">{reporte.descripcion}</p>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-madera">
          <MapPin size={14} className="mt-0.5 shrink-0" /> {reporte.direccion}
        </p>
        <div className="mt-4 flex items-center justify-between">
          <span className="numero text-sm font-semibold">{textoVotos(reporte.totalVotos)}</span>
          <button onClick={alternar} className="btn-fantasma px-2 py-1.5" aria-expanded={abierto}>
            <History size={15} />
            Historial
            <ChevronDown size={15} className={`transition-transform ${abierto ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>
      {abierto && (
        <div className="border-t border-arena/60 px-5 py-4">
          {cargando ? <Cargando texto="Cargando historial…" className="py-4" /> : (
            <Historial items={historial || []} fechaCreacion={reporte.fechaCreacion} />
          )}
        </div>
      )}
    </li>
  )
}

export default function MisReportes() {
  const [reportes, setReportes] = useState(null)
  const [filtro, setFiltro] = useState('')

  useEffect(() => {
    reportesApi
      .mios()
      .then(setReportes)
      .catch((e) => {
        toast.error(mensajeError(e, 'No se pudieron cargar tus reportes'))
        setReportes([])
      })
  }, [])

  const conteo = (estado) => reportes?.filter((r) => r.estado === estado).length || 0
  const visibles = reportes?.filter((r) => !filtro || r.estado === filtro) || []

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Mis reportes</h1>
            <p className="mt-1 text-sm text-madera">Revisa en qué va cada falla que reportaste y lo que respondió el municipio.</p>
          </div>
          <Link to="/nuevo-reporte" className="btn-primario">
            <Plus size={16} /> Nuevo reporte
          </Link>
        </div>

        {reportes === null && <Cargando />}

        {reportes?.length === 0 && (
          <div className="panel mt-8">
            <Vacio
              titulo="Aún no has reportado nada"
              texto="Cuando veas un bache, una fuga o una luminaria fundida, márcala en el mapa."
              accion={<Link to="/nuevo-reporte" className="btn-primario">Hacer mi primer reporte</Link>}
            />
          </div>
        )}

        {reportes?.length > 0 && (
          <>
            <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por estado">
              <button
                role="tab"
                aria-selected={filtro === ''}
                onClick={() => setFiltro('')}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${filtro === '' ? 'bg-tinta text-white' : 'bg-white text-madera hover:text-tinta'}`}
              >
                Todos <span className="numero">{reportes.length}</span>
              </button>
              {LISTA_ESTADOS.map((e) => (
                <button
                  key={e.valor}
                  role="tab"
                  aria-selected={filtro === e.valor}
                  onClick={() => setFiltro(e.valor)}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium ${filtro === e.valor ? 'bg-tinta text-white' : 'bg-white text-madera hover:text-tinta'}`}
                >
                  {e.nombre} <span className="numero">{conteo(e.valor)}</span>
                </button>
              ))}
            </div>
            <ul className="mt-5 space-y-3">
              {visibles.map((r) => (
                <TarjetaReporte key={r.id} reporte={r} />
              ))}
            </ul>
            {visibles.length === 0 && <p className="mt-8 text-center text-sm text-madera">No tienes reportes con ese estado.</p>}
          </>
        )}
      </div>
    </div>
  )
}
