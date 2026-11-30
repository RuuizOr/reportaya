import { Inbox, LoaderCircle } from 'lucide-react'

export function Cargando({ texto = 'Cargando…', className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-2 py-12 text-sm text-madera ${className}`} role="status">
      <LoaderCircle size={18} className="animate-spin" />
      {texto}
    </div>
  )
}

export function Vacio({ titulo, texto, accion }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <Inbox size={28} className="mb-3 text-arena" />
      <p className="font-semibold text-tinta">{titulo}</p>
      {texto && <p className="mt-1 max-w-sm text-sm text-madera">{texto}</p>}
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  )
}
