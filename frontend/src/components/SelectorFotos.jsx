import { useEffect, useRef, useState } from 'react'
import { Camera, LoaderCircle, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { comprimirFoto } from '../utils/imagenes'

/**
 * Elegir hasta "max" fotos antes de subirlas. Se comprimen al elegirlas.
 * fotos: [{ id, blob, url }] (estado del padre) · onCambiar(nuevasFotos)
 */
export default function SelectorFotos({ fotos, onCambiar, max = 3, etiqueta = 'Agregar foto', ayuda }) {
  const input = useRef(null)
  const [procesando, setProcesando] = useState(false)

  // Libera las vistas previas al salir
  const ultimas = useRef(fotos)
  ultimas.current = fotos
  useEffect(() => () => ultimas.current.forEach((f) => URL.revokeObjectURL(f.url)), [])

  const agregar = async (e) => {
    const archivos = [...e.target.files].slice(0, max - fotos.length)
    e.target.value = ''
    if (!archivos.length) return
    setProcesando(true)
    const nuevas = []
    for (const a of archivos) {
      try {
        const blob = await comprimirFoto(a)
        nuevas.push({ id: `${Date.now()}-${Math.random()}`, blob, url: URL.createObjectURL(blob) })
      } catch {
        toast.error(`No se pudo usar "${a.name}". Elige una foto JPG o PNG.`)
      }
    }
    setProcesando(false)
    onCambiar([...fotos, ...nuevas])
  }

  const quitar = (f) => {
    URL.revokeObjectURL(f.url)
    onCambiar(fotos.filter((x) => x.id !== f.id))
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {fotos.map((f, i) => (
          <div key={f.id} className="relative h-20 w-20 overflow-hidden rounded-lg border border-arena/70">
            <img src={f.url} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => quitar(f)}
              className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-tinta/80 text-white"
              aria-label={`Quitar foto ${i + 1}`}
            >
              <X size={13} />
            </button>
          </div>
        ))}
        {fotos.length < max && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={procesando}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-arena text-xs text-madera hover:border-madera hover:text-tinta"
          >
            {procesando ? <LoaderCircle size={18} className="animate-spin" /> : <Camera size={18} />}
            {procesando ? 'Procesando' : etiqueta}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={agregar} tabIndex={-1} aria-hidden="true" />
      <p className="mt-1.5 text-xs text-madera">{ayuda || `Hasta ${max} fotos.`} {fotos.length > 0 && `${fotos.length} de ${max}.`}</p>
    </div>
  )
}
