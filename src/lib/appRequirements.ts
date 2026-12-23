import type { StoredProject } from './storage'
import type { ApplicationRequirements, LoadSpec, TransferSpec } from '../calc/types'
import { effectivePalletEntryType } from './palletEntry'
import { loadLabel, transferLabel } from './fitLabels'
import { transferSets } from './pickDrop'

/** Declared loads mapped to the calc engine's LoadSpec shape. Empty when the
 *  project predates the loads model — the legacy singular fields then flow
 *  through ApplicationRequirements and qualifyVehicle synthesizes one load,
 *  keeping single-load behavior identical (no write migration needed). */
export function effectiveLoads(p: StoredProject): LoadSpec[] {
  if (!p.loads?.length) return []
  return p.loads.map((l, i, rows) => ({
    loadId: l.id,
    unitType: l.unitType ?? '',
    label: loadLabel(rows, i),
    lengthIn: l.lengthIn,
    widthIn: l.widthIn,
    heightIn: l.heightIn,
    weightLbs: l.weightLbs,
  }))
}

/** Pick-up / drop-off sets mapped for the calc engine — only when there are 2+;
 *  one set is the project's own fields, evaluated as always. */
export function effectiveTransfers(p: StoredProject): TransferSpec[] {
  const sets = transferSets(p)
  if (sets.length < 2) return []
  return sets.map((t, i) => ({
    transferId: t.id, label: transferLabel(t, i),
    transferType: t.transferType ?? null, pickHeightFt: t.pickHeightFt, dropHeightFt: t.dropHeightFt,
    pickContext: t.pickContext, dropContext: t.dropContext,
    ...(t.transferLoadId ? { loadId: t.transferLoadId } : {}),
  }))
}

/** Map a stored project into the calc engine's ApplicationRequirements shape. */
export function appRequirementsFromProject(p: StoredProject): ApplicationRequirements {
  // An answer whose question is hidden doesn't count: entry side or bottom boards without a pallet, the cart's size beside a
  // Cart load (which gives its own).
  const types = p.loads?.length ? p.loads.map(l => l.unitType) : [p.typicalUnitType]
  const cartLoad = types.includes('Cart')
  const noPallet = types.some(Boolean) && !types.includes('Standard Pallet')
  return {
    loads: effectiveLoads(p),
    transfers: effectiveTransfers(p),
    maxLoadWeightLbs: p.maxLoadWeightLbs ?? 0,
    typicalUnitType: p.typicalUnitType ?? '',
    transferType: p.transferType ?? null,
    transferHeightFt: p.transferHeightFt ?? null,
    transferMethod: p.transferMethod ?? '',
    deliveryPattern: p.deliveryPattern ?? '',
    liftTypeNeeded: p.liftTypeNeeded ?? null,
    maxLiftHeightFt: p.maxLiftHeightFt,
    pickHeightFt: p.pickHeightFt,
    dropHeightFt: p.dropHeightFt,
    certifications: Array.isArray(p.certifications) ? p.certifications : [],
    tempMinF: p.tempMinF,
    tempMaxF: p.tempMaxF,
    rampRequired: p.rampRequired,
    maxRampGrade: p.maxRampGrade ?? 0,
    // Tri-state: undefined = unanswered → the outdoor gate SKIPS (ARCHITECTURE §3).
    // `?? false` here silently answered "Indoor" for the user, suppressing INCOMPLETE.
    outdoorRequired: p.outdoorRequired,
    freezerCapable: p.freezerCapable ?? false,
    temperatureEnvironment: p.temperatureEnvironment,
    palletEntryType: noPallet ? undefined : effectivePalletEntryType(p),
    palletStacking: p.palletStacking,
    palletStackingType: p.palletStackingType,
    networkReady: p.networkReady,
    floorCondition: p.floorCondition,
    dustMoisture: p.dustMoisture,
    specialtyApplications: p.specialtyApplications,
    trailerWork: p.trailerWork,
    pickContext: p.pickContext,
    dropContext: p.dropContext,
    // The load check Pricing scores; the questionnaire's own wrap question sets it (derivedAnswers).
    wrapOverPockets: [p.pricingAnswers?.loadChecks].flat().includes('wrap'),
    bottomBoardsBlock: types.includes('Standard Pallet') ? p.bottomBoardsBlock : undefined,
    driveAisleWidthFt: p.driveAisleWidthFt,
    rackingAisleWidthFt: p.rackingAisleWidthFt,
    cartsPerTrain: p.cartsPerTrain,
    trainWeightLbs: p.trainWeightLbs,
    cartLengthIn: cartLoad ? null : p.cartLengthIn,
    cartWidthIn: cartLoad ? null : p.cartWidthIn,
    cartClearHeightIn: p.cartClearHeightIn,
    cartClearWidthIn: p.cartClearWidthIn,
    unsureAnswers: p.unsureAnswers,
    loadLengthIn: p.loadLengthIn,
    loadWidthIn: p.loadWidthIn,
    loadHeightIn: p.loadHeightIn,
  }
}

/** The site's ramp, or null when the answer is No: a grade typed before that is still stored. */
export const rampOf = (p: Pick<StoredProject, 'rampRequired' | 'maxRampGrade' | 'rampDistanceFt'>) =>
  p.rampRequired === false ? null : { gradePct: p.maxRampGrade || null, lengthFt: p.rampDistanceFt || null }
