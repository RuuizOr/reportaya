import { MapContainer, Marker, Popup, TileLayer, ZoomControl, useMapEvents } from 'react-leaflet'
import { CENTRO_MAPA, TILE_ATTRIBUTION, TILE_URL, ZOOM_MAPA } from '../utils/constantes'
import { iconoReporte } from '../utils/pines'
import PopupReporte from './PopupReporte'
import { useTipos } from '../context/TiposContext'

function ClicEnMapa({ onClick }) {
  useMapEvents({
    click: (e) => onClick?.(e.latlng),
  })
  return null
}

/**
 * Mapa base con los reportes como pines.
 * - onVotar: si se pasa, el popup muestra el botón "Votar".
 * - enlaceDetalle: función (reporte) => ruta, para el panel del municipio.
 */
export default function MapaReportes({
  reportes = [],
  centro = CENTRO_MAPA,
  zoom = ZOOM_MAPA,
  onVotar,
  votando,
  enlaceDetalle,
  onClickMapa,
  children,
  className = 'h-full w-full',
}) {
  const { info } = useTipos()
  return (
    <MapContainer center={centro} zoom={zoom} className={className} scrollWheelZoom zoomControl={false}>
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
      <ZoomControl position="bottomright" />
      {onClickMapa && <ClicEnMapa onClick={onClickMapa} />}
      {reportes.map((r) => (
        <Marker key={r.id} position={[r.latitud, r.longitud]} icon={iconoReporte(info(r.tipo), r.estado)}>
          <Popup>
            <PopupReporte reporte={r} onVotar={onVotar} votando={votando === r.id} enlaceDetalle={enlaceDetalle} />
          </Popup>
        </Marker>
      ))}
      {children}
    </MapContainer>
  )
}
