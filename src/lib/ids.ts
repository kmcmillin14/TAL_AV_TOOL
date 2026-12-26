/** A new flow id — the one format for flows made in Step 1, Sizing and the Simulate layout. */
export const newFlowId = () => 'f_' + Math.random().toString(36).slice(2, 10)

/** A route with nothing entered. Forms wrap it in `blankZeros` so its zeros show as empty boxes. */
export const emptyFlow = () => ({
  id: newFlowId(), origin: '', destination: '', distanceFt: 0, thruPerHr: 0, routeLayout: 'medium' as const, turns: 'some' as const, liftHeightFt: 0,
})
