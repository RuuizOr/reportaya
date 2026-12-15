import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Landmark, LayoutDashboard, LogOut, Map, Menu, Plus, Shapes, Table2, FileText, Users, X } from 'lucide-react'
import { rutaInicio, useAuth } from '../context/AuthContext'
import Logo from './Logo'
import Campana from './Campana'

const ENLACES = {
  CIUDADANO: [
    { to: '/mapa', texto: 'Mapa', icono: Map },
    { to: '/nuevo-reporte', texto: 'Nuevo reporte', icono: Plus },
    { to: '/mis-reportes', texto: 'Mis reportes', icono: FileText },
  ],
  MUNICIPIO: [
    { to: '/panel', texto: 'Resumen', icono: LayoutDashboard, end: true },
    { to: '/panel/reportes', texto: 'Reportes', icono: Table2 },
    { to: '/panel/mapa', texto: 'Mapa general', icono: Map },
  ],
  SUPERADMIN: [
    { to: '/admin/municipios', texto: 'Municipios', icono: Landmark },
    { to: '/admin/reportes', texto: 'Reportes', icono: Table2 },
    { to: '/admin/mapa', texto: 'Mapa', icono: Map },
    { to: '/admin/tipos', texto: 'Tipos', icono: Shapes },
    { to: '/admin/usuarios', texto: 'Usuarios', icono: Users },
  ],
}

// Etiqueta junto al logo: el municipio de la cuenta, o "Administración"
const etiquetaRol = (rol, usuario) =>
  rol === 'MUNICIPIO' ? usuario?.municipioNombre || 'Panel municipal' : rol === 'SUPERADMIN' ? 'Administración' : null

export default function Navbar() {
  const { usuario, rol, logout } = useAuth()
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState(false)
  const enlaces = ENLACES[rol] || []

  const salir = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const claseEnlace = ({ isActive }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'bg-white/10 text-white' : 'text-white/65 hover:text-white'
    }`

  return (
    <header className="relative z-[1100] bg-tinta text-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4">
        <NavLink to={rutaInicio(rol)} aria-label="Inicio">
          <Logo claro />
        </NavLink>

        {etiquetaRol(rol, usuario) && (
          <span className="hidden whitespace-nowrap rounded-md border border-arena/40 px-2 py-0.5 text-xs text-arena sm:inline">
            {etiquetaRol(rol, usuario)}
          </span>
        )}

        <nav className="hidden flex-1 items-center gap-1 md:flex">
          {enlaces.map(({ to, texto, icono: Icono, end }) => (
            <NavLink key={to} to={to} end={end} className={claseEnlace}>
              <Icono size={16} />
              {texto}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-3 md:flex">
          <Campana />
          <span className="text-sm text-white/70">{usuario?.nombre}</span>
          <button onClick={salir} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-white/65 hover:bg-white/10 hover:text-white">
            <LogOut size={16} />
            Salir
          </button>
        </div>

        <div className="ml-auto md:hidden">
          <Campana onNavegar={() => setAbierto(false)} />
        </div>
        <button
          className="rounded-lg p-2 text-white/80 hover:bg-white/10 md:hidden"
          onClick={() => setAbierto((v) => !v)}
          aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={abierto}
        >
          {abierto ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {abierto && (
        <div className="border-t border-white/10 px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col gap-1">
            {enlaces.map(({ to, texto, icono: Icono, end }) => (
              <NavLink key={to} to={to} end={end} className={claseEnlace} onClick={() => setAbierto(false)}>
                <Icono size={16} />
                {texto}
              </NavLink>
            ))}
          </nav>
          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
            <span className="text-sm text-white/70">{usuario?.nombre}</span>
            <button onClick={salir} className="flex items-center gap-1.5 text-sm text-white/80">
              <LogOut size={16} /> Salir
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
