import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Paginacion({ pagina, totalPaginas, totalElementos, tamanio, onCambiar }) {
  if (totalElementos === 0) return null
  const desde = pagina * tamanio + 1
  const hasta = Math.min((pagina + 1) * tamanio, totalElementos)
  return (
    <div className="flex items-center justify-between gap-4 border-t border-arena/60 px-4 py-3 text-sm">
      <span className="numero text-madera">
        {desde}–{hasta} de {totalElementos}
      </span>
      <div className="flex items-center gap-1">
        <button
          className="btn-fantasma px-2 py-1.5"
          disabled={pagina === 0}
          onClick={() => onCambiar(pagina - 1)}
          aria-label="Página anterior"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="numero px-2 text-tinta">
          {pagina + 1} / {Math.max(totalPaginas, 1)}
        </span>
        <button
          className="btn-fantasma px-2 py-1.5"
          disabled={pagina + 1 >= totalPaginas}
          onClick={() => onCambiar(pagina + 1)}
          aria-label="Página siguiente"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
