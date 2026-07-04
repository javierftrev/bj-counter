import type { Theme, Language } from './app'
import type { PracticeSpeed } from './practice'

export interface UserPreferences {
  readonly theme: Theme
  readonly language: Language
  readonly hapticEnabled: boolean
  readonly defaultPracticeSpeed: PracticeSpeed
  readonly defaultDeckCount: number
  readonly defaultRoundsPerHour: number
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  language: 'es-MX',
  hapticEnabled: true,
  defaultPracticeSpeed: 'medium',
  defaultDeckCount: 6,
  defaultRoundsPerHour: 100,
}
