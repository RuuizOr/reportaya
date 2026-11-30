import { useEffect } from 'react'
import { X } from 'lucide-react'

export default function Modal({ abierto, titulo, onCerrar, children, ancho = 'max-w-lg' }) {
  useEffect(() => {
    if (!abierto) return
    const alTeclear = (e) => e.key === 'Escape' && onCerrar?.()
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierto, onCerrar])

  if (!abierto) return null
  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-tinta/50 p-0 sm:items-center sm:p-4" onClick={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`max-h-[90vh] w-full ${ancho} overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-arena/60 px-5 py-4">
          <h2 className="text-base font-bold">{titulo}</h2>
          <button onClick={onCerrar} className="rounded-md p-1 text-madera hover:bg-fondo" aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  )
}
