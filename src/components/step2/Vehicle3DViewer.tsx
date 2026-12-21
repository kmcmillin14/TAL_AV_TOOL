'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon, { type IconName } from '@/src/design-system/components/Icon'
import VehicleSpecSheet from './VehicleSpecSheet'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { UnitSystem } from '@/src/lib/utils/units'
import { units } from '@/src/lib/utils/units'
import { lengthDisplay, showIn, sizeDisplay } from '@/src/lib/vehicleDisplay'
import { aisleClearance, B56_5_RULE, type AisleLanes } from '@/src/calc/aisleClearance'
import type { DimText, LoadKind, SceneApi, ViewName } from './vehicleScene'

/** *View in 3D* button + its viewer. Renders nothing for a vehicle without `display.model3d`. */
export function View3DButton({ vehicle, unitSystem, className = 'v3d-chip' }: {
  vehicle: Vehicle; unitSystem: UnitSystem; className?: string
}) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  if (!vehicle.display.model3d) return null
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Icon name="cube" size={13} /> View in 3D
      </button>
      {open && <Vehicle3DViewer vehicle={vehicle} unitSystem={unitSystem} onClose={close} />}
    </>
  )
}

// Labels only — the camera positions live in vehicleScene (kept out of this module so the card
// grid never loads three.js).
const VIEWS: [ViewName, string, string][] = [
  ['iso', '¾', 'Three-quarter view'], ['side', 'Side', 'Side view'], ['front', 'Front', 'Front view'],
  ['rear', 'Rear', 'Rear view'], ['top', 'Top', 'Top view'],
]
type Toggle = 'setLoad' | 'setDims' | 'setSpin' | 'setPan'

/** Dimension labels in the user's units; a pallet truck's forks at `forkIn` (default: as drawn). */
function dimText(v: Vehicle, unit: UnitSystem, forkIn = v.display.model3d?.forkLengthIn): DimText {
  const c = v.calc, base = v.display.model3d?.forkLengthIn
  const len = (ft: number | null | undefined) => (ft ? lengthDisplay(ft, unit) : undefined)
  const dFt = forkIn && base ? (forkIn - base) / 12 : 0
  return {
    length: len(c.lengthFt && c.lengthFt + dFt), width: len(c.widthFt), height: len(c.heightFt),
    forks: len(forkIn ? forkIn / 12 : c.sim?.forkLengthFt),
  }
}

/** What rides on the vehicle in the viewer: a pallet for a pallet truck, a tote for a tote carrier. */
function loadKind(v: Vehicle): LoadKind {
  if (v.payloadTypes.includes('Standard Pallet')) return 'pallet'
  if (v.payloadTypes.includes('Tote')) return 'tote'
  return null
}

/**
 * *View in 3D* for a vehicle with `display.model3d` (spec: Step 2 — View in 3D). It fills the window
 * below the app header and step bar, which stay visible and usable; ✕ or Esc closes it.
 * The three.js scene (`vehicleScene`) is imported on open, so the card grid never loads it.
 */
