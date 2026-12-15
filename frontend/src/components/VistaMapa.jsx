import { useState } from 'react'
import { LoaderCircle, SlidersHorizontal, X } from 'lucide-react'
import MapaReportes from './MapaReportes'
import FiltrosMapa from './FiltrosMapa'
import Leyenda from './Leyenda'

/**
 * Pantalla de mapa completo con panel flotante de filtros y leyenda.
 * La usan el ciudadano (/mapa), el municipio (/panel/mapa) y el SuperAdmin (/admin/mapa).
 * capas: elementos extra dentro del mapa (límites de municipios, encuadre).
 */
export default function VistaMapa({ titulo, datos, onVotar, enlaceDetalle, accion, capas }) {
  const [panelAbierto, setPanelAbierto] = useState(false)
  const { visibles, reportes, cargando, tiposOcultos, estados, toggleTipo, toggleEstado, conteos, votando } = datos

  const panel = (
    <>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-base font-bold">{titulo}</h1>
          <p className="numero mt-0.5 text-xs text-madera">
            {cargando ? 'Cargando…' : `${visibles.length} de ${reportes.length} reportes visibles`}
          </p>
        </div>
        <button className="rounded-md p-1 text-madera md:hidden" onClick={() => setPanelAbierto(false)} aria-label="Cerrar filtros">
          <X size={18} />
        </button>
      </div>
      {accion && <div className="mb-4">{accion}</div>}
      <FiltrosMapa
        tiposOcultos={tiposOcultos}
        estados={estados}
        onToggleTipo={toggleTipo}
        onToggleEstado={toggleEstado}
        conteos={conteos}
      />
      <Leyenda className="mt-5 border-t border-arena/60 pt-4" />
    </>
  )

  return (
    <div className="relative min-h-0 flex-1">
      <MapaReportes reportes={visibles} onVotar={onVotar} votando={votando} enlaceDetalle={enlaceDetalle}>
        {capas}
      </MapaReportes>

      {/* Panel flotante en escritorio */}
      <aside className="panel absolute left-4 top-4 z-[1000] hidden max-h-[calc(100%-2rem)] w-64 overflow-y-auto p-4 shadow-lg md:block">
        {panel}
      </aside>

      {/* Botón y hoja inferior en móvil */}
      <button
        className="btn-oscuro absolute bottom-6 left-1/2 z-[1000] -translate-x-1/2 shadow-lg md:hidden"
        onClick={() => setPanelAbierto(true)}
      >
        <SlidersHorizontal size={16} /> Filtros y leyenda
      </button>
      {panelAbierto && (
        <div className="absolute inset-x-0 bottom-0 z-[1001] max-h-[75%] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl md:hidden">
          {panel}
        </div>
      )}

      {cargando && (
        <div className="absolute right-4 top-4 z-[1000] flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs text-madera shadow">
          <LoaderCircle size={14} className="animate-spin" /> Cargando reportes
        </div>
      )}
    </div>
  )
}
