// Branded ROM PowerPoint export: load the TAL template deck, clone the slides the template
// lacks (the `clone` sections) and one shell per appendix slide,
// remove unselected and retired slides, move the clones into place, fill every slide with native
// content, and download. S19 is dropped when no vehicles are assigned — the tool never picks a
// vehicle. This is the only fetch/DOM site in the pptx pipeline; src/lib/pptx/* is pure and never
// fetches (the canvas renders return null outside a browser). Client-side only.
import PizZip from 'pizzip'
import type { StoredProject } from '@/src/lib/storage'
import { computeFleetModel } from '@/src/lib/fleetModel'
import { projectFilename } from '@/src/lib/projectFilename'
import { fetchVehiclesCached } from '@/src/lib/vehicleCache'
import { removeSlides, replaceInSlides, cloneSlide, moveSlideBefore, textBox, appendShapesToSlide, nextShapeId } from '@/src/lib/pptx/ooxml'
import { buildCoverTokens } from '@/src/lib/pptx/tokenMap'
import { renderSlide } from '@/src/lib/pptx/tables'
import {
  requirementsSlide, vehiclesSlide, compatSlide, fleetSizingSlide, flowMapSlide, materialFlowSlide,
  complexitySlide, investSlide, investmentDetailSlide, summarySlide, assumptionsSlide, timelineSlide, appendixSlides, appendixTitle, assignedVehicleIds,
} from '@/src/lib/pptx/slideContent'
import { renderPaybackChartPng } from '@/src/lib/pptx/romChart'
import { renderFlowMapPng } from '@/src/lib/pptx/flowMap'
import {
  PPTX_SECTIONS, VEHICLE_SLIDE, ROM_SLIDE, cloneBefore, slidesToRemove, appendixOn, type PptxSelection,
} from '@/src/lib/pptx/sections'

const TEMPLATE_URL = '/templates/tal-rom-template.pptx'
const PPTX_MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'

/** Distinct vehicleIds assigned to flows in Step 3 — the chassis in the fleet.
 *  Drives which product-overview slides are offered/included. */
export function fleetVehicleIds(project: StoredProject): string[] {
  const ids = new Set<string>()
  for (const f of project.flows ?? []) {
    if (f.vehicleId && f.vehicleId in VEHICLE_SLIDE) ids.add(f.vehicleId)
  }
  return [...ids]
}

