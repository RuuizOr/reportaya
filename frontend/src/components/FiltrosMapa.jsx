import { LISTA_ESTADOS } from '../utils/constantes'
import { useTipos } from '../context/TiposContext'

/**
 * Filtros del mapa: tipos (varios) y estados (varios).
 * tiposOcultos: Set con los tipos apagados (así un tipo nuevo aparece visible).
 * estados: Set con los estados activos.
 */
export default function FiltrosMapa({ tiposOcultos, estados, onToggleTipo, onToggleEstado, conteos = {} }) {
  const { lista } = useTipos()
  // Tipos activos y los desactivados que todavía tienen reportes
  const tipos = lista.filter((t) => t.activo || conteos[t.codigo])
  return (
    <div className="space-y-4 text-sm">
      <fieldset>
        <legend className="mb-2 font-semibold">Tipo</legend>
        <div className="space-y-1">
          {tipos.map((t) => (
            <label key={t.codigo} className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1 hover:bg-fondo">
              <input
                type="checkbox"
                className="h-4 w-4 rounded accent-azul"
                checked={!tiposOcultos.has(t.codigo)}
                onChange={() => onToggleTipo(t.codigo)}
              />
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
              <span className="flex-1">{t.nombre}</span>
              {conteos[t.codigo] !== undefined && <span className="numero text-xs text-madera">{conteos[t.codigo]}</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Estado</legend>
        <div className="space-y-1">
          {LISTA_ESTADOS.map((e) => (
            <label key={e.valor} className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1 hover:bg-fondo">
              <input
                type="checkbox"
                className="h-4 w-4 rounded accent-azul"
                checked={estados.has(e.valor)}
                onChange={() => onToggleEstado(e.valor)}
              />
              <span className="flex-1">{e.nombre}</span>
              {conteos[e.valor] !== undefined && <span className="numero text-xs text-madera">{conteos[e.valor]}</span>}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
