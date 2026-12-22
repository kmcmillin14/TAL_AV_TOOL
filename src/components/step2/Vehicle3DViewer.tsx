'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useParams } from 'next/navigation'
import { getProject } from '@/src/lib/storage'
import Icon, { type IconName } from '@/src/design-system/components/Icon'
import VehicleSpecSheet from './VehicleSpecSheet'
import type { Topper3d, Vehicle } from '@/src/lib/vehicleLibrary'
import type { UnitSystem } from '@/src/lib/utils/units'
import { units } from '@/src/lib/utils/units'
import { lengthDisplay, loadDims, showIn, sizeDisplay } from '@/src/lib/vehicleDisplay'
import { aisleClearance, B56_5_RULE, type AisleLanes } from '@/src/calc/aisleClearance'
import RouteBar, { type RouteClock } from './RouteBar'
import { MAX_CARTS, trainLengthFt, type CartSteer } from '@/src/calc/cartTrain'
import type { TurnKind } from '@/src/calc/driveRoute'
import type { DimText, LoadKind, LoadSize, Motion, RouteInfo, SceneApi, ViewName } from './vehicleScene'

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
type Pop = 'lift' | 'topper' | 'load' | 'carts' | 'aisle' | 'compare'
/** The standard load drawn when no size is chosen (in). */
const STANDARD: Record<'pallet' | 'tote', LoadSize> = {
  pallet: { lengthIn: 48, widthIn: 40, heightIn: 48 }, tote: { lengthIn: 24, widthIn: 16, heightIn: 12 },
}

/** A row of pressable options (one chosen). */
function Seg<K extends string | boolean>({ opts, value, onPick }: { opts: readonly (readonly [K, string])[]; value: K; onPick: (k: K) => void }) {
  return (
    <div className="seg-toggle">
      {opts.map(([k, l]) => (
        <button key={String(k)} type="button" className={`seg-btn${value === k ? ' on' : ''}`} aria-pressed={value === k} onClick={() => onPick(k)}>{l}</button>
      ))}
    </div>
  )
}

/** Dimension labels in the user's units; a pallet truck's forks at `forkIn` (default: as drawn). `size`: with a
 *  topper fitted. */
function dimText(v: Vehicle, unit: UnitSystem, forkIn = v.display.model3d?.forkLengthIn, size?: { length: number; width: number; height: number }): DimText {
  const c = v.calc, base = v.display.model3d?.forkLengthIn
  const len = (ft: number | null | undefined) => (ft ? lengthDisplay(ft, unit) : undefined)
  // A pallet truck's length runs to its fork tips; a mast truck's stops at the fork face (forks apart).
  const dFt = forkIn && base && c.liftClass !== 'forklift' ? (forkIn - base) / 12 : 0
  return {
    length: len(size?.length ?? (c.lengthFt && c.lengthFt + dFt)), width: len(size?.width ?? c.widthFt), height: len(size?.height ?? c.heightFt),
    forks: len(forkIn ? forkIn / 12 : c.sim?.forkLengthFt),
  }
}

/** What rides on the vehicle in the viewer: a pallet for a pallet truck, a tote for a tote carrier. */
function loadKind(v: Vehicle): LoadKind {
  if (v.payloadTypes.includes('Standard Pallet')) return 'pallet'
  if (v.payloadTypes.includes('Tote')) return 'tote'
  return null
}

/** What its carts carry in the viewer, or undefined for a vehicle the viewer shows without carts: one that only
 *  tows (8TB50A), or tows with an option fitted (ML2, a pin topper). */
function cartLoad(v: Vehicle): LoadKind | undefined {
  if (!v.towsCarts || (loadKind(v) && !v.towingRequires)) return undefined
  return v.cartPayloads?.includes('Standard Pallet') ? 'pallet' : v.cartPayloads?.includes('Tote') ? 'tote' : null
}
/** Cart sizes to start from (in). Assumed: no TAL cart is on file. */
const CART = { lengthIn: 60, widthIn: 48, deckIn: 14, barIn: 24 }
const CART_FIELDS = [['lengthIn', 'Length', 24, 180], ['widthIn', 'Width', 18, 120], ['deckIn', 'Deck height', 8, 48], ['barIn', 'Tow bar', 6, 96]] as const

