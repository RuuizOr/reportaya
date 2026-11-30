import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import VistaMapa from '../../components/VistaMapa'
import useReportesMapa from '../../hooks/useReportesMapa'

// Mapa del ciudadano: los resueltos están ocultos por defecto
export default function Mapa() {
  const datos = useReportesMapa({ estadosIniciales: ['PENDIENTE', 'EN_PROCESO'] })

  return (
    <VistaMapa
      titulo="Reportes en Cuernavaca"
      datos={datos}
      onVotar={datos.votar}
      accion={
        <Link to="/nuevo-reporte" className="btn-primario w-full">
          <Plus size={16} /> Reportar una falla
        </Link>
      }
    />
  )
}
