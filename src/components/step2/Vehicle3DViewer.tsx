'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '@/src/design-system/components/Icon'
import VehicleSpecSheet from './VehicleSpecSheet'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { UnitSystem } from '@/src/lib/utils/units'
import { units } from '@/src/lib/utils/units'
import { showIn } from '@/src/lib/vehicleDisplay'
import type { SceneApi, ViewName } from './vehicleScene'

interface Props {
  vehicle: Vehicle
  unitSystem: UnitSystem
  onClose: () => void
}

/** *View in 3D* button + its viewer. Renders nothing for a vehicle without `display.model3d`. */
export function View3DButton({ vehicle, unitSystem, className = 'link-btn v3d-open', tabIndex }: {
  vehicle: Vehicle; unitSystem: UnitSystem; className?: string; tabIndex?: number
}) {
  const [open, setOpen] = useState(false)
  if (!vehicle.display.model3d) return null
  return (
    <>
      <button type="button" className={className} tabIndex={tabIndex} onClick={e => { e.stopPropagation(); setOpen(true) }}>
        <Icon name="cube" size={13} /> View in 3D
      </button>
      {open && <Vehicle3DViewer vehicle={vehicle} unitSystem={unitSystem} onClose={() => setOpen(false)} />}
    </>
  )
}

const VIEWS: [ViewName, string][] = [['iso', '¾'], ['side', 'Side'], ['front', 'Forks'], ['rear', 'Rear'], ['top', 'Top']]

/**
 * Full-screen *View in 3D* for a vehicle with `display.model3d` (spec: Step 2 — View in 3D).
 * The three.js scene (`vehicleScene`) is imported on open, so the card grid never loads it.
 */
export default function Vehicle3DViewer({ vehicle, unitSystem, onClose }: Props) {
  const model = vehicle.display.model3d!
  const stageRef = useRef<HTMLDivElement>(null)
  const api = useRef<SceneApi | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const [hasLift, setHasLift] = useState(false)
  const [liftFt, setLiftFt] = useState(0)
  const [spin, setSpin] = useState(true)
  const [pallet, setPallet] = useState(true)
  const [dims, setDims] = useState(false)

  const maxLiftFt = vehicle.calc.maxLiftHeightFt ?? 0
  const freeLiftFt = (model.freeLiftIn ?? 0) / 12
  const inLabel = (inches: number) => `${showIn(inches, unitSystem)} ${units.dimension.label(unitSystem)}`
  const ftLabel = (ft: number | null | undefined) => (ft ? inLabel(ft * 12) : undefined)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    let live = true
    const c = vehicle.calc, forkFt = c.sim?.forkLengthFt
    import('./vehicleScene').then(({ createScene }) => {
      if (!live || !stageRef.current) return
      api.current = createScene(stageRef.current, {
        src: model.src, maxLiftFt, freeLiftFt,
        dims: {
          length: ftLabel(c.lengthFt), width: ftLabel(c.widthFt), height: ftLabel(c.heightFt), forks: ftLabel(forkFt),
        },
        onLift: ft => setLiftFt(ft),
        onSpin: setSpin,
        onReady: lift => { if (live) { setHasLift(lift && maxLiftFt > 0); setState('ready') } },
        onError: msg => { if (live) { setError(msg); setState('error') } },
      })
    }).catch(() => { if (live) { setError('The 3D viewer could not be loaded.'); setState('error') } })
    return () => { live = false; api.current?.dispose(); api.current = null }
    // The scene is built once per open; unit changes only relabel the spec panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const liftIn = Math.round(liftFt * 12)
  const stage = liftFt <= freeLiftFt + 1e-3
    ? `Free-lift: the carriage rises alone up to ${inLabel(model.freeLiftIn ?? 0)}.`
    : `Mast extending: inner stages up ${inLabel((liftFt - freeLiftFt) * 12)}.`

  return createPortal(
    <div className="v3d-overlay" role="dialog" aria-modal="true" aria-label={`${vehicle.name} in 3D`}>
      <div className="v3d-stage" ref={stageRef} />
      {state !== 'ready' && (
        <div className="v3d-status">{state === 'loading' ? 'Loading the 3D model…' : error}</div>
      )}

      <div className="v3d-panel v3d-controls">
        <div className="v3d-head">
          <h2>{vehicle.name}<small>Drag to turn · scroll or pinch to zoom</small></h2>
          <button type="button" className="cmp-close" aria-label="Close 3D view" onClick={onClose}>
            <Icon name="x" size={16} />
          </button>
        </div>
        {hasLift && (
          <div className="v3d-lift">
            <label htmlFor="v3d-h">Fork height</label>
            <output>{inLabel(liftIn)}</output>
            <input
              id="v3d-h" type="range" min={0} max={Math.round(maxLiftFt * 12)} step={1} value={liftIn}
              onChange={e => api.current?.setLift(+e.target.value / 12)}
            />
            {(model.freeLiftIn ?? 0) > 0 && <p>{stage}</p>}
          </div>
        )}
        <div className="v3d-row">
          {hasLift && <button type="button" className="v3d-btn primary" onClick={() => api.current?.runCycle()}>Run a lift cycle</button>}
          <button type="button" className={`v3d-btn${pallet ? ' on' : ''}`} aria-pressed={pallet}
            onClick={() => { setPallet(!pallet); api.current?.setPallet(!pallet) }}>Pallet</button>
          <button type="button" className={`v3d-btn${dims ? ' on' : ''}`} aria-pressed={dims}
            onClick={() => { setDims(!dims); api.current?.setDims(!dims) }}>Dimensions</button>
          <button type="button" className={`v3d-btn${spin ? ' on' : ''}`} aria-pressed={spin}
            onClick={() => { setSpin(!spin); api.current?.setSpin(!spin) }}>Turntable</button>
        </div>
        <div className="v3d-row" aria-label="Camera views">
          {VIEWS.map(([v, label]) => (
            <button key={v} type="button" className="v3d-btn" onClick={() => api.current?.view(v)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="v3d-panel v3d-spec">
        <VehicleSpecSheet vehicle={vehicle} unitSystem={unitSystem} />
      </div>
    </div>,
    document.body,
  )
}
