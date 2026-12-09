import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { tiposApi } from '../api/servicios'
import { tipoDesconocido } from '../utils/tipos'
import { useAuth } from './AuthContext'

const TiposContext = createContext(null)

/**
 * Catálogo de tipos de incidencia. Se carga una vez al iniciar sesión
 * y el panel del SuperAdmin lo recarga cuando cambia algo.
 */
export function TiposProvider({ children }) {
  const { autenticado } = useAuth()
  const [lista, setLista] = useState([])
  const [cargado, setCargado] = useState(false)

  const recargar = useCallback(async () => {
    try {
      setLista(await tiposApi.listar())
    } catch {
      // Sin catálogo se usan colores genéricos; no bloquea la app
    } finally {
      setCargado(true)
    }
  }, [])

  useEffect(() => {
    if (autenticado) recargar()
    else {
      setLista([])
      setCargado(false)
    }
  }, [autenticado, recargar])

  const valor = useMemo(() => {
    const porCodigo = Object.fromEntries(lista.map((t) => [t.codigo, t]))
    return {
      lista,
      activos: lista.filter((t) => t.activo),
      cargado,
      recargar,
      info: (codigo) => porCodigo[codigo] || tipoDesconocido(codigo),
    }
  }, [lista, cargado, recargar])

  return <TiposContext.Provider value={valor}>{children}</TiposContext.Provider>
}

export function useTipos() {
  const ctx = useContext(TiposContext)
  if (!ctx) throw new Error('useTipos debe usarse dentro de TiposProvider')
  return ctx
}
