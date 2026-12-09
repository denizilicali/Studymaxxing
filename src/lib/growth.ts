const HOUR = 3_600_000
/** Start thresholds (ms of cumulative study) for levels 1..5. */
export const LEVEL_STARTS = [0, 1 * HOUR, 3 * HOUR, 6 * HOUR, 10 * HOUR]
export const MAX_LEVEL = LEVEL_STARTS.length

export interface Growth {
  level: number
  /** 0..1 progress within the current level (1 at max level). */
  fraction: number
  remainingMs: number
  maxed: boolean
}

export function getGrowth(totalMs: number): Growth {
  const total = Math.max(0, totalMs)
  let level = 1
  for (let i = 0; i < LEVEL_STARTS.length; i++) if (total >= LEVEL_STARTS[i]) level = i + 1
  if (level === MAX_LEVEL) return { level, fraction: 1, remainingMs: 0, maxed: true }
  const start = LEVEL_STARTS[level - 1]
  const next = LEVEL_STARTS[level]
  return { level, fraction: (total - start) / (next - start), remainingMs: next - total, maxed: false }
}

/** Study time spanned by one level (for converting earned time to a percentage). */
export function levelSpan(level: number): number {
  return level >= MAX_LEVEL ? 0 : LEVEL_STARTS[level] - LEVEL_STARTS[level - 1]
}

/** Continuous growth value 1..MAX_LEVEL (level + progress within it) for smooth visuals. */
export function growthValue(g: Growth): number {
  return g.maxed ? MAX_LEVEL : g.level + g.fraction
}
