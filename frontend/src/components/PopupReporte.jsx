import { Link } from 'react-router-dom'
import { LoaderCircle, MapPin, ThumbsUp } from 'lucide-react'
import { EstadoBadge, TipoBadge } from './Insignias'
import { formatearFecha, textoVotos } from '../utils/formato'

function BotonVoto({ reporte, onVotar, votando }) {
  if (reporte.esMio) {
    return <p className="text-xs text-madera">Es tu reporte: no puedes votar por él.</p>
  }
  if (reporte.estado === 'RESUELTO') {
    return <p className="text-xs text-madera">Este reporte ya fue resuelto.</p>
  }
  return (
    <button
      className={`${reporte.votadoPorMi ? 'btn-secundario' : 'btn-primario'} w-full py-2`}
      onClick={() => onVotar(reporte)}
      disabled={votando}
    >
      {votando ? <LoaderCircle size={15} className="animate-spin" /> : <ThumbsUp size={15} />}
      {reporte.votadoPorMi ? 'Quitar mi voto' : 'Votar'}
    </button>
  )
}

export default function PopupReporte({ reporte, onVotar, votando, enlaceDetalle }) {
  return (
    <div className="p-4 text-tinta">
      <div className="mb-2 flex flex-wrap items-center gap-1.5 pr-5">
        <TipoBadge tipo={reporte.tipo} />
        <EstadoBadge estado={reporte.estado} />
      </div>
      <p className="mb-2 text-sm leading-snug">{reporte.descripcion}</p>
      <p className="mb-3 flex items-start gap-1.5 text-xs text-madera">
        <MapPin size={13} className="mt-0.5 shrink-0" />
        {reporte.direccion}
      </p>
      <div className="mb-3 flex items-center justify-between text-xs text-madera">
        <span className="numero font-semibold text-tinta">{textoVotos(reporte.totalVotos)}</span>
        <span>{formatearFecha(reporte.fechaCreacion)}</span>
      </div>
      {onVotar && <BotonVoto reporte={reporte} onVotar={onVotar} votando={votando} />}
      {enlaceDetalle && (
        <Link to={enlaceDetalle(reporte)} className="btn-oscuro w-full py-2 !text-white">
          Ver detalle
        </Link>
      )}
    </div>
  )
}
