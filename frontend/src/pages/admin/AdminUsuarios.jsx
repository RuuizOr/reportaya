import { useCallback, useEffect, useState } from 'react'
import { LoaderCircle, Pencil, Search, UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api/servicios'
import { Cargando, Vacio } from '../../components/Estados'
import Interruptor from '../../components/Interruptor'
import Modal from '../../components/Modal'
import { mensajeError } from '../../utils/errores'
import { formatearFecha } from '../../utils/formato'

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function FormUsuario({ usuario, esCiudadano, onGuardar, onCancelar }) {
  const nuevo = !usuario
  const [form, setForm] = useState({ nombre: usuario?.nombre || '', correo: usuario?.correo || '', password: '' })
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)

  const cambiar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }))
    setErrores((e) => ({ ...e, [campo]: undefined, general: undefined }))
  }

  const enviar = async (e) => {
    e.preventDefault()
    const nuevos = {}
    if (!form.nombre.trim()) nuevos.nombre = 'Escribe el nombre'
    if (!CORREO_VALIDO.test(form.correo.trim())) nuevos.correo = 'Escribe un correo válido'
    if (nuevo && form.password.length < 8) nuevos.password = 'La contraseña debe tener al menos 8 caracteres'
    if (!nuevo && form.password && form.password.length < 8) nuevos.password = 'Si la cambias, usa al menos 8 caracteres'
    if (Object.keys(nuevos).length) return setErrores(nuevos)

    setGuardando(true)
    try {
      const datos = { nombre: form.nombre.trim(), correo: form.correo.trim() }
      if (form.password) datos.password = form.password
      await onGuardar(datos)
    } catch (err) {
      setErrores({ general: mensajeError(err, 'No se pudo guardar el usuario') })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div>
        <label htmlFor="u-nombre" className="etiqueta">Nombre</label>
        <input id="u-nombre" className={`campo ${errores.nombre ? 'border-rojo' : ''}`} maxLength={100} value={form.nombre} onChange={(e) => cambiar('nombre', e.target.value)} placeholder={esCiudadano ? 'Nombre del vecino' : 'Ej. Obras Públicas Cuernavaca'} autoFocus />
        {errores.nombre && <p className="mt-1 text-xs text-rojo">{errores.nombre}</p>}
      </div>
      <div>
        <label htmlFor="u-correo" className="etiqueta">Correo</label>
        <input id="u-correo" type="email" className={`campo ${errores.correo ? 'border-rojo' : ''}`} value={form.correo} onChange={(e) => cambiar('correo', e.target.value)} placeholder={esCiudadano ? 'vecino@correo.com' : 'obras@cuernavaca.gob.mx'} />
        {errores.correo && <p className="mt-1 text-xs text-rojo">{errores.correo}</p>}
      </div>
      <div>
        <label htmlFor="u-pass" className="etiqueta">{nuevo ? 'Contraseña' : 'Nueva contraseña'}</label>
        <input id="u-pass" type="password" autoComplete="new-password" className={`campo ${errores.password ? 'border-rojo' : ''}`} maxLength={64} value={form.password} onChange={(e) => cambiar('password', e.target.value)} placeholder={nuevo ? 'Mínimo 8 caracteres' : 'Déjala vacía para no cambiarla'} />
        {errores.password && <p className="mt-1 text-xs text-rojo">{errores.password}</p>}
      </div>

      {errores.general && <p className="rounded-lg bg-rojo/10 px-3 py-2 text-sm text-rojo-oscuro" role="alert">{errores.general}</p>}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className="btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn-primario" disabled={guardando}>
          {guardando && <LoaderCircle size={16} className="animate-spin" />}
          {nuevo ? 'Crear usuario' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  )
}

// Las dos tablas de la página: el botón de arriba cambia entre una y otra
const VISTAS = {
  MUNICIPIO: {
    nombre: 'Municipio',
    descripcion: 'Cuentas que atienden los reportes. Desactivar una cuenta le quita el acceso sin borrar su historial.',
    vacio: 'Crea una cuenta para que alguien atienda los reportes.',
  },
  CIUDADANO: {
    nombre: 'Ciudadanos',
    descripcion: 'Vecinos registrados. Desactivar una cuenta le impide entrar, pero sus reportes siguen en el mapa.',
    vacio: 'Todavía no se registra ningún vecino.',
  },
}

export default function AdminUsuarios() {
  const [vista, setVista] = useState('MUNICIPIO')
  const [usuarios, setUsuarios] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [editando, setEditando] = useState(null) // null | 'nuevo' | usuario
  const [ocupado, setOcupado] = useState(null)
  const esCiudadano = vista === 'CIUDADANO'

  const cargar = useCallback(async () => {
    try {
      setUsuarios(await adminApi.usuarios(vista))
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudieron cargar los usuarios'))
      setUsuarios([])
    }
  }, [vista])

  useEffect(() => {
    setUsuarios(null)
    cargar()
  }, [cargar])

  const cambiarVista = (v) => {
    setVista(v)
    setBusqueda('')
  }

  const guardar = async (datos) => {
    if (editando === 'nuevo') {
      await adminApi.crearUsuario(datos)
      toast.success('Usuario creado')
    } else {
      await adminApi.editarUsuario(editando.id, datos)
      toast.success('Usuario actualizado')
    }
    setEditando(null)
    await cargar()
  }

  const alternar = async (u, activo) => {
    setOcupado(u.id)
    try {
      await adminApi.activarUsuario(u.id, activo)
      toast.success(activo ? `${u.nombre} puede entrar de nuevo` : `${u.nombre} ya no puede entrar`)
      await cargar()
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo cambiar el usuario'))
    } finally {
      setOcupado(null)
    }
  }

  const texto = busqueda.trim().toLowerCase()
  const visibles = (usuarios || []).filter(
    (u) => !texto || u.nombre.toLowerCase().includes(texto) || u.correo.toLowerCase().includes(texto),
  )

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Usuarios</h1>
            <p className="mt-1 text-sm text-madera">{VISTAS[vista].descripcion}</p>
          </div>
          {!esCiudadano && (
            <button className="btn-primario" onClick={() => setEditando('nuevo')}>
              <UserPlus size={16} /> Nuevo usuario
            </button>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-arena bg-white p-1" role="tablist" aria-label="Tipo de usuario">
            {Object.entries(VISTAS).map(([clave, v]) => (
              <button
                key={clave}
                role="tab"
                aria-selected={vista === clave}
                onClick={() => cambiarVista(clave)}
                className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                  vista === clave ? 'bg-tinta text-white' : 'text-madera hover:text-tinta'
                }`}
              >
                {v.nombre}
              </button>
            ))}
          </div>
          <div className="relative ml-auto w-full sm:w-72">
            <label htmlFor="buscar-usuario" className="sr-only">Buscar por nombre o correo</label>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-madera" />
            <input
              id="buscar-usuario"
              className="campo pl-9"
              placeholder="Buscar por nombre o correo"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        <div className="panel mt-4 overflow-hidden">
          {!usuarios && <Cargando />}
          {usuarios && usuarios.length === 0 && (
            <Vacio titulo={esCiudadano ? 'No hay ciudadanos' : 'No hay usuarios del municipio'} texto={VISTAS[vista].vacio} />
          )}
          {usuarios && usuarios.length > 0 && visibles.length === 0 && (
            <Vacio titulo="Sin resultados" texto="Nadie coincide con esa búsqueda." />
          )}
          {visibles.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-arena/60 bg-fondo/60 text-xs text-madera">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Nombre</th>
                    <th className="px-4 py-3 font-semibold">Correo</th>
                    {esCiudadano && <th className="px-4 py-3 text-right font-semibold">Reportes</th>}
                    <th className="px-4 py-3 font-semibold">Alta</th>
                    <th className="px-4 py-3 font-semibold">Activo</th>
                    <th className="px-4 py-3"><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-arena/40">
                  {visibles.map((u) => (
                    <tr key={u.id} className={u.activo ? '' : 'bg-fondo/40 text-madera'}>
                      <td className="px-4 py-3 font-medium">{u.nombre}</td>
                      <td className="px-4 py-3">{u.correo}</td>
                      {esCiudadano && <td className="numero px-4 py-3 text-right font-semibold">{u.totalReportes ?? 0}</td>}
                      <td className="whitespace-nowrap px-4 py-3 text-madera">{formatearFecha(u.fechaRegistro)}</td>
                      <td className="px-4 py-3">
                        <Interruptor
                          activo={u.activo}
                          deshabilitado={ocupado === u.id}
                          onCambiar={(v) => alternar(u, v)}
                          etiqueta={`${u.activo ? 'Desactivar' : 'Activar'} a ${u.nombre}`}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button className="btn-fantasma px-2.5 py-1.5" onClick={() => setEditando(u)} aria-label={`Editar a ${u.nombre}`}>
                          <Pencil size={15} /> Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        abierto={!!editando}
        titulo={editando === 'nuevo' ? 'Nuevo usuario del municipio' : esCiudadano ? 'Editar ciudadano' : 'Editar usuario del municipio'}
        onCerrar={() => setEditando(null)}
      >
        {editando && (
          <FormUsuario
            key={editando === 'nuevo' ? 'nuevo' : editando.id}
            usuario={editando === 'nuevo' ? null : editando}
            esCiudadano={esCiudadano}
            onGuardar={guardar}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Modal>
    </div>
  )
}
