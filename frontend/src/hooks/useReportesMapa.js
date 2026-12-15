import { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { reportesApi } from '../api/servicios'
import { mensajeError } from '../utils/errores'

/**
 * Carga todos los reportes una vez y filtra en el navegador,
 * así los filtros responden al instante.
 * municipio: id para pedir solo los de un municipio (lo usa el SuperAdmin).
 */
export default function useReportesMapa({ estadosIniciales, municipio = null }) {
  const [reportes, setReportes] = useState([])
  const [cargando, setCargando] = useState(true)
  // Se guardan los tipos apagados: un tipo recién creado aparece visible
  const [tiposOcultos, setTiposOcultos] = useState(() => new Set())
  const [estados, setEstados] = useState(() => new Set(estadosIniciales))
  const [votando, setVotando] = useState(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      setReportes(await reportesApi.listar({ municipio }))
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudieron cargar los reportes'))
    } finally {
      setCargando(false)
    }
  }, [municipio])

  useEffect(() => {
    cargar()
  }, [cargar])

  const alternar = (setter) => (valor) =>
    setter((prev) => {
      const nuevo = new Set(prev)
      if (nuevo.has(valor)) nuevo.delete(valor)
      else nuevo.add(valor)
      return nuevo
    })

  const visibles = useMemo(
    () => reportes.filter((r) => !tiposOcultos.has(r.tipo) && estados.has(r.estado)),
    [reportes, tiposOcultos, estados],
  )

  const conteos = useMemo(() => {
    const c = {}
    for (const r of reportes) {
      c[r.tipo] = (c[r.tipo] || 0) + 1
      c[r.estado] = (c[r.estado] || 0) + 1
    }
    return c
  }, [reportes])

  // Votar o quitar el voto y actualizar el pin sin recargar todo
  const votar = useCallback(async (reporte) => {
    setVotando(reporte.id)
    try {
      const res = reporte.votadoPorMi
        ? await reportesApi.quitarVoto(reporte.id)
        : await reportesApi.votar(reporte.id)
      setReportes((prev) =>
        prev.map((r) => (r.id === res.reporteId ? { ...r, totalVotos: res.totalVotos, votadoPorMi: res.votadoPorMi } : r)),
      )
      toast.success(res.votadoPorMi ? 'Voto registrado' : 'Voto retirado')
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo registrar el voto'))
    } finally {
      setVotando(null)
    }
  }, [])

  return {
    reportes,
    visibles,
    cargando,
    tiposOcultos,
    estados,
    toggleTipo: alternar(setTiposOcultos),
    toggleEstado: alternar(setEstados),
    conteos,
    votar,
    votando,
    recargar: cargar,
  }
}
