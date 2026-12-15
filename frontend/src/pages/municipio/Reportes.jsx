import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { municipioApi } from '../../api/servicios'
import { Cargando, Vacio } from '../../components/Estados'
import { EstadoBadge, TipoBadge } from '../../components/Insignias'
import Paginacion from '../../components/Paginacion'
import { LISTA_ESTADOS } from '../../utils/constantes'
import { useTipos } from '../../context/TiposContext'
import usePanel from '../../hooks/usePanel'
import useLimites from '../../hooks/useLimites'
import { formatearFecha } from '../../utils/formato'
import { mensajeError } from '../../utils/errores'

const TAMANIO = 10
// "municipio" solo lo usa el SuperAdmin
const CLAVES = ['municipio', 'reasignacion', 'tipo', 'estado', 'desde', 'hasta', 'q', 'orden']

// Los filtros viven en la URL: al regresar del detalle se conservan
export default function Reportes() {
  const { lista } = useTipos()
  const { esAdmin, base, municipioPropio } = usePanel()
  const { limites } = useLimites()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState(params.get('q') || '')

  const filtros = Object.fromEntries(CLAVES.map((k) => [k, params.get(k) || '']))
  if (!filtros.orden) filtros.orden = 'votos'
  const pagina = Number(params.get('page') || 0)
  const consulta = params.toString()

  const actualizar = (cambios, reiniciarPagina = true) => {
    const nuevos = new URLSearchParams(params)
    Object.entries(cambios).forEach(([k, v]) => (v === '' || v === null ? nuevos.delete(k) : nuevos.set(k, v)))
    if (reiniciarPagina) nuevos.delete('page')
    setParams(nuevos, { replace: true })
  }

  // Búsqueda por dirección con un pequeño retraso
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get('q') || '') !== busqueda.trim()) actualizar({ q: busqueda.trim() })
    }, 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda])

  useEffect(() => {
    let vigente = true
    setCargando(true)
    municipioApi
      .reportes({ ...filtros, page: pagina, size: TAMANIO })
      .then((d) => vigente && setDatos(d))
      .catch((e) => vigente && toast.error(mensajeError(e, 'No se pudieron cargar los reportes')))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consulta])

  const hayFiltros = CLAVES.some((k) => k !== 'orden' && params.get(k))

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-bold">
          {esAdmin
            ? filtros.municipio
              ? `Reportes de ${limites?.municipios.find((m) => String(m.id) === filtros.municipio)?.nombre ?? '…'}`
              : 'Reportes de todo Morelos'
            : `Reportes de ${municipioPropio?.nombre ?? 'tu municipio'}`}
        </h1>
        <p className="mt-1 text-sm text-madera">
          {esAdmin
            ? 'Todos los municipios. Filtra por uno para ver solo sus reportes.'
            : 'Solo aparecen los reportes ubicados en tu municipio. Primero los que tienen más votos.'}
        </p>

        {/* Filtros */}
        <div className="panel mt-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-12">
          {esAdmin && (
            <select
              aria-label="Municipio"
              className="campo sm:col-span-2 lg:col-span-12"
              value={filtros.municipio}
              onChange={(e) => actualizar({ municipio: e.target.value })}
            >
              <option value="">Los 36 municipios</option>
              {limites?.municipios.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
            </select>
          )}
          <div className="relative sm:col-span-2 lg:col-span-4">
            <label htmlFor="q" className="sr-only">Buscar por dirección</label>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-madera" />
            <input
              id="q"
              className="campo pl-9"
              placeholder="Buscar por dirección o colonia"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <select aria-label="Tipo" className="campo lg:col-span-2" value={filtros.tipo} onChange={(e) => actualizar({ tipo: e.target.value })}>
            <option value="">Todos los tipos</option>
            {lista.map((t) => <option key={t.codigo} value={t.codigo}>{t.nombre}{t.activo ? '' : ' (inactivo)'}</option>)}
          </select>
          <select aria-label="Estado" className="campo lg:col-span-2" value={filtros.estado} onChange={(e) => actualizar({ estado: e.target.value })}>
            <option value="">Todos los estados</option>
            {LISTA_ESTADOS.map((s) => <option key={s.valor} value={s.valor}>{s.nombre}</option>)}
          </select>
          <select aria-label="Orden" className="campo lg:col-span-2" value={filtros.orden} onChange={(e) => actualizar({ orden: e.target.value })}>
            <option value="votos">Más votados</option>
            <option value="fecha">Más recientes</option>
          </select>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-12">
            <label className="flex items-center gap-2 text-sm text-madera">
              Desde
              <input type="date" className="campo w-auto py-2" value={filtros.desde} max={filtros.hasta || undefined} onChange={(e) => actualizar({ desde: e.target.value })} />
            </label>
            <label className="flex items-center gap-2 text-sm text-madera">
              hasta
              <input type="date" className="campo w-auto py-2" value={filtros.hasta} min={filtros.desde || undefined} onChange={(e) => actualizar({ hasta: e.target.value })} />
            </label>
            {esAdmin && (
              <label className="flex items-center gap-2 text-sm text-madera">
                <input
                  type="checkbox"
                  className="accent-azul"
                  checked={filtros.reasignacion === 'true'}
                  onChange={(e) => actualizar({ reasignacion: e.target.checked ? 'true' : '' })}
                />
                Solo los que piden cambio de municipio
              </label>
            )}
            {hayFiltros && (
              <button
                className="btn-fantasma ml-auto py-2"
                onClick={() => {
                  setBusqueda('')
                  setParams({}, { replace: true })
                }}
              >
                <X size={15} /> Quitar filtros
              </button>
            )}
          </div>
        </div>

        {/* Tabla */}
        <div className="panel mt-4 overflow-hidden">
          {cargando && !datos && <Cargando />}
          {datos && datos.totalElementos === 0 && (
            <Vacio titulo="Sin resultados" texto="Ningún reporte coincide con esos filtros. Prueba quitando alguno." />
          )}
          {datos && datos.totalElementos > 0 && (
            <div className={`overflow-x-auto transition-opacity ${cargando ? 'opacity-50' : ''}`}>
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-arena/60 bg-fondo/60 text-xs text-madera">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Tipo</th>
                    <th className="px-4 py-3 font-semibold">Falla</th>
                    {esAdmin && <th className="px-4 py-3 font-semibold">Municipio</th>}
                    <th className="px-4 py-3 font-semibold">Estado</th>
                    <th className="px-4 py-3 text-right font-semibold">Votos</th>
                    <th className="px-4 py-3 font-semibold">Reportado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-arena/40">
                  {datos.contenido.map((r) => (
                    <tr
                      key={r.id}
                      className="cursor-pointer hover:bg-fondo"
                      onClick={() => navigate(`${base}/reportes/${r.id}`)}
                    >
                      <td className="px-4 py-3 align-top"><TipoBadge tipo={r.tipo} /></td>
                      <td className="max-w-md px-4 py-3">
                        <Link to={`${base}/reportes/${r.id}`} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                          {r.direccion}
                        </Link>
                        <p className="mt-0.5 line-clamp-1 text-xs text-madera">{r.descripcion}</p>
                        {r.reasignacionSolicitada && (
                          <span className="mt-1 inline-block rounded bg-ambar/20 px-1.5 py-0.5 text-[11px] font-semibold">Pide cambio de municipio</span>
                        )}
                        {r.vecesReabierto > 0 && r.estado !== 'RESUELTO' && (
                          <span className="ml-1 mt-1 inline-block rounded bg-rojo/10 px-1.5 py-0.5 text-[11px] font-semibold text-rojo-oscuro">Reabierto por el vecino</span>
                        )}
                      </td>
                      {esAdmin && <td className="whitespace-nowrap px-4 py-3 align-top">{r.municipioNombre || 'Fuera de Morelos'}</td>}
                      <td className="px-4 py-3 align-top"><EstadoBadge estado={r.estado} /></td>
                      <td className="numero px-4 py-3 text-right align-top font-semibold">{r.totalVotos}</td>
                      <td className="whitespace-nowrap px-4 py-3 align-top text-madera">{formatearFecha(r.fechaCreacion)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {datos && (
            <Paginacion
              pagina={datos.pagina}
              totalPaginas={datos.totalPaginas}
              totalElementos={datos.totalElementos}
              tamanio={datos.tamanio}
              onCambiar={(p) => actualizar({ page: p }, false)}
            />
          )}
        </div>
      </div>
    </div>
  )
}
