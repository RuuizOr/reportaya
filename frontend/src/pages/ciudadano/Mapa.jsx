import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import VistaMapa from '../../components/VistaMapa'
import useReportesMapa from '../../hooks/useReportesMapa'
import useLimites from '../../hooks/useLimites'
import CapaMunicipios from '../../components/CapaMunicipios'

// Mapa del ciudadano: los resueltos están ocultos por defecto
export default function Mapa() {
  const datos = useReportesMapa({ estadosIniciales: ['PENDIENTE', 'EN_PROCESO'] })
  const { limites } = useLimites()

  return (
    <VistaMapa
      titulo="Reportes en Morelos"
      datos={datos}
      onVotar={datos.votar}
      capas={limites && <CapaMunicipios geojson={limites.geojson} soloBordes />}
      accion={
        <Link to="/nuevo-reporte" className="btn-primario w-full">
          <Plus size={16} /> Reportar una falla
        </Link>
      }
    />
  )
}
