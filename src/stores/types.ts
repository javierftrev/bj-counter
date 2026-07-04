import type { TableRules } from '../core/edge/house-edge'
import type { BetRampInput } from '../core/ramp/bet-ramp'
import type { SpreadDefinition } from '../core/ramp/bet-spread'
import type { Session, ActiveSession } from '../types/session'
import type { PracticeRound, ActiveDrill, PracticeSpeed } from '../types/practice'
import type { RulePreset } from '../types/preset'
import type { UserPreferences } from '../types/preferences'
import type { DrillResult } from '../types/training'

export interface TableSetupStoreState {
  readonly currentRules: TableRules
  readonly presets: readonly RulePreset[]
  readonly currentPresetId: string | null
}

export interface TableSetupStoreActions {
  readonly updateRules: (rules: Partial<TableRules>) => void
  readonly loadPreset: (id: string) => void
  /** Guarda las rules actuales; con `ramp` también snapshotea los player settings. */
  readonly savePreset: (name: string, ramp?: BetRampInput) => Promise<RulePreset>
  readonly deletePreset: (id: string) => Promise<void>
  readonly hydrate: () => Promise<void>
}

export type TableSetupStore = TableSetupStoreState & TableSetupStoreActions

export interface BetRampStoreState {
  readonly input: BetRampInput
  /** Spreads editados por el usuario. El sugerido y los predefinidos se derivan al vuelo. */
  readonly customSpreads: readonly SpreadDefinition[]
  /** Spread que alimenta Summary, Trip Calculator y Variance Visualizer. */
  readonly activeSpreadId: string
}

export interface BetRampStoreActions {
  readonly updateInput: (patch: Partial<BetRampInput>) => void
  readonly loadFromPreset: (preset: RulePreset) => void
  readonly setActiveSpread: (id: string) => void
  /** Upsert por id. */
  readonly saveCustomSpread: (spread: SpreadDefinition) => void
  readonly deleteCustomSpread: (id: string) => void
}

export type BetRampStore = BetRampStoreState & BetRampStoreActions

export interface StartSessionInput {
  readonly startingBankroll: number
  readonly location: string | null
  readonly tableRules: TableRules
  readonly betRamp: BetRampInput | null
  readonly roundsPerHour: number
}

export interface EndSessionInput {
  readonly endingBankroll: number
  readonly notes?: string
  readonly expenses?: number
  readonly customFields?: Readonly<Record<string, string>>
}

export interface SessionStoreState {
  readonly active: ActiveSession | null
  readonly history: readonly Session[]
}

export interface SessionStoreActions {
  readonly startSession: (input: StartSessionInput) => void
  readonly pauseSession: () => void
  readonly resumeSession: () => void
  readonly endSession: (input: EndSessionInput) => Promise<void>
  readonly deleteSession: (id: string) => Promise<void>
  readonly hydrate: () => Promise<void>
}

export type SessionStore = SessionStoreState & SessionStoreActions

export interface StartDrillInput {
  readonly deckCount: number
  readonly speed: PracticeSpeed
  readonly seed?: number
}

export interface PracticeStoreState {
  readonly activeDrill: ActiveDrill | null
  readonly history: readonly PracticeRound[]
  /** true cuando hydrate() ya cargó IndexedDB — la UI no debe decidir resume antes. */
  readonly hydrated: boolean
}

export interface PracticeStoreActions {
  readonly startDrill: (input: StartDrillInput) => void
  readonly resumeDrill: () => boolean
  readonly abandonDrill: () => Promise<void>
  readonly completeDrill: (userFinalRC: number) => Promise<void>
  readonly tick: () => void
  readonly hydrate: () => Promise<void>
}

export type PracticeStore = PracticeStoreState & PracticeStoreActions

export interface TrainingStoreState {
  readonly results: readonly DrillResult[]
  readonly hydrated: boolean
}

export interface TrainingStoreActions {
  /** Persiste el resultado y lo antepone al historial in-memory. */
  readonly recordResult: (result: DrillResult) => void
  readonly hydrate: () => Promise<void>
}

export type TrainingStore = TrainingStoreState & TrainingStoreActions

export interface PreferencesStoreState {
  readonly preferences: UserPreferences
}

export interface PreferencesStoreActions {
  readonly update: (patch: Partial<UserPreferences>) => void
  readonly hydrate: () => Promise<void>
}

export type PreferencesStore = PreferencesStoreState & PreferencesStoreActions
