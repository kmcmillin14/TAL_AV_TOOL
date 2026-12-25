'use client'

import { fetchVehiclesCached } from '@/src/lib/vehicleCache'
import { rootZoom } from '@/src/lib/rootZoom'
import { topPopup } from '@/src/lib/useDialog'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useParams } from 'next/navigation'
import { getProject } from '@/src/lib/storage'
import Icon, { type IconName } from '@/src/design-system/components/Icon'
import VehicleSpecSheet from './VehicleSpecSheet'
import type { Part3d, Topper3d, Vehicle } from '@/src/lib/vehicleLibrary'
import type { UnitSystem } from '@/src/lib/utils/units'
import { lengthToDisplay, parseImperialInput, units } from '@/src/lib/utils/units'
import { lengthDisplay, loadDims, showIn, sizeDisplay, STANDARD_LOAD, type LoadSize } from '@/src/lib/vehicleDisplay'
import { aisleClearance, B56_5_RULE, type AisleLanes } from '@/src/calc/aisleClearance'
import { useIsNarrow } from '@/src/lib/useIsNarrow'
import type { PickFrom } from './pickStations'
import RouteBar, { type RouteClock } from './RouteBar'
import { MAX_CARTS, trainLengthFt, type CartSteer } from '@/src/calc/cartTrain'
import type { TurnKind } from '@/src/calc/driveRoute'
import type { DimText, LoadKind, Motion, RouteInfo, SceneApi, ViewName } from './vehicleScene'

