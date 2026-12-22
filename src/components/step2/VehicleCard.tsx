'use client'

import { Fragment, useState } from 'react'
import TrafficLight from '@/src/design-system/components/TrafficLight'
import Icon from '@/src/design-system/components/Icon'
import VehicleSpecSheet from './VehicleSpecSheet'
import { View3DButton } from './Vehicle3DViewer'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import type { GateResult, QualificationResult } from '@/src/calc/types'
import { LOAD_COUPLED_GATES, TRANSFER_COUPLED_GATES } from '@/src/calc/trafficLight'
import type { UnitSystem } from '@/src/lib/utils/units'
import { TalLogo } from '@/src/components/TalLogo'
import {
  capacityDisplay, liftValue,
  speedDisplay as fmtSpeed, batteryDisplay as fmtBattery, batteryLifeDisplay as fmtBatteryLife,
  transferDisplay, payloadsDisplay,
} from '@/src/lib/vehicleDisplay'

interface VehicleCardProps {
  vehicle: Vehicle
  result: QualificationResult
  /** False before Intake is answered: a plain catalogue card — no verdict, no gate bar. */
  showFit?: boolean
  unitSystem: UnitSystem
  filterKey: string
}

type Face = 'front' | 'back'

function isTAL(partnership: string) {
  return partnership === 'TAL Integrated' || partnership === 'TAL 3rd Party'
}

