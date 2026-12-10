// src/lib/pptx/romSellPrice.ts — appendix slide for the internal ROM sell-price
// engine (Hardware + Integration + Software + Options). Extends the existing
// template-fill pipeline (per-vehicle table, same frame() convention as
// fillCostDetail) rather than building a separate standalone deck — see
// docs/CHANGELOG.md (2026-09-09 compatibility review) for why. Pure rendering:
// all scoring/pricing is resolved once by src/lib/romSellPriceLine.ts, the
// same resolver the ROM Configuration step UI uses, so the two surfaces can't
// drift on a missing-romInputs vehicle, an override, or options double-counting.
import type PizZip from 'pizzip'
import type { RomSellPriceLine } from '@/src/lib/romSellPriceLine'
import type { FleetSellPriceTotal } from '@/src/calc/fleetSellPrice'
import type { PricingGate } from '@/src/lib/romComplexityFromProject'
import { romSellPriceSlide } from './slideContent'
import { renderSlide } from './tables'

/** Appendix slide: the internal ROM sell price per chassis (content: slideContent.romSellPriceSlide).
 *  No-ops when `lines` is empty — the caller only keeps this slide when a chassis is priced. */
export function fillRomSellPriceAppendix(
  zip: PizZip,
  slide: number,
  lines: RomSellPriceLine[],
  fleetTotal: FleetSellPriceTotal,
  /** Omitted by callers that have no project context; a missing gate prices normally. */
  gate?: PricingGate,
): void {
  const c = romSellPriceSlide(lines, fleetTotal, gate)
  if (c) renderSlide(zip, slide, c)
}
