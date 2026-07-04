import { useEffect, useState } from 'react'

export function useTimestampTimer(
  startedAt: number | null,
  pausedDuration: number,
  isPaused: boolean,
  pauseStartedAt: number | null,
  intervalMs: number = 1000,
): number {
  const [elapsedMs, setElapsedMs] = useState<number>(() => {
    if (startedAt === null) return 0
    if (isPaused && pauseStartedAt !== null) {
      return Math.max(0, pauseStartedAt - startedAt - pausedDuration)
    }
    return Math.max(0, Date.now() - startedAt - pausedDuration)
  })

  useEffect(() => {
    if (startedAt === null) {
      setElapsedMs(0)
      return
    }

    const compute = (): number => {
      if (isPaused && pauseStartedAt !== null) {
        return Math.max(0, pauseStartedAt - startedAt - pausedDuration)
      }
      return Math.max(0, Date.now() - startedAt - pausedDuration)
    }

    setElapsedMs(compute())

    if (isPaused) {
      return
    }

    const handle = window.setInterval(() => {
      setElapsedMs(compute())
    }, intervalMs)

    return () => {
      window.clearInterval(handle)
    }
  }, [startedAt, pausedDuration, isPaused, pauseStartedAt, intervalMs])

  return elapsedMs
}

export function formatElapsed(ms: number): string {
  const total = Math.floor(ms / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
