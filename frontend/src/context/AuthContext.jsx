import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { CLAVE_SESION } from '../api/client'
import { authApi } from '../api/servicios'


const AuthContext = createContext(null)

function leerSesion() {
  try {
    const s = JSON.parse(localStorage.getItem(CLAVE_SESION)) || null
    // Sesiones de municipio guardadas antes de que existieran los 36 municipios: se pide entrar de nuevo
    if (s?.rol === 'MUNICIPIO' && !s.municipioId) return null
    return s
  } catch {
    return null
  }
}

// Ruta de inicio según el rol
const INICIO = { MUNICIPIO: '/panel', SUPERADMIN: '/admin/municipios' }
export const rutaInicio = (rol) => INICIO[rol] || '/mapa'

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(leerSesion)

  const login = useCallback(async (correo, password) => {
    const data = await authApi.login({ correo, password })
    const nueva = {
      token: data.token,
      id: data.id,
      nombre: data.nombre,
      correo: data.correo,
      rol: data.rol,
      municipioId: data.municipioId,
      municipioNombre: data.municipioNombre,
    }
    localStorage.setItem(CLAVE_SESION, JSON.stringify(nueva))
    setSesion(nueva)
    return nueva
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(CLAVE_SESION)
    setSesion(null)
  }, [])

  // El interceptor de Axios avisa cuando el token ya no sirve
  useEffect(() => {
    const alExpirar = () => {
      setSesion(null)
      toast.error('Tu sesión expiró. Inicia sesión de nuevo.')
    }
    window.addEventListener('sesion-expirada', alExpirar)
    return () => window.removeEventListener('sesion-expirada', alExpirar)
  }, [])

  const valor = useMemo(
    () => ({ usuario: sesion, rol: sesion?.rol, token: sesion?.token, autenticado: !!sesion, login, logout }),
    [sesion, login, logout],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
