import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import VistaMapa from '../../components/VistaMapa'
import CapaMunicipios, { Enfocar } from '../../components/CapaMunicipios'
import useReportesMapa from '../../hooks/useReportesMapa'
import useLimites from '../../hooks/useLimites'
import usePanel from '../../hooks/usePanel'

/**
 * Mapa del panel (incluye los resueltos).
 * - Municipio: solo sus reportes, con su territorio resaltado.
 * - SuperAdmin: todo Morelos, o un municipio elegido en el selector.
 */
export default function MapaGeneral() {
  const { esAdmin, base, municipioPropio } = usePanel()
  const { limites } = useLimites()
  const [params, setParams] = useSearchParams()
  const elegido = esAdmin ? Number(params.get('municipio')) || null : municipioPropio?.id ?? null

  const datos = useReportesMapa({ estadosIniciales: ['PENDIENTE', 'EN_PROCESO', 'RESUELTO'], municipio: esAdmin ? elegido : null })

  // Un objeto nuevo solo cuando cambia el área a encuadrar
  const objetivo = useMemo(() => {
    if (!limites) return null
    return { bounds: elegido && limites.bounds[elegido] ? limites.bounds[elegido] : limites.estado }
  }, [limites, elegido])

  const nombre = limites?.municipios.find((m) => m.id === elegido)?.nombre ?? municipioPropio?.nombre

  return (
    <VistaMapa
      titulo={elegido ? `Mapa de ${nombre ?? '…'}` : 'Mapa de todo Morelos'}
      datos={datos}
      enlaceDetalle={(r) => `${base}/reportes/${r.id}`}
      accion={
        esAdmin && (
          <select
            aria-label="Municipio"
            className="campo"
            value={elegido ?? ''}
            onChange={(e) => setParams(e.target.value ? { municipio: e.target.value } : {}, { replace: true })}
          >
            <option value="">Los 36 municipios</option>
            {limites?.municipios.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
          </select>
        )
      }
      capas={
        limites && (
          <>
            <CapaMunicipios
              geojson={limites.geojson}
              seleccionado={elegido}
              soloBordes={!elegido}
              // El SuperAdmin puede elegir un municipio haciendo clic en el mapa
              onSeleccionar={esAdmin ? (m) => setParams({ municipio: String(m.id) }, { replace: true }) : undefined}
            />
            <Enfocar objetivo={objetivo} />
          </>
        )
      }
    />
  )
}
