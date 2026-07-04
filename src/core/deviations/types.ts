export type Action = 'H' | 'S' | 'D' | 'P' | 'R' | 'Dh' | 'Ds'

export type Direction = 'gte' | 'lte'

export interface DeviationEntry {
  readonly player: number
  readonly dealer: number
  readonly isPair: boolean
  readonly isSoft: boolean
  readonly threshold: number
  readonly direction: Direction
  readonly action: Action
}

export interface LookupContext {
  readonly player: number
  readonly dealer: number
  readonly isSoft: boolean
  readonly isPair: boolean
  readonly trueCount: number
  readonly surrenderAllowed: boolean
  readonly doubleAfterSplit: boolean
}
