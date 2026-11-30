// Marca: un pin con la "Y" de ReportaYa
export default function Logo({ claro = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 font-bold tracking-tight ${className}`}>
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 3C10.5 3 6 7.3 6 12.8 6 20 16 29 16 29s10-9 10-16.2C26 7.3 21.5 3 16 3z" fill="#C52E36" />
        <circle cx="16" cy="12.8" r="4" fill={claro ? '#161925' : '#fff'} />
      </svg>
      <span className={`text-lg ${claro ? 'text-white' : 'text-tinta'}`}>
        Reporta<span className={claro ? 'text-arena' : 'text-azul'}>Ya</span>
      </span>
    </span>
  )
}
