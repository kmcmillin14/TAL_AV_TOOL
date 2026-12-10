'use client'

// Proposal details in the Software card (spec: Pricing, *Configure rows*): the facts the proposal records
// but no price reads — the rest of the interlocked equipment, the WMS vendor, other AGVs on site. They
// moved here with the scored questions when Step 1 dropped its interlocks and software sections, and
// write the same project fields.
import Icon from '@/src/design-system/components/Icon'
import { INTERLOCKS } from '@/src/lib/constants/enums'
import { toggleIn } from '@/src/lib/complexityMatrix'
import type { StoredProject } from '@/src/lib/storage'
import { YesNo } from './ComplexityMatrix'

/** PLC is the scored row above; 'None' is what an empty list becomes (toggleIn). */
const OTHER_INTERLOCKS = INTERLOCKS.filter(i => i !== 'PLC Systems' && i !== 'None')

/** A free-text fact, saved on blur so typing doesn't re-price the page per keystroke. */
function TextFact({ id, label, value, placeholder, onCommit }: {
  id: string; label: string; value: string | undefined; placeholder: string; onCommit: (v: string | undefined) => void
}) {
  return (
    <div className="fld">
      <label htmlFor={id}>{label}</label>
      <input
        id={id} type="text" placeholder={placeholder} key={value ?? ''} defaultValue={value ?? ''}
        onBlur={e => { const v = e.target.value.trim() || undefined; if (v !== value) onCommit(v) }}
      />
    </div>
  )
}

export default function SoftwareDetails({ project, onPatch }: {
  project: StoredProject; onPatch: (patch: Partial<StoredProject>) => void
}) {
  const interlocks = project.interlocks ?? []
  return (
    <>
      <h3 className="cx-group">Proposal details</h3>
      <div className="cx-details">
        <div className="fld">
          <label>Other equipment the fleet interlocks with</label>
          <div className="cert-grid">
            {OTHER_INTERLOCKS.map(item => {
              const on = interlocks.includes(item)
              return (
                <label key={item} className={`chk${on ? ' on' : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => onPatch({ interlocks: toggleIn(interlocks, item, !on) })} />
                  <span className="box">{on && <Icon name="check" size={10} />}</span>
                  <span>{item}</span>
                </label>
              )
            })}
          </div>
        </div>
        {project.wmsRequired && (
          <TextFact
            id="cx-wms-vendor" label="WMS vendor" value={project.wmsVendor} placeholder="e.g. Manhattan, SAP EWM"
            onCommit={v => onPatch({ wmsVendor: v })}
          />
        )}
        <div className="fld">
          <label>Other AGVs on site</label>
          <YesNo value={project.otherAGVs} label="Other AGVs on site" onChange={v => onPatch({ otherAGVs: v })} />
        </div>
        {project.otherAGVs && (
          <TextFact
            id="cx-agv-vendor" label="Other AGV vendor" value={project.otherAGVVendor} placeholder="e.g. Linde, Jungheinrich"
            onCommit={v => onPatch({ otherAGVVendor: v })}
          />
        )}
      </div>
    </>
  )
}
