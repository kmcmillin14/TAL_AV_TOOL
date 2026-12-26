import { emptyFlow } from '@/src/lib/ids'
import { DRIVE_UP_SEC, PULL_AWAY_SEC } from '../calc/types'
import type { PptxSelection } from './pptx/sections'
import { FLOW_LIMITS, flowSchema, loadSchema, partialProjectSchema, SCHEMA_VERSION, transferSetSchema, type PartialProjectFormData } from './validations/schemas'
import { projectFilename } from './projectFilename'
import { questionnaireSources } from './answerSources'
import { DEFAULT_TARGET_UTILIZATION } from '@/src/calc/types'

const STORAGE_KEY = 'tal:projects'
/** The saved projects as they were when a page last opened or closed, in case the main copy is ever damaged. */
const BACKUP_KEY = 'tal:projects-backup'
/** A damaged copy no backup could replace, kept so it can still be rescued by hand. Its name is no longer than the
 *  main copy's, so moving it here always fits. */
const DAMAGED_KEY = 'tal:damaged'

export { SCHEMA_VERSION }

export interface StoredProject extends PartialProjectFormData {
  id: string
  createdAt: string
  updatedAt: string
  versionNumber: string
  step1Complete: boolean
  step2Complete: boolean
  step3Complete: boolean
  step4Complete: boolean
  /** Snapshot of the project as it was BEFORE the most recent updateProject call. Single-level undo. */
  _undoSnapshot?: Omit<StoredProject, '_undoSnapshot'>
  /** A walkthrough's copy of the example: never offered as the user's own work, and removed when no tab has it open (tour.ts). */
  exampleCopy?: true
  /** When the project was last downloaded as a file; later edits aren't in that file. */
  revisionSavedAt?: string
  /** When Clear emptied the project; gone with the next save or undo. */
  clearedAt?: string
}

const defaultFields = (): Omit<StoredProject, 'id' | 'createdAt' | 'updatedAt'> => ({
  projectName: '',
  customerName: '',
  facilityLocation: undefined,
  bastianRep: undefined,
  opportunityNumber: undefined,
  opportunityType: 'opp',
  versionNumber: '',
  step1Complete: false,
  step2Complete: false,
  step3Complete: false,
  step4Complete: false,
  loads: [],
  maxLoadWeightLbs: 0,
  typicalUnitType: '',
  palletBottomBoard: undefined,
  customPalletDescription: undefined,
  otherUnitTypeDescription: undefined,
  loadLengthIn: undefined,
  loadWidthIn: undefined,
  loadHeightIn: undefined,
  transferMethod: '',
  deliveryPattern: '',
  maxLiftHeightFt: undefined,
  pickHeightFt: undefined,
  dropHeightFt: undefined,
  floorCondition: '',
  operatingDaysPattern: '',
  operatingDaysCustom: undefined,
  requiredThroughputPerHour: 0,
  avgDistanceFt: 0,
  distanceType: 'one_way',
  rampRequired: undefined, // tri-state — no No/Yes pre-selected
  desiredInstallDate: undefined,
  oemDealer: undefined,
  dealershipName: undefined,
  dealerRep: undefined,
  certifications: [],
  interlocks: [],
  flows: [],
  flowGroups: [],
  chargeRegime: undefined,  // unset → derived from shift coverage (useFleetData)
  targetUtilization: DEFAULT_TARGET_UTILIZATION,
  chargeMethods: {},
  otherAGVs: false,
  otherAGVVendor: undefined,
  tempMinF: undefined,
  tempMaxF: undefined,
  outdoorRequired: undefined, // tri-state — no Indoor/Outdoor pre-selected
  freezerCapable: undefined,
  temperatureEnvironment: undefined,
  dustMoisture: undefined,
  // tri-state — seeding `false` here made every new project look like the
  // engineer had answered "No", which pricingInputConfidence then counted as
  // a confirmed pricing input (2026-09-11). Unset must stay unset.
  wmsRequired: undefined,
  wmsVendor: undefined,
  projectNotes: undefined,
})