function Vehicle3DViewer({ vehicle, unitSystem, onClose }: { vehicle: Vehicle; unitSystem: UnitSystem; onClose: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const api = useRef<SceneApi | null>(null)
  const specOpenRef = useRef(false)
  /** Loading or error text; null once the model is up. */
  const [status, setStatus] = useState<string | null>('Loading the 3D model…')
  const [canLift, setCanLift] = useState(false)
  const [liftIn, setLiftIn] = useState(0)
  /** Where the user put the slider; the thumb stays there until the mast catches up. */
  const [aim, setAim] = useState<number | null>(null)
  if (aim !== null && aim === liftIn) setAim(null)
  const load = loadKind(vehicle)
  const [on, setOn] = useState<Record<Toggle, boolean>>({ setLoad: false, setDims: true, setSpin: true, setPan: false })
  /** Other vehicles with a 3D model, to park beside this one (*Compare with*); fetched on open. */
  const [others, setOthers] = useState<Vehicle[]>([])
  const [cmpId, setCmpId] = useState('')
  useEffect(() => {
    let live = true
    fetch('/api/vehicles').then(r => (r.ok ? r.json() : [])).then((list: Vehicle[]) => {
      if (live && Array.isArray(list)) setOthers(list.filter(v => v.id !== vehicle.id && v.display.model3d))
    }).catch(() => {})
    return () => { live = false }
  }, [vehicle.id])
  /** The spec pane starts folded away so the model has the whole view. */
  const [specOpen, setSpecOpen] = useState(false)

  const c = vehicle.calc
  // A forklift lifts to its max height; a lift table raises its deck by its stroke.
  const maxLiftFt = c.maxLiftHeightFt ?? c.liftStrokeFt ?? 0
  const liftLabel = c.liftClass === 'lift_table' ? 'Deck height' : 'Fork height'
  const freeLiftFt = c.freeLiftHeightFt ?? 0
  // Standard fork lengths (a pallet truck): the model is drawn at one and stretched to the others.
  const m3 = vehicle.display.model3d!
  const forkBase = m3.forkLengthIn
  const forkLengths = forkBase ? m3.forkLengthsIn ?? [] : []
  const [forkIn, setForkIn] = useState(forkBase)
  // Dimension labels follow the Imperial / Metric switch (and the fork length) without rebuilding the scene.
  const dims = useMemo(() => dimText(vehicle, unitSystem, forkIn), [vehicle, unitSystem, forkIn])
  const dimsRef = useRef(dims)
  useEffect(() => { dimsRef.current = dims; api.current?.setDimText(dims) }, [dims])
  const showCompare = (id: string) => {
    const v = others.find(o => o.id === id)
    api.current?.setCompare(v?.display.model3d?.src ?? null, v && {
      main: `${vehicle.name}\n${sizeDisplay(c, unitSystem)}`, other: `${v.name}\n${sizeDisplay(v.calc, unitSystem)}`,
      dims: dimText(v, unitSystem),
    })
  }
  const pickCompare = (id: string) => { setCmpId(id); showCompare(id) }
  // Relabel the size tags when the units change.
  useEffect(() => { if (cmpId) showCompare(cmpId) }, [unitSystem]) // eslint-disable-line react-hooks/exhaustive-deps
  const inLabel = (inches: number) => `${showIn(inches, unitSystem)} ${units.dimension.label(unitSystem)}`

  // B56.5 aisle (toolbar): the clearance the vehicle's speed needs, one- or two-way, on the floor.
  const [aisleOn, setAisleOn] = useState(false)
  const [lanes, setLanes] = useState<AisleLanes>('one')
  const [slow, setSlow] = useState(false)
  const ratedFps = c.speedLoadedFps
  // The envelope is the wider of the vehicle and, when shown, its pallet (40 in across the forks).
  const palletWider = on.setLoad && load === 'pallet' && 40 > c.widthFt * 12
  const envelopeIn = palletWider ? 40 : c.widthFt * 12
  // Two-way, the compared vehicle (if any) drives the passing lane; otherwise a second one of these.
  const passer = others.find(o => o.id === cmpId)
  const passEnvelopeIn = passer ? passer.calc.widthFt * 12 : envelopeIn
  const fastest = Math.max(ratedFps, passer?.calc.speedLoadedFps ?? 0)
  const canRunFast = fastest >= B56_5_RULE.thresholdFps
  const ac = aisleClearance(envelopeIn, slow ? 0 : fastest, lanes, passEnvelopeIn)
  const mps = (fps: number) => units.distance.toMetric(fps).toFixed(1)
  const working = lanes === 'two'
    ? `${passEnvelopeIn === envelopeIn ? `2 × ${inLabel(envelopeIn)}` : `${inLabel(envelopeIn)} + ${inLabel(passEnvelopeIn)}`} + 3 × ${inLabel(ac.clearanceIn)}`
    : `${inLabel(envelopeIn)} + 2 × ${inLabel(ac.clearanceIn)}`
  useEffect(() => {
    api.current?.setAisle(aisleOn ? {
      envelopeFt: ac.envelopeIn / 12, passEnvelopeFt: ac.passEnvelopeIn / 12, clearanceFt: ac.clearanceIn / 12, lanes,
      text: { clearance: inLabel(ac.clearanceIn), aisle: `${inLabel(ac.aisleIn)} aisle` },
    } : null)
  }, [aisleOn, ac.envelopeIn, ac.passEnvelopeIn, ac.clearanceIn, ac.aisleIn, lanes, unitSystem, status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Sits under the sticky app header + step bar (.hero-bar), which stay in view. Focus moves to ✕ and
  // returns to *View in 3D* on close; Esc closes; the page behind doesn't scroll while it is open.
  useEffect(() => {
    const root = rootRef.current, opener = document.activeElement as HTMLElement | null
    const bar = document.querySelector('.hero-bar')
    // The page is drawn at --root-zoom (globals.css); a measured position is in screen pixels, so divide.
    const zoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--root-zoom')) || 1
    const place = () => root?.style.setProperty('--v3d-top', `${Math.max(0, bar?.getBoundingClientRect().bottom ?? 0) / zoom}px`)
    place()
    const ro = bar ? new ResizeObserver(place) : null
    if (bar) ro!.observe(bar)
    // Esc folds the spec pane first, then closes the viewer.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (specOpenRef.current) setSpecOpen(false)
      else onClose()
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      ro?.disconnect(); document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow; opener?.focus()
    }
  }, [onClose])

  useEffect(() => {
    let live = true
    import('./vehicleScene').then(({ createScene }) => {
      if (!live || !stageRef.current) return
      api.current = createScene(stageRef.current, {
        src: m3.src, forkLengthIn: forkBase, load, maxLiftFt, freeLiftFt,
        dims: dimsRef.current,
        onLift: setLiftIn,
        onSpin: spin => setOn(s => ({ ...s, setSpin: spin })),
        onReady: lift => { if (live) { setCanLift(lift); setStatus(null); api.current?.setDims(true) } },
        onError: msg => { if (live) setStatus(msg) },
        onProgress: f => { if (live) setStatus(`Loading the 3D model… ${Math.round(f * 100)}%`) },
      })
    }).catch(() => { if (live) setStatus('The 3D viewer could not start. It needs a browser with WebGL.') })
    return () => { live = false; api.current?.dispose(); api.current = null }
    // The scene is built once per open; a unit change relabels it through setDimText.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { specOpenRef.current = specOpen }, [specOpen])

  // The fork-height readout re-renders this view while the mast moves; the spec panel doesn't change.
  const spec = useMemo(() => <VehicleSpecSheet vehicle={vehicle} unitSystem={unitSystem} />, [vehicle, unitSystem])
  const toggle = (k: Toggle) => { const v = !on[k]; setOn(s => ({ ...s, [k]: v })); api.current?.[k](v) }
  const loadName = load === 'tote' ? 'tote' : 'pallet'
  const toggles: [Toggle, IconName, string][] = [
    ...(load ? [['setLoad', 'box', `Show the ${loadName}`] as [Toggle, IconName, string]] : []),
    ['setDims', 'ruler', 'Show dimensions'],
    ['setSpin', 'rotate', 'Turntable'],
    ['setPan', 'move', 'Pan (drag to move the view)'],
  ]
  const stage = liftIn <= freeLiftFt * 12
    ? `Free-lift: the carriage rises alone up to ${inLabel(freeLiftFt * 12)}.`
    : `Mast extending: inner stages up ${inLabel(liftIn - freeLiftFt * 12)}.`

  return createPortal(
    <div ref={rootRef} className="v3d-overlay" role="dialog" aria-label={`${vehicle.name} in 3D`}>
      <div className="v3d-stage" ref={stageRef} />
      {status && <div className="v3d-status">{status}</div>}

      <div className="v3d-panel v3d-controls">
        <div className="v3d-head">
          <h2>{vehicle.name}<small>Drag to turn · right-drag to pan · scroll or pinch to zoom</small></h2>
          <button ref={closeRef} type="button" className="cmp-close" aria-label="Close 3D view" title="Close (Esc)" onClick={onClose}>
            <Icon name="x" size={16} />
          </button>
        </div>
        {canLift && (
          <div className="v3d-lift">
            <label htmlFor="v3d-h">{liftLabel}</label>
            <output>{inLabel(liftIn)}</output>
            <input
              id="v3d-h" type="range" min={0} max={Math.round(maxLiftFt * 12)} step={1} value={aim ?? liftIn}
              onChange={e => { setAim(+e.target.value); api.current?.setLift(+e.target.value / 12) }}
            />
            {freeLiftFt > 0 && <p>{stage}</p>}
          </div>
        )}
        {forkLengths.length > 1 && (
          <div className="v3d-forks" role="group" aria-label="Fork length">
            <span>Fork length ({units.dimension.label(unitSystem)})</span>
            <div className="seg-toggle">
              {forkLengths.map(n => (
                <button key={n} type="button" className={`seg-btn${n === forkIn ? ' on' : ''}`} aria-pressed={n === forkIn}
                  onClick={() => { setForkIn(n); api.current?.setForkLength(n) }}>
                  {showIn(n, unitSystem)}
                </button>
              ))}
            </div>
          </div>
        )}
        {aisleOn && (
          <div className="v3d-aisle" role="group" aria-label="Aisle clearance, ANSI B56.5">
            <span>Aisle clearance · ANSI B56.5</span>
            <div className="seg-toggle">
              {([['one', 'One-way'], ['two', 'Two-way']] as const).map(([k, l]) => (
                <button key={k} type="button" className={`seg-btn${lanes === k ? ' on' : ''}`} aria-pressed={lanes === k} onClick={() => setLanes(k)}>{l}</button>
              ))}
            </div>
            {canRunFast && (
              <div className="seg-toggle">
                {([[false, `Full speed · ${mps(fastest)} m/s`], [true, `Below ${mps(B56_5_RULE.thresholdFps)} m/s`]] as const).map(([k, l]) => (
                  <button key={String(k)} type="button" className={`seg-btn${slow === k ? ' on' : ''}`} aria-pressed={slow === k} onClick={() => setSlow(k)}>{l}</button>
                ))}
              </div>
            )}
            <dl>
              <dt>Clearance</dt><dd>{inLabel(ac.clearanceIn)} per side</dd>
              <dt>Aisle width</dt><dd><b>{inLabel(ac.aisleIn)}</b> <small>({lengthDisplay(Math.round(ac.aisleIn / 1.2) / 10, unitSystem)})</small></dd>
            </dl>
            <p>
              {working}{palletWider ? ' (pallet wider than the vehicle)' : ''}.{' '}
              {ac.fullSpeed
                ? `At or above ${mps(B56_5_RULE.thresholdFps)} m/s: ${inLabel(B56_5_RULE.fullSpeedIn)} per side.`
                : `Below ${mps(B56_5_RULE.thresholdFps)} m/s: ${inLabel(B56_5_RULE.lowSpeedIn)} per side${canRunFast ? '' : ` (top speed ${mps(fastest)} m/s)`}.`}
            </p>
          </div>
        )}
        {others.length > 0 && !status && (
          <div className="v3d-compare">
            <label htmlFor="v3d-cmp">Compare with</label>
            <select id="v3d-cmp" value={cmpId} onChange={e => pickCompare(e.target.value)}>
              <option value="">None</option>
              {others.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
            {cmpId && (
              <button type="button" className="cmp-close" aria-label="Stop comparing" title="Stop comparing"
                onClick={() => pickCompare('')}>
                <Icon name="x" size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Icon toolbar: actions and toggles, the camera views, then the spec pane. Each button names
          itself on hover or keyboard focus (data-tip, globals.css). */}
      <div className="v3d-panel v3d-toolbar" role="toolbar" aria-label="3D view tools">
        {canLift && (
          <button type="button" className="v3d-tool" aria-label="Run a lift cycle" data-tip="Run a lift cycle"
            onClick={() => { setAim(null); api.current?.runCycle() }}>
            <Icon name="play" size={17} />
          </button>
        )}
        {toggles.map(([k, icon, label]) => (
          <button key={k} type="button" className={`v3d-tool${on[k] ? ' is-on' : ''}`} aria-pressed={on[k]}
            aria-label={label} data-tip={label} onClick={() => toggle(k)}>
            <Icon name={icon} size={17} />
          </button>
        ))}
        <button type="button" className={`v3d-tool${aisleOn ? ' is-on' : ''}`} aria-pressed={aisleOn}
          aria-label="Aisle clearance (B56.5)" data-tip="Aisle clearance (B56.5)" onClick={() => setAisleOn(a => !a)}>
          <Icon name="aisle" size={17} />
        </button>
        <span className="v3d-sep" aria-hidden />
        {VIEWS.map(([v, short, label]) => (
          <button key={v} type="button" className="v3d-tool v3d-view" aria-label={label} data-tip={label} onClick={() => api.current?.view(v)}>
            {v === 'iso' ? <Icon name="cube" size={17} /> : short}
          </button>
        ))}
        <span className="v3d-sep" aria-hidden />
        <button type="button" className={`v3d-tool v3d-view${specOpen ? ' is-on' : ''}`} aria-pressed={specOpen} aria-controls="v3d-spec"
          data-tip={specOpen ? 'Hide specs' : 'Show specs'} onClick={() => setSpecOpen(o => !o)}>
          Specs
        </button>
      </div>

      {specOpen && (
        <div id="v3d-spec" className="v3d-panel v3d-spec">
          {spec}
        </div>
      )}
    </div>,
    document.body,
  )
}
