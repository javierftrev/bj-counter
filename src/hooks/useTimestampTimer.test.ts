import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTimestampTimer, formatElapsed } from './useTimestampTimer'

describe('useTimestampTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns 0 when startedAt is null', () => {
    const { result } = renderHook(() => useTimestampTimer(null, 0, false, null))
    expect(result.current).toBe(0)
  })

  it('returns elapsed time when running', () => {
    const start = 1_000_000
    const { result } = renderHook(() => useTimestampTimer(start, 0, false, null))
    expect(result.current).toBe(0)

    act(() => {
      vi.advanceTimersByTime(5_000)
    })

    expect(result.current).toBeGreaterThanOrEqual(5_000)
    expect(result.current).toBeLessThan(6_000)
  })

  it('subtracts pausedDuration from elapsed', () => {
    const start = 1_000_000
    vi.setSystemTime(start + 10_000)
    const { result } = renderHook(() => useTimestampTimer(start, 3_000, false, null))
    expect(result.current).toBe(7_000)
  })

  it('is frozen when isPaused=true', () => {
    const start = 1_000_000
    const pauseStart = start + 10_000
    vi.setSystemTime(pauseStart)
    const { result } = renderHook(() =>
      useTimestampTimer(start, 0, true, pauseStart),
    )
    expect(result.current).toBe(10_000)

    act(() => {
      vi.setSystemTime(start + 30_000)
      vi.advanceTimersByTime(20_000)
    })

    expect(result.current).toBe(10_000)
  })
})

describe('formatElapsed', () => {
  it('formats minutes:seconds for under an hour', () => {
    expect(formatElapsed(0)).toBe('0:00')
    expect(formatElapsed(45_000)).toBe('0:45')
    expect(formatElapsed(125_000)).toBe('2:05')
    expect(formatElapsed(3_599_000)).toBe('59:59')
  })

  it('formats hours:minutes:seconds for an hour or more', () => {
    expect(formatElapsed(3_600_000)).toBe('1:00:00')
    expect(formatElapsed(3_725_000)).toBe('1:02:05')
    expect(formatElapsed(7_200_000)).toBe('2:00:00')
  })
})
