import { useEffect, useState } from 'react'
import { ImageOff } from 'lucide-react'
import { fotosApi } from '../api/servicios'
import Modal from './Modal'
import { formatearFechaHora } from '../utils/formato'

// Las imágenes piden token: se descargan como blob y se guardan por id durante la sesión
const cache = new Map()
function useImagen(id) {
  const [url, setUrl] = useState(() => cache.get(id) || null)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (cache.has(id)) return setUrl(cache.get(id))
    let vivo = true
    fotosApi
      .imagen(id)
      .then((blob) => {
        const u = URL.createObjectURL(blob)
        cache.set(id, u)
        if (vivo) setUrl(u)
      })
      .catch(() => vivo && setError(true))
    return () => {
      vivo = false
    }
  }, [id])
  return { url, error }
}

function Miniatura({ foto, onAbrir }) {
  const { url, error } = useImagen(foto.id)
  return (
    <button
      type="button"
      onClick={() => url && onAbrir(foto, url)}
      className="h-24 w-24 overflow-hidden rounded-lg border border-arena/70 bg-fondo sm:h-28 sm:w-28"
      aria-label={`Ver foto del ${formatearFechaHora(foto.fecha)}`}
    >
      {url && <img src={url} alt="" className="h-full w-full object-cover" />}
      {error && <ImageOff size={18} className="mx-auto text-madera" />}
      {!url && !error && <span className="block h-full w-full animate-pulse bg-arena/30" />}
    </button>
  )
}

const GRUPOS = [
  { etapa: 'ANTES', titulo: 'Antes', vacio: 'El vecino no subió fotos.' },
  { etapa: 'DESPUES', titulo: 'Después', vacio: 'El municipio sube fotos al terminar el trabajo.' },
  { etapa: 'DESPUES_ANTERIOR', titulo: 'Arreglo anterior (el vecino dijo que no quedó bien)', vacio: null },
]

/** Fotos del reporte en grupos Antes / Después. "version" fuerza recargar la lista. */
export default function GaleriaEvidencia({ reporteId, version = 0 }) {
  const [fotos, setFotos] = useState(null)
  const [abierta, setAbierta] = useState(null)

  useEffect(() => {
    fotosApi
      .listar(reporteId)
      .then(setFotos)
      .catch(() => setFotos([]))
  }, [reporteId, version])

  if (!fotos) return <div className="h-28 animate-pulse rounded-lg bg-fondo" />

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {GRUPOS.map(({ etapa, titulo, vacio }) => {
        const grupo = fotos.filter((f) => f.etapa === etapa)
        if (!grupo.length && !vacio) return null
        return (
          <div key={etapa} className={etapa === 'DESPUES_ANTERIOR' ? 'sm:col-span-2' : ''}>
            <p className="mb-2 text-sm font-semibold">{titulo}</p>
            {grupo.length ? (
              <div className="flex flex-wrap gap-2">
                {grupo.map((f) => (
                  <Miniatura key={f.id} foto={f} onAbrir={(foto, url) => setAbierta({ foto, url })} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-madera">{vacio}</p>
            )}
          </div>
        )
      })}
      <Modal
        abierto={!!abierta}
        titulo={abierta ? `${abierta.foto.subidaPor} · ${formatearFechaHora(abierta.foto.fecha)}` : ''}
        onCerrar={() => setAbierta(null)}
        ancho="max-w-3xl"
      >
        {abierta && <img src={abierta.url} alt="Foto de evidencia" className="mx-auto max-h-[70vh] rounded-lg" />}
      </Modal>
    </div>
  )
}
