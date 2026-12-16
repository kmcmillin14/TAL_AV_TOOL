'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '@/src/design-system/components/Icon'
import VehicleSpecSheet from './VehicleSpecSheet'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { UnitSystem } from '@/src/lib/utils/units'
import { units } from '@/src/lib/utils/units'
import { lengthDisplay, showIn } from '@/src/lib/vehicleDisplay'
import type { SceneApi, ViewName } from './vehicleScene'

/** *View in 3D* button + its viewer. Renders nothing for a vehicle without `display.model3d`. */
export function View3DButton({ vehicle, unitSystem, className = 'v3d-chip' }: {
  vehicle: Vehicle; unitSystem: UnitSystem; className?: string
}) {
  const [open, setOpen] = useState(false)
  if (!vehicle.display.model3d) return null
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Icon name="cube" size={13} /> View in 3D
      </button>
      {open && <Vehicle3DViewer vehicle={vehicle} unitSystem={unitSystem} onClose={() => setOpen(false)} />}
    </>
  )
}

// Labels only — the camera positions live in vehicleScene (kept out of this module so the card
// grid never loads three.js).
const VIEWS: [ViewName, string][] = [['iso', '¾'], ['side', 'Side'], ['front', 'Forks'], ['rear', 'Rear'], ['top', 'Top']]
type Toggle = 'setPallet' | 'setDims' | 'setSpin'

/**
 * Full-screen *View in 3D* for a vehicle with `display.model3d` (spec: Step 2 — View in 3D).
 * The three.js scene (`vehicleScene`) is imported on open, so the card grid never loads it.
 */
function Vehicle3DViewer({ vehicle, unitSystem, onClose }: { vehicle: Vehicle; unitSystem: UnitSystem; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const api = useRef<SceneApi | null>(null)
  /** Loading or error text; null once the model is up. */
  const [status, setStatus] = useState<string | null>('Loading the 3D model…')
  const [canLift, setCanLift] = useState(false)
  const [liftIn, setLiftIn] = useState(0)
  /** Where the user put the slider; the thumb stays there until the mast catches up. */
  const [aim, setAim] = useState<number | null>(null)
  if (aim !== null && aim === liftIn) setAim(null)
  const [on, setOn] = useState<Record<Toggle, boolean>>({ setPallet: true, setDims: false, setSpin: true })

  const c = vehicle.calc
  const maxLiftFt = c.maxLiftHeightFt ?? 0
  const freeLiftFt = c.freeLiftHeightFt ?? 0
  const inLabel = (inches: number) => `${showIn(inches, unitSystem)} ${units.dimension.label(unitSystem)}`

  // A native modal <dialog>: the page behind is inert, focus moves in (to Close) and Esc cancels.
  // Focus goes back to the *View in 3D* button on close.
  useEffect(() => {
    const d = dialogRef.current, opener = document.activeElement as HTMLElement | null
    d?.showModal()
    return () => { d?.close(); opener?.focus() }
  }, [])

  useEffect(() => {
    let live = true
    const len = (ft: number | null | undefined) => (ft ? lengthDisplay(ft, unitSystem) : undefined)
    import('./vehicleScene').then(({ createScene }) => {
      if (!live || !stageRef.current) return
      api.current = createScene(stageRef.current, {
        src: vehicle.display.model3d!.src, maxLiftFt, freeLiftFt,
        dims: { length: len(c.lengthFt), width: len(c.widthFt), height: len(c.heightFt), forks: len(c.sim?.forkLengthFt) },
        onLift: setLiftIn,
        onSpin: spin => setOn(s => ({ ...s, setSpin: spin })),
        onReady: lift => { if (live) { setCanLift(lift); setStatus(null) } },
        onError: msg => { if (live) setStatus(msg) },
        onProgress: f => { if (live) setStatus(`Loading the 3D model… ${Math.round(f * 100)}%`) },
      })
    }).catch(() => { if (live) setStatus('The 3D viewer could not start. It needs a browser with WebGL.') })
    return () => { live = false; api.current?.dispose(); api.current = null }
    // The scene is built once per open; unit changes only relabel the spec panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The fork-height readout re-renders this view while the mast moves; the spec panel doesn't change.
  const spec = useMemo(() => <VehicleSpecSheet vehicle={vehicle} unitSystem={unitSystem} />, [vehicle, unitSystem])
  const toggle = (k: Toggle) => { const v = !on[k]; setOn(s => ({ ...s, [k]: v })); api.current?.[k](v) }
  const toggles: [Toggle, string][] = [['setPallet', 'Pallet'], ['setDims', 'Dimensions'], ['setSpin', 'Turntable']]
  const stage = liftIn <= freeLiftFt * 12
    ? `Free-lift: the carriage rises alone up to ${inLabel(freeLiftFt * 12)}.`
    : `Mast extending: inner stages up ${inLabel(liftIn - freeLiftFt * 12)}.`

  return createPortal(
    <dialog
      ref={dialogRef} className="v3d-overlay" aria-label={`${vehicle.name} in 3D`}
      onCancel={e => { e.preventDefault(); onClose() }}
    >
      <div className="v3d-stage" ref={stageRef} />
      {status && <div className="v3d-status">{status}</div>}

      <div className="v3d-panel v3d-controls">
        <div className="v3d-head">
          <h2>{vehicle.name}<small>Drag to turn · scroll or pinch to zoom</small></h2>
          <button type="button" className="cmp-close" aria-label="Close 3D view" onClick={onClose}>
            <Icon name="x" size={16} />
          </button>
        </div>
        {canLift && (
          <div className="v3d-lift">
            <label htmlFor="v3d-h">Fork height</label>
            <output>{inLabel(liftIn)}</output>
            <input
              id="v3d-h" type="range" min={0} max={Math.round(maxLiftFt * 12)} step={1} value={aim ?? liftIn}
              onChange={e => { setAim(+e.target.value); api.current?.setLift(+e.target.value / 12) }}
            />
            {freeLiftFt > 0 && <p>{stage}</p>}
          </div>
        )}
        <div className="v3d-row">
          {canLift && <button type="button" className="btn primary sm" onClick={() => { setAim(null); api.current?.runCycle() }}>Run a lift cycle</button>}
          {toggles.map(([k, label]) => (
            <button key={k} type="button" className={`btn ghost sm${on[k] ? ' is-on' : ''}`} aria-pressed={on[k]} onClick={() => toggle(k)}>
              {label}
            </button>
          ))}
        </div>
        <div className="v3d-row" aria-label="Camera views">
          {VIEWS.map(([v, label]) => (
            <button key={v} type="button" className="btn ghost sm" onClick={() => api.current?.view(v)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="v3d-panel v3d-spec">
        {spec}
      </div>
    </dialog>,
    document.body,
  )
}