/** Every section and fleet vehicle on; the appendix at its defaults (all in but the internal sell price). */
export function defaultSelection(project: StoredProject): PptxSelection {
  const sections: Record<string, boolean> = {}
  for (const s of PPTX_SECTIONS) sections[s.key] = true
  const vehicles: Record<string, boolean> = {}
  for (const id of fleetVehicleIds(project)) vehicles[id] = true
  return { sections, vehicles, appendix: {} }
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** A vehicle's library photo as PNG bytes, or null (missing, failed, or an HTML fallback page). */
async function fetchPng(url: string | undefined): Promise<Uint8Array | null> {
  try {
    const r = url ? await fetch(url) : null
    if (!r?.ok) return null
    const bytes = new Uint8Array(await r.arrayBuffer())
    // PNG magic bytes 89 50 4E 47 — rejects an SPA fallback page served for a missing image.
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 ? bytes : null
  } catch { return null }
}

/** Build and download the branded ROM deck for the given section/vehicle/appendix selection. */
export async function exportBrandedRomPptx(project: StoredProject, selection: PptxSelection): Promise<void> {
  const [res, vehicles] = await Promise.all([fetch(TEMPLATE_URL), fetchVehiclesCached()])
  if (!res.ok) throw new Error(`Could not load PPTX template (${res.status})`)
  const zip = new PizZip(await res.arrayBuffer())

  const model = computeFleetModel(project, vehicles)
  const names = Object.fromEntries(vehicles.map(v => [v.id, v.name]))
  const vehicleById = new Map(vehicles.map(v => [v.id, v]))

  // ── Shells, cloned from S18 BEFORE anything is filled: the sections the template has
  // no slide for, then one per included appendix slide (appended after the end slide, in order).
  const on = (key: string) => !!selection.sections[key]
  // Section key → its cloned slide number, for every included `clone` section.
  const clones = new Map<string, number>()
  for (const s of PPTX_SECTIONS) {
    const n = s.clone && on(s.key) ? cloneSlide(zip, ROM_SLIDE.requirements) : null
    if (n != null) clones.set(s.key, n)
  }
  const [summaryN, compatN, mapN, cxN, detailN, assumeN, timelineN] =
    ['summary', 'compat', 'flowMap', 'complexity', 'investDetail', 'assumptions', 'timeline'].map(k => clones.get(k))
  const appendix = appendixSlides(project, model, vehicles, names)
    .filter(a => appendixOn(selection, a.key))
    .map(a => ({ ...a, slide: cloneSlide(zip, ROM_SLIDE.requirements) }))

  // ── Remove unselected and retired slides. S19 shows only assigned chassis — nothing assigned
  // means the tool would have to pick, and it never picks: drop it. The appendix divider goes
  // when there's no appendix.
  const removed = new Set(slidesToRemove(selection))
  const cardIds = assignedVehicleIds(project).filter(id => vehicleById.has(id))
  if (cardIds.length === 0) removed.add(ROM_SLIDE.vehicles)
  if (appendix.length === 0) removed.add(ROM_SLIDE.divider)
  removeSlides(zip, [...removed])
  for (const [key, n] of clones) moveSlideBefore(zip, n, cloneBefore(key))
  replaceInSlides(zip, buildCoverTokens(project))

  // ── Vehicle photos for the fit cards and the fleet pictures (any that fail: text instead).
  const kept = (n: number) => !removed.has(n)
  const photoIds = kept(ROM_SLIDE.vehicles) || kept(ROM_SLIDE.fleetSizing)
    ? [...new Set([...cardIds, ...model.fleet.groups.map(g => g.vehicleId)])] : []
  const photos: Record<string, Uint8Array | null> = {}
  await Promise.all(photoIds.map(async id => { photos[id] = await fetchPng(vehicleById.get(id)?.display.heroImage) }))

  // ── The story, in deck order. renderSlide no-ops on a removed slide; the guards skip the work.
  if (summaryN) renderSlide(zip, summaryN, summarySlide(project, model, names))
  if (kept(ROM_SLIDE.requirements)) renderSlide(zip, ROM_SLIDE.requirements, requirementsSlide(project, model))
  if (kept(ROM_SLIDE.vehicles)) renderSlide(zip, ROM_SLIDE.vehicles, vehiclesSlide(project, vehicles), { photos })
  if (compatN) renderSlide(zip, compatN, compatSlide(project, vehicles))
  if (kept(ROM_SLIDE.fleetSizing)) renderSlide(zip, ROM_SLIDE.fleetSizing, fleetSizingSlide(model, names, vehicles), { photos })
  if (mapN) {
    const c = flowMapSlide(model)
    renderSlide(zip, mapN, c, { map: c.map ? renderFlowMapPng(c.map) : null })
  }
  if (kept(ROM_SLIDE.materialFlow)) renderSlide(zip, ROM_SLIDE.materialFlow, materialFlowSlide(model, names))
  if (cxN) renderSlide(zip, cxN, complexitySlide(project, model))
  if (kept(ROM_SLIDE.investment)) {
    const c = investSlide(model)
    renderSlide(zip, ROM_SLIDE.investment, c, { chart: c.invest?.chart ? renderPaybackChartPng(model.rom) : null })
  }
  if (detailN) renderSlide(zip, detailN, investmentDetailSlide(model))
  if (assumeN) renderSlide(zip, assumeN, assumptionsSlide())
  if (timelineN) renderSlide(zip, timelineN, timelineSlide(project))

  // ── The appendix: numbered A1, A2… in deck order, after a titled divider.
  if (kept(ROM_SLIDE.divider)) {
    appendShapesToSlide(zip, ROM_SLIDE.divider, textBox({
      // The end slide carries the logo at its centre; the label sits beneath it.
      id: nextShapeId(zip, ROM_SLIDE.divider), x: 0, y: 4480560, cx: 12192000, cy: 600000, align: 'ctr',
      paras: [[{ t: 'Appendix', sz: 2800, bold: true, color: '8A8A8E' }]],
    }))
  }
  appendix.forEach((a, i) => { if (a.slide != null) renderSlide(zip, a.slide, a.c, {}, appendixTitle(i + 1, a.c)) })

  const blob = zip.generate({ type: 'blob', mimeType: PPTX_MIME }) as Blob
  triggerDownload(blob, projectFilename(project, 'pptx'))
}
