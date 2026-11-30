const fechaCorta = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
const fechaHora = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export const formatearFecha = (iso) => (iso ? fechaCorta.format(new Date(iso)) : '—')
export const formatearFechaHora = (iso) => (iso ? fechaHora.format(new Date(iso)) : '—')

// "hace 3 días", "hace 2 horas"
export function tiempoRelativo(iso) {
  if (!iso) return ''
  const seg = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
  if (seg < 60) return 'hace un momento'
  if (seg < 3600) return rtf.format(-Math.floor(seg / 60), 'minute')
  if (seg < 86400) return rtf.format(-Math.floor(seg / 3600), 'hour')
  if (seg < 2592000) return rtf.format(-Math.floor(seg / 86400), 'day')
  return formatearFecha(iso)
}

export const textoVotos = (n) => `${n} ${n === 1 ? 'voto' : 'votos'}`
