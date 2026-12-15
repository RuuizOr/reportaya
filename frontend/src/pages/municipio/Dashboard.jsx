import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ThumbsUp } from 'lucide-react'
import toast from 'react-hot-toast'
import { municipioApi } from '../../api/servicios'
import { Cargando, Vacio } from '../../components/Estados'
import { TipoBadge } from '../../components/Insignias'
import { useTipos } from '../../context/TiposContext'
import usePanel from '../../hooks/usePanel'
import { mensajeError } from '../../utils/errores'
import { tiempoRelativo } from '../../utils/formato'

const SEGMENTOS = [
  { clave: 'pendientes', nombre: 'Pendientes', color: '#DAC4A5', filtro: 'PENDIENTE' },
  { clave: 'enProceso', nombre: 'En proceso', color: '#20438E', filtro: 'EN_PROCESO' },
  { clave: 'resueltos', nombre: 'Resueltos', color: '#161925', filtro: 'RESUELTO' },
]

export default function Dashboard() {
  const { lista } = useTipos()
  const { base } = usePanel()
  const [stats, setStats] = useState(null)
  const [prioritarios, setPrioritarios] = useState(null)

  useEffect(() => {
    municipioApi
      .estadisticas()
      .then(setStats)
      .catch((e) => toast.error(mensajeError(e, 'No se pudieron cargar las estadísticas')))
    municipioApi
      .reportes({ estado: 'PENDIENTE', orden: 'votos', size: 5 })
      .then((p) => setPrioritarios(p.contenido))
      .catch(() => setPrioritarios([]))
  }, [])

  if (!stats) return <Cargando className="flex-1" />

  const maxTipo = Math.max(1, ...Object.values(stats.porTipo))
  const atendidos = stats.total ? Math.round((stats.resueltos / stats.total) * 100) : 0

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-bold">Resumen de {stats.municipio?.nombre ?? 'reportes'}</h1>
        <p className="mt-1 text-sm text-madera">Fallas que los vecinos reportaron dentro de tu municipio.</p>

        {/* Total y avance por estado */}
        <section className="panel mt-6 p-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-sm text-madera">Reportes totales</p>
              <p className="numero text-5xl font-bold leading-none">{stats.total}</p>
            </div>
            <p className="text-sm text-madera">
              <span className="numero font-semibold text-tinta">{atendidos}%</span> ya están resueltos
            </p>
          </div>

          <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-fondo" aria-hidden="true">
            {SEGMENTOS.map((s) =>
              stats[s.clave] > 0 ? (
                <div key={s.clave} style={{ width: `${(stats[s.clave] / stats.total) * 100}%`, background: s.color }} />
              ) : null,
            )}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {SEGMENTOS.map((s) => (
              <Link
                key={s.clave}
                to={`${base}/reportes?estado=${s.filtro}`}
                className="rounded-lg border border-arena/60 px-4 py-3 transition-colors hover:border-madera"
              >
                <span className="flex items-center gap-2 text-sm text-madera">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                  {s.nombre}
                </span>
                <span className="numero mt-1 block text-2xl font-bold">{stats[s.clave]}</span>
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          {/* Totales por tipo */}
          <section className="panel p-6 lg:col-span-2">
            <h2 className="font-bold">Por tipo de falla</h2>
            <ul className="mt-5 space-y-5">
              {lista.filter((t) => t.activo || stats.porTipo[t.codigo]).map((t) => {
                const n = stats.porTipo[t.codigo] || 0
                return (
                  <li key={t.codigo}>
                    <Link to={`${base}/reportes?tipo=${t.codigo}`} className="group block">
                      <div className="flex items-center justify-between text-sm">
                        <span className="group-hover:underline">{t.nombre}</span>
                        <span className="numero font-semibold">{n}</span>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-fondo">
                        <div className="h-2 rounded-full" style={{ width: `${(n / maxTipo) * 100}%`, background: t.color }} />
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>

          {/* Pendientes con más votos */}
          <section className="panel lg:col-span-3">
            <div className="flex items-center justify-between px-6 pt-6">
              <h2 className="font-bold">Pendientes con más votos</h2>
              <Link to={`${base}/reportes?estado=PENDIENTE`} className="text-sm font-semibold text-azul hover:underline">
                Ver todos
              </Link>
            </div>
            {prioritarios === null && <Cargando />}
            {prioritarios?.length === 0 && <Vacio titulo="No hay reportes pendientes" texto="Todo lo reportado ya se está atendiendo." />}
            {prioritarios?.length > 0 && (
              <ul className="mt-3 divide-y divide-arena/50">
                {prioritarios.map((r) => (
                  <li key={r.id}>
                    <Link to={`${base}/reportes/${r.id}`} className="flex items-center gap-4 px-6 py-3.5 hover:bg-fondo">
                      <span className="numero flex w-12 shrink-0 items-center gap-1 text-sm font-bold">
                        <ThumbsUp size={14} className="text-madera" />
                        {r.totalVotos}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{r.direccion}</span>
                        <span className="block text-xs text-madera">{tiempoRelativo(r.fechaCreacion)}</span>
                      </span>
                      <TipoBadge tipo={r.tipo} className="shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
