import { useTipos } from '../context/TiposContext'

// Leyenda de colores (tipo) y del aspecto del pin (estado)
export default function Leyenda({ mostrarResueltos = true, className = '' }) {
  // Todos los tipos: uno desactivado puede seguir teniendo pines en el mapa
  const { lista } = useTipos()
  return (
    <div className={`text-xs text-tinta ${className}`}>
      <p className="mb-2 font-semibold">Leyenda</p>
      <ul className="space-y-1.5">
        {lista.map((t) => (
          <li key={t.codigo} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-[4px_4px_4px_1px] -rotate-45" style={{ background: t.color }} />
            {t.nombre}
          </li>
        ))}
      </ul>
      <ul className="mt-3 space-y-1.5 border-t border-arena/60 pt-3 text-madera">
        <li className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-madera" /> Pendiente
        </li>
        <li className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-madera outline-2 outline-offset-1 outline-tinta" /> En proceso
        </li>
        {mostrarResueltos && (
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-madera opacity-40" /> Resuelto
          </li>
        )}
      </ul>
    </div>
  )
}