function generateId(): string {
  return 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

// In-memory cache of the parsed projects array. Parsing the whole localStorage
// blob on every read — and the per-second `canUndo` poll in PersistentHeader —
// was a primary source of UI lag. We parse once, keep the array in module
// memory as the session's source of truth, and coalesce disk writes.
let cache: StoredProject[] | null = null
let flushTimer: ReturnType<typeof setTimeout> | null = null
let dirty = false

// Undo is single-level, but the Step 1 form autosaves on every keystroke. Without
// coalescing, each keystroke would overwrite the undo snapshot, so "Undo" would
// only revert one character. We keep the snapshot taken before a burst of edits:
// updates within this window of the last snapshot carry the existing snapshot
// forward instead of capturing a new one. Adding or removing a row is a change of
// its own, however soon it follows (`changesRows`).
const SNAPSHOT_COALESCE_MS = 1500
const lastSnapshotAt = new Map<string, number>()

type ProjectsListener = () => void
const listeners = new Set<ProjectsListener>()

/** Subscribe to project mutations (fires after every create/update/delete/undo/
 *  clear/import, and on cross-tab storage changes). Returns an unsubscribe fn.
 *  Lets the UI refresh derived state (e.g. undo availability) without polling. */
export function subscribeProjects(cb: ProjectsListener): () => void {
  listeners.add(cb)
  return () => { listeners.delete(cb) }
}
function notify(): void {
  for (const cb of listeners) cb()
}

/** A field the salvage parse dropped from a save (out-of-range etc.). */
export interface SaveDrop { key: string; message: string }
const dropListeners = new Set<(drops: SaveDrop[]) => void>()
/** Subscribe to salvage-parse drops — fired when a save silently discarded ≥1
 *  field, so forms can warn inline instead of losing data invisibly. */
export function subscribeSaveDrops(cb: (drops: SaveDrop[]) => void): () => void {
  dropListeners.add(cb)
  return () => { dropListeners.delete(cb) }
}
function notifyDrops(drops: SaveDrop[]): void {
  if (drops.length) for (const cb of dropListeners) cb(drops)
}

/** The stored text this tab last read or wrote; anything else on disk came from another tab. */
let lastRaw: string | null = null
const rawOnDisk = (): string | null => {
  try { return window.localStorage.getItem(STORAGE_KEY) } catch { return null }
}

const DAMAGED_ANSWERS = 'Some saved answers were damaged and have been left out. Check your answers.'

/** A customer may give a route's distance as a round trip; a project holds the one-way leg and sizing adds the return. */
const oneWayFlows = <F extends { distanceFt: number; distanceType?: string }>(flows: F[]): F[] =>
  flows.map(f => f.distanceType === 'round_trip' ? { ...f, distanceFt: f.distanceFt / 2, distanceType: 'one_way' } : f)

/** Rows with ids of their own: a repeat (rows copied by hand in a file) would take the other's results. */
const ownIds = <R extends { id: string }>(rows: R[]): R[] => {
  const used = new Set(rows.map(r => r.id)), seen = new Set<string>()
  return rows.map(r => {
    let id = r.id
    if (seen.has(id)) for (let n = 2; used.has(id); n++) id = `${r.id}_${n}`
    seen.add(id); used.add(id)
    return id === r.id ? r : { ...r, id }
  })
}

/** Stored routes held to the limits: a figure past them (an old file, a typo) made an endless fleet and price. */
function withinLimits(flow: Record<string, unknown>): Record<string, unknown> {
  const over = Object.entries(FLOW_LIMITS).filter(([k, max]) => (flow[k] as number) > max)
  if (!over.length) return flow
  damageNotice ??= 'A route had a figure past the limit, so it was set to the limit. Check your routes on Sizing.'
  return { ...flow, ...Object.fromEntries(over) }
}

/** An older project's one typed transfer time covered both whole stops: what is left of it after driving up and pulling
 *  away becomes the time to take and set the load, so the trip takes as long as was typed. */
function stopSeconds({ transferSecOverride: typed, ...flow }: Record<string, unknown>): Record<string, unknown> {
  if (typeof typed !== 'number' || typed <= 0) return flow
  const each = Math.max(0, typed / 2 - DRIVE_UP_SEC - PULL_AWAY_SEC)
  return { loadSec: each, unloadSec: each, ...flow }
}

/** Overall averages (the questionnaire, or an older project) become one flow, the only thing Sizing reads, at the peak
 *  rate when one is given. Rows left blank don't count as flows. The averages are then
 *  used up, so a flow the user deletes does not come back. Its id is fixed: the project may be read again before it is saved. */
function averagesToFlow(p: Record<string, unknown>): void {
  const thruPerHr = Number(p.peakThroughputPerHour) || Number(p.requiredThroughputPerHour) || 0, distanceFt = Number(p.avgDistanceFt) || 0
  if (thruPerHr <= 0 && distanceFt <= 0) return
  const flows = (Array.isArray(p.flows) ? p.flows : []) as { distanceFt?: number; thruPerHr?: number; origin?: string; destination?: string }[]
  if (!flows.some(f => f.distanceFt || f.thruPerHr)) {
    p.flows = [...flows.filter(f => f.origin || f.destination), { ...emptyFlow(), id: 'f_averages', distanceFt, thruPerHr, distanceType: p.distanceType }]
  }
  p.peakThroughputPerHour = 0
  p.requiredThroughputPerHour = 0
  p.avgDistanceFt = 0
}

/** Rows as the app expects them, from a saved project or a file: one-way distances, within the limits, ids of their own. */
function tidyRows(p: Record<string, unknown>): void {
  averagesToFlow(p)
  if (Array.isArray(p.flows)) p.flows = oneWayFlows(p.flows).map(withinLimits).map(stopSeconds)
  for (const key of Object.keys(ROW_SCHEMAS)) if (Array.isArray(p[key])) p[key] = ownIds(p[key] as { id: string }[])
}

/** A stored project without values of the wrong kind (text where a list belongs), which would crash every page that reads
 *  them. A number merely out of range stays, as it is the user's; only a route's are held to the limits. */
function repairProject(stored: Record<string, unknown>): StoredProject {
  const p = migrateLegacyFields(stored as PartialProjectFormData) as Record<string, unknown>
  const parsed = partialProjectSchema.safeParse(p)
  const wrongKind = parsed.success ? [] : parsed.error.issues
    .filter(i => i.code === 'invalid_union' || (i.code === 'invalid_type' && i.expected !== 'int'))
  const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
  for (const { path: [first, entry] } of wrongKind) {
    const key = String(first), set = p[key]
    if (entry !== undefined && isRecord(set)) {
      // One bad entry in a set of named answers (pricingAnswers) costs that entry, not the set.
      const { [String(entry)]: _bad, ...rest } = set
      p[key] = rest
      damageNotice = DAMAGED_ANSWERS
      continue
    }
    if (!(key in p)) continue
    if (p[key] !== null) damageNotice = DAMAGED_ANSWERS
    if (key in ROW_SCHEMAS && Array.isArray(p[key])) p[key] = salvageRows(key as keyof typeof ROW_SCHEMAS, p[key], undefined, [])
    else delete p[key]
  }
  tidyRows(p)
  for (const key of ['versionNumber', 'createdAt', 'updatedAt']) if (typeof p[key] !== 'string') p[key] = ''
  // A proposal date chosen before it had its own field was written over `createdAt`, at exactly local midnight. Moved once:
  // the extra millisecond marks it done, so a date cleared later stays cleared.
  const madeAt = p.createdAt as string
  if (/:00\.000Z$/.test(madeAt) && !Number.isNaN(Date.parse(madeAt))) {
    // The nearest UTC day: right wherever it was picked and wherever it is opened (up to 12 h either side of UTC).
    p.proposalDate ??= new Date(Date.parse(madeAt) + 12 * 3600e3).toISOString().slice(0, 10)
    p.createdAt = madeAt.replace('.000Z', '.001Z')
  }
  if (p._undoSnapshot && typeof p._undoSnapshot === 'object') p._undoSnapshot = repairProject(p._undoSnapshot as Record<string, unknown>)
  else delete p._undoSnapshot
  return p as unknown as StoredProject
}

/** The projects in a stored blob, or null when it is damaged. */
function parseProjects(raw: string | null): StoredProject[] | null {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    // Saved projects are read without a parse, so run the same migrations here.
    return Array.isArray(parsed)
      ? parsed.filter(p => p && typeof p === 'object' && typeof p.id === 'string').map(p => repairProject({ ...p }))
      : null
  } catch {
    return null
  }
}

