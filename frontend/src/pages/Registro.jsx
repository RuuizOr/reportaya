import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { rutaInicio, useAuth } from '../context/AuthContext'
import { authApi } from '../api/servicios'
import PanelMarca from '../components/PanelMarca'
import Logo from '../components/Logo'
import { mensajeError } from '../utils/errores'

function validar({ nombre, correo, password, confirmar }) {
  const errores = {}
  if (!nombre.trim()) errores.nombre = 'Escribe tu nombre'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) errores.correo = 'Escribe un correo válido'
  if (password.length < 8) errores.password = 'Usa al menos 8 caracteres'
  if (confirmar !== password) errores.confirmar = 'Las contraseñas no coinciden'
  return errores
}

export default function Registro() {
  const { autenticado, rol, login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ nombre: '', correo: '', password: '', confirmar: '' })
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)

  if (autenticado) return <Navigate to={rutaInicio(rol)} replace />

  const cambiar = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrores({ ...errores, [e.target.name]: undefined })
  }

  const enviar = async (e) => {
    e.preventDefault()
    const encontrados = validar(form)
    setErrores(encontrados)
    if (Object.keys(encontrados).length) return

    setEnviando(true)
    try {
      await authApi.registro({ nombre: form.nombre.trim(), correo: form.correo.trim(), password: form.password })
      await login(form.correo.trim(), form.password)
      toast.success('Cuenta creada. Ya puedes reportar fallas.')
      navigate('/mapa', { replace: true })
    } catch (err) {
      const errs = err.response?.data?.errores
      if (errs) setErrores(errs)
      toast.error(mensajeError(err, 'No se pudo crear la cuenta'))
    } finally {
      setEnviando(false)
    }
  }

  const campo = (name, label, type = 'text', autoComplete) => (
    <div>
      <label htmlFor={name} className="etiqueta">{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        className={`campo ${errores[name] ? 'border-rojo' : ''}`}
        value={form[name]}
        onChange={cambiar}
        aria-invalid={!!errores[name]}
        aria-describedby={errores[name] ? `${name}-error` : undefined}
      />
      {errores[name] && <p id={`${name}-error`} className="mt-1 text-xs text-rojo">{errores[name]}</p>}
    </div>
  )

  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <PanelMarca />
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />
          <h1 className="text-2xl font-bold">Crea tu cuenta</h1>
          <p className="mt-1 text-sm text-madera">Con tu cuenta puedes reportar fallas y votar por las de tus vecinos.</p>

          <form onSubmit={enviar} className="mt-8 space-y-4" noValidate>
            {campo('nombre', 'Nombre completo', 'text', 'name')}
            {campo('correo', 'Correo', 'email', 'email')}
            {campo('password', 'Contraseña', 'password', 'new-password')}
            {campo('confirmar', 'Confirma tu contraseña', 'password', 'new-password')}

            <button type="submit" className="btn-primario w-full" disabled={enviando}>
              {enviando && <LoaderCircle size={16} className="animate-spin" />}
              Crear cuenta
            </button>
          </form>

          <p className="mt-6 text-sm text-madera">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="font-semibold text-azul hover:underline">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