/** *View in 3D* button + its viewer. Renders nothing for a vehicle without `display.model3d`. */
export function View3DButton({ vehicle, unitSystem, className = 'v3d-chip' }: {
  vehicle: Vehicle; unitSystem: UnitSystem; className?: string
}) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const src = vehicle.display.model3d?.src
  if (!src) return null
  // Reaching for the button starts the download, so the model is on its way before the click.
  const warm = () => { void import('./vehicleScene').catch(() => {}); void fetch(src).catch(() => {}) }
  return (
    <>
      <button type="button" className={className} data-tour="view-3d" onPointerEnter={warm} onFocus={warm} onClick={() => setOpen(true)}>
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
/** The largest load drawn (50 ft): the floor grid is as big as what stands on it. */
const MAX_LOAD_IN = 600
type Toggle = 'setLoad' | 'setDims' | 'setSpin' | 'setPan'
type CatId = 'dims' | 'spec' | 'parts' | 'aisle' | 'load' | 'topper' | 'carts' | 'forks' | 'lift' | 'route' | 'compare'
/** A sidebar category: its icon, name and current choice, and the options it opens (built only while open), or a plain
 *  on/off button (`toggle`). */
type Category = { id: CatId; icon: IconName; label: string; sub?: string; value?: string; isOn?: boolean } & (
  { body: () => React.ReactNode; toggle?: never } | { toggle: true; body?: never })
const fullName = (k: Category) => (k.sub ? `${k.label} (${k.sub})` : k.label)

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

/** An option in the sidebar: its name, and a size or state beside it. With a `model` (.glb), its thumbnail first:
 *  the .webp of the same name (scripts/topper-previews.mjs). */
function Row({ on, note, model, onClick, children }: { on: boolean; note?: string; model?: string; onClick: () => void; children: React.ReactNode }) {
  const text = <><b>{children}</b>{note && <small>{note}</small>}</>
  return (
    <button type="button" className={`v3d-row${on ? ' on' : ''}${model ? ' has-pic' : ''}`} aria-pressed={on} onClick={onClick}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a 4 KB thumbnail */}
      {model && <img src={model.replace(/\.glb$/, '.webp')} alt="" width={44} height={33} />}
      {model ? <span>{text}</span> : text}
    </button>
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
  // One load has the whole top.
  const room = next ? Math.abs(next[along] - first[along]) * 12 : (end ? t.sizeFt.length : t.sizeFt.width) * 12
  if ((end ? load.lengthIn : load.widthIn) <= room) return null
  return `${end ? 'Longer' : 'Wider'} than ${next ? `the ${inLabel(room)} each load has in this topper's lane` : `this topper (${inLabel(room)})`}.`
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
  /** Loading or error text; null once the model is up. */
  const [status, setStatus] = useState<string | null>('Loading the 3D model…')
  const ready = status === null
  /** Something added to the view didn't load; the rest carries on. */
  const [notice, setNotice] = useState<string | null>(null)
  /** How far this vehicle lifts as it stands (ft, 0 = it doesn't). */
  const [ownMaxFt, setOwnMaxFt] = useState(0)
  const [liftIn, setLiftIn] = useState(0)
  /** Where the user put the slider; the thumb stays there until the mast catches up. */
  const [aim, setAim] = useState<number | null>(null)
  if (aim !== null && aim === liftIn) setAim(null)
  const ownLoad = loadKind(vehicle), towLoad = cartLoad(vehicle), canTow = towLoad !== undefined
  // Carts (sidebar): how many, how they steer, and their size. While they show, they carry the load.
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
    fetchVehiclesCached().then(list => {
      if (live) setOthers(list.filter(v => v.id !== vehicle.id && v.display.model3d))
    }).catch(() => {})
    return () => { live = false }
  }, [vehicle.id])
  /** The compared vehicle's lift (ft, 0 = none): the fork-height slider runs to the taller of the two. */
  const [cmpMaxFt, setCmpMaxFt] = useState(0)
  /** The sidebar: the category that is open (one at a time), and whether it shows names or only icons (always on a phone). */
  const [cat, setCat] = useState<CatId | null>(null)
  const [folded, setFolded] = useState(false)
  const narrow = useIsNarrow(900), wide = !folded && !narrow
  /** Folded, the options float over the model: put them away when a choice starts something moving. */
  const clearView = () => { if (!wide) setCat(null) }
  /** The spec pane starts folded away so the model has the whole view. */
  const [specOpen, setSpecOpen] = useState(false)
  /** Esc closes the open sidebar category first, then folds the spec pane, then closes the viewer. */
  const escRef = useRef(onClose)
  useEffect(() => { escRef.current = () => { if (cat) setCat(null); else if (specOpen) setSpecOpen(false); else onClose() } }, [cat, specOpen, onClose])
  /** The sidebar's and the spec pane's widths with their margins (px): the model and the bars centre between them. */
  const sideW = wide ? 320 : 80, specW = specOpen && !narrow ? 336 : 0
  useEffect(() => { api.current?.setInset(sideW, specW) }, [sideW, specW, ready])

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
  // Topper (sidebar, *Accessories*): a top fitted to the vehicle, working with a floor conveyor or a cart.
  const toppers = m3.toppers ?? []
  const [topperId, setTopperId] = useState('')
  const topper = toppers.find(t => t.id === topperId) ?? null
  /** The top it comes with, which a topper takes the place of (E7: its lift table). */
  const standardTop = m3.parts?.find(p => p.mount && p.on === 'deck')?.name
  /** What is where on the vehicle; where a topper mounts, the one fitted stands in for the bare part. */
  const parts = useMemo(() => (vehicle.display.model3d?.parts ?? []).map((p): Part3d => (!p.mount || !topper ? p : {
    ...p, on: 'top', halfFt: [9, 9, 9], name: topper.kind === 'pin' ? 'Cart pin' : 'Conveyor', note: topper.kind === 'pin' ? 'Rises into a cart to tow it.' : `${topper.name}. Moves loads on and off.`,
    atFt: topper.kind === 'pin' ? p.atFt : [topper.loadsAtFt[0]],
  })), [vehicle, topper])
  const [partId, setPartId] = useState('')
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

  // Load (sidebar): the standard pallet / tote, one of the project's own loads (Step 1), or a typed
  // size. Display only; both vehicles carry it.
  const params = useParams<{ id?: string }>()
  const [projectLoads] = useState(() => {
    const p = params?.id ? getProject(params.id) : null
    return (p?.loads ?? []).filter(l => l.lengthIn && l.widthIn && l.heightIn)
  })
  const [loadPick, setLoadPick] = useState('std')
  const [custom, setCustom] = useState<LoadSize>(STANDARD_LOAD[load === 'tote' ? 'tote' : 'pallet'])
  const picked = projectLoads.find(l => l.id === loadPick)
  const loadSize: LoadSize | null = loadPick === 'custom' ? custom
    : picked ? { lengthIn: picked.lengthIn!, widthIn: picked.widthIn!, heightIn: picked.heightIn! } : topTote ?? null
  const loadShown = load ? loadSize ?? STANDARD_LOAD[load] : null
  // The size picked, if any: the scene falls back to each vehicle's own standard load.
  const pickedSize = loadPick === 'std' ? null : loadSize
  useEffect(() => { api.current?.setLoadSize(pickedSize) }, [pickedSize?.lengthIn, pickedSize?.widthIn, pickedSize?.heightIn, ready]) // eslint-disable-line react-hooks/exhaustive-deps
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

  // Drive route (sidebar): a short pick on a timeline. The aisle bands step aside while it shows — the
  // clearance travels with the vehicle instead.
  const [routeOn, setRouteOn] = useState(false)
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null)
  const [pickFt, setPickFt] = useState(0)
  const [pickFrom, setPickFrom] = useState<PickFrom>('stand')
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
  }, [towing, carts, steer, cart, ready]) // eslint-disable-line react-hooks/exhaustive-deps
  const pickCarts = (n: number) => {
    setCarts(n)
    if (n && !carts && towLoad && !on.setLoad) toggle('setLoad')
  }
  const [rate, setRate] = useState(1)
  const clockRef = useRef<RouteClock>(null)
  const canRoute = motionOf(vehicle) !== null
  // Pick heights worth showing: the floor, halfway and the top (a vehicle that stacks).
  const pickHeights = c.liftClass === 'forklift' && maxLiftFt > 2 ? [0, Math.round(maxLiftFt / 2), Math.floor(maxLiftFt - 0.34)] : []

  // B56.5 aisle (sidebar): the clearance the vehicle's speed needs, one- or two-way, on the floor.
  const [aisleMode, setAisleMode] = useState<'off' | AisleLanes>('off')
  const aisleOn = aisleMode !== 'off', lanes: AisleLanes = aisleMode === 'two' ? 'two' : 'one'
  const [slow, setSlow] = useState(false)
  const ratedFps = c.speedLoadedFps
  // The envelope is the wider of the vehicle and, when shown, its pallet (40 in across the forks).
  const bodyIn = Math.max((topSize?.width ?? c.widthFt) * 12, towing ? cart.widthIn : 0)
  const loadWider = on.setLoad && !!loadShown && (towing || !!ownLoad) && loadShown.widthIn > bodyIn
  const envelopeIn = loadWider ? loadShown!.widthIn : bodyIn
  // Two-way, the compared vehicle (if any) drives the passing lane; otherwise a second one of these.
  const cmpVehicle = others.find(o => o.id === cmpId)
  const passEnvelopeIn = cmpVehicle ? cmpVehicle.calc.widthFt * 12 : envelopeIn
  const fastest = Math.max(ratedFps, cmpVehicle?.calc.speedLoadedFps ?? 0)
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
  }, [aisleOn, routeOn, ac.envelopeIn, ac.passEnvelopeIn, ac.clearanceIn, ac.aisleIn, lanes, unitSystem, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  // The floor conveyor or cart shows on the turntable (unless an aisle or a second vehicle needs its floor) and in a route.
  const stationOn = !!topper && (routeOn || (!aisleOn && !cmpId))
  useEffect(() => { api.current?.setStation(stationOn) }, [stationOn])
  const transferSec = vehicle.transferMethods.find(t => t.method === 'Conveyor')?.unloadTimeSec
  useEffect(() => { api.current?.setTopper(topper, transferSec) }, [topper, transferSec])
  const dimsBeforeTop = useRef(false)
  const pickTopper = (id: string) => {
    leaveRoute(); clearView(); setAim(null); setTopperId(id)
    if (id && !topperId) dimsBeforeTop.current = on.setDims
    if (id ? on.setDims : dimsBeforeTop.current && !on.setDims) toggle('setDims')
    // A conveyor needs something to hand over.
    if (toppers.find(t => t.id === id)?.kind === 'conveyor' && !on.setLoad) toggle('setLoad')
  }

  useEffect(() => {
    api.current?.setRoute(routeOn ? { turn, radiusFt: cornerFt, pickFt, pickFrom, spaceText: ft => `${inLabel(ft * 12)} ${towing && turn !== 'pick' ? 'minimum aisle' : turn === 'radius' ? 'lane' : 'aisle'}` } : null)
  }, [routeOn, turn, cornerFt, pickFt, pickFrom, towing, unitSystem]) // eslint-disable-line react-hooks/exhaustive-deps
  // Every component's dot while *Components* is open, until one is picked: then that one alone, the rest faded.
  // A new pick turns the view to it.
  const turnedTo = useRef('')
  useEffect(() => {
    const show = routeOn ? null : cat === 'parts' ? parts : parts.filter(p => p.id === partId)
    api.current?.setParts(show, partId, !!partId && partId !== turnedTo.current)
    turnedTo.current = partId
  }, [cat, partId, parts, routeOn, ready])
  useEffect(() => {
    if (routeOn && !matchMedia('(prefers-reduced-motion: reduce)').matches) api.current?.playRoute(true)
  }, [routeOn, turn])
  // A route starts without the vehicle's size labels, which would ride along over the path; *Show dimensions* brings
  // them up, and leaving the route puts them back as they were.
  const dimsBefore = useRef(false)
  const endRoute = () => { setRouteOn(false); if (dimsBefore.current && !on.setDims) toggle('setDims') }
  const pickRoute = (kind: TurnKind | null) => {
    clearView()
    if (!kind) { if (routeOn) endRoute(); return }
    setTurn(kind)
    if (routeOn) return
    setAim(null)
    setRouteOn(true); dimsBefore.current = on.setDims
    if (on.setDims) toggle('setDims')
    // A pick needs something to pick: show the load (it can be turned off again).
    setOn(s => ({ ...s, setSpin: false })); if (load && !on.setLoad) toggle('setLoad')
  }
  /** What a lift-table vehicle picks from, changed on the route: a station for the table, or the conveyor topper that
   *  takes its place (the same one as in *Accessories*). */
  const pickAt = (id: string, from = pickFrom) => {
    setPickFrom(from); setTopperId(id); if (!on.setLoad) toggle('setLoad')
    if (id && !topperId) { dimsBeforeTop.current = dimsBefore.current; dimsBefore.current = false }
    if (!id && topperId) dimsBefore.current = dimsBeforeTop.current
  }
  /** The lift tools work on the turntable: leave the route first. */
  const leaveRoute = () => { if (routeOn) { api.current?.setRoute(null); endRoute() } }
  const pickPart = (id: string) => { leaveRoute(); setPartId(cur => (cur === id ? '' : id)); setCat(wide ? 'parts' : null) }
  const partRef = useRef(pickPart)
  useEffect(() => { partRef.current = pickPart })

  // Sits under the sticky app header + step bar (.hero-bar), which stay in view. Focus moves to ✕ and
  // returns to *View in 3D* on close; Esc closes; the page behind doesn't scroll while it is open.
  useEffect(() => {
    const root = rootRef.current, opener = document.activeElement as HTMLElement | null
    const bar = document.querySelector('.hero-bar')
    const zoom = rootZoom()
    const place = () => root?.style.setProperty('--v3d-top', `${Math.max(0, bar?.getBoundingClientRect().bottom ?? 0) / zoom}px`)
    place()
    const ro = bar ? new ResizeObserver(place) : null
    if (bar) ro!.observe(bar)
    const under = topPopup()   // the vehicle's sheet, when opened from it
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && topPopup() === under) escRef.current() }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      ro?.disconnect(); document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow; opener?.focus()
    }
  }, [])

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
        onPart: id => partRef.current(id),
        onSpin: spin => setOn(s => ({ ...s, setSpin: spin })),
        onLiftRange: ft => { if (live) setOwnMaxFt(ft) },
        onReady: () => { if (live) { setStatus(null); api.current?.setDims(true) } },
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

  // The fork-height readout re-renders this view while the mast moves; the spec panel doesn't change.
  const spec = useMemo(() => <VehicleSpecSheet vehicle={vehicle} unitSystem={unitSystem} />, [vehicle, unitSystem])
  const toggle = (k: Toggle) => { const v = !on[k]; setOn(s => ({ ...s, [k]: v })); api.current?.[k](v) }
  const loadName = load === 'tote' ? 'tote' : 'pallet'
  const stage = liftIn <= freeLiftFt * 12
    ? `Free-lift: the carriage rises alone up to ${inLabel(freeLiftFt * 12)}.`
    : `Mast extending: inner stages up ${inLabel(liftIn - freeLiftFt * 12)}.`
  const sliderMaxIn = Math.round(Math.max(ownMaxFt, cmpMaxFt) * 12)
  const anyLift = sliderMaxIn > 0
  const PICK_FROM: [PickFrom, string][] = [['stand', 'Stand'], ['chain', 'Drag chain']]
  const TURNS: [TurnKind, string][] = [['pick', towing ? 'Stop' : 'Pick / drop'], ['radius', 'Radius turn'], ['about', '180° turn']]

  // The sidebar's three groups. A category is here only when this vehicle has it.
  const look: Category[] = [
    { id: 'dims', icon: 'ruler', label: 'Dimensions', isOn: on.setDims, value: on.setDims ? 'On' : 'Off', toggle: true },
    { id: 'spec', icon: 'sheet', label: 'Spec sheet', isOn: specOpen, value: specOpen ? 'On' : 'Off', toggle: true },
    { id: 'aisle', icon: 'aisle', label: 'Aisle width', sub: 'ANSI B56.5', isOn: aisleOn, value: aisleMode === 'off' ? 'Off' : aisleMode === 'one' ? 'One-way' : 'Two-way', body: () => (<>
      {([['off', 'Off'], ['one', 'One-way'], ['two', 'Two-way']] as const).map(([k, l]) => <Row key={k} on={aisleMode === k} onClick={() => setAisleMode(k)}>{l}</Row>)}
      {aisleOn && (
        <div className="v3d-aisle">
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
        </div>
      )}
    </>) },
  ]
  if (parts.length) look.splice(2, 0, { id: 'parts', icon: 'info', label: 'Components', isOn: !!partId, value: parts.find(p => p.id === partId)?.name ?? String(parts.length), body: () => (<>
    <Row on={!partId} onClick={() => setPartId('')}>Show all</Row>
    {parts.map((p, n) => (
    <Fragment key={p.id}>
      <Row on={p.id === partId} note={p.atFt.length > 1 ? `× ${p.atFt.length}` : undefined} onClick={() => pickPart(p.id)}><i className="v3d-num">{n + 1}</i>{p.name}</Row>
      {p.id === partId && <p className="v3d-part-note">{p.note}</p>}
    </Fragment>
    ))}
  </>) })
  const setUp: (Category | false | null)[] = [
    load && (ownLoad || towing) && topper?.kind !== 'pin' && { id: 'load', icon: 'box', label: 'Load', isOn: on.setLoad, value: !on.setLoad ? 'None' : loadPick === 'custom' ? 'Custom' : picked ? picked.unitType || 'Load' : 'Standard', body: () => (<>
      <Row on={!on.setLoad} onClick={() => pickLoad(null)}>None</Row>
      {([['std', topTote ? 'Tote for this topper' : `Standard ${loadName}`, topTote ?? STANDARD_LOAD[load]] as const,
        ...projectLoads.map(l => [l.id, l.unitType || 'Load', { lengthIn: l.lengthIn!, widthIn: l.widthIn!, heightIn: l.heightIn! }] as const),
        ['custom', 'Custom size', custom] as const,
      ]).map(([id, name, d]) => (
        <Row key={id} on={on.setLoad && loadPick === id} note={loadDims(d, unitSystem)} onClick={() => pickLoad(id)}>{name}</Row>
      ))}
      {on.setLoad && loadPick === 'custom' && (
        <div className="v3d-size" key={unitSystem}>
          {(['lengthIn', 'widthIn', 'heightIn'] as const).map(k => (
            <label key={k}>
              <span>{k === 'lengthIn' ? 'L' : k === 'widthIn' ? 'W' : 'H'}</span>
              <input type="number" inputMode="decimal" min={1} defaultValue={showIn(custom[k], unitSystem)}
                aria-label={`Load ${k === 'lengthIn' ? 'length' : k === 'widthIn' ? 'width' : 'height'} (${units.dimension.label(unitSystem)})`}
                onChange={e => {
                  const inches = parseImperialInput(e.target.value, 'in', unitSystem)
                  if (inches > 0) setCustom(cs => ({ ...cs, [k]: Math.min(inches, MAX_LOAD_IN) }))
                }} />
            </label>
          ))}
          <em>{units.dimension.label(unitSystem)}</em>
        </div>
      )}
      {on.setLoad && loadNote && <p className="v3d-note">{loadNote}</p>}
    </>) },
    toppers.length > 0 && { id: 'topper', icon: 'accessories', label: 'Accessories', isOn: !!topper, value: !topper ? standardTop ?? 'None' : topper.kind === 'pin' ? 'Pin' : 'Conveyor', body: () => (<>
      <Row on={!topper} model={m3.src} onClick={() => pickTopper('')} note={standardTop && 'Standard'}>{standardTop ?? 'None'}</Row>
      {toppers.map(t => (
        <Row key={t.id} on={t.id === topperId} model={t.src} onClick={() => pickTopper(t.id)}
          note={t.kind === 'pin' ? 'Tows a cart' : `Conveyor · ${t.loadsAtFt.length === 1 ? '1 load' : `${t.loadsAtFt.length} loads`}`}>{t.name}</Row>
      ))}
      {stationOn && !routeOn && (
        <button type="button" className="v3d-run" onClick={() => { clearView(); api.current?.runTopper() }}><Icon name="play" size={14} />Run a transfer</button>
      )}
      {(topper || !standardTop) && <p className="v3d-note">{topper?.kind === 'conveyor' && `Rollers at ${inLabel(topper.loadsAtFt[0][1] * 12)}. `}For illustration: fit results and prices don&apos;t include accessories.</p>}
    </>) },
    canTow && { id: 'carts', icon: 'carts', label: 'Carts', isOn: towing, value: carts ? String(carts) : 'None', body: () => (
      <div className="v3d-aisle">
        <Seg opts={Array.from({ length: MAX_CARTS + 1 }, (_, n) => [String(n), n ? String(n) : 'None'] as const)} value={String(carts)} onPick={k => pickCarts(+k)} />
        {towing && (<>
          <Seg opts={[['fixed', '2 fixed + 2 swivel'], ['quad', 'Quad steer']] as const} value={steer} onPick={setSteer} />
          <div className="v3d-cart-size" key={unitSystem}>
            {CART_FIELDS.map(([k, label, min, max]) => (
              <label key={k}>{label}
                <input type="number" inputMode="decimal" defaultValue={showIn(cart[k], unitSystem)}
                  onChange={e => {
                    const inches = parseImperialInput(e.target.value, 'in', unitSystem)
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
    ) },
    forkLengths.length > 1 && { id: 'forks', icon: 'forks', label: 'Forks', value: inLabel(forkIn!), body: () => forkLengths.map(n => (
      <Row key={n} on={n === forkIn} onClick={() => { setForkIn(n); api.current?.setForkLength(n) }}>{inLabel(n)}</Row>
    )) },
  ]
  const tryIt: (Category | false | null)[] = [
    anyLift && { id: 'lift', icon: 'lift', label: 'Lift', value: inLabel(liftIn), body: () => (<>
      <div className="v3d-lift">
        <label htmlFor="v3d-h">{cmpVehicle ? 'Fork height' : liftLabel}</label>
        <output>{inLabel(liftIn)}</output>
        <input
          id="v3d-h" type="range" min={0} max={sliderMaxIn} step={1} value={aim ?? liftIn}
          onChange={e => { leaveRoute(); setAim(+e.target.value); api.current?.setLift(+e.target.value / 12) }}
        />
        {freeLiftFt > 0 && liftIn <= ownMaxFt * 12 && <p>{stage}</p>}
        {cmpVehicle && <p>Both vehicles lift together; each stops at its own maximum.</p>}
      </div>
      <button type="button" className="v3d-run" onClick={() => { clearView(); leaveRoute(); setAim(null); api.current?.runCycle() }}><Icon name="play" size={14} />Run a lift cycle</button>
    </>) },
    canRoute && { id: 'route', icon: 'route', label: 'Drive route', isOn: routeOn, value: routeOn ? TURNS.find(t => t[0] === turn)?.[1] : 'Off', body: () => (<>
      <Row on={!routeOn} onClick={() => pickRoute(null)}>Off</Row>
      {TURNS.map(([k, l]) => <Row key={k} on={routeOn && turn === k} onClick={() => pickRoute(k)}>{l}</Row>)}
      {routeOn && (turn === 'radius' || (towing && turn === 'about')) && (
        <label className="v3d-size v3d-route-pick">Radius
          <input key={`${unitSystem}${towing}`} type="number" inputMode="decimal" min={1} step={0.5}
            defaultValue={+lengthToDisplay(cornerFt, unitSystem).toFixed(2)}
            onChange={e => {
              const ft = parseImperialInput(e.target.value, 'ft', unitSystem)
              if (ft >= 1 && ft <= 60) (towing ? setTrainRadiusFt : setRadiusFt)(ft)
            }} />
          <em>{units.distance.label(unitSystem)}{towing || ownRadius ? '' : ' · assumed, it spins in place'}</em>
        </label>
      )}
      {routeOn && turn === 'pick' && !towing && pickHeights.length > 0 && (
        <div className="v3d-route-pick" role="group" aria-label="Pick height">Pick at
          <Seg opts={pickHeights.map(h => [String(h), h ? lengthDisplay(h, unitSystem) : 'Floor'] as const)} value={String(pickFt)} onPick={k => setPickFt(+k)} />
        </div>
      )}
      {routeOn && turn === 'pick' && standardTop && (
        <div className="v3d-picks" role="group" aria-label="Pick from">
          <div className="v3d-route-pick">Pick from</div>
          {PICK_FROM.map(([k, l]) => <Row key={k} on={!topper && pickFrom === k} note={standardTop} onClick={() => pickAt('', k)}>{l}</Row>)}
          {toppers.map(t => <Row key={t.id} on={t.id === topperId} note="Roller conveyor" onClick={() => pickAt(t.id)}>{t.name}</Row>)}
        </div>
      )}
    </>) },
    others.length > 0 && { id: 'compare', icon: 'compare', label: 'Compare', isOn: !!cmpVehicle, value: cmpVehicle ? cmpVehicle.name.split(' ')[0] : 'None', body: () => (<>
      <Row on={!cmpVehicle} onClick={() => pickCompare('')}>None</Row>
      {others.map(v => (
        <Row key={v.id} on={v.id === cmpId} note={sizeDisplay(v.calc, unitSystem)} onClick={() => { pickCompare(v.id); clearView() }}>{v.name}</Row>
      ))}
    </>) },
  ]
  const shown = (cs: (Category | false | null)[]) => cs.filter(k => !!k)
  const groups = ([['Look', look], ['Set up', shown(setUp)], ['Try it', shown(tryIt)]] as const).filter(([, cs]) => cs.length)
  const openCat = groups.flatMap(([, cs]) => cs).find(k => k.id === cat)
  /** Folded, the options open beside their icon, kept inside the window as they or it change size. */
  const placeFly = useCallback((el: HTMLDivElement | null) => {
    const root = rootRef.current, btn = document.getElementById(`v3d-cat-${cat}`)
    if (!el || !root || !btn) return
    const ro = new ResizeObserver(() => {
      const y = (btn.offsetParent as HTMLElement).offsetTop + btn.offsetTop - (btn.closest('.v3d-cats')?.scrollTop ?? 0)
      el.style.top = `${Math.max(16, Math.min(y, root.clientHeight - el.offsetHeight - 16))}px`
    })
    ro.observe(el); ro.observe(root)
    return () => ro.disconnect()
  }, [cat])
  const foldLabel = wide ? 'Show icons only' : 'Show names'

  return createPortal(
    <div ref={rootRef} className="v3d-overlay" style={{ '--side': `${sideW}px`, '--spec': `${specW}px` } as React.CSSProperties} role="dialog" aria-modal="true" aria-label={`${vehicle.name} in 3D`}>
      {/* A click on the model puts floating options away (the drag still turns the view). */}
      <div className="v3d-stage" ref={stageRef} onPointerDown={clearView} />
      {status && <div className="v3d-status">{status}</div>}
      {notice && <p className="v3d-panel v3d-notice" role="alert">{notice}</p>}

      {/* The sidebar: what you set up and try, by category. The view has its own bar along the bottom. */}
      <div className={`v3d-panel v3d-side${wide ? '' : ' is-folded'}`}>
        <div className="v3d-head">
          {wide && <h2>{vehicle.name}<small>Drag to turn · scroll to zoom</small></h2>}
          <button ref={closeRef} type="button" className="cmp-close" aria-label="Close 3D view" title="Close (Esc)" onClick={onClose}>
            <Icon name="x" size={16} />
          </button>
        </div>
        {!narrow && (
          <button type="button" className="v3d-fold" aria-expanded={wide} aria-label={foldLabel} title={foldLabel}
            onClick={() => { setCat(null); setFolded(f => !f) }}>
            <Icon name="chevron" size={14} />
          </button>
        )}
        {!status && (
          <nav className="v3d-cats" aria-label="3D view options">
            {groups.map(([group, cs]) => (
              <div key={group} role="group" aria-label={group}>
                {wide && <h3>{group}</h3>}
                {cs.map(k => (
                  <div key={k.id}>
                    <button id={`v3d-cat-${k.id}`} type="button" className={`v3d-cat${cat === k.id ? ' is-open' : ''}${k.isOn ? ' is-on' : ''}`}
                      {...(k.toggle ? { 'aria-pressed': !!k.isOn } : { 'aria-expanded': cat === k.id, 'aria-controls': 'v3d-opts' })} aria-label={`${fullName(k)}${k.value && !k.toggle ? `: ${k.value}` : ''}`}
                      data-tip={wide || cat === k.id ? undefined : fullName(k)}
                      onClick={() => { setNotice(null); if (k.id !== 'parts' || (wide && cat === 'parts')) setPartId(''); setCat(c => (k.toggle || c === k.id ? null : k.id)); if (k.id === 'dims') toggle('setDims'); if (k.id === 'spec') setSpecOpen(o => !o) }}>
                      <Icon name={k.icon} size={19} />
                      {wide && <><span>{k.label}{k.sub && <em>{k.sub}</em>}</span>{k.value && <small>{k.value}</small>}</>}
                    </button>
                    {wide && cat === k.id && <div id="v3d-opts" className="v3d-opts" role="group" aria-label={k.label}>{k.body?.()}</div>}
                  </div>
                ))}
              </div>
            ))}
          </nav>
        )}
      </div>
      {!wide && !openCat && <p className="v3d-panel v3d-name">{vehicle.name}</p>}
      {!wide && openCat && (
        <div id="v3d-opts" ref={placeFly} className="v3d-panel v3d-opts v3d-fly" role="group" aria-label={openCat.label}>
          <h3>{fullName(openCat)}</h3>
          {openCat.body?.()}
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
          lines={routeInfo.train && <><span className="v3d-line">Tugger center line</span><span className="v3d-line is-last">Last cart center line</span></>}
          warning={routeInfo.train?.touch
            ? 'Too tight: the vehicle and carts, or two carts, touch in this turn. Use a larger radius or a longer tow bar.' : null}
          onPlay={p => api.current?.playRoute(p, rate)} onSeek={s => api.current?.seekRoute(s)}>
          <Seg opts={[['1', '1×'], ['3', '3×']] as const} value={String(rate) as '1' | '3'}
            onPick={k => { setRate(+k); api.current?.playRoute(true, +k) }} />
        </RouteBar>
      )}

      {/* The view, along the bottom: where you look from, and how the model moves under the pointer. */}
      {!status && (
        <div className="v3d-panel v3d-toolbar" role="toolbar" aria-label="View">
          {VIEWS.map(([v, text, label]) => (
            <button key={v} type="button" className="v3d-tool" aria-label={label} data-tip={label} onClick={() => api.current?.view(v)}>{text}</button>
          ))}
          <span className="v3d-sep" aria-hidden />
          <button type="button" className="v3d-tool" aria-label="Fit to screen" data-tip="Fit to screen" onClick={() => api.current?.fitView()}>
            <Icon name="fit" size={17} />
          </button>
          {([['setSpin', 'rotate', 'Turntable'], ['setPan', 'move', 'Pan (drag to move the view)']] as const).map(([k, icon, label]) => (
            <button key={k} type="button" className={`v3d-tool${on[k] ? ' is-on' : ''}`} aria-pressed={on[k]} aria-label={label} data-tip={label} onClick={() => toggle(k)}>
              <Icon name={icon} size={17} />
            </button>
          ))}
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
