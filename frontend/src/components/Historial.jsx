import { ESTADOS } from '../utils/constantes'
import { formatearFechaHora } from '../utils/formato'

// Título de cada movimiento según su tipo
function titulo(h) {
  switch (h.tipo) {
    case 'REASIGNACION':
      return 'Cambio de municipio'
    case 'REAPERTURA':
      return 'Reabierto por el vecino'
    case 'CALIFICACION':
      return 'El vecino confirmó que quedó bien'
    default:
      return `${ESTADOS[h.estadoAnterior]?.nombre} → ${ESTADOS[h.estadoNuevo]?.nombre}`
  }
}

const PUNTO = {
  REASIGNACION: 'bg-ambar',
  REAPERTURA: 'bg-rojo',
  CALIFICACION: 'bg-tinta',
}

// Línea de tiempo: cambios de estado, reasignaciones y lo que respondió el vecino
export default function Historial({ items, fechaCreacion }) {
  return (
    <ol className="relative ml-1.5 border-l-2 border-arena/70">
      {fechaCreacion && (
        <li className="mb-5 ml-5">
          <span className="absolute -left-[7px] mt-1 h-3 w-3 rounded-full border-2 border-white bg-arena" />
          <p className="text-sm font-semibold">Reporte creado</p>
          <p className="text-xs text-madera">{formatearFechaHora(fechaCreacion)}</p>
        </li>
      )}
      {items.map((h) => (
        <li key={h.id} className="mb-5 ml-5 last:mb-0">
          <span
            className={`absolute -left-[7px] mt-1 h-3 w-3 rounded-full border-2 border-white ${
              PUNTO[h.tipo] || (h.estadoNuevo === 'RESUELTO' ? 'bg-tinta' : 'bg-azul')
            }`}
          />
          <p className="text-sm font-semibold">{titulo(h)}</p>
          <p className="text-xs text-madera">
            {formatearFechaHora(h.fecha)} · {h.usuarioNombre}
          </p>
          <p className="mt-1.5 rounded-lg bg-fondo px-3 py-2 text-sm">{h.comentario}</p>
        </li>
      ))}
      {items.length === 0 && (
        <li className="ml-5 text-sm text-madera">El municipio todavía no actualiza este reporte.</li>
      )}
    </ol>
  )
}
