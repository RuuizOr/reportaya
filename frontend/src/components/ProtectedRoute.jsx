import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { rutaInicio, useAuth } from '../context/AuthContext'

// Protege rutas por sesión y, opcionalmente, por rol
export default function ProtectedRoute({ rol }) {
  const { autenticado, rol: rolActual } = useAuth()
  const location = useLocation()

  if (!autenticado) {
    return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  }
  if (rol && rolActual !== rol) {
    return <Navigate to={rutaInicio(rolActual)} replace />
  }
  return <Outlet />
}
