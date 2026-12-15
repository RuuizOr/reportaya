import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, TileLayer } from 'react-leaflet'
import { ArrowDown, ArrowUp, LogIn, ShieldCheck } from 'lucide-react'
import { publicoApi } from '../api/servicios'
import Logo from '../components/Logo'
import { Cargando } from '../components/Estados'
import CapaMunicipios, { Enfocar } from '../components/CapaMunicipios'
import useLimites from '../hooks/useLimites'
import { useAuth, rutaInicio } from '../context/AuthContext'
import { CENTRO_MAPA, TILE_ATTRIBUTION, TILE_URL } from '../utils/constantes'
import { svgIcono } from '../utils/tipos'
import { formatearFechaHora, tiempoRelativo } from '../utils/formato'

const numero = new Intl.NumberFormat('es-MX')
const porcentaje = (parte, total) => (total ? Math.round((parte / total) * 100) : null)
const textoDias = (d) => (d == null ? '—' : d < 1 ? 'menos de 1 día' : `${numero.format(Math.round(d))} ${Math.round(d) === 1 ? 'día' : 'días'}`)

// Qué colorea el mapa
const METRICAS = [
  { clave: 'avance', nombre: 'Avance', descripcion: 'Porcentaje de reportes resueltos' },
  { clave: 'total', nombre: 'Reportes', descripcion: 'Cuántas fallas se han reportado' },
  { clave: 'pendientes', nombre: 'Pendientes', descripcion: 'Fallas que nadie ha empezado a atender' },
]
const SIN_DATOS = '#E9E4DB'
const ESCALA_AZUL = ['#DCE4F1', '#AFC3E4', '#6F99D7', '#3B66AE', '#20438E']
const ESCALA_AVANCE = ['#E2C48F', '#C9CFDB', '#8FAAD6', '#4F78BD', '#20438E']
const ESCALA_CALIDA = ['#F6E3C2', '#EFC27E', '#E0913F', '#C9612E', '#A33A26']

function colorDe(metrica, m, max) {
  if (!m || m.total === 0) return SIN_DATOS
  if (metrica === 'avance') {
    // De arena (nada resuelto) a azul (todo resuelto), distinto del gris de "sin reportes"
    const p = m.resueltos / m.total
    return ESCALA_AVANCE[Math.min(4, Math.floor(p * 5))]
  }
  const valor = metrica === 'total' ? m.total : m.pendientes
  if (valor === 0) return metrica === 'pendientes' ? '#F3EFE8' : SIN_DATOS
  const escala = metrica === 'total' ? ESCALA_AZUL : ESCALA_CALIDA
  return escala[Math.min(4, Math.floor((valor / Math.max(max, 1)) * 4.999))]
}

const COLUMNAS = [
  { clave: 'nombre', nombre: 'Municipio', alinear: 'left' },
  { clave: 'total', nombre: 'Reportes' },
  { clave: 'pendientes', nombre: 'Pendientes' },
  { clave: 'enProceso', nombre: 'En proceso' },
  { clave: 'resueltos', nombre: 'Resueltos' },
  { clave: 'avance', nombre: 'Avance' },
  { clave: 'diasPromedioResolucion', nombre: 'Tiempo promedio' },
]

function BarraEstados({ pendientes, enProceso, resueltos, className = '' }) {
  const total = pendientes + enProceso + resueltos
  if (!total) return <div className={`h-2.5 rounded-full bg-fondo ${className}`} />
  const tramo = (n, color) => n > 0 && <div style={{ width: `${(n / total) * 100}%`, background: color }} />
  return (
    <div className={`flex h-2.5 overflow-hidden rounded-full bg-fondo ${className}`} aria-hidden="true">
      {tramo(resueltos, '#20438E')}
      {tramo(enProceso, '#6F99D7')}
      {tramo(pendientes, '#DAC4A5')}
    </div>
  )
}