/** First read of the session: keeps a backup of a good copy, or opens the backup of a damaged one. */
function readAll(): StoredProject[] {
  if (cache) return cache
  if (typeof window === 'undefined') return (cache = [])
  const raw = lastRaw = rawOnDisk()
  const saved = parseProjects(raw)
  try {
    if (saved?.length) window.localStorage.setItem(BACKUP_KEY, raw!)
    if (!saved) {
      const kept = parseProjects(window.localStorage.getItem(BACKUP_KEY)) ?? []
      damageNotice = kept.length
        ? 'Your saved projects were damaged, so an earlier backup was opened. Check your latest changes.'
        : 'Your saved projects were damaged and could not be opened. Import your last saved revision from Home.'
      cache = kept
      if (!kept.length) {   // moved, not copied: there may be no room for two
        window.localStorage.removeItem(STORAGE_KEY)
        lastRaw = null
        window.localStorage.setItem(DAMAGED_KEY, raw!)
      }
      return kept
    }
  } catch { /* no room for a backup */ }
  return (cache = saved ?? [])
}

/** Reconcile another tab's persisted array with our in-memory copy, PER PROJECT:
 *  the newer updatedAt wins; ties keep ours (we may hold unflushed edits). This
 *  prevents the whole-array clobber where one tab's write erased another tab's
 *  edits to a *different* project. An example copy missing from disk was deleted by its tab, so it stays deleted
 *  unless this tab has it open (`openExample`). Exported for unit tests. */
export function mergeProjects(local: StoredProject[], disk: StoredProject[], openExample: string | null = null): StoredProject[] {
  const byId = new Map<string, StoredProject>()
  for (const p of disk) if (p && typeof p.id === 'string') byId.set(p.id, p)
  for (const p of local) {
    if (!p || typeof p.id !== 'string') continue
    const other = byId.get(p.id)
    if (!other && p.exampleCopy && p.id !== openExample) continue
    if (!other || (p.updatedAt ?? '') >= (other.updatedAt ?? '')) byId.set(p.id, p)
  }
  return [...byId.values()]
}

// Surface persistence failures (quota, serialization) so the UI can warn instead
// of falsely reporting "Saved" — the in-memory cache always succeeds; the disk
// write may not.
let lastStorageError: string | null = null
let damageNotice: string | null = null
/** What to warn the user about: changes that aren't being saved, or projects opened from the backup. */
export function getStorageError(): string | null { return lastStorageError ?? damageNotice }
function setStorageError(msg: string | null): void {
  if (msg === lastStorageError) return
  lastStorageError = msg
  notify()
}

function scheduleFlush(): void {
  if (typeof window === 'undefined' || flushTimer) return
  flushTimer = setTimeout(flush, 300)
}

/** Persist the cache to localStorage. Returns false (and KEEPS `dirty`) if the
 *  write fails, so pending data isn't silently dropped and the UI can warn. */
function flush(): boolean {
  if (flushTimer) { clearTimeout(flushTimer); flushTimer = null }
  if (!dirty || cache == null || typeof window === 'undefined') return true
  adoptDisk()   // another tab may have saved since this one last looked
  const next = JSON.stringify(cache)
  try {
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      window.localStorage.removeItem(BACKUP_KEY)   // the live copy matters more than the backup
      window.localStorage.setItem(STORAGE_KEY, next)
    }
  } catch (err) {
    const quota = err instanceof Error && /quota|exceeded/i.test(`${err.name} ${err.message}`)
    setStorageError(quota
      ? 'Browser storage is full, so your latest changes are not saved. Click Save revision to keep them as a file.'
      : 'Your latest changes could not be saved in this browser. Click Save revision to keep them as a file.')
    return false // keep `dirty`; the next edit or page-unload retries
  }
  lastRaw = next
  dirty = false
  setStorageError(null)
  return true
}

