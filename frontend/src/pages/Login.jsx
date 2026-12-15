import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, KeyRound, LoaderCircle, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { rutaInicio, useAuth } from '../context/AuthContext'
import PanelMarca from '../components/PanelMarca'
import Logo from '../components/Logo'
import { mensajeError } from '../utils/errores'

// Cuentas de demostración (al elegir una se llena el formulario)
const CUENTAS_PRUEBA = [
  { rol: 'SuperAdmin', correo: 'superadmin@reportaya.com', password: 'Admin12345' },
  { rol: 'Municipio de Cuernavaca', correo: 'municipio@reportaya.com', password: 'Municipio123' },
  { rol: 'Ciudadano', correo: 'ana@correo.com', password: 'Ciudadano123' },
]

// Botón discreto en la esquina; al abrirlo muestra las cuentas de prueba
function CuentasPrueba({ onElegir }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {abierto && (
        <div id="cuentas-prueba" className="w-72 rounded-xl border border-arena/70 bg-white p-3 text-xs shadow-lg">
          <p className="mb-2 px-1 font-semibold text-tinta">Cuentas de prueba</p>
          <ul className="space-y-1">
            {CUENTAS_PRUEBA.map((c) => (
              <li key={c.correo}>
                <button
                  type="button"
                  onClick={() => {
                    onElegir(c)
                    setAbierto(false)
                  }}
                  className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-fondo"
                >
                  <span className="block font-semibold text-tinta">{c.rol}</span>
                  <span className="block text-madera">{c.correo} · {c.password}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="grid h-9 w-9 place-items-center rounded-full border border-arena/70 bg-white text-madera shadow-sm hover:text-tinta"
        aria-label={abierto ? 'Cerrar cuentas de prueba' : 'Ver cuentas de prueba'}
        aria-expanded={abierto}
        aria-controls="cuentas-prueba"
        title="Cuentas de prueba"
      >
        {abierto ? <X size={16} /> : <KeyRound size={16} />}
      </button>
    </div>
  )
}

// A qué rol pertenece una ruta (para regresar a donde estaba después del login)
const zonaDe = (ruta) => (ruta.startsWith('/panel') ? 'MUNICIPIO' : ruta.startsWith('/admin') ? 'SUPERADMIN' : 'CIUDADANO')

export default function Login() {
  const { login, autenticado, rol } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ correo: '', password: '' })
  const [verPassword, setVerPassword] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  if (autenticado) return <Navigate to={rutaInicio(rol)} replace />

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    setEnviando(true)
    try {
      const sesion = await login(form.correo.trim(), form.password)
      toast.success(`Hola, ${sesion.nombre.split(' ')[0]}`)
      // Redirección según el rol 
      const desde = location.state?.desde
      const destino =
        desde && zonaDe(desde) === sesion.rol ? desde : rutaInicio(sesion.rol)
      navigate(destino, { replace: true })
    } catch (err) {
      setError(mensajeError(err, 'No se pudo iniciar sesión'))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <PanelMarca />
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />
          <h1 className="text-2xl font-bold">Inicia sesión</h1>
          <p className="mt-1 text-sm text-madera">Entra para ver el mapa de reportes de Morelos.</p>

          <form onSubmit={enviar} className="mt-8 space-y-4" noValidate>
            <div>
              <label htmlFor="correo" className="etiqueta">Correo</label>
              <input id="correo" name="correo" type="email" autoComplete="email" className="campo" value={form.correo} onChange={cambiar} required />
            </div>
            <div>
              <label htmlFor="password" className="etiqueta">Contraseña</label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={verPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="campo pr-10"
                  value={form.password}
                  onChange={cambiar}
                  required
                />
                <button
                  type="button"
                  onClick={() => setVerPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 px-3 text-madera"
                  aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {verPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && <p className="rounded-lg bg-rojo/10 px-3 py-2 text-sm text-rojo-oscuro" role="alert">{error}</p>}

            <button type="submit" className="btn-primario w-full" disabled={enviando || !form.correo || !form.password}>
              {enviando && <LoaderCircle size={16} className="animate-spin" />}
              Iniciar sesión
            </button>
          </form>

          <p className="mt-6 text-sm text-madera">
            ¿No tienes cuenta?{' '}
            <Link to="/registro" className="font-semibold text-azul hover:underline">Regístrate como vecino</Link>
          </p>
          <p className="mt-2 text-sm text-madera">
            ¿Quieres saber cómo va tu municipio?{' '}
            <Link to="/transparencia" className="font-semibold text-azul hover:underline">Consulta los datos públicos</Link>
          </p>
        </div>
      </div>
      <CuentasPrueba
        onElegir={(c) => {
          setForm({ correo: c.correo, password: c.password })
          setError('')
        }}
      />
    </div>
  )
}
