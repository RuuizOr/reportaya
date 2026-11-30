import { CheckCircle2, Clock, Circle } from 'lucide-react'
import { ESTADOS, TIPOS } from '../utils/constantes'

export function TipoBadge({ tipo, className = '' }) {
  const t = TIPOS[tipo]
  if (!t) return null
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${className}`}
      style={{ background: t.fondo, color: t.color === '#D99A16' ? '#8A5E00' : t.color }}
    >
      <span className="h-2 w-2 rounded-full" style={{ background: t.color }} />
      {t.nombre}
    </span>
  )
}

const ICONO_ESTADO = { PENDIENTE: Circle, EN_PROCESO: Clock, RESUELTO: CheckCircle2 }

export function EstadoBadge({ estado, className = '' }) {
  const e = ESTADOS[estado]
  if (!e) return null
  const Icono = ICONO_ESTADO[estado]
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${e.clase} ${className}`}>
      <Icono size={12} strokeWidth={2.5} />
      {e.nombre}
    </span>
  )
}
