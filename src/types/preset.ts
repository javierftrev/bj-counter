import type { TableRules } from '../core/edge/house-edge'

export type RulePreset = {
  readonly id: string
  readonly name: string
  readonly tableRules: TableRules
  readonly bankroll: number | null
  readonly unit: number | null
  readonly maxRatio: number | null
  readonly wongOutTC: number | null
  readonly createdAt: number
}