/** Why a load doesn't fit a conveyor topper, or null. */
function topperNote(t: Extract<Topper3d, { kind: 'conveyor' }>, load: LoadSize, inLabel: (inches: number) => string): string | null {
  const end = t.side === '-x'
  if ((end ? load.widthIn : load.lengthIn) > t.openingIn) return `${end ? 'Wider' : 'Longer'} than the ${inLabel(t.openingIn)} opening between this topper's guides.`
  // Loads one behind the other in a lane: along the vehicle over the front, across it over a side.
  const [first, ...rest] = t.loadsAtFt, along = end ? 0 : 2, next = rest.find(l => l[2 - along] === first[2 - along])
  const room = next ? Math.abs(next[along] - first[along]) * 12 : Infinity
  return (end ? load.lengthIn : load.widthIn) > room ? `${end ? 'Longer' : 'Wider'} than the ${inLabel(room)} each load has in this topper's lane.` : null
}

/** How the vehicle drives, for *Drive route*; null without a pivot on its model. */
function motionOf(v: Vehicle): Motion | null {
  const c = v.calc, m = v.display.model3d
  if (m?.pivotXFt == null) return null
  return {
    pivotXFt: m.pivotXFt, loadEnd: m.loadEnd, tows: !!v.towsCarts && !loadKind(v), radiusFt: c.turningRadiusFt ?? 0,
    speedFps: c.speedLoadedFps, reverseFps: c.sim?.reverseSpeedFps, accelFps2: c.sim?.accelFps2, decelFps2: c.sim?.decelFps2,
    liftFps: c.liftSpeedFps,
  }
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
  /** Something added to the view didn't load; the rest carries on. */
  const [notice, setNotice] = useState<string | null>(null)
  const [canLift, setCanLift] = useState(false)
  const [liftIn, setLiftIn] = useState(0)
  /** Where the user put the slider; the thumb stays there until the mast catches up. */
  const [aim, setAim] = useState<number | null>(null)
  if (aim !== null && aim === liftIn) setAim(null)
  const ownLoad = loadKind(vehicle), towLoad = cartLoad(vehicle), canTow = towLoad !== undefined
  // Carts (toolbar pop-up): how many, how they steer, and their size. While they show, they carry the load.
  const [carts, setCarts] = useState(0)
  const [steer, setSteer] = useState<CartSteer>('fixed')
  const [cart, setCart] = useState(CART)
  const towing = canTow && carts > 0
  const load = towing || !ownLoad ? towLoad ?? ownLoad : ownLoad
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
  /** The compared vehicle's lift (ft, 0 = none): the fork-height slider runs to the taller of the two. */
  const [cmpMaxFt, setCmpMaxFt] = useState(0)
  /** The toolbar pop-up that is open (one at a time), and where its button sits (px from the left). */
  const [pop, setPop] = useState<{ id: Pop; x: number } | null>(null)
  const popRef = useRef(pop)
  useEffect(() => { popRef.current = pop }, [pop])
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
  // Topper (toolbar pop-up): a top fitted to the vehicle, working with a floor conveyor or a cart.
  const toppers = m3.toppers ?? []
  const [topperId, setTopperId] = useState('')
  const topper = toppers.find(t => t.id === topperId) ?? null
  const topSize = topper?.kind === 'conveyor' ? topper.sizeFt : undefined, topTote = topper?.kind === 'conveyor' ? topper.toteIn : undefined
  const dims = useMemo(() => {
    const top = vehicle.display.model3d?.toppers?.find(t => t.id === topperId)
    return dimText(vehicle, unitSystem, forkIn, top?.kind === 'conveyor' ? top.sizeFt : undefined)
  }, [vehicle, unitSystem, forkIn, topperId])
  const dimsRef = useRef(dims)
  useEffect(() => { dimsRef.current = dims; api.current?.setDimText(dims) }, [dims])
  const showCompare = (id: string) => {
    const v = others.find(o => o.id === id)
    api.current?.setCompare(v?.display.model3d?.src ?? null, v && {
      main: `${vehicle.name}\n${sizeDisplay(c, unitSystem)}`, other: `${v.name}\n${sizeDisplay(v.calc, unitSystem)}`,
      dims: dimText(v, unitSystem), load: loadKind(v),
      maxLiftFt: v.calc.maxLiftHeightFt ?? v.calc.liftStrokeFt ?? 0, freeLiftFt: v.calc.freeLiftHeightFt ?? 0, motion: motionOf(v),
    })
  }
  const pickCompare = (id: string) => { setCmpId(id); showCompare(id) }
  // Relabel the size tags when the units change.
  useEffect(() => { if (cmpId) showCompare(cmpId) }, [unitSystem]) // eslint-disable-line react-hooks/exhaustive-deps
  const inLabel = (inches: number) => `${showIn(inches, unitSystem)} ${units.dimension.label(unitSystem)}`

  // Load (toolbar pop-up): the standard pallet / tote, one of the project's own loads (Step 1), or a typed
  // size. Display only; both vehicles carry it.
  const params = useParams<{ id?: string }>()
  const [projectLoads] = useState(() => {
    const p = params?.id ? getProject(params.id) : null
    return (p?.loads ?? []).filter(l => l.lengthIn && l.widthIn && l.heightIn)
  })
  const [loadPick, setLoadPick] = useState('std')
  const [custom, setCustom] = useState<LoadSize>(STANDARD[load === 'tote' ? 'tote' : 'pallet'])
  const picked = projectLoads.find(l => l.id === loadPick)
  const loadSize: LoadSize | null = loadPick === 'custom' ? custom
    : picked ? { lengthIn: picked.lengthIn!, widthIn: picked.widthIn!, heightIn: picked.heightIn! } : topTote ?? null
  const loadShown = load ? loadSize ?? STANDARD[load] : null
  // The size picked, if any: the scene falls back to each vehicle's own standard load.
  const pickedSize = loadPick === 'std' ? null : loadSize
  useEffect(() => { api.current?.setLoadSize(pickedSize) }, [pickedSize?.lengthIn, pickedSize?.widthIn, pickedSize?.heightIn, status]) // eslint-disable-line react-hooks/exhaustive-deps
  const pickLoad = (id: string | null) => {
    if (id) setLoadPick(id)
    if (!!id !== on.setLoad) toggle('setLoad')
  }
  // Does it fit? Forks: overhang past the tips. A top deck: larger than the vehicle's footprint.
  const forkLenIn = forkIn ?? (c.sim?.forkLengthFt ?? 0) * 12
  const loadNote = !loadShown || (canTow && !towing && !ownLoad) ? null
    : topper?.kind === 'conveyor' ? topperNote(topper, loadShown, inLabel)
    : towing ? (loadShown.lengthIn > cart.lengthIn || loadShown.widthIn > cart.widthIn ? 'Larger than the cart\'s deck.' : null)
    : load === 'pallet' && c.liftClass !== 'floor' && forkLenIn > 0
      ? (loadShown.lengthIn > forkLenIn ? `Overhangs the fork tips by ${inLabel(loadShown.lengthIn - forkLenIn)}.` : null)
      : loadShown.lengthIn > (c.lengthFt ?? Infinity) * 12 || loadShown.widthIn > c.widthFt * 12 ? 'Larger than the vehicle\'s footprint.' : null

  // Drive route (toolbar): a short pick on a timeline. The aisle bands step aside while it shows — the
  // clearance travels with the vehicle instead.
  const [routeOn, setRouteOn] = useState(false)
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null)
  const [pickFt, setPickFt] = useState(0)
  const [turn, setTurn] = useState<TurnKind>('pick')
  // Radius turn: the vehicle file's turning radius; one that spins in place (0) has none, so 4 ft stands in.
  const ownRadius = c.turningRadiusFt || null
  const [radiusFt, setRadiusFt] = useState(ownRadius ?? 4)
  // A train needs a wider corner than the vehicle alone: 10 ft to start, its own to change.
  const [trainRadiusFt, setTrainRadiusFt] = useState(10)
  const cornerFt = towing ? trainRadiusFt : radiusFt
  const spaceName = towing && turn !== 'pick' ? 'Minimum aisle' : turn === 'radius' ? 'Lane through the turn' : turn === 'about' ? '180° turn aisle' : towing || (topper?.kind === 'conveyor' && topper.side !== '-x') ? 'Aisle at the stop' : 'Right-angle aisle'
  useEffect(() => {
    api.current?.setTrain(towing ? {
      count: carts, steer, lengthFt: cart.lengthIn / 12, widthFt: cart.widthIn / 12, deckFt: cart.deckIn / 12, barFt: cart.barIn / 12,
      load: towLoad ?? null, pin: !!vehicle.towingRequires,
    } : null)
  }, [towing, carts, steer, cart, status]) // eslint-disable-line react-hooks/exhaustive-deps
  const pickCarts = (n: number) => {
    setCarts(n)
    if (n && !carts && towLoad && !on.setLoad) toggle('setLoad')
  }
  const [rate, setRate] = useState(1)
  const clockRef = useRef<RouteClock>(null)
  const canRoute = motionOf(vehicle) !== null
  // Pick heights worth showing: the floor, halfway and the top (a vehicle that stacks).
  const pickHeights = c.liftClass === 'forklift' && maxLiftFt > 2 ? [0, Math.round(maxLiftFt / 2), Math.floor(maxLiftFt - 0.34)] : []

  // B56.5 aisle (toolbar): the clearance the vehicle's speed needs, one- or two-way, on the floor.
  const [aisleMode, setAisleMode] = useState<'off' | AisleLanes>('off')
  const aisleOn = aisleMode !== 'off', lanes: AisleLanes = aisleMode === 'two' ? 'two' : 'one'
  const [slow, setSlow] = useState(false)
  const ratedFps = c.speedLoadedFps
  // The envelope is the wider of the vehicle and, when shown, its pallet (40 in across the forks).
  const bodyIn = Math.max((topSize?.width ?? c.widthFt) * 12, towing ? cart.widthIn : 0)
  const loadWider = on.setLoad && !!loadShown && (towing || !!ownLoad) && loadShown.widthIn > bodyIn
  const envelopeIn = loadWider ? loadShown!.widthIn : bodyIn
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
    api.current?.setAisle(aisleOn && !routeOn ? {
      envelopeFt: ac.envelopeIn / 12, passEnvelopeFt: ac.passEnvelopeIn / 12, clearanceFt: ac.clearanceIn / 12, lanes,
      text: { clearance: inLabel(ac.clearanceIn), aisle: `${inLabel(ac.aisleIn)} aisle` },
    } : null)
  }, [aisleOn, routeOn, ac.envelopeIn, ac.passEnvelopeIn, ac.clearanceIn, ac.aisleIn, lanes, unitSystem, status]) // eslint-disable-line react-hooks/exhaustive-deps

  // The floor conveyor or cart shows on the turntable (unless an aisle or a second vehicle needs its floor) and in a route.
  const stationOn = !!topper && (routeOn || (!aisleOn && !cmpId))
  useEffect(() => { api.current?.setStation(stationOn) }, [stationOn])
  const transferSec = vehicle.transferMethods.find(t => t.method === 'Conveyor')?.unloadTimeSec
  useEffect(() => { api.current?.setTopper(topper, transferSec) }, [topper, transferSec])
  const dimsBeforeTop = useRef(false)
  const pickTopper = (id: string) => {
    leaveRoute(); setPop(null); setTopperId(id)
    if (id && !topperId) dimsBeforeTop.current = on.setDims
    if (id ? on.setDims : dimsBeforeTop.current && !on.setDims) toggle('setDims')
    // A conveyor needs something to hand over.
    if (toppers.find(t => t.id === id)?.kind === 'conveyor' && !on.setLoad) toggle('setLoad')
  }

  useEffect(() => {
    api.current?.setRoute(routeOn ? { turn, radiusFt: cornerFt, pickFt, spaceText: ft => `${inLabel(ft * 12)} ${towing && turn !== 'pick' ? 'minimum aisle' : turn === 'radius' ? 'lane' : 'aisle'}` } : null)
  }, [routeOn, turn, cornerFt, pickFt, towing, unitSystem]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (routeOn && !matchMedia('(prefers-reduced-motion: reduce)').matches) api.current?.playRoute(true)
  }, [routeOn, turn])
  // A route starts without the vehicle's size labels, which would ride along over the path; the ruler brings
  // them up, and leaving the route puts them back as they were.
  const dimsBefore = useRef(false)
  const endRoute = () => { setRouteOn(false); if (dimsBefore.current && !on.setDims) toggle('setDims') }
  const startRoute = () => {
    setPop(null); setAim(null)
    if (routeOn) { endRoute(); return }
    setRouteOn(true); dimsBefore.current = on.setDims
    if (on.setDims) toggle('setDims')
    // A pick needs something to pick: show the load (it can be turned off again).
    setOn(s => ({ ...s, setSpin: false })); if (load && !on.setLoad) toggle('setLoad')
  }
  /** The lift tools work on the turntable: leave the route first. */
  const leaveRoute = () => { if (routeOn) { api.current?.setRoute(null); endRoute() } }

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
    // Esc closes an open toolbar pop-up first, then folds the spec pane, then closes the viewer.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (popRef.current) setPop(null)
      else if (specOpenRef.current) setSpecOpen(false)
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
        src: m3.src, forkLengthIn: forkBase, load: ownLoad, maxLiftFt, freeLiftFt, motion: motionOf(vehicle),
        onRoute: setRouteInfo,
        onRouteTime: (sec, leg, pose, playing) => clockRef.current?.tick(sec, leg, pose, playing),
        dims: dimsRef.current,
        onLift: setLiftIn,
        onCompareLift: ft => setCmpMaxFt(ft),
        onSpin: spin => setOn(s => ({ ...s, setSpin: spin })),
        onReady: lift => { if (live) { setCanLift(lift); setStatus(null); api.current?.setDims(true) } },
        onError: msg => { if (live) setStatus(msg) },
        onAddFailed: what => {
          if (!live) return
          if (what === 'topper') setTopperId(''); else setCmpId('')
          setNotice(`The ${what === 'topper' ? 'topper' : 'second vehicle'} could not be loaded. Try again.`)
        },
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
  const stage = liftIn <= freeLiftFt * 12
    ? `Free-lift: the carriage rises alone up to ${inLabel(freeLiftFt * 12)}.`
    : `Mast extending: inner stages up ${inLabel(liftIn - freeLiftFt * 12)}.`
  const sliderMaxIn = Math.round(Math.max(canLift ? maxLiftFt : 0, cmpMaxFt) * 12)
  const anyLift = sliderMaxIn > 0
  const cmpVehicle = others.find(o => o.id === cmpId)
  // A pop-up opens above its own button (centred on it, kept inside the window); its button closes it.
  const openPop = (id: Pop, e: React.MouseEvent<HTMLElement>) => {
    setNotice(null)
    if (pop?.id === id) { setPop(null); return }
    const root = rootRef.current!.getBoundingClientRect(), b = e.currentTarget.getBoundingClientRect()
    const zoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--root-zoom')) || 1
    setPop({ id, x: (b.left + b.width / 2 - root.left) / zoom })
  }
  const popBtn = (id: Pop, icon: IconName, label: string, isOn = false, text?: string) => (
    <button type="button" className={`v3d-tool${isOn || pop?.id === id ? ' is-on' : ''}${text ? ' v3d-view' : ''}`}
      aria-expanded={pop?.id === id} aria-controls="v3d-pop" aria-label={label} data-tip={pop?.id === id ? undefined : label}
      onClick={e => openPop(id, e)}>
      <Icon name={icon} size={17} />{text && <span className="v3d-tool-text">{text}</span>}
    </button>
  )
  const toggleBtn = (k: Toggle, icon: IconName, label: string) => (
    <button type="button" className={`v3d-tool${on[k] ? ' is-on' : ''}`} aria-pressed={on[k]}
      aria-label={label} data-tip={label} onClick={() => toggle(k)}>
      <Icon name={icon} size={17} />
    </button>
  )

  return createPortal(
    <div ref={rootRef} className="v3d-overlay" role="dialog" aria-label={`${vehicle.name} in 3D`}>
      {/* A click on the model closes an open pop-up (the drag still turns the view). */}
      <div className="v3d-stage" ref={stageRef} onPointerDown={() => setPop(null)} />
      {status && <div className="v3d-status">{status}</div>}
      {notice && <p className="v3d-panel v3d-notice" role="alert">{notice}</p>}

      <div className="v3d-panel v3d-head">
        <h2>{vehicle.name}<small>Drag to turn · right-drag to pan · scroll or pinch to zoom</small></h2>
        <button ref={closeRef} type="button" className="cmp-close" aria-label="Close 3D view" title="Close (Esc)" onClick={onClose}>
          <Icon name="x" size={16} />
        </button>
      </div>

      {pop && (
        <div id="v3d-pop" className="v3d-panel v3d-pop" style={{ '--pop-x': `${pop.x}px` } as React.CSSProperties}
          role="group" aria-label={pop.id === 'lift' ? 'Lift and forks' : pop.id === 'topper' ? 'Topper' : pop.id === 'load' ? 'Load' : pop.id === 'carts' ? 'Carts' : pop.id === 'aisle' ? 'Aisle clearance, ANSI B56.5' : 'Compare with'}>
          {pop.id === 'lift' && (<>
            {anyLift && (
              <div className="v3d-lift">
                <label htmlFor="v3d-h">{cmpVehicle ? 'Fork height' : liftLabel}</label>
                <output>{inLabel(liftIn)}</output>
                <input
                  id="v3d-h" type="range" min={0} max={sliderMaxIn} step={1} value={aim ?? liftIn}
                  onChange={e => { leaveRoute(); setAim(+e.target.value); api.current?.setLift(+e.target.value / 12) }}
                />
                {canLift && freeLiftFt > 0 && liftIn <= maxLiftFt * 12 && <p>{stage}</p>}
                {cmpVehicle && <p>Both vehicles lift together; each stops at its own maximum.</p>}
              </div>
            )}
            {forkLengths.length > 1 && (
              <div className="v3d-forks" role="group" aria-label="Fork length">
                <span>Fork length ({units.dimension.label(unitSystem)})</span>
                <Seg opts={forkLengths.map(n => [String(n), showIn(n, unitSystem)] as const)} value={String(forkIn)}
                  onPick={k => { setForkIn(+k); api.current?.setForkLength(+k) }} />
              </div>
            )}
          </>)}
          {pop.id === 'topper' && (
            <div className="v3d-pick">
              <span>Topper</span>
              {[{ id: '', name: 'None', note: '' }, ...toppers.map(t => ({ id: t.id, name: t.name, note: t.kind === 'conveyor' ? t.loadsAtFt.length === 1 ? '1 load' : `${t.loadsAtFt.length} loads` : 'Tows a cart' }))].map(t => (
                <button key={t.id} type="button" className={`v3d-pick-row${t.id === topperId ? ' on' : ''}`} aria-pressed={t.id === topperId} onClick={() => pickTopper(t.id)}>
                  <b>{t.name}</b>{t.note && <small>{t.note}</small>}
                </button>
              ))}
              <p className="v3d-note">{topper?.kind === 'conveyor' && `Rollers at ${inLabel(topper.loadsAtFt[0][1] * 12)}. `}For illustration: fit results and prices don&apos;t include a topper.</p>
            </div>
          )}
          {pop.id === 'load' && load && (
            <div className="v3d-pick">
              <span>Load</span>
              <button type="button" className={`v3d-pick-row${!on.setLoad ? ' on' : ''}`} aria-pressed={!on.setLoad} onClick={() => pickLoad(null)}>
                <b>None</b>
              </button>
              {([['std', topTote ? 'Tote for this topper' : `Standard ${loadName}`, topTote ?? STANDARD[load]] as const,
                ...projectLoads.map(l => [l.id, l.unitType || 'Load', { lengthIn: l.lengthIn!, widthIn: l.widthIn!, heightIn: l.heightIn! }] as const),
              ]).map(([id, name, d]) => (
                <button key={id} type="button" className={`v3d-pick-row${on.setLoad && loadPick === id ? ' on' : ''}`}
                  aria-pressed={on.setLoad && loadPick === id} onClick={() => pickLoad(id)}>
                  <b>{name}</b><small>{loadDims(d, unitSystem)}</small>
                </button>
              ))}
              <button type="button" className={`v3d-pick-row${on.setLoad && loadPick === 'custom' ? ' on' : ''}`}
                aria-pressed={on.setLoad && loadPick === 'custom'} onClick={() => pickLoad('custom')}>
                <b>Custom size</b><small>{loadDims(custom, unitSystem)}</small>
              </button>
              {on.setLoad && loadPick === 'custom' && (
                <div className="v3d-size" key={unitSystem}>
                  {(['lengthIn', 'widthIn', 'heightIn'] as const).map(k => (
                    <label key={k}>
                      <span>{k === 'lengthIn' ? 'L' : k === 'widthIn' ? 'W' : 'H'}</span>
                      <input type="number" inputMode="decimal" min={1} defaultValue={showIn(custom[k], unitSystem)}
                        aria-label={`Load ${k === 'lengthIn' ? 'length' : k === 'widthIn' ? 'width' : 'height'} (${units.dimension.label(unitSystem)})`}
                        onChange={e => {
                          const v = parseFloat(e.target.value)
                          if (v > 0) setCustom(cs => ({ ...cs, [k]: unitSystem === 'metric' ? units.dimension.toImperial(v) : v }))
                        }} />
                    </label>
                  ))}
                  <em>{units.dimension.label(unitSystem)}</em>
                </div>
              )}
              {on.setLoad && loadNote && <p className="v3d-note">{loadNote}</p>}
            </div>
          )}
          {pop.id === 'carts' && (
            <div className="v3d-aisle v3d-carts">
              <span>Carts</span>
              <Seg opts={Array.from({ length: MAX_CARTS + 1 }, (_, n) => [String(n), n ? String(n) : 'None'] as const)} value={String(carts)} onPick={k => pickCarts(+k)} />
              {towing && (<>
                <Seg opts={[['fixed', '2 fixed + 2 swivel'], ['quad', 'Quad steer']] as const} value={steer} onPick={setSteer} />
                <div className="v3d-cart-size" key={unitSystem}>
                  {CART_FIELDS.map(([k, label, min, max]) => (
                    <label key={k}>{label}
                      <input type="number" inputMode="decimal" defaultValue={showIn(cart[k], unitSystem)}
                        onChange={e => {
                          const v = parseFloat(e.target.value), inches = unitSystem === 'metric' ? units.dimension.toImperial(v) : v
                          if (inches >= min && inches <= max) setCart(s => ({ ...s, [k]: inches }))
                        }} />
                      <em>{units.dimension.label(unitSystem)}</em>
                    </label>
                  ))}
                </div>
                <p>
                  {carts === 1 ? 'Cart' : 'Train'} length {lengthDisplay(Math.round(trainLengthFt({ count: carts, steer, lengthFt: cart.lengthIn / 12, widthFt: cart.widthIn / 12, barFt: cart.barIn / 12 }) * 10) / 10, unitSystem)} behind the hitch.
                  {cart === CART && ' Sizes are assumed: enter your cart\'s.'}
                  {vehicle.towingRequires && ` Tows with a ${vehicle.towingRequires} (drawn as a stand-in).`}
                </p>
              </>)}
            </div>
          )}
          {pop.id === 'aisle' && (
            <div className="v3d-aisle">
              <span>Aisle clearance · ANSI B56.5</span>
              <Seg opts={[['off', 'Off'], ['one', 'One-way'], ['two', 'Two-way']] as const} value={aisleMode} onPick={setAisleMode} />
              {aisleOn && (<>
                {canRunFast && <Seg opts={[[false, `Full speed · ${mps(fastest)} m/s`], [true, `Below ${mps(B56_5_RULE.thresholdFps)} m/s`]] as const} value={slow} onPick={setSlow} />}
                <dl>
                  <dt>Clearance</dt><dd>{inLabel(ac.clearanceIn)} per side</dd>
                  <dt>Aisle width</dt><dd><b>{inLabel(ac.aisleIn)}</b> <small>({lengthDisplay(Math.round(ac.aisleIn / 1.2) / 10, unitSystem)})</small></dd>
                </dl>
                <p>
                  {working}{loadWider ? ' (load wider than the vehicle)' : ''}.{' '}
                  {ac.fullSpeed
                    ? `At or above ${mps(B56_5_RULE.thresholdFps)} m/s: ${inLabel(B56_5_RULE.fullSpeedIn)} per side.`
                    : `Below ${mps(B56_5_RULE.thresholdFps)} m/s: ${inLabel(B56_5_RULE.lowSpeedIn)} per side${canRunFast ? '' : ` (top speed ${mps(fastest)} m/s)`}.`}
                  {lanes === 'two' && (cmpVehicle ? ` ${cmpVehicle.name} drives the passing lane.` : ' A second one drives the passing lane.')}
                </p>
              </>)}
            </div>
          )}
          {pop.id === 'compare' && (
            <div className="v3d-pick">
              <span>Compare with</span>
              {others.map(v => (
                <button key={v.id} type="button" className={`v3d-pick-row${v.id === cmpId ? ' on' : ''}`} aria-pressed={v.id === cmpId}
                  onClick={() => { pickCompare(v.id === cmpId ? '' : v.id); setPop(null) }}>
                  <b>{v.name}</b><small>{sizeDisplay(v.calc, unitSystem)}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {routeOn && routeInfo && (
        <RouteBar ref={clockRef} info={routeInfo}
          names={topper ? { in: 'Drive in', out: 'Back out', stop: 'Transfer', pick: topper.kind === 'pin' ? 'Pin up' : 'Transfer' } : undefined}
          speedText={fps => (unitSystem === 'metric' ? `${mps(fps)} m/s` : `${fps.toFixed(1)} ft/s`)}
          clearanceText={ft => inLabel(ft * 12)}
          facts={<>
            <div><dt>{spaceName}</dt><dd>{inLabel(routeInfo.spaceFt * 12)}</dd></div>
            {routeInfo.train && <div><dt>Last cart cuts in</dt><dd>{inLabel(routeInfo.train.cutInFt * 12)}</dd></div>}
          </>}
          lines={routeInfo.train && <><span className="v3d-line is-lead">Tugger center line</span><span className="v3d-line is-last">Last cart center line</span></>}
          warning={routeInfo.train?.touch
            ? 'Too tight: the vehicle and carts, or two carts, touch in this turn. Use a larger radius or a longer tow bar.' : null}
          onPlay={p => api.current?.playRoute(p, rate)} onSeek={s => api.current?.seekRoute(s)}>
          <Seg opts={[['pick', towing ? 'Stop' : 'Pick / drop'], ['radius', 'Radius turn'], ['about', '180° turn']] as const} value={turn} onPick={setTurn} />
          {(turn === 'radius' || (towing && turn === 'about')) && (
            <label className="v3d-route-pick v3d-size">Radius
              <input key={`${unitSystem}${towing}`} type="number" inputMode="decimal" min={1} step={0.5}
                defaultValue={+(unitSystem === 'metric' ? units.distance.toMetric(cornerFt) : cornerFt).toFixed(2)}
                onChange={e => {
                  const v = parseFloat(e.target.value), ft = unitSystem === 'metric' ? units.distance.toImperial(v) : v
                  if (ft >= 1 && ft <= 60) (towing ? setTrainRadiusFt : setRadiusFt)(ft)
                }} />
              <em>{units.distance.label(unitSystem)}{towing ? '' : ownRadius ? '' : ' · assumed, it spins in place'}</em>
            </label>
          )}
          {turn === 'pick' && !towing && pickHeights.length > 0 && (
            <div className="v3d-route-pick" role="group" aria-label="Pick height">Pick at
              <Seg opts={pickHeights.map(h => [String(h), h ? lengthDisplay(h, unitSystem) : 'Floor'] as const)} value={String(pickFt)} onPick={k => setPickFt(+k)} />
            </div>
          )}
          <Seg opts={[['1', '1×'], ['3', '3×']] as const} value={String(rate) as '1' | '3'}
            onPick={k => { setRate(+k); api.current?.playRoute(true, +k) }} />
        </RouteBar>
      )}

      {/* One toolbar for everything, in four groups — Motion · Show · Compare · View. A tool either toggles
          or opens its pop-up above it. Each button names itself on hover or keyboard focus (data-tip). */}
      {!status && (
        <div className="v3d-panel v3d-toolbar" role="toolbar" aria-label="3D view tools">
          {(anyLift || forkLengths.length > 1 || canRoute) && (<>
            {stationOn && !routeOn && (
              <button type="button" className="v3d-tool" aria-label="Run a transfer" data-tip="Run a transfer" onClick={() => api.current?.runTopper()}>
                <Icon name="play" size={17} />
              </button>
            )}
            {anyLift && (
              <button type="button" className="v3d-tool" aria-label="Run a lift cycle" data-tip="Run a lift cycle"
                onClick={() => { leaveRoute(); setAim(null); api.current?.runCycle() }}>
                <Icon name="play" size={17} />
              </button>
            )}
            {(anyLift || forkLengths.length > 1) && popBtn('lift', 'lift', forkLengths.length > 1 ? 'Lift and fork length' : 'Lift')}
            {canRoute && (
              <button type="button" className={`v3d-tool${routeOn ? ' is-on' : ''}`} aria-pressed={routeOn}
                aria-label="Drive route" data-tip="Drive route" onClick={startRoute}>
                <Icon name="route" size={17} />
              </button>
            )}
            <span className="v3d-sep" aria-hidden />
          </>)}
          {toppers.length > 0 && popBtn('topper', 'topper', topper ? `Topper: ${topper.name}` : 'Topper', !!topper)}
          {load && (ownLoad || towing) && topper?.kind !== 'pin' && popBtn('load', 'box', 'Load', on.setLoad)}
          {canTow && popBtn('carts', 'carts', 'Carts', towing)}
          {toggleBtn('setDims', 'ruler', 'Show dimensions')}
          {popBtn('aisle', 'aisle', 'Aisle clearance (B56.5)', aisleOn)}
          {others.length > 0 && (<>
            <span className="v3d-sep" aria-hidden />
            {popBtn('compare', 'compare', cmpVehicle ? `Comparing with ${cmpVehicle.name}` : 'Compare with another vehicle', !!cmpVehicle, cmpVehicle?.name.split(' ')[0] ?? 'Compare')}
            {cmpVehicle && (
              <button type="button" className="v3d-tool v3d-tool-x" aria-label="Stop comparing" data-tip="Stop comparing" onClick={() => pickCompare('')}>
                <Icon name="x" size={14} />
              </button>
            )}
          </>)}
          <span className="v3d-sep" aria-hidden />
          {toggleBtn('setSpin', 'rotate', 'Turntable')}
          {toggleBtn('setPan', 'move', 'Pan (drag to move the view)')}
          {VIEWS.map(([v, short, label]) => (
            <button key={v} type="button" className="v3d-tool v3d-view" aria-label={label} data-tip={label} onClick={() => api.current?.view(v)}>
              {v === 'iso' ? <Icon name="cube" size={17} /> : short}
            </button>
          ))}
          <button type="button" className={`v3d-tool v3d-view${specOpen ? ' is-on' : ''}`} aria-pressed={specOpen} aria-controls="v3d-spec"
            data-tip={specOpen ? 'Hide specs' : 'Show specs'} onClick={() => setSpecOpen(o => !o)}>
            Specs
          </button>
        </div>
      )}

      {specOpen && (
        <div id="v3d-spec" className="v3d-panel v3d-spec">
          {spec}
        </div>
      )}
    </div>,
    document.body,
  )
}
