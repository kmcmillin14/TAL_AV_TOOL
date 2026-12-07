// Flow-group colours: Step 3's groups, and the simulation's loads and flow list.
// TAL red is reserved for accent semantics and excluded. Color-blind-safe choices.

const ASSIGNABLE = [
  '#5fa8e0',  // info blue
  '#5eea90',  // good green
  '#f5b341',  // warn amber
  '#a78bfa',  // violet
  '#22d3ee',  // cyan
  '#f0875e',  // coral
] as const

/** The curated, color-blind-safe palette a user can pick a group color from.
 *  Same set groups take by position by default; TAL red stays reserved for accent. */
export const GROUP_PALETTE: readonly string[] = ASSIGNABLE

/**
 * Resolve every group's colour by its POSITION in the ordered group list, so
 * adjacent groups are always distinct (name-hashing collided — "Group 1/2/3"
 * could all land on the same colour). An explicit user override always wins.
 */
export function groupColorMap(
  orderedGroups: readonly string[],
  overrides: Record<string, string> = {},
): Record<string, string> {
  const map: Record<string, string> = {}
  orderedGroups.forEach((g, i) => {
    map[g] = overrides[g] ?? ASSIGNABLE[i % ASSIGNABLE.length]
  })
  return map
}

/** Each flow's colour: its Step 3 group's colour, else the palette by its order among the
 *  ungrouped flows — the simulation's loads and flow list. */
export function flowColorMap(
  flows: readonly { id: string; sectionName?: string | null }[],
  groupColors: Record<string, string>,
): Record<string, string> {
  const map: Record<string, string> = {}
  let k = 0
  for (const f of flows) {
    const g = f.sectionName ? groupColors[f.sectionName] : undefined
    map[f.id] = g ?? ASSIGNABLE[k++ % ASSIGNABLE.length]
  }
  return map
}
