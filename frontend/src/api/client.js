import axios from 'axios'

export const CLAVE_SESION = 'reportaya.sesion'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// Interceptor: agrega el JWT a cada petición
api.interceptors.request.use((config) => {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION))
    if (sesion?.token) {
      config.headers.Authorization = `Bearer ${sesion.token}`
    }
  } catch {
    // sesión corrupta: se ignora
  }
  return config
})

// Si el token expiró o es inválido, se cierra la sesión
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const esLogin = error.config?.url?.includes('/auth/')
    if (error.response?.status === 401 && !esLogin) {
      localStorage.removeItem(CLAVE_SESION)
      window.dispatchEvent(new Event('sesion-expirada'))
    }
    return Promise.reject(error)
  },
)

export default api