/** Take in what another tab saved, project by project (newest wins). */
function adoptDisk(): void {
  const raw = rawOnDisk()
  if (!cache || raw === lastRaw) return
  lastRaw = raw
  const disk = parseProjects(raw)
  if (!disk) dirty = true   // damaged under us: write our good copy back
  cache = mergeProjects(cache, disk ?? [], openExample)
  notify()
}

// Updates the in-memory cache immediately (so the current session reads live
// data with no re-parse — including step-to-step client navigation, which keeps
// this module loaded) and coalesces the localStorage write on a short timer.
function writeAll(projects: StoredProject[]): void {
  cache = projects
  dirty = true
  notify()
  scheduleFlush()
}

/** Drop the in-memory cache so the next read re-parses localStorage. Used by
 *  tests (the module-level cache otherwise leaks across cases) and available for
 *  any forced re-sync. */
export function resetProjectsCache(): void {
  cache = null
  lastRaw = null
  damageNotice = null
}

if (typeof window !== 'undefined') {
  // Leaving the page: a box still being typed in saves when it loses focus, so take focus off it first, then write.
  const leave = () => {
    (document.activeElement as HTMLElement | null)?.blur?.()
    adoptDisk()
    if (flush() && cache?.length) try { window.localStorage.setItem(BACKUP_KEY, JSON.stringify(cache)) } catch { /* no room for a backup */ }
  }
  window.addEventListener('beforeunload', leave)
  window.addEventListener('pagehide', leave)
  window.addEventListener('popstate', leave)
  // Another tab wrote storage → take it in, keeping our own unsaved edits. A tab that was asleep misses the event,
  // so look again when the user comes back to it.
  const catchUp = () => { adoptDisk(); if (dirty) scheduleFlush() }
  window.addEventListener('storage', e => { if (e.key === STORAGE_KEY || e.key === null) catchUp() })
  window.addEventListener('focus', catchUp)
  window.addEventListener('pageshow', catchUp)
}

// ---- The walkthrough's example copies (tour.ts owns when they come and go) ----

/** The example copy this tab has open, if any. */
let openExample: string | null = null
export function setOpenExample(id: string | null): void { openExample = id }

export function importExampleCopy(json: string): StoredProject {
  const copy = importProjectFromJson(json)
  copy.exampleCopy = true
  return copy
}

export const exampleCopies = (): string[] => readAll().filter(p => p.exampleCopy).map(p => p.id)

