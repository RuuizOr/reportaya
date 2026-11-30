import VistaMapa from '../../components/VistaMapa'
import useReportesMapa from '../../hooks/useReportesMapa'

// Mapa del municipio: incluye los resueltos
export default function MapaGeneral() {
  const datos = useReportesMapa({ estadosIniciales: ['PENDIENTE', 'EN_PROCESO', 'RESUELTO'] })
  return <VistaMapa titulo="Mapa general" datos={datos} enlaceDetalle={(r) => `/panel/reportes/${r.id}`} />
}
