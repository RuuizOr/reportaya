import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { notificacionesApi } from '../api/servicios'
import { useAuth } from '../context/AuthContext'
import { tiempoRelativo } from '../utils/formato'

const CADA_MS = 45000

// A dónde lleva un aviso según quién lo lee
const rutaReporte = (rol, id) =>
  rol === 'CIUDADANO' ? `/mis-reportes/${id}` : rol === 'SUPERADMIN' ? `/admin/reportes/${id}` : `/panel/reportes/${id}`

/** Campana de avisos de la barra. Se actualiza sola cada 45 s y al volver a la pestaña. */
export default function Campana({ onNavegar }) {
  const { rol } = useAuth()
  const navigate = useNavigate()
  const [datos, setDatos] = useState({ noLeidas: 0, recientes: [] })
  const [abierta, setAbierta] = useState(false)
  const caja = useRef(null)

  const cargar = useCallback(() => {
    notificacionesApi.listar().then(setDatos).catch(() => {})
  }, [])

  useEffect(() => {
    cargar()
    const t = setInterval(cargar, CADA_MS)
    const alVolver = () => document.visibilityState === 'visible' && cargar()
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [cargar])

  // Cerrar al hacer clic fuera o con Escape
  useEffect(() => {
    if (!abierta) return
    const fuera = (e) => !caja.current?.contains(e.target) && setAbierta(false)
    const tecla = (e) => e.key === 'Escape' && setAbierta(false)
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierta])

  const abrir = async (n) => {
    setAbierta(false)
    if (!n.leida) {
      setDatos((d) => ({
        noLeidas: Math.max(0, d.noLeidas - 1),
        recientes: d.recientes.map((x) => (x.id === n.id ? { ...x, leida: true } : x)),
      }))
      notificacionesApi.marcarLeida(n.id).catch(() => {})
    }
    onNavegar?.()
    if (n.reporteId) navigate(rutaReporte(rol, n.reporteId))
  }

  const marcarTodas = async () => {
    setDatos((d) => ({ noLeidas: 0, recientes: d.recientes.map((x) => ({ ...x, leida: true })) }))
    notificacionesApi.marcarTodas().catch(() => {})
  }

  return (
    <div ref={caja} className="relative">
      <button
        onClick={() => {
          setAbierta((v) => !v)
          if (!abierta) cargar()
        }}
        className="relative rounded-lg p-2 text-white/75 hover:bg-white/10 hover:text-white"
        aria-label={datos.noLeidas ? `Avisos, ${datos.noLeidas} sin leer` : 'Avisos'}
        aria-expanded={abierta}
      >
        <Bell size={18} />
        {datos.noLeidas > 0 && (
          <span className="numero absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rojo px-1 text-[10px] font-bold text-white">
            {datos.noLeidas > 9 ? '9+' : datos.noLeidas}
          </span>
        )}
      </button>

      {abierta && (
        <div className="absolute right-0 top-11 z-[1200] w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-arena/70 bg-white text-tinta shadow-xl">
          <div className="flex items-center justify-between border-b border-arena/60 px-4 py-3">
            <p className="text-sm font-bold">Avisos</p>
            {datos.noLeidas > 0 && (
              <button onClick={marcarTodas} className="text-xs font-semibold text-azul hover:underline">
                Marcar todo como leído
              </button>
            )}
          </div>
          <ul className="max-h-96 divide-y divide-arena/40 overflow-y-auto">
            {datos.recientes.map((n) => (
              <li key={n.id}>
                <button onClick={() => abrir(n)} className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-fondo ${n.leida ? '' : 'bg-azul/5'}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.leida ? 'bg-transparent' : 'bg-azul'}`} />
                  <span className="min-w-0">
                    <span className={`block text-sm leading-snug ${n.leida ? 'text-madera' : ''}`}>{n.mensaje}</span>
                    <span className="mt-0.5 block text-xs text-madera">{tiempoRelativo(n.fecha)}</span>
                  </span>
                </button>
              </li>
            ))}
            {datos.recientes.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-madera">Aquí te avisaremos cuando haya novedades de tus reportes.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
