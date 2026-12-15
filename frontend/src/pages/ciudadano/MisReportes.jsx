import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { reportesApi } from '../../api/servicios'
import { Cargando, Vacio } from '../../components/Estados'
import { EstadoBadge, TipoBadge } from '../../components/Insignias'
import { LISTA_ESTADOS } from '../../utils/constantes'
import { formatearFecha } from '../../utils/formato'
import { mensajeError } from '../../utils/errores'

// fechaActualizacion solo cambia cuando el municipio cambia el estado
const respondido = (r) => r.fechaActualizacion && r.fechaActualizacion !== r.fechaCreacion

export default function MisReportes() {
  const navigate = useNavigate()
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
  const abrir = (r) => navigate(`/mis-reportes/${r.id}`)

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Mis reportes</h1>
            <p className="mt-1 text-sm text-madera">Historial de lo que has reportado. Abre uno para ver las respuestas del municipio.</p>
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
              texto="Cuando veas una falla en tu calle, márcala en el mapa y aquí podrás seguirla."
              accion={<Link to="/nuevo-reporte" className="btn-primario">Hacer mi primer reporte</Link>}
            />
          </div>
        )}

        {reportes?.length > 0 && (
          <>
            <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por estado">
              {[{ valor: '', nombre: 'Todos' }, ...LISTA_ESTADOS].map((e) => (
                <button
                  key={e.valor}
                  role="tab"
                  aria-selected={filtro === e.valor}
                  onClick={() => setFiltro(e.valor)}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium ${filtro === e.valor ? 'bg-tinta text-white' : 'bg-white text-madera hover:text-tinta'}`}
                >
                  {e.nombre} <span className="numero">{e.valor ? conteo(e.valor) : reportes.length}</span>
                </button>
              ))}
            </div>

            <div className="panel mt-4 overflow-hidden">
              {visibles.length === 0 ? (
                <Vacio titulo="Sin reportes en ese estado" texto="Prueba con otro filtro." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="border-b border-arena/60 bg-fondo/60 text-xs text-madera">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Tipo</th>
                        <th className="px-4 py-3 font-semibold">Falla</th>
                        <th className="px-4 py-3 font-semibold">Estado</th>
                        <th className="px-4 py-3 font-semibold">Reportado</th>
                        <th className="px-4 py-3 font-semibold">Última respuesta</th>
                        <th className="px-4 py-3 font-semibold">Terminado</th>
                        <th className="px-2 py-3"><span className="sr-only">Abrir</span></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-arena/40">
                      {visibles.map((r) => (
                        <tr key={r.id} className="cursor-pointer hover:bg-fondo" onClick={() => abrir(r)}>
                          <td className="px-4 py-3 align-top"><TipoBadge tipo={r.tipo} /></td>
                          <td className="max-w-xs px-4 py-3">
                            <Link to={`/mis-reportes/${r.id}`} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                              {r.direccion}
                            </Link>
                            <p className="mt-0.5 line-clamp-1 text-xs text-madera">
                              {r.municipioNombre && <span className="font-semibold">{r.municipioNombre} · </span>}
                              {r.descripcion}
                            </p>
                          </td>
                          <td className="px-4 py-3 align-top">
                            <EstadoBadge estado={r.estado} />
                            {r.estado === 'RESUELTO' && !r.calificacion && (
                              <span className="mt-1 block text-xs font-semibold text-azul">¿Quedó bien? Califícalo</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 align-top text-madera">{formatearFecha(r.fechaCreacion)}</td>
                          <td className="whitespace-nowrap px-4 py-3 align-top text-madera">
                            {respondido(r) ? formatearFecha(r.fechaActualizacion) : 'Sin respuesta'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 align-top">
                            {r.estado === 'RESUELTO' ? formatearFecha(r.fechaActualizacion) : <span className="text-madera">—</span>}
                          </td>
                          <td className="px-2 py-3 align-top text-madera"><ChevronRight size={16} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
