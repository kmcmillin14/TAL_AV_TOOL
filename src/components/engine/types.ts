import type { Flow, Traffic } from '@/src/calc/types'

/** What Sizing saves in one go: its flows and groups, or Shift coverage's schedule (Intake's own fields) and target.
 *  Every key is a schema field, so a partial patch is safe (see updateProject). */
export interface EnginePatch {
  flows?: Flow[]
  flowGroups?: string[]
  siteTraffic?: Traffic
  targetUtilization?: number
  shiftsPerDay?: number
  hoursPerShift?: number
  operatingDaysPattern?: string
}
