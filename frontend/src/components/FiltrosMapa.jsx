import { LISTA_ESTADOS, LISTA_TIPOS } from '../utils/constantes'

/**
 * Filtros del mapa: tipos (varios) y estados (varios).
 * tipos y estados son Sets con los valores activos.
 */
export default function FiltrosMapa({ tipos, estados, onToggleTipo, onToggleEstado, conteos = {} }) {
  return (
    <div className="space-y-4 text-sm">
      <fieldset>
        <legend className="mb-2 font-semibold">Tipo</legend>
        <div className="space-y-1">
          {LISTA_TIPOS.map((t) => (
            <label key={t.valor} className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1 hover:bg-fondo">
              <input
                type="checkbox"
                className="h-4 w-4 rounded accent-azul"
                checked={tipos.has(t.valor)}
                onChange={() => onToggleTipo(t.valor)}
              />
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
              <span className="flex-1">{t.nombre}</span>
              {conteos[t.valor] !== undefined && <span className="numero text-xs text-madera">{conteos[t.valor]}</span>}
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