export default function Transparencia() {
  const { autenticado, rol } = useAuth()
  const { limites } = useLimites()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(false)
  const [metrica, setMetrica] = useState('avance')
  const [elegido, setElegido] = useState(null)
  const [orden, setOrden] = useState({ clave: 'total', desc: true })
  const [verTodos, setVerTodos] = useState(false)

  useEffect(() => {
    document.title = 'Cómo va Morelos · ReportaYa'
    publicoApi.transparencia().then(setDatos).catch(() => setError(true))
    return () => {
      document.title = 'ReportaYa'
    }
  }, [])

  const porId = useMemo(() => Object.fromEntries((datos?.municipios || []).map((m) => [m.id, m])), [datos])
  const maximo = useMemo(() => {
    const lista = datos?.municipios || []
    return Math.max(0, ...lista.map((m) => (metrica === 'pendientes' ? m.pendientes : m.total)))
  }, [datos, metrica])
  const objetivo = useMemo(() => (limites ? { bounds: limites.estado } : null), [limites])

  const filas = useMemo(() => {
    const lista = (datos?.municipios || []).map((m) => ({ ...m, avance: porcentaje(m.resueltos, m.total) }))
    const { clave, desc } = orden
    return lista.sort((a, b) => {
      const va = a[clave] ?? -1
      const vb = b[clave] ?? -1
      const r = typeof va === 'string' ? va.localeCompare(vb, 'es') : va - vb
      return (desc ? -r : r) || a.nombre.localeCompare(b.nombre, 'es')
    })
  }, [datos, orden])

  if (error) {
    return (
      <div className="grid min-h-full place-items-center p-8 text-center">
        <p className="text-madera">No se pudieron cargar los datos. Intenta de nuevo en unos minutos.</p>
      </div>
    )
  }
  if (!datos) return <Cargando className="min-h-full" />

  const { estado } = datos
  const avance = porcentaje(estado.resueltos, estado.total)
  const conReportes = datos.municipios.filter((m) => m.total > 0).length
  const sel = elegido ? porId[elegido] : null
  const maxTipo = Math.max(1, ...datos.tipos.map((t) => t.total))

  const ordenarPor = (clave) =>
    setOrden((o) => ({ clave, desc: o.clave === clave ? !o.desc : clave !== 'nombre' }))

  return (
    <div className="min-h-full bg-fondo">
      <header className="bg-tinta">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <Link to="/transparencia" aria-label="ReportaYa, transparencia">
            <Logo claro />
          </Link>
          <Link to={autenticado ? rutaInicio(rol) : '/login'} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white">
            <LogIn size={16} /> {autenticado ? 'Ir a mi cuenta' : 'Iniciar sesión'}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16">
        {/* Resumen en una frase */}
        <section className="pb-8 pt-10">
          <p className="text-sm font-semibold text-azul">Datos públicos del estado de Morelos</p>
          <h1 className="mt-2 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">
            Los vecinos han reportado <span className="numero">{numero.format(estado.total)}</span> fallas en la vía pública.{' '}
            {estado.total > 0 && (
              <span className="text-madera">
                <span className="numero text-tinta">{avance}%</span> ya están resueltas.
              </span>
            )}
          </h1>
          <div className="mt-6 max-w-3xl">
            <BarraEstados {...estado} className="h-3" />
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-azul" /><dt className="text-madera">Resueltos</dt><dd className="numero font-semibold">{numero.format(estado.resueltos)}</dd></div>
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-azul-claro" /><dt className="text-madera">En proceso</dt><dd className="numero font-semibold">{numero.format(estado.enProceso)}</dd></div>
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-arena" /><dt className="text-madera">Pendientes</dt><dd className="numero font-semibold">{numero.format(estado.pendientes)}</dd></div>
            </dl>
          </div>
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-madera">
            Una falla tarda en promedio <strong className="text-tinta">{textoDias(estado.diasPromedioResolucion)}</strong> en resolverse.
            Hay reportes en <strong className="text-tinta">{conReportes} de 36</strong> municipios
            {estado.confirmadosPorVecinos > 0 && (
              <>
                , y en <strong className="text-tinta">{numero.format(estado.confirmadosPorVecinos)}</strong>{' '}
                {estado.confirmadosPorVecinos === 1 ? 'arreglo' : 'arreglos'} el propio vecino confirmó que quedó bien
              </>
            )}
            .
          </p>
        </section>

        {/* Mapa y detalle del municipio */}
        <section className="grid gap-6 lg:grid-cols-5">
          <div className="panel overflow-hidden lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-arena/60 px-5 py-3">
              <h2 className="font-bold">Por municipio</h2>
              <div className="inline-flex rounded-lg border border-arena bg-white p-1" role="tablist" aria-label="Qué muestra el mapa">
                {METRICAS.map((m) => (
                  <button
                    key={m.clave}
                    role="tab"
                    aria-selected={metrica === m.clave}
                    title={m.descripcion}
                    onClick={() => setMetrica(m.clave)}
                    className={`rounded-md px-3 py-1 text-sm font-medium ${metrica === m.clave ? 'bg-tinta text-white' : 'text-madera hover:text-tinta'}`}
                  >
                    {m.nombre}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-80 sm:h-[440px]">
              <MapContainer center={CENTRO_MAPA} zoom={9} zoomSnap={0.25} className="h-full w-full" scrollWheelZoom={false} zoomControl={false}>
                <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} opacity={0.45} />
                {limites && (
                  <CapaMunicipios
                    geojson={limites.geojson}
                    seleccionado={elegido}
                    colorear={(p) => colorDe(metrica, porId[p.id], maximo)}
                    etiqueta={(p) => {
                      const m = porId[p.id]
                      if (!m?.total) return `${p.nombre} · sin reportes`
                      return `${p.nombre} · ${m.total} reportes, ${porcentaje(m.resueltos, m.total)}% resueltos`
                    }}
                    onSeleccionar={(m) => setElegido((actual) => (actual === m.id ? null : m.id))}
                  />
                )}
                <Enfocar objetivo={objetivo} maxZoom={11} />
              </MapContainer>
            </div>
            <p className="px-5 py-3 text-xs text-madera">
              {METRICAS.find((m) => m.clave === metrica).descripcion}. Más intenso = {metrica === 'avance' ? 'más avance' : 'más reportes'}. Gris: sin reportes. Toca un municipio para ver su detalle.
            </p>
          </div>

          <aside className="panel p-5 lg:col-span-2" aria-live="polite">
            {sel ? (
              <>
                <p className="text-sm text-madera">Municipio</p>
                <h3 className="text-2xl font-bold">{sel.nombre}</h3>
                {sel.total === 0 ? (
                  <p className="mt-4 text-sm text-madera">Todavía no hay reportes en este municipio.</p>
                ) : (
                  <>
                    <p className="mt-4 text-sm">
                      <span className="numero text-4xl font-bold">{porcentaje(sel.resueltos, sel.total)}%</span>
                      <span className="text-madera"> de sus {sel.total} reportes ya se resolvieron</span>
                    </p>
                    <BarraEstados {...sel} className="mt-4" />
                    <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
                      <div><dt className="text-madera">Pendientes</dt><dd className="numero text-lg font-semibold">{sel.pendientes}</dd></div>
                      <div><dt className="text-madera">En proceso</dt><dd className="numero text-lg font-semibold">{sel.enProceso}</dd></div>
                      <div><dt className="text-madera">Resueltos</dt><dd className="numero text-lg font-semibold">{sel.resueltos}</dd></div>
                    </dl>
                    <p className="mt-4 border-t border-arena/60 pt-4 text-sm text-madera">
                      Tiempo promedio para resolver: <strong className="text-tinta">{textoDias(sel.diasPromedioResolucion)}</strong>
                    </p>
                  </>
                )}
                <button onClick={() => setElegido(null)} className="mt-5 text-sm font-semibold text-azul hover:underline">Ver todo el estado</button>
              </>
            ) : (
              <>
                <h3 className="font-bold">Qué se reporta</h3>
                <ul className="mt-4 space-y-4">
                  {datos.tipos.map((t) => (
                    <li key={t.codigo}>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="grid h-6 w-6 place-items-center rounded-md" style={{ background: t.color }} dangerouslySetInnerHTML={{ __html: svgIcono(t.icono, '#fff', 13) }} />
                        <span className="font-medium">{t.nombre}</span>
                        <span className="numero ml-auto text-madera">{t.resueltos} de {t.total} resueltos</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-fondo">
                        <div className="relative h-full rounded-full" style={{ width: `${(t.total / maxTipo) * 100}%`, background: `${t.color}40` }}>
                          <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${t.total ? (t.resueltos / t.total) * 100 : 0}%`, background: t.color }} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-madera">La parte sólida de cada barra son los reportes resueltos.</p>
              </>
            )}
          </aside>
        </section>

        {/* Tabla de los 36 */}
        <section className="panel mt-6 overflow-hidden">
          <div className="border-b border-arena/60 px-5 py-4">
            <h2 className="font-bold">Los 36 municipios</h2>
            <p className="mt-0.5 text-sm text-madera">Ordena por cualquier columna. El tiempo promedio solo cuenta reportes ya resueltos.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-arena/60 bg-fondo/60 text-xs text-madera">
                <tr>
                  {COLUMNAS.map((c) => {
                    const activa = orden.clave === c.clave
                    return (
                      <th key={c.clave} className={`px-4 py-3 font-semibold ${c.alinear === 'left' ? 'text-left' : 'text-right'}`} aria-sort={activa ? (orden.desc ? 'descending' : 'ascending') : 'none'}>
                        <button onClick={() => ordenarPor(c.clave)} className={`inline-flex items-center gap-1 hover:text-tinta ${activa ? 'text-tinta' : ''}`}>
                          {c.nombre}
                          {activa && (orden.desc ? <ArrowDown size={12} /> : <ArrowUp size={12} />)}
                        </button>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-arena/40">
                {filas.filter((m) => verTodos || m.total > 0 || m.id === elegido).map((m) => (
                  <tr key={m.id} onClick={() => setElegido(m.id)} className={`cursor-pointer hover:bg-fondo ${elegido === m.id ? 'bg-azul/5' : ''} ${m.total ? '' : 'text-madera'}`}>
                    <td className="px-4 py-2.5 font-medium">{m.nombre}</td>
                    <td className="numero px-4 py-2.5 text-right font-semibold">{m.total}</td>
                    <td className="numero px-4 py-2.5 text-right">{m.pendientes}</td>
                    <td className="numero px-4 py-2.5 text-right">{m.enProceso}</td>
                    <td className="numero px-4 py-2.5 text-right">{m.resueltos}</td>
                    <td className="numero px-4 py-2.5 text-right">{m.avance == null ? '—' : `${m.avance}%`}</td>
                    <td className="px-4 py-2.5 text-right">{textoDias(m.diasPromedioResolucion)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filas.some((m) => m.total === 0) && (
            <button onClick={() => setVerTodos((v) => !v)} className="w-full border-t border-arena/60 px-5 py-3 text-sm font-semibold text-azul hover:bg-fondo">
              {verTodos
                ? 'Ocultar los municipios sin reportes'
                : `Mostrar los ${filas.filter((m) => m.total === 0).length} municipios sin reportes`}
            </button>
          )}
        </section>

        {/* Últimos arreglos */}
        {datos.resueltosRecientes.length > 0 && (
          <section className="mt-6">
            <h2 className="font-bold">Últimos arreglos</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {datos.resueltosRecientes.map((r, i) => (
                <li key={i} className="panel p-4">
                  <p className="font-semibold">{r.tipo}</p>
                  <p className="text-sm text-madera">{r.municipio}</p>
                  <p className="mt-3 text-xs text-madera">
                    Resuelto {tiempoRelativo(r.resuelto)}. Tardó {textoDias(r.dias)}.
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-10 flex flex-col gap-3 border-t border-arena/70 pt-6 text-xs text-madera sm:flex-row sm:items-start sm:justify-between">
          <p className="flex max-w-xl items-start gap-2">
            <ShieldCheck size={15} className="mt-px shrink-0" />
            Esta página solo muestra totales. No muestra quién hizo cada reporte, ni su dirección ni su ubicación exacta.
            Límites municipales: Marco Geoestadístico de INEGI.
          </p>
          <p className="shrink-0">Actualizado el {formatearFechaHora(datos.generado)}</p>
        </footer>
      </main>
    </div>
  )
}