export default function VehicleCard({ vehicle, result, showFit = true, unitSystem, filterKey }: VehicleCardProps) {
  const [face, setFace] = useState<Face>('front')
  const [imgError, setImgError] = useState(false)
  const { status } = result
  const statusCls = showFit ? status.toLowerCase() as 'green' | 'yellow' | 'red' : 'no-fit'

  // Reset to front face whenever the filter signature changes,
  // so a card doesn't stay on the back after filter narrows the visible set.
  const [faceFor, setFaceFor] = useState(filterKey)
  if (faceFor !== filterKey) { setFaceFor(filterKey); setFace('front') }

  const isBack = face === 'back'

  // ── Triage derivations (front face) ──────────────────────────────────────
  // The bar always shows EVERY hard gate (answered or not) so the full set of
  // hard requirements is visible; soft gates appear only once they're in play.
  // With 2+ loads (or pick-up/drop-off sets) each one is a single check — its
  // coupled gates fold into it — listed under its own heading in the hover.
  // A load or move this vehicle doesn't take is grey ('off'), not a fault, while it takes another one
  // (a mixed fleet splits them); it is red only when the vehicle takes none.
  type Check = { key: string; name: string; st: 'pass' | 'fail' | 'soft' | 'skip' | 'off'; reason: string; group?: string; offLabel?: string }
  const gateStatus = (g: GateResult): Check['st'] =>
    g.skipped ? 'skip' : g.passed ? 'pass' : g.severity === 'hard' ? 'fail' : 'soft'
  const byLoad = (result.perLoad?.length ?? 0) > 1 ? result.perLoad! : null
  const byTransfer = result.perTransfer ?? null
  const loadsTaken = byLoad?.filter(l => l.passed).length ?? 0
  const movesTaken = byTransfer?.filter(t => t.passed).length ?? 0
  const folded = (g: GateResult) =>
    (byLoad && LOAD_COUPLED_GATES.has(g.gateId)) || (byTransfer && TRANSFER_COUPLED_GATES.has(g.gateId))
  const checks: Check[] = !showFit ? [] : [
    ...[...result.hardGates, ...result.softPreferences.filter(g => !g.skipped)]
      .filter(g => !folded(g))
      .map(g => ({ key: g.gateId + g.name, name: g.name, st: gateStatus(g), reason: g.reason })),
    ...(byLoad ?? []).map(l => ({
      key: 'load-' + l.loadId, name: l.label, group: 'Loads', reason: l.reason, offLabel: 'Not carried',
      st: (!l.passed ? (loadsTaken ? 'off' : 'fail') : l.skipped ? 'skip' : l.review ? 'soft' : 'pass') as Check['st'],
    })),
    ...(byTransfer ?? []).map(t => ({
      key: 'transfer-' + t.transferId, name: t.label, group: 'Pick-ups and drop-offs', reason: t.reason, offLabel: 'Not done',
      st: (!t.passed ? (movesTaken ? 'off' : 'fail') : t.skipped ? 'skip' : t.review ? 'soft' : 'pass') as Check['st'],
    })),
  ]
  // The count is over what applies to this vehicle: a load it doesn't take isn't a check it failed.
  const counted = checks.filter(c => c.st !== 'off')
  const passedCount = counted.filter(c => c.st === 'pass').length
  const gateStatusLabel: Record<string, string> = {
    pass: 'Pass', fail: 'Fail', soft: 'Review', skip: 'Not set',
  }
  // Under the verdict: how much of the site this vehicle covers, when it isn't all of it.
  const share = (n: number, of: number, noun: string) => `${n} of ${of} ${noun}${of === 1 ? '' : 's'}`
  const coverage = !showFit || status === 'RED' ? null : [
    byLoad && loadsTaken < byLoad.length ? share(loadsTaken, byLoad.length, 'load') : null,
    byTransfer && movesTaken < byTransfer.length ? share(movesTaken, byTransfer.length, 'move') : null,
  ].filter(Boolean).join(' · ') || null
  // Evaluation is still "in process" when a hard requirement hasn't been answered
  // yet (a skipped hard gate) — unless something already fails hard (RED is final).
  const evalInProcess = showFit && status !== 'RED' && result.hardGates.some(g => g.skipped)
  // Spec display strings — shared with the comparison modal (src/lib/vehicleDisplay.ts)
  const capDisplay = capacityDisplay(vehicle, unitSystem)
  const transfers = transferDisplay(vehicle)
  const liftVal = liftValue(vehicle, unitSystem)
  const speedDisplay = fmtSpeed(vehicle, unitSystem)
  const batteryDisplay = fmtBattery(vehicle)
  const batteryLifeDisplay = fmtBatteryLife(vehicle)

  return (
    <div className={`veh-card ${statusCls}`}>
      <div className={`veh-card-inner ${isBack ? 'flipped' : ''}`}>

        {/* ───────── FRONT ───────── */}
        <div className="veh-card-face veh-card-front" inert={isBack}>
          <div className="veh-img-area">
            {vehicle.display.heroImage && !imgError ? (
              // eslint-disable-next-line @next/next/no-img-element -- 16:9 card photo sized via CSS object-fit
              <img
                src={vehicle.display.heroImage}
                alt={vehicle.name}
                className="veh-photo"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="veh-no-img">{vehicle.display.category}</div>
            )}
            {isTAL(vehicle.display.partnership)
              ? <TalLogo className="veh-tal-logo" />
              : <div className="veh-integration int-3p">3rd Party</div>
            }
            <View3DButton vehicle={vehicle} unitSystem={unitSystem} />
          </div>

          <div className="veh-body">
            <div className="veh-header">
              <div className="veh-name-block">
                <div className="name">{vehicle.name}</div>
                <div className="mfr">{vehicle.display.manufacturer}</div>
              </div>
              {showFit && (
                <div className="veh-verdict">
                  {evalInProcess ? (
                    <span className="veh-eval-wip" title="Not all requirements are answered yet — finish Step 1 for a final verdict">
                      <Icon name="warn" size={13} />
                      Eval in process
                    </span>
                  ) : (
                    <TrafficLight status={status} />
                  )}
                  {coverage && <span className="veh-coverage">{coverage}</span>}
                </div>
              )}
            </div>

            {checks.length > 0 && (
              <div
                className="veh-gatebar"
                tabIndex={0}
                aria-label={`${passedCount} of ${counted.length} requirement checks pass — hover for detail`}
              >
                <div className="veh-gatebar-top">
                  <span className="veh-gatebar-cap">Requirement checks</span>
                  <span className="veh-gatebar-count mono">{passedCount}/{counted.length}</span>
                </div>
                <div className="veh-gatebar-segs">
                  {checks.map(c => <span key={c.key} className={`vg-seg ${c.st}`} />)}
                </div>

                {/* Hover/focus tooltip — every hard gate (answered or not) plus
                    any soft gate in play; unanswered hard gates read "Not set".
                    Several loads / pick-up-drop-offs: one row each, under a heading. */}
                <div className="veh-gatebar-tip" role="tooltip">
                  {checks.map((c, i) => (
                    <Fragment key={c.key}>
                      {c.group && c.group !== checks[i - 1]?.group && <div className="vgt-group">{c.group}</div>}
                      <div className={`vgt-row${c.st === 'off' ? ' is-off' : ''}`}>
                        <span className={`vgt-dot ${c.st}`} aria-hidden />
                        <div className="vgt-text">
                          <span className="vgt-name">{c.name}</span>
                          {(c.st === 'fail' || c.st === 'soft' || c.st === 'off') && c.reason && (
                            <span className="vgt-reason">{c.reason}</span>
                          )}
                        </div>
                        <span className={`vgt-badge ${c.st}`}>{c.st === 'off' ? c.offLabel : gateStatusLabel[c.st]}</span>
                      </div>
                    </Fragment>
                  ))}
                </div>
              </div>
            )}

            <div className="veh-spec-list">
              <div className="veh-spec-row">
                <span className="spec-k">Capacity</span>
                <span className="spec-v">{capDisplay}</span>
              </div>
              <div className="veh-spec-row">
                <span className="spec-k">Lift</span>
                <span className="spec-v">{liftVal}</span>
              </div>
              <div className="veh-spec-row">
                <span className="spec-k">Max Speed</span>
                <span className="spec-v">{speedDisplay}</span>
              </div>
              <div className="veh-spec-row">
                <span className="spec-k">Battery</span>
                <span className="spec-v">{batteryDisplay}</span>
              </div>
              <div className="veh-spec-row">
                <span className="spec-k">Battery Life</span>
                <span className="spec-v">{batteryLifeDisplay}</span>
              </div>
              <div className="veh-spec-row">
                <span className="spec-k">Payloads</span>
                <span className="spec-v">{payloadsDisplay(vehicle)}</span>
              </div>
              <div className="veh-spec-row">
                <span className="spec-k">Transfer</span>
                <span className="spec-v">{transfers}</span>
              </div>
            </div>

            <div className="veh-foot">
              <button
                type="button"
                className="link-btn"
                onClick={() => setFace('back')}
              >
                Full Spec Sheet →
              </button>
            </div>
          </div>
        </div>

        {/* ───────── BACK ───────── */}
        <div className="veh-card-face veh-card-back" inert={!isBack}>
          <div className="veh-back-title">
            <span className="bt-name">{vehicle.name}</span>
            <div className="veh-back-title-actions">
              {vehicle.display.cutsheet && (
                <a
                  className="veh-back-download"
                  href={vehicle.display.cutsheet}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Download spec sheet (PDF)"
                  onClick={e => e.stopPropagation()}
                >
                  <Icon name="download" size={12} /> Spec sheet
                </a>
              )}
              <button
                type="button"
                className="veh-back-close"
                aria-label="Back to summary"
                onClick={() => setFace('front')}
              >
                ←
              </button>
            </div>
          </div>

          <div className="veh-back-content">
            <VehicleSpecSheet vehicle={vehicle} unitSystem={unitSystem} />
          </div>
        </div>
      </div>
    </div>
  )
}
