import { useCallback } from 'react'

export type HapticPattern = 'light' | 'medium' | 'heavy'

const PATTERNS: Record<HapticPattern, number> = {
  light: 10,
  medium: 25,
  heavy: 50,
}

export function useHapticFeedback(enabled: boolean): (pattern?: HapticPattern) => void {
  return useCallback(
    (pattern: HapticPattern = 'light') => {
      if (!enabled) return
      if (typeof navigator === 'undefined') return
      const vibrate = navigator.vibrate?.bind(navigator)
      if (vibrate === undefined) return
      vibrate(PATTERNS[pattern])
    },
    [enabled],
  )
}
