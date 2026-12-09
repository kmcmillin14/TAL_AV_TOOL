// Feature switches. NEXT_PUBLIC_* values are inlined at BUILD time, so a switch is set in the
// build pipeline (or .env.local for development), not only in the host's runtime settings.

/** Fleet Simulation (step 04). Off unless the build sets NEXT_PUBLIC_SIMULATION=1: the beta ships
 *  without it, and it continues on its own branch (owner, 2026-12-09). Off, the step is hidden, its
 *  route goes to Sizing, and a simulated fleet saved in a project is kept but not applied to pricing. */
export function simulationEnabled(): boolean {
  return process.env.NEXT_PUBLIC_SIMULATION === '1'
}

/** The workflow's step ids in order, as the user sees them. */
export function visibleSteps(): number[] {
  return simulationEnabled() ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 5, 6]
}

/** The number a step shows ("03"), by its place in the visible workflow — Pricing reads 04
 *  while Simulation is hidden. */
export function stepNumber(id: number): string {
  return String(Math.max(0, visibleSteps().indexOf(id))).padStart(2, '0')
}

/** The last step's number ("06"), for "Step 05 / 06" eyebrows. */
export function lastStepNumber(): string {
  return String(visibleSteps().length - 1).padStart(2, '0')
}
