import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer } from 'react-leaflet'
import { Search, UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api/servicios'
import { Cargando } from '../../components/Estados'
import CapaMunicipios, { Enfocar } from '../../components/CapaMunicipios'
import useLimites from '../../hooks/useLimites'
import { CENTRO_MAPA, TILE_ATTRIBUTION, TILE_URL } from '../../utils/constantes'
import { mensajeError } from '../../utils/errores'

// Escala del mapa: más pendientes, más intenso
const ESCALA = ['#F1ECE4', '#DCE4F1', '#AFC3E4', '#6F99D7', '#3B66AE', '#20438E']
const colorPorPendientes = (n, max) => (n === 0 ? ESCALA[0] : ESCALA[Math.min(5, 1 + Math.floor((n / Math.max(max, 1)) * 4.99))])

export default function AdminMunicipios() {
  const navigate = useNavigate()
  const { limites } = useLimites()
  const [filas, setFilas] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [soloSinCuenta, setSoloSinCuenta] = useState(false)

  useEffect(() => {
    adminApi
      .municipios()
      .then(setFilas)
      .catch((e) => {
        toast.error(mensajeError(e, 'No se pudieron cargar los municipios'))
        setFilas([])
      })
  }, [])

  const porId = useMemo(() => Object.fromEntries((filas || []).map((f) => [f.id, f])), [filas])
  const maxPendientes = Math.max(0, ...(filas || []).map((f) => f.pendientes))
  const conCuenta = (filas || []).filter((f) => f.cuenta).length
  const totalPendientes = (filas || []).reduce((a, f) => a + f.pendientes, 0)
  const totalSolicitudes = (filas || []).reduce((a, f) => a + f.solicitudesReasignacion, 0)
  const objetivo = useMemo(() => (limites ? { bounds: limites.estado } : null), [limites])

  if (!filas) return <Cargando className="flex-1" />

  const texto = busqueda.trim().toLowerCase()
  const visibles = filas.filter(
    (f) => (!texto || f.nombre.toLowerCase().includes(texto)) && (!soloSinCuenta || !f.cuenta),
  )

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto w-full max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-2xl font-bold">Municipios de Morelos</h1>
          <Link to="/transparencia" className="text-sm font-semibold text-azul hover:underline">Ver la página pública</Link>
        </div>
        <p className="mt-1 text-sm text-madera">
          Cada reporte llega a la cuenta del municipio donde está la falla. Desde aquí ves los 36 y a quién le toca cada uno.
        </p>

        {totalSolicitudes > 0 && (
          <Link
            to="/admin/reportes?reasignacion=true"
            className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-ambar/15 px-5 py-3 text-sm hover:bg-ambar/25"
          >
            <span>
              <span className="numero font-bold">{totalSolicitudes}</span>{' '}
              {totalSolicitudes === 1 ? 'reporte pide' : 'reportes piden'} cambio de municipio. Revísalos y reasígnalos si corresponde.
            </span>
            <span className="font-semibold text-azul">Revisar</span>
          </Link>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          {/* Mapa: intensidad según reportes pendientes */}
          <section className="panel overflow-hidden lg:col-span-2">
            <div className="flex items-baseline justify-between gap-3 border-b border-arena/60 px-5 py-4">
              <h2 className="font-bold">Pendientes por municipio</h2>
              <span className="numero text-sm text-madera">{totalPendientes} en total</span>
            </div>
            <div className="h-80 lg:h-[460px]">
              <MapContainer center={CENTRO_MAPA} zoom={9} zoomSnap={0.25} className="h-full w-full" scrollWheelZoom={false} zoomControl={false}>
                <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} opacity={0.5} />
                {limites && (
                  <CapaMunicipios
                    geojson={limites.geojson}
                    colorear={(p) => colorPorPendientes(porId[p.id]?.pendientes ?? 0, maxPendientes)}
                    etiqueta={(p) => {
                      const f = porId[p.id]
                      return `${p.nombre} · ${f?.pendientes ?? 0} pendientes`
                    }}
                    onSeleccionar={(m) => navigate(`/admin/reportes?municipio=${m.id}`)}
                  />
                )}
                <Enfocar objetivo={objetivo} maxZoom={10} />
              </MapContainer>
            </div>
            <div className="flex items-center gap-2 px-5 py-3 text-xs text-madera">
              <span>Ninguno</span>
              {ESCALA.map((c) => <span key={c} className="h-3 w-6 rounded-sm border border-arena/60" style={{ background: c }} />)}
              <span>Más pendientes</span>
            </div>
          </section>

          {/* Tabla de los 36 */}
          <section className="panel overflow-hidden lg:col-span-3">
            <div className="flex flex-wrap items-center gap-3 border-b border-arena/60 px-5 py-4">
              <p className="text-sm">
                <span className="numero font-bold">{conCuenta}</span>
                <span className="text-madera"> de 36 municipios tienen cuenta</span>
              </p>
              <label className="ml-auto flex items-center gap-2 text-sm text-madera">
                <input type="checkbox" checked={soloSinCuenta} onChange={(e) => setSoloSinCuenta(e.target.checked)} className="accent-azul" />
                Solo sin cuenta
              </label>
              <div className="relative w-full sm:w-56">
                <label htmlFor="buscar-municipio" className="sr-only">Buscar municipio</label>
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-madera" />
                <input id="buscar-municipio" className="campo py-2 pl-9" placeholder="Buscar municipio" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              </div>
            </div>
            <div className="max-h-[520px] overflow-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="sticky top-0 border-b border-arena/60 bg-fondo text-xs text-madera">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Municipio</th>
                    <th className="px-4 py-3 font-semibold">Cuenta</th>
                    <th className="px-3 py-3 text-right font-semibold">Pendientes</th>
                    <th className="px-3 py-3 text-right font-semibold">En proceso</th>
                    <th className="px-3 py-3 text-right font-semibold">Resueltos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-arena/40">
                  {visibles.map((f) => (
                    <tr key={f.id} className="hover:bg-fondo">
                      <td className="px-4 py-2.5">
                        <Link to={`/admin/reportes?municipio=${f.id}`} className="font-medium hover:underline">{f.nombre}</Link>
                        {f.solicitudesReasignacion > 0 && (
                          <Link
                            to={`/admin/reportes?municipio=${f.id}&reasignacion=true`}
                            className="ml-2 rounded bg-ambar/20 px-1.5 py-0.5 text-[11px] font-semibold"
                            title="Reportes que este municipio dice que no le corresponden"
                          >
                            {f.solicitudesReasignacion} por reasignar
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {f.cuenta ? (
                          <span className={f.cuenta.activo ? '' : 'text-madera line-through'} title={f.cuenta.activo ? undefined : 'Cuenta desactivada'}>
                            {f.cuenta.correo}
                          </span>
                        ) : (
                          <Link to={`/admin/usuarios?nuevo=${f.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-azul hover:underline">
                            <UserPlus size={13} /> Crear cuenta
                          </Link>
                        )}
                      </td>
                      <td className={`numero px-3 py-2.5 text-right ${f.pendientes ? 'font-bold' : 'text-madera'}`}>{f.pendientes}</td>
                      <td className="numero px-3 py-2.5 text-right text-madera">{f.enProceso}</td>
                      <td className="numero px-3 py-2.5 text-right text-madera">{f.resueltos}</td>
                    </tr>
                  ))}
                  {visibles.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-madera">Ningún municipio coincide.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
