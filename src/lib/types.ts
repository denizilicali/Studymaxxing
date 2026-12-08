export type CharacterId = 'cat' | 'bunny' | 'bear' | 'frog' | 'penguin' | 'duck'
export type ColorId = 'lavender' | 'mint' | 'peach' | 'sky' | 'butter' | 'rose'

/** An active-time interval [startMs, endMs]. Pauses are the gaps between segments. */
export type Segment = [number, number]

export interface Session {
  id: string
  start: number
  end: number
  /** Actual active study time (excludes paused time). */
  durationMs: number
  segments: Segment[]
}

export interface ActiveTimer {
  status: 'running' | 'paused'
  startedAt: number
  /** Closed active intervals. */
  segments: Segment[]
  /** Set while running: when the current active interval began. */
  runStartedAt: number | null
}

export interface Prefs {
  character: CharacterId
  color: ColorId
}

export type Mood = 'idle' | 'studying' | 'paused' | 'happy'

export const CHARACTERS: { id: CharacterId; name: string }[] = [
  { id: 'cat', name: 'Cat' },
  { id: 'bunny', name: 'Bunny' },
  { id: 'bear', name: 'Bear' },
  { id: 'frog', name: 'Frog' },
  { id: 'penguin', name: 'Penguin' },
  { id: 'duck', name: 'Duck' },
]

export const COLORS: { id: ColorId; name: string; fill: string; deep: string }[] = [
  { id: 'lavender', name: 'Lavender', fill: '#D3C2F2', deep: '#B59BE3' },
  { id: 'mint', name: 'Mint', fill: '#BDEBD3', deep: '#8FD3B1' },
  { id: 'peach', name: 'Peach', fill: '#FFD2B8', deep: '#F5AE8A' },
  { id: 'sky', name: 'Sky blue', fill: '#BEE0F6', deep: '#92C6EA' },
  { id: 'butter', name: 'Butter yellow', fill: '#FFF0AA', deep: '#EFD76E' },
  { id: 'rose', name: 'Rose', fill: '#F8C2D4', deep: '#EE9AB8' },
]
