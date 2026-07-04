import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useHapticFeedback } from './useHapticFeedback'

describe('useHapticFeedback', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'vibrate', {
      value: vi.fn().mockReturnValue(true),
      writable: true,
      configurable: true,
    })
  })

  it('returns a function', () => {
    const { result } = renderHook(() => useHapticFeedback(true))
    expect(typeof result.current).toBe('function')
  })

  it('calls navigator.vibrate with light pattern (10ms) by default', () => {
    const { result } = renderHook(() => useHapticFeedback(true))
    result.current()
    expect(navigator.vibrate).toHaveBeenCalledWith(10)
  })

  it('uses 25ms for medium and 50ms for heavy', () => {
    const { result } = renderHook(() => useHapticFeedback(true))
    result.current('medium')
    expect(navigator.vibrate).toHaveBeenCalledWith(25)
    result.current('heavy')
    expect(navigator.vibrate).toHaveBeenCalledWith(50)
  })

  it('does NOT call navigator.vibrate when disabled', () => {
    const { result } = renderHook(() => useHapticFeedback(false))
    result.current('heavy')
    expect(navigator.vibrate).not.toHaveBeenCalled()
  })

  it('handles missing navigator.vibrate gracefully', () => {
    Object.defineProperty(navigator, 'vibrate', {
      value: undefined,
      writable: true,
      configurable: true,
    })
    const { result } = renderHook(() => useHapticFeedback(true))
    expect(() => result.current()).not.toThrow()
  })
})
