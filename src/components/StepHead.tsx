import type { ReactNode } from 'react'
import { lastStepNumber, stepNumber } from '@/src/lib/features'

/** A step's heading, the same on every step: its number, its title and, when it helps, one line under it. */
export default function StepHead({ step, title, desc, children }: { step: number; title: string; desc?: string; children?: ReactNode }) {
  return (
    <div className="page-header">
      <div className="page-title">
        <span className="step-num">Step {stepNumber(step)} / {lastStepNumber()}</span>
        <h1>{title}</h1>
        {desc && <div className="desc">{desc}</div>}
      </div>
      {children}
    </div>
  )
}
