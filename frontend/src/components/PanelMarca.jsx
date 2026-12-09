import Logo from './Logo'

// Ilustración de calles con pines, usada en login y registro
function Plano() {
  const pines = [
    { x: 118, y: 150, c: '#C52E36' },
    { x: 262, y: 96, c: '#20438E' },
    { x: 214, y: 262, c: '#D99A16' },
    { x: 330, y: 218, c: '#C52E36', o: 0.45 },
  ]
  return (
    <svg viewBox="0 0 420 340" className="w-full max-w-md" aria-hidden="true">
      <g stroke="#DAC4A5" strokeOpacity="0.22" strokeWidth="14" strokeLinecap="round" fill="none">
        <path d="M-10 120 C 120 100, 220 150, 430 90" />
        <path d="M-10 250 L 430 210" />
        <path d="M150 -10 L 180 350" />
        <path d="M300 -10 C 280 120, 320 220, 290 350" />
      </g>
      <g stroke="#DAC4A5" strokeOpacity="0.1" strokeWidth="5" fill="none">
        <path d="M-10 40 L 430 20" />
        <path d="M-10 320 L 430 300" />
        <path d="M60 -10 L 80 350" />
        <path d="M390 -10 L 370 350" />
        <path d="M-10 185 L 430 160" />
      </g>
      {pines.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`} opacity={p.o || 1}>
          <rect x="-15" y="-15" width="30" height="30" rx="8" transform="rotate(-45)" fill={p.c} stroke="#fff" strokeWidth="2.5" />
          <circle r="4.5" fill="#fff" />
        </g>
      ))}
    </svg>
  )
}

export default function PanelMarca() {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden bg-tinta p-10 text-white lg:flex">
      <Logo claro />
      <div className="flex justify-center">
        <Plano />
      </div>
      <div className="max-w-md">
        <p className="text-3xl font-bold leading-tight">Lo que ves en tu calle, el municipio lo ve en su mapa.</p>
        <p className="mt-3 text-sm leading-relaxed text-white/65">
          Reporta cualquier falla en la vía pública desde el mapa. Vota por los reportes de tus vecinos para que se atiendan
          primero y sigue cada respuesta del municipio.
        </p>
      </div>
    </div>
  )
}
