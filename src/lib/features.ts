// The workflow's steps as the user sees them. Step ids stay as they are in the URLs (`/step5` is
// Pricing); id 4 — Fleet Simulation — lives on its own branch (`feature/simulation-v2`) and is not part
// of this app (owner, 2026-12-10), so the numbers shown skip it: Pricing reads 04, Export 05.

const STEPS = [0, 1, 2, 3, 5, 6]

/** Sizing's section 04, *Operations*, is hidden (owner, 2026-12-23). Set to true to bring it back. */
export const SHOW_OPERATIONS: boolean = false

/** The workflow's step ids in order. */
export function visibleSteps(): number[] {
  return STEPS
}

/** The number a step shows ("03"), by its place in the workflow — Pricing (id 5) reads 04. */
export function stepNumber(id: number): string {
  return String(Math.max(0, STEPS.indexOf(id))).padStart(2, '0')
}

/** The last step's number ("05"), for "Step 04 / 05" eyebrows. */
export function lastStepNumber(): string {
  return String(STEPS.length - 1).padStart(2, '0')
}

/** Each step's name as the ribbon shows it — shared with Start's step strips. */
export const STEP_LABEL: Record<number, string> = {
  0: 'Start', 1: 'Intake', 2: 'Vehicles', 3: 'Sizing', 5: 'ROM Pricing', 6: 'Presentation',
}
