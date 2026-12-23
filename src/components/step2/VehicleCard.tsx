'use client'

import { useState } from 'react'
import TrafficLight from '@/src/design-system/components/TrafficLight'
import Icon from '@/src/design-system/components/Icon'
import VehicleSpecSheet from './VehicleSpecSheet'
import { View3DButton } from './Vehicle3DViewer'
import type { Vehicle } from '@/src/lib/vehicleLibrary'
import FitReview from './FitReview'
import { CHECK_GROUPS } from '@/src/calc/gates'
import { checkCount, counted, fitChecks, type InPlay } from '@/src/lib/fitChecks'
import type { QualificationResult } from '@/src/calc/types'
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
  /** The checks this project needs (`checksInPlay`), so every card lists the same rows. */
  inPlay: InPlay
  unitSystem: UnitSystem
  filterKey: string
}

type Face = 'front' | 'back'

function isTAL(partnership: string) {
  return partnership === 'TAL Integrated' || partnership === 'TAL 3rd Party'
}

export default function VehicleCard({ vehicle, result, showFit = true, inPlay, unitSystem, filterKey }: VehicleCardProps) {
  const [face, setFace] = useState<Face>('front')
  const [reviewing, setReviewing] = useState(false)
  const [imgError, setImgError] = useState(false)
  const { status } = result
  const statusCls = showFit ? status.toLowerCase() as 'green' | 'yellow' | 'red' : 'no-fit'

  // Reset to front face whenever the filter signature changes,
  // so a card doesn't stay on the back after filter narrows the visible set.
  const [faceFor, setFaceFor] = useState(filterKey)
  if (faceFor !== filterKey) { setFaceFor(filterKey); setFace('front') }

  const isBack = face === 'back'

  // The bar shows every check in play, in the same order on every card (src/lib/fitChecks.ts).
  // Hovering lists them; clicking opens the review panel.
  const checks = showFit ? fitChecks(result, inPlay) : []
  const { passed: passedCount, of: checkTotal, rest } = checkCount(checks)
  const byLoad = (result.perLoad?.length ?? 0) > 1 ? result.perLoad! : null
  const byTransfer = result.perTransfer ?? null
  const loadsTaken = byLoad?.filter(l => l.passed).length ?? 0
  const movesTaken = byTransfer?.filter(t => t.passed).length ?? 0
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
      {reviewing && <FitReview vehicle={vehicle} result={result} checks={checks} inProcess={evalInProcess} onClose={() => setReviewing(false)} />}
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
              <div className="veh-gatebar">
                <button type="button" className="veh-gatebar-btn" data-tour="fit" onClick={() => setReviewing(true)}
                  aria-label={`${passedCount} of ${checkTotal} requirement checks pass${rest}. Review ${vehicle.name}'s fit`}>
                  <span className="veh-gatebar-top">
                    <span className="veh-gatebar-cap">Requirement checks</span>
                    <span className="veh-gatebar-count mono">{passedCount}/{checkTotal}{rest}</span>
                    <span className="veh-gatebar-open">Review fit</span>
                  </span>
                  <span className="veh-gatebar-segs">
                    {counted(checks).map(c => <span key={c.key} className={`vg-seg ${c.state}`} />)}
                  </span>
                </button>

                {/* Hover/focus tooltip — the same rows under their group headings, each group always in the same column. */}
                <div className="veh-gatebar-tip" role="tooltip">
                  {[CHECK_GROUPS.slice(0, 3), CHECK_GROUPS.slice(3)].map((column, i) => (
                    <div key={i}>
                      {column.map(({ title }) => {
                        const rows = checks.filter(c => c.group === title)
                        return rows.length > 0 && (
                          <div key={title} className="vgt-block">
                            <div className="vgt-group">{title}</div>
                            {rows.map(c => (
                              <div key={c.key} className={`vgt-row${c.state === 'off' ? ' is-off' : ''}`}>
                                <span className={`vgt-dot ${c.state}`} aria-hidden />
                                <div className="vgt-text">
                                  <span className="vgt-name">{c.name}</span>
                                  {c.short && <span className="vgt-reason">{c.short}</span>}
                                </div>
                                <span className={`vgt-badge ${c.state}`}>{c.badge}</span>
                              </div>
                            ))}
                          </div>
                        )
                      })}
                    </div>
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