export function listProjects(): StoredProject[] {
  return [...readAll()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function getProject(id: string): StoredProject | null {
  return readAll().find(p => p.id === id) ?? null
}

/** The record's own bookkeeping, not answers. */
export const RECORD_FIELDS: ReadonlySet<string> = new Set<keyof StoredProject>(['id', 'createdAt', 'updatedAt', '_undoSnapshot', 'exampleCopy', 'revisionSavedAt', 'clearedAt'])
/** Are the latest changes in the last file saved or opened? */
const isInFile = (p: Pick<StoredProject, 'updatedAt' | 'revisionSavedAt'>) => (p.revisionSavedAt ?? '') >= p.updatedAt
const isEmpty = (v: unknown) => v == null || v === '' || (typeof v === 'object' && Object.keys(v).length === 0)

/** What new projects were filled with until 2026-12-24. In a project made before then these are not answers. */
const OLD_STARTING_VALUES: Record<string, unknown> = {
  shiftsPerDay: 1, hoursPerShift: 8, breaksPerShift: 0, breakDurationMin: 0, operatorsPerShift: 0, rampDistanceFt: 0, maxRampGrade: 0,
}

/** Nothing filled in. */
function isBlank(p: Partial<StoredProject>): boolean {
  const blank: Record<string, unknown> = { ...((p.createdAt ?? '') < '2026-12-25' && OLD_STARTING_VALUES), ...defaultFields() }
  return Object.entries(p).every(([k, v]) => RECORD_FIELDS.has(k) || isEmpty(v) || v === blank[k])
}

/** The details typed on Start (and in the header bar). */
const HEADER_FIELDS = ['projectName', 'customerName', 'bastianRep', 'opportunityType', 'opportunityNumber', 'versionNumber'] as const

/** The header details the user typed, without the untouched ones. */
const typedHeader = (p: StoredProject): Partial<StoredProject> => ({
  ...Object.fromEntries(HEADER_FIELDS.map(k => [k, p[k]]).filter(([k, v]) => !isBlank({ [k as string]: v }))),
  ...(p.opportunityNumber?.trim() && { opportunityType: p.opportunityType }),   // a number means nothing without its type
})

/** Cleared and not used since: its undo still holds the whole project. */
const isCleared = (p: StoredProject): boolean =>
  !p.exampleCopy && !!p.clearedAt && !!p._undoSnapshot && !isBlank(p._undoSnapshot)

export interface RecentProject { id: string; project: Omit<StoredProject, '_undoSnapshot'>; cleared: boolean; changedSinceFile: boolean }

/** The user's projects in this browser, last changed first. A cleared one shows what it held, to restore. */
export function recentProjects(): RecentProject[] {
  return listProjects().filter(p => !p.exampleCopy).flatMap(p => {
    const cleared = isCleared(p)
    const project = cleared ? p._undoSnapshot! : p
    if (isBlank(project)) return []
    return [{ id: p.id, project, cleared, changedSinceFile: !isInFile(project) }]
  })
}

/** The project last worked on, if any. */
export function latestProject(): StoredProject | null {
  return listProjects().find(p => !p.exampleCopy && !isCleared(p)) ?? null
}

/** A blank project to start in: an untouched one if there is one, else a new one. */
export function findOrCreateEntryProject(): StoredProject {
  // One still holding the old starting values would open part filled in, so it is passed over.
  const old = (p: StoredProject) => Object.keys(OLD_STARTING_VALUES).some(k => p[k as keyof StoredProject] != null)
  return readAll().find(p => !p.exampleCopy && !isCleared(p) && isBlank(p) && !old(p)) ?? createProject({})
}

/** Validate a patch without letting one bad field poison the rest. The Step 1
 *  form saves the WHOLE form state on every keystroke, so a single field
 *  sitting outside its Zod range (e.g. shiftsPerDay 4, capped at 3) must not
 *  abort the save of every other field. Full parse first (fast path); on
 *  failure, each provided key is validated independently and invalid keys are
 *  dropped from the patch. Returns the validated fields plus any dropped keys
 *  with their Zod messages (so callers can surface warnings). */
/** v4 (2026-10-09) renamed the headroom field from the inverse buffer multiplier
 *  to the utilization the engineer actually sets. Stored projects still carry
 *  `bufferPct`; convert on read so an existing project keeps the SAME fleet.
 *  Runs before every parse — the schema has no `bufferPct` key, so an
 *  unmigrated project would otherwise silently fall back to the default. */
export function migrateLegacyFields(input: PartialProjectFormData): PartialProjectFormData {
  return migrateTierOverrides(migrateRomOptions(migrateBufferPct(migrateAisle(input))))
}

/** `minAisleWidthFt` (retired 2026-12-22) was typed on the intake, or the narrower of the questionnaire's two
 *  aisles. A width that matches neither was typed, so it becomes the drive aisle. */
function migrateAisle(input: PartialProjectFormData): PartialProjectFormData {
  const { minAisleWidthFt: min, ...rest } = input as Record<string, unknown>
  if (min === undefined) return input
  const typed = typeof min === 'number' && min > 0 && min !== rest.driveAisleWidthFt && min !== rest.rackingAisleWidthFt
  return { ...rest, ...(typed ? { driveAisleWidthFt: min } : {}) } as PartialProjectFormData
}

function migrateBufferPct(input: PartialProjectFormData): PartialProjectFormData {
  const raw = input as Record<string, unknown>
  if (raw.targetUtilization != null) return input
  const legacy = raw.bufferPct
  if (typeof legacy !== 'number' || !Number.isFinite(legacy) || legacy < 0) return input
  const { bufferPct: _drop, ...rest } = raw
  return { ...rest, targetUtilization: 1 / (1 + legacy) } as PartialProjectFormData
}

/** Old adder ids → the 2026-12-10 ROM option and quantity they become. 2nd-shift and 24x7 support
 *  have no equivalent on the short list and are dropped. */
const LEGACY_ADDERS: Record<string, [string, number]> = {
  warranty2yr: ['extendedWarranty', 2],
  warranty3yr: ['extendedWarranty', 3],
  remoteSupportPlus: ['remoteSupport', 1], // 2 years in all = year 1 included + 1 additional (2026-12-21)
  extendedTraining: ['additionalTraining', 1],
}

/** v-2026-12-10: adder ids and accessory ids (two lists) became one `romOptions` map. */
function migrateRomOptions(input: PartialProjectFormData): PartialProjectFormData {
  const raw = input as Record<string, unknown>
  const adders = raw.romSellPriceSelectedAdderIds
  const accessories = raw.romSellPriceSelectedAccessoryIds
  if (adders === undefined && accessories === undefined) return input
  const { romSellPriceSelectedAdderIds: _a, romSellPriceSelectedAccessoryIds: _b, ...rest } = raw
  if (raw.romOptions != null) return rest as PartialProjectFormData
  const romOptions: Record<string, number> = {}
  for (const id of Array.isArray(adders) ? adders : []) {
    const to = LEGACY_ADDERS[id as string]
    if (to) romOptions[to[0]] = Math.max(romOptions[to[0]] ?? 0, to[1])
  }
  for (const id of Array.isArray(accessories) ? accessories : []) if (typeof id === 'string') romOptions[id] = 1
  return { ...rest, ...(Object.keys(romOptions).length ? { romOptions } : {}) } as PartialProjectFormData
}

/** Per-vehicle tier overrides (`romSellPriceOverrides`) → one fleet-wide tier per axis
 *  (`romTierOverrides`, 2026-12-10): the highest tier any vehicle was set to. */
function migrateTierOverrides(input: PartialProjectFormData): PartialProjectFormData {
  const raw = input as Record<string, unknown>
  if (raw.romSellPriceOverrides === undefined) return input
  const { romSellPriceOverrides: legacy, ...rest } = raw
  if (raw.romTierOverrides != null || legacy == null || typeof legacy !== 'object') return rest as PartialProjectFormData
  const out: Record<string, { tier: number }> = {}
  for (const ov of Object.values(legacy as Record<string, Record<string, unknown>>)) {
    for (const axis of ['integration', 'software'] as const) {
      const tier = ov?.[`${axis}TierOverride`]
      if (typeof tier === 'number' && tier > (out[axis]?.tier ?? 0)) out[axis] = { tier }
    }
  }
  return { ...rest, ...(Object.keys(out).length ? { romTierOverrides: out } : {}) } as PartialProjectFormData
}

const ROW_SCHEMAS = { flows: flowSchema, loads: loadSchema, extraTransfers: transferSetSchema }

/** A list of rows without its bad values: each goes back to what was stored for that row, and the rest is kept. */
function salvageRows(key: keyof typeof ROW_SCHEMAS, rows: unknown[], stored: StoredProject | undefined, drops: SaveDrop[]): unknown[] {
  const old = (stored?.[key] ?? []) as Array<Record<string, unknown>>
  return rows.flatMap((row, i) => {
    if (row == null || typeof row !== 'object') { drops.push({ key: `${key}.${i}`, message: 'Invalid value' }); return [] }
    const first = ROW_SCHEMAS[key].safeParse(row)
    if (first.success) return [first.data]
    const kept = { ...(row as Record<string, unknown>) }
    const was = old.find(o => o.id === kept.id)
    for (const issue of first.error.issues) {
      const field = String(issue.path[0])
      if (was?.[field] === undefined) delete kept[field]
      else kept[field] = was[field]
      drops.push({ key: `${key}.${i}.${field}`, message: issue.message })
    }
    const again = ROW_SCHEMAS[key].safeParse(kept)
    return again.success ? [again.data] : []
  })
}

/** The valid part of saved answers: one bad value never costs the others. */
export const salvageAnswers = (input: PartialProjectFormData): PartialProjectFormData =>
  salvageParse(input).valid as PartialProjectFormData

function salvageParse(inputRaw: PartialProjectFormData, stored?: StoredProject): { valid: Record<string, unknown>; drops: SaveDrop[] } {
  const input = migrateLegacyFields(inputRaw)
  const full = partialProjectSchema.safeParse(input)
  if (full.success) return { valid: full.data as Record<string, unknown>, drops: [] }
  const valid: Record<string, unknown> = {}
  const drops: SaveDrop[] = []
  const raw = input as Record<string, unknown>
  for (const key of Object.keys(input)) {
    const rows = key in ROW_SCHEMAS && Array.isArray(raw[key])
      ? salvageRows(key as keyof typeof ROW_SCHEMAS, raw[key], stored, drops) : raw[key]
    const single = partialProjectSchema.safeParse({ [key]: rows })
    if (single.success && key in (single.data as Record<string, unknown>)) {
      valid[key] = (single.data as Record<string, unknown>)[key]
    } else if (!single.success) {
      drops.push({ key, message: single.error.issues[0]?.message ?? 'Invalid value' })
    }
  }
  return { valid, drops }
}

// ---- Simulation drawing (D-4) -------------------------------------------------------------
// The background drawing can be megabytes, so its image (`simLayout.background.data`) is never
// written to localStorage: it is held here in memory, written into an exported revision file and
// restored from one on import. After a reload the engineer re-selects the file (the fingerprint
// recognises it) or re-imports the revision.
type Background = { data?: string; fingerprint?: string; page?: number }
/** Which drawing an image is: the source file and, for a PDF, the rendered page. */
const drawingKey = (bg: Background | undefined) => (bg ? `${bg.fingerprint ?? ''}#${bg.page ?? 1}` : null)
/** The slides ticked on Presentation, by project, kept while the app is open. They belong to the job the project holds:
 *  a file imported into it, or starting again after Clear, forgets them; undoing Clear keeps them. */
export const chosenSlides = new Map<string, PptxSelection>()

const drawings = new Map<string, { key: string; data: string }>()

/** A project's in-memory image, only while it is the drawing its layout names — so undo, clear or
 *  a page change can never pair one drawing's background with another drawing's image. */
function drawingFor(project: Pick<StoredProject, 'id' | 'simLayout'> | null): string | undefined {
  const held = project && drawings.get(project.id)
  return held && held.key === drawingKey(project.simLayout?.background) ? held.data : undefined
}

/** The in-memory drawing image for a project, if one is loaded this session. */
export function getDrawingData(id: string): string | undefined { return drawingFor(getProject(id)) }

/** Remove the image from validated project data and hold it in memory under its drawing key. */
function stashDrawing(id: string, data: Record<string, unknown>): void {
  const layout = data.simLayout as { background?: Background } | undefined
  const background = layout?.background
  if (background?.data === undefined) return
  const { data: image, ...rest } = background
  data.simLayout = { ...layout, background: rest }
  drawings.set(id, { key: drawingKey(rest)!, data: image })
}

/** The project as written to a revision file: with its drawing image, when one is loaded. */
function withDrawing(project: StoredProject): StoredProject {
  const image = drawingFor(project)
  if (!image) return project
  return { ...project, simLayout: { ...project.simLayout!, background: { ...project.simLayout!.background!, data: image } } }
}

export function createProject(input: PartialProjectFormData): StoredProject {
  const { valid } = salvageParse(input)
  const id = generateId()
  stashDrawing(id, valid)
  const data = valid as PartialProjectFormData
  const now = new Date().toISOString()
  const project: StoredProject = {
    ...defaultFields(),
    ...data,
    projectName: data.projectName ?? '',
    id,
    createdAt: now,
    updatedAt: now,
  }
  const all = readAll()
  all.push(project)
  writeAll(all)
  return project
}

export interface MetaOverrides {
  versionNumber?: string
  createdAt?: string
}

/**
 * Merge into a project's `simSettings` as stored now — not as a component last rendered it — so two
 * writes close together (a finished run's result, an engineer's click) never drop each other's fields.
 */
export function patchSimSettings(id: string, patch: Partial<NonNullable<StoredProject['simSettings']>>): void {
  const p = getProject(id)
  if (p) updateProject(id, { simSettings: { ...(p.simSettings ?? {}), ...patch } })
}

/** Whether a save adds or removes rows in a list (routes, loads, options). */
const changesRows = (input: PartialProjectFormData, existing: StoredProject): boolean =>
  (Object.keys(input) as (keyof PartialProjectFormData)[]).some(k => {
    const next = input[k], was = existing[k]
    return Array.isArray(next) && next.length !== (Array.isArray(was) ? was.length : 0)
  })

export function updateProject(
  id: string,
  input: PartialProjectFormData,
  meta?: MetaOverrides,
): StoredProject | null {
  const all = readAll()
  const idx = all.findIndex(p => p.id === id)
  if (idx === -1) return null
  const existing = all[idx]
  const { valid: validated, drops } = salvageParse(input, existing)
  // Starting again in a cleared project would overwrite the one undo that still holds it: set that aside as its own.
  if (isCleared(existing)) {
    const aside = generateId(), drawing = drawings.get(id), ticks = chosenSlides.get(id)
    all.push({ ...existing._undoSnapshot!, id: aside })
    if (drawing) drawings.set(aside, drawing)
    if (ticks) chosenSlides.set(aside, ticks)
    existing._undoSnapshot = undefined
  }
  if (existing.clearedAt) chosenSlides.delete(id)
  existing.clearedAt = undefined
  stashDrawing(id, validated)
  // Capture the pre-change state for single-level undo, coalescing bursts of
  // rapid edits (e.g. typing in a field) into one snapshot so Undo reverts the
  // whole burst rather than a single keystroke.
  const { _undoSnapshot: prevSnapshot, ...freshSnapshot } = existing
  const now = Date.now()
  const withinBurst = prevSnapshot !== undefined && !changesRows(input, existing) && now - (lastSnapshotAt.get(id) ?? 0) < SNAPSHOT_COALESCE_MS
  const snapshot = withinBurst ? prevSnapshot : freshSnapshot
  if (!withinBurst) lastSnapshotAt.set(id, now)
  // Apply ONLY the fields the caller actually passed. Zod v4 `.partial()` does
  // not strip `.default()`, so `data` re-injects defaults (flows: [], flowGroups: [],
  // certifications: []…) for absent keys; spreading `...data` would clobber the
  // existing stored values. Use the raw `input` keys to pick the validated values.
  const updated: StoredProject = { ...existing }
  const target = updated as unknown as Record<string, unknown>
  const raw = input as Record<string, unknown>
  for (const key of Object.keys(input)) {
    if (key in validated) target[key] = validated[key]
    // Zod strips keys whose value is undefined, but a caller passing the key
    // explicitly as undefined means "clear this field" (the form's NaN/empty
    // cleanup and the ROI card's override-clear both rely on it). Apply the
    // clear; JSON.stringify drops the key on flush.
    else if (key in raw && raw[key] === undefined) target[key] = undefined
  }
  updated._undoSnapshot = snapshot
  updated.id = existing.id
  updated.createdAt = meta?.createdAt ?? existing.createdAt
  updated.updatedAt = new Date().toISOString()
  updated.versionNumber = meta?.versionNumber ?? existing.versionNumber
  // Renaming the revision alone changes nothing the saved file lacks.
  if (Object.keys(input).length === 0 && isInFile(existing)) updated.revisionSavedAt = updated.updatedAt
  all[idx] = updated
  writeAll(all)
  notifyDrops(drops)
  return updated
}

export function deleteProject(id: string): boolean {
  const all = readAll()
  const next = all.filter(p => p.id !== id)
  if (next.length === all.length) return false
  lastSnapshotAt.delete(id)
  drawings.delete(id)
  chosenSlides.delete(id)
  writeAll(next)
  return true
}

/** Whether the given project has an undo snapshot available. */
export function canUndo(id: string): boolean {
  const project = getProject(id)
  return !!project?._undoSnapshot
}

/**
 * Revert the project to its state before the last updateProject call.
 * Returns the restored project, or null if there's nothing to undo.
 */
export function undoLastChange(id: string): StoredProject | null {
  const all = readAll()
  const idx = all.findIndex(p => p.id === id)
  if (idx === -1) return null
  const existing = all[idx]
  if (!existing._undoSnapshot) return null
  const restored: StoredProject = {
    ...existing._undoSnapshot,
    updatedAt: new Date().toISOString(),
    // After undo, there's no further snapshot to revert to (single-level).
    _undoSnapshot: undefined,
  }
  all[idx] = restored
  lastSnapshotAt.delete(id)
  writeAll(all)
  return restored
}

/**
 * Reset every data field on the project to defaults while keeping its
 * id and createdAt. Captures an undo snapshot first so the user can
 * recover from a misclick on the Clear All confirm.
 */
export function clearProject(id: string): StoredProject | null {
  const all = readAll()
  const idx = all.findIndex(p => p.id === id)
  if (idx === -1) return null
  const existing = all[idx]
  const { _undoSnapshot: _ignore, ...snapshot } = existing
  void _ignore
  // Clear is one deliberate action: keep its snapshot from being clobbered by
  // an immediate follow-up edit by resetting the coalesce window.
  lastSnapshotAt.set(id, Date.now())
  const cleared: StoredProject = {
    ...defaultFields(),
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
    ...(existing.exampleCopy && { exampleCopy: true }),
    clearedAt: new Date().toISOString(),
    _undoSnapshot: snapshot,
  }
  all[idx] = cleared
  writeAll(all)
  return cleared
}

export function exportProjectJson(id: string): string | null {
  const project = getProject(id)
  return project ? projectFile(project) : null
}

/** A project as a file: its answers without the undo copy, which can still hold what the user deleted. */
function projectFile({ _undoSnapshot: _undo, ...project }: StoredProject): string {
  return JSON.stringify({ schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), project: withDrawing(project as StoredProject) }, null, 2)
}

export function downloadProject(id: string): void {
  const all = readAll()
  const idx = all.findIndex(p => p.id === id)
  if (idx === -1) return
  const project = all[idx] = { ...all[idx], revisionSavedAt: new Date().toISOString() }
  writeAll(all)
  const filename = projectFilename(project, 'json')
  const blob = new Blob([projectFile(project)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)   // revoked now, a second download can cancel this one
}

/** ~8 MB of JSON text — far above any real project, below what blocks the main
 *  thread. Guards against a malicious/oversized import freezing the tab. */
const MAX_IMPORT_JSON_CHARS = 8_000_000

export interface ImportOptions {
  /** The project the import was started from: filled in place while it holds only its header details, which win over the file's. */
  into?: string
  /** Awaited once the file is read, before anything is saved: throw to cancel. */
  ready?: () => Promise<void>
  /** Called once imported, with what the file itself said. */
  onRead?: (file: FileRead) => void
}

export interface FileRead {
  /** Values that are not valid; everything else is in. */
  drops: SaveDrop[]
  /** When it was saved, if it holds a readable time. */
  savedAt?: Date
  /** The job it names; details typed on Start win over these in the project. */
  job: Pick<StoredProject, 'versionNumber' | 'customerName' | 'projectName'>
}

export function importProjectFromJson(json: string, { into, onRead }: ImportOptions = {}): StoredProject {
  if (json.length > MAX_IMPORT_JSON_CHARS) {
    throw new Error('This file is too large to import.')
  }
  const parsed = JSON.parse(json)

  // Detect wrapped envelope: { schemaVersion, exportedAt?, project }
  const isWrapped =
    parsed != null &&
    typeof parsed === 'object' &&
    typeof (parsed as Record<string, unknown>).schemaVersion === 'number' &&
    (parsed as Record<string, unknown>).project != null &&
    typeof (parsed as Record<string, unknown>).project === 'object'

  let rawProject: Record<string, unknown>
  if (isWrapped) {
    const version = (parsed as Record<string, number>).schemaVersion
    if (!Number.isInteger(version) || version < 1) {
      throw new Error('This file is not a valid project export.')
    }
    if (version > SCHEMA_VERSION) {
      throw new Error(
        'This file was created with a newer version of the calculator. Update the app to import it.',
      )
    }
    // Future: run migrations forward when version < SCHEMA_VERSION
    rawProject = (parsed as Record<string, Record<string, unknown>>).project
  } else {
    rawProject = parsed as Record<string, unknown>
  }

  if (rawProject == null || typeof rawProject !== 'object' || Array.isArray(rawProject)
    || !Object.keys(migrateLegacyFields(rawProject as PartialProjectFormData)).some(k => k in partialProjectSchema.shape)) {
    throw new Error('This is not a project file. Choose a saved revision (.json).')
  }
  const { valid, drops } = salvageParse(rawProject as PartialProjectFormData)
  const data = valid as PartialProjectFormData
  // A customer questionnaire credits every complexity answer it carries to itself (Pricing shows it).
  if (isWrapped && (parsed as Record<string, unknown>).source === 'questionnaire') {
    data.answerSources = { ...questionnaireSources(data), ...data.answerSources }
  }
  tidyRows(data)
  const all = readAll()
  // A cleared project's undo still holds its answers, so it is never imported over.
  const at = all.findIndex(p => p.id === into && !isCleared(p) && isBlank({ ...p, ...Object.fromEntries(HEADER_FIELDS.map(k => [k, undefined])) }))
  const { _undoSnapshot: _old, ...host } = all[at] ?? {}
  const typed = at < 0 ? {} : typedHeader(all[at])
  const id = host.id ?? generateId()
  stashDrawing(id, data as Record<string, unknown>)
  chosenSlides.delete(id)
  const now = new Date().toISOString()
  const job = {
    versionNumber: typeof rawProject.versionNumber === 'string' ? rawProject.versionNumber : '',
    customerName: data.customerName, projectName: data.projectName ?? '',
  }
  const imported: StoredProject = {
    ...defaultFields(),
    ...data,
    step1Complete: Boolean(rawProject.step1Complete),
    step2Complete: Boolean(rawProject.step2Complete),
    step3Complete: Boolean(rawProject.step3Complete),
    step4Complete: Boolean(rawProject.step4Complete),
    ...job,
    ...typed,
    id,
    createdAt: host.createdAt ?? now,
    updatedAt: now,
    revisionSavedAt: isEmpty(typed) && !drops.length ? now : undefined,   // the file holds all of it
    ...(at >= 0 && { _undoSnapshot: host as StoredProject['_undoSnapshot'] }),
  }
  if (at < 0) all.push(imported)
  else all[at] = imported
  writeAll(all)
  const savedAt = new Date(String((isWrapped && (parsed as Record<string, unknown>).exportedAt) || rawProject.updatedAt))
  onRead?.({ drops, job, savedAt: isNaN(savedAt.getTime()) ? undefined : savedAt })
  return imported
}
