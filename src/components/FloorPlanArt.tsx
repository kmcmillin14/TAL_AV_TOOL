// The opening page's drawing (spec: Opening page): an abstract warehouse floor — walls, racking, dock
// doors — with one route from a dock to a pick face. Generic on purpose: no vehicle types. Decorative.

const RACK_ROWS = [70, 112, 154, 196, 238, 280, 322]

export default function FloorPlanArt() {
  return (
    <svg className="floorplan" viewBox="0 0 640 480" aria-hidden focusable="false">
      <rect className="fp-wall" x="20" y="20" width="600" height="440" rx="4" />
      {RACK_ROWS.map(y => (
        <g key={y}>
          <rect className="fp-rack" x="60" y={y} width="230" height="16" />
          <rect className="fp-rack" x="350" y={y} width="230" height="16" />
        </g>
      ))}
      {[90, 170, 250, 390, 470, 550].map(x => <rect key={x} className="fp-dock" x={x - 20} y="452" width="40" height="8" />)}
      <line className="fp-aisle" x1="40" y1="388" x2="600" y2="388" />
      <path className="fp-route" pathLength={1}
        d="M170 452 V400 Q170 388 182 388 H308 Q320 388 320 376 V146 Q320 133 333 133 H470" />
      <circle className="fp-stop" cx="170" cy="446" r="7" />
      <circle className="fp-stop" cx="470" cy="133" r="7" />
    </svg>
  )
}
