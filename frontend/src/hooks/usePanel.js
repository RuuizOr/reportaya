import { useAuth } from '../context/AuthContext'

/**
 * Las pantallas del panel (resumen, tabla, detalle y mapa) las usan dos roles:
 * - MUNICIPIO en /panel: solo su municipio (el backend lo fuerza).
 * - SUPERADMIN en /admin: todos los municipios, con filtro por municipio.
 */
export default function usePanel() {
  const { rol, usuario } = useAuth()
  const esAdmin = rol === 'SUPERADMIN'
  return {
    esAdmin,
    base: esAdmin ? '/admin' : '/panel',
    municipioPropio: usuario?.municipioId ? { id: usuario.municipioId, nombre: usuario.municipioNombre } : null,
  }
}
