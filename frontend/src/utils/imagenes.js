// Reduce una foto del celular (varios MB) a un JPEG de máx. 1280 px, unos cientos de KB.
// Así cada subida cabe sin problema en el límite de los proxys (1 MB) y la BD no crece de más.
const LADO_MAXIMO = 1280

export async function comprimirFoto(archivo, calidad = 0.8) {
  if (!archivo.type.startsWith('image/')) throw new Error('El archivo no es una imagen')
  const img = await cargar(archivo)
  const escala = Math.min(1, LADO_MAXIMO / Math.max(img.width, img.height))
  const ancho = Math.round(img.width * escala)
  const alto = Math.round(img.height * escala)
  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff' // las PNG con transparencia quedan con fondo blanco
  ctx.fillRect(0, 0, ancho, alto)
  ctx.drawImage(img, 0, 0, ancho, alto)
  img.close?.()
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', calidad))
  if (!blob) throw new Error('No se pudo procesar la imagen')
  // Si quedó pesada (fotos con mucho detalle), se intenta una vez más con menos calidad
  return blob.size > 900 * 1024 && calidad > 0.6 ? comprimirFoto(archivo, 0.6) : blob
}

// createImageBitmap respeta la orientación EXIF de las fotos del celular
async function cargar(archivo) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(archivo, { imageOrientation: 'from-image' })
    } catch {
      // algunos navegadores no aceptan la opción: se usa <img>
    }
  }
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      ok(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      mal(new Error('No se pudo abrir la imagen'))
    }
    img.src = url
  })
}
