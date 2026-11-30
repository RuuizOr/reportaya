import { Link } from 'react-router-dom'
import { rutaInicio, useAuth } from '../context/AuthContext'
import Logo from '../components/Logo'

export default function NoEncontrado() {
  const { autenticado, rol } = useAuth()
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-6 text-center">
      <Logo />
      <p className="numero mt-10 text-6xl font-bold text-arena">404</p>
      <h1 className="mt-2 text-xl font-bold">Esta página no existe</h1>
      <p className="mt-1 text-sm text-madera">Revisa la dirección o regresa al inicio.</p>
      <Link to={autenticado ? rutaInicio(rol) : '/login'} className="btn-primario mt-6">
        Ir al inicio
      </Link>
    </div>
  )
}
