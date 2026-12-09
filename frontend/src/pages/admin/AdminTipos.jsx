import { useCallback, useEffect, useState } from 'react'
import { LoaderCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api/servicios'
import { Cargando, Vacio } from '../../components/Estados'
import Interruptor from '../../components/Interruptor'
import Modal from '../../components/Modal'
import { useTipos } from '../../context/TiposContext'
import { mensajeError } from '../../utils/errores'
import { ICONOS, fondoDe, svgIcono, textoDe } from '../../utils/tipos'

// Paleta sugerida; también se puede escribir cualquier color
const COLORES = ['#C52E36', '#20438E', '#D99A16', '#2E7D4F', '#6B4FA0', '#0E7C86', '#B4561F', '#161925']

const VACIO = { nombre: '', color: COLORES[3], icono: 'PIN' }

function Glifo({ icono, color, tam = 16, className = '' }) {
  return (
    <span
      className={`grid place-items-center rounded-lg ${className}`}
      style={{ background: color }}
      dangerouslySetInnerHTML={{ __html: svgIcono(icono, '#fff', tam) }}
    />
  )
}

function FormTipo({ inicial, onGuardar, onCancelar }) {
  const [form, setForm] = useState(inicial)
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)

  const cambiar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }))
    setErrores((e) => ({ ...e, [campo]: undefined }))
  }

  const enviar = async (e) => {
    e.preventDefault()
    const nuevos = {}
    if (!form.nombre.trim()) nuevos.nombre = 'Escribe el nombre del tipo'
    if (!/^#[0-9A-Fa-f]{6}$/.test(form.color)) nuevos.color = 'Usa un color en formato #RRGGBB'
    if (Object.keys(nuevos).length) return setErrores(nuevos)
    setGuardando(true)
    try {
      await onGuardar({ nombre: form.nombre.trim(), color: form.color.toUpperCase(), icono: form.icono })
    } catch (err) {
      setErrores({ general: mensajeError(err, 'No se pudo guardar el tipo') })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      <div>
        <label htmlFor="nombre-tipo" className="etiqueta">Nombre</label>
        <input
          id="nombre-tipo"
          className={`campo ${errores.nombre ? 'border-rojo' : ''}`}
          maxLength={60}
          placeholder="Ej. Basura acumulada"
          value={form.nombre}
          onChange={(e) => cambiar('nombre', e.target.value)}
          autoFocus
        />
        {errores.nombre && <p className="mt-1 text-xs text-rojo">{errores.nombre}</p>}
      </div>

      <fieldset>
        <legend className="etiqueta">Color del pin</legend>
        <div className="flex flex-wrap items-center gap-2">
          {COLORES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => cambiar('color', c)}
              className={`h-8 w-8 rounded-full transition-transform ${form.color.toUpperCase() === c ? 'scale-110 ring-2 ring-tinta ring-offset-2' : ''}`}
              style={{ background: c }}
              aria-label={`Color ${c}`}
              aria-pressed={form.color.toUpperCase() === c}
            />
          ))}
          <label className="ml-1 flex items-center gap-2 text-xs text-madera">
            <input
              type="color"
              value={/^#[0-9A-Fa-f]{6}$/.test(form.color) ? form.color : '#000000'}
              onChange={(e) => cambiar('color', e.target.value.toUpperCase())}
              className="h-8 w-8 cursor-pointer rounded border border-arena bg-white p-0.5"
              aria-label="Elegir otro color"
            />
            <input
              className="campo w-24 px-2 py-1.5 font-mono text-xs"
              value={form.color}
              maxLength={7}
              onChange={(e) => cambiar('color', e.target.value)}
              aria-label="Código del color"
            />
          </label>
        </div>
        {errores.color && <p className="mt-1 text-xs text-rojo">{errores.color}</p>}
      </fieldset>

      <fieldset>
        <legend className="etiqueta">Ícono</legend>
        <div className="grid grid-cols-4 gap-2">
          {ICONOS.map((i) => (
            <label
              key={i.valor}
              className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border-2 px-1 py-2 text-xs ${
                form.icono === i.valor ? 'border-tinta bg-fondo font-semibold' : 'border-arena/60 hover:border-arena'
              }`}
            >
              <input type="radio" name="icono" value={i.valor} checked={form.icono === i.valor} onChange={() => cambiar('icono', i.valor)} className="sr-only" />
              <Glifo icono={i.valor} color={form.color} className="h-8 w-8" />
              {i.nombre}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex items-center gap-3 rounded-lg bg-fondo px-4 py-3 text-sm">
        <span className="text-madera">Vista previa</span>
        <span
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold"
          style={{ background: fondoDe(form.color), color: textoDe(/^#[0-9A-Fa-f]{6}$/.test(form.color) ? form.color : '#7A7F8C') }}
        >
          <span className="h-2 w-2 rounded-full" style={{ background: form.color }} />
          {form.nombre.trim() || 'Nuevo tipo'}
        </span>
      </div>

      {errores.general && <p className="rounded-lg bg-rojo/10 px-3 py-2 text-sm text-rojo-oscuro" role="alert">{errores.general}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secundario" onClick={onCancelar}>Cancelar</button>
        <button type="submit" className="btn-primario" disabled={guardando}>
          {guardando && <LoaderCircle size={16} className="animate-spin" />}
          Guardar tipo
        </button>
      </div>
    </form>
  )
}

export default function AdminTipos() {
  const { recargar: recargarCatalogo } = useTipos()
  const [tipos, setTipos] = useState(null)
  const [editando, setEditando] = useState(null) // null | 'nuevo' | tipo
  const [borrando, setBorrando] = useState(null)
  const [ocupado, setOcupado] = useState(null)

  const cargar = useCallback(async () => {
    try {
      setTipos(await adminApi.tipos())
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudieron cargar los tipos'))
      setTipos([])
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  // Después de cualquier cambio se recarga la tabla y el catálogo que usa el resto de la app
  const refrescar = async () => {
    await Promise.all([cargar(), recargarCatalogo()])
  }

  const guardar = async (datos) => {
    if (editando === 'nuevo') {
      await adminApi.crearTipo(datos)
      toast.success('Tipo creado')
    } else {
      await adminApi.editarTipo(editando.id, datos)
      toast.success('Tipo actualizado')
    }
    setEditando(null)
    await refrescar()
  }

  const alternar = async (t, activo) => {
    setOcupado(t.id)
    try {
      await adminApi.activarTipo(t.id, activo)
      toast.success(activo ? `"${t.nombre}" activado` : `"${t.nombre}" desactivado`)
      await refrescar()
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo cambiar el tipo'))
    } finally {
      setOcupado(null)
    }
  }

  const eliminar = async () => {
    const t = borrando
    setOcupado(t.id)
    try {
      await adminApi.eliminarTipo(t.id)
      toast.success(`"${t.nombre}" eliminado`)
      setBorrando(null)
      await refrescar()
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo eliminar el tipo'))
    } finally {
      setOcupado(null)
    }
  }

  return (
    <div className="overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Tipos de incidencia</h1>
            <p className="mt-1 text-sm text-madera">Lo que los vecinos pueden reportar. Un tipo desactivado ya no aparece al crear reportes.</p>
          </div>
          <button className="btn-primario" onClick={() => setEditando('nuevo')}>
            <Plus size={16} /> Nuevo tipo
          </button>
        </div>

        <div className="panel mt-6 overflow-hidden">
          {!tipos && <Cargando />}
          {tipos && tipos.length === 0 && (
            <Vacio titulo="Todavía no hay tipos" texto="Crea el primero para que los vecinos puedan reportar." />
          )}
          {tipos && tipos.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-arena/60 bg-fondo/60 text-xs text-madera">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Tipo</th>
                    <th className="px-4 py-3 font-semibold">Código</th>
                    <th className="px-4 py-3 text-right font-semibold">Reportes</th>
                    <th className="px-4 py-3 font-semibold">Activo</th>
                    <th className="px-4 py-3"><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-arena/40">
                  {tipos.map((t) => (
                    <tr key={t.id} className={t.activo ? '' : 'bg-fondo/40 text-madera'}>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-3">
                          <Glifo icono={t.icono} color={t.color} className={`h-8 w-8 ${t.activo ? '' : 'opacity-50'}`} />
                          <span className="font-medium">{t.nombre}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-madera">{t.codigo}</td>
                      <td className="numero px-4 py-3 text-right font-semibold">{t.totalReportes ?? 0}</td>
                      <td className="px-4 py-3">
                        <Interruptor
                          activo={t.activo}
                          deshabilitado={ocupado === t.id}
                          onCambiar={(v) => alternar(t, v)}
                          etiqueta={`${t.activo ? 'Desactivar' : 'Activar'} ${t.nombre}`}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button className="btn-fantasma px-2.5 py-1.5" onClick={() => setEditando(t)} aria-label={`Editar ${t.nombre}`}>
                            <Pencil size={15} /> Editar
                          </button>
                          <button
                            className="btn-fantasma px-2.5 py-1.5 hover:text-rojo"
                            onClick={() => setBorrando(t)}
                            aria-label={`Eliminar ${t.nombre}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal abierto={!!editando} titulo={editando === 'nuevo' ? 'Nuevo tipo de incidencia' : 'Editar tipo'} onCerrar={() => setEditando(null)}>
        {editando && (
          <FormTipo
            key={editando === 'nuevo' ? 'nuevo' : editando.id}
            inicial={editando === 'nuevo' ? VACIO : { nombre: editando.nombre, color: editando.color, icono: editando.icono }}
            onGuardar={guardar}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Modal>

      <Modal abierto={!!borrando} titulo="Eliminar tipo" onCerrar={() => setBorrando(null)} ancho="max-w-md">
        {borrando && (
          <div className="space-y-4 text-sm">
            {borrando.totalReportes > 0 ? (
              <p>
                <strong>{borrando.nombre}</strong> tiene {borrando.totalReportes} reportes, así que no se puede eliminar.
                Desactívalo para que ya no se use en reportes nuevos.
              </p>
            ) : (
              <p>Se eliminará <strong>{borrando.nombre}</strong> del catálogo. Esta acción no se puede deshacer.</p>
            )}
            <div className="flex justify-end gap-2">
              <button className="btn-secundario" onClick={() => setBorrando(null)}>Cancelar</button>
              {borrando.totalReportes > 0 ? (
                borrando.activo && (
                  <button
                    className="btn-oscuro"
                    disabled={ocupado === borrando.id}
                    onClick={async () => {
                      await alternar(borrando, false)
                      setBorrando(null)
                    }}
                  >
                    Desactivar
                  </button>
                )
              ) : (
                <button className="btn-peligro" onClick={eliminar} disabled={ocupado === borrando.id}>
                  {ocupado === borrando.id && <LoaderCircle size={16} className="animate-spin" />}
                  Eliminar
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
