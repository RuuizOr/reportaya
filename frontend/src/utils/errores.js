// Saca un mensaje legible de un error de Axios con el formato del backend
export function mensajeError(error, porDefecto = 'Ocurrió un error, intenta de nuevo') {
  if (!error?.response) {
    return 'No hay conexión con el servidor. Revisa que el backend esté encendido.'
  }
  const data = error.response.data
  if (data?.errores) {
    const primero = Object.values(data.errores)[0]
    if (primero) return primero
  }
  return data?.mensaje || porDefecto
}
