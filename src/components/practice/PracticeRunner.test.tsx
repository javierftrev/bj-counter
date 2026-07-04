import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { PracticeRunner } from './PracticeRunner'
import type { ActiveDrill } from '../../types/practice'

const baseDrill: ActiveDrill = {
  id: 'current',
  shoeSeed: 42,
  deckCount: 6,
  speed: 'medium',
  position: 0,
  startedAt: 1000,
  lastActionAt: 1000,
}

describe('PracticeRunner', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the empty card placeholder at position 0', () => {
    render(
      <PracticeRunner
        drill={baseDrill}
        onTick={vi.fn()}
        onDone={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )
    expect(screen.getByTestId('card-display').getAttribute('data-empty')).toBe('true')
  })

  it('renders a card at a given position', () => {
    render(
      <PracticeRunner
        drill={{ ...baseDrill, position: 3 }}
        onTick={vi.fn()}
        onDone={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )
    const card = screen.getByTestId('card-display')
    expect(card.getAttribute('data-empty')).toBeNull()
    expect(card.getAttribute('data-rank')).toBeTruthy()
  })

  it('calls onTick at the speed interval', () => {
    const onTick = vi.fn()
    render(
      <PracticeRunner
        drill={baseDrill}
        onTick={onTick}
        onDone={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(onTick).toHaveBeenCalledTimes(1)

    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(onTick).toHaveBeenCalledTimes(3)
  })

  it('ticks faster at casino speed (250ms)', () => {
    const onTick = vi.fn()
    render(
      <PracticeRunner
        drill={{ ...baseDrill, speed: 'casino' }}
        onTick={onTick}
        onDone={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(onTick).toHaveBeenCalledTimes(4)
  })

  it('calls onDone when Done button pressed', () => {
    const onDone = vi.fn()
    render(
      <PracticeRunner
        drill={baseDrill}
        onTick={vi.fn()}
        onDone={onDone}
        onAbandon={vi.fn()}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }))
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('calls onAbandon when Abandonar pressed', () => {
    const onAbandon = vi.fn()
    render(
      <PracticeRunner
        drill={baseDrill}
        onTick={vi.fn()}
        onDone={vi.fn()}
        onAbandon={onAbandon}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Abandonar' }))
    expect(onAbandon).toHaveBeenCalledOnce()
  })

  it('displays penetration percentage', () => {
    render(
      <PracticeRunner
        drill={{ ...baseDrill, position: 156 }}
        onTick={vi.fn()}
        onDone={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )
    expect(screen.getByText('50%')).toBeInTheDocument()
  })

  it('auto-finishes the drill when position reaches the cut card', () => {
    const onDone = vi.fn()
    render(
      <PracticeRunner
        // 6 decks → cut card en floor(312 × 0.75) = 234
        drill={{ ...baseDrill, position: 234 }}
        onTick={vi.fn()}
        onDone={onDone}
        onAbandon={vi.fn()}
      />,
    )
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('does not run the interval once at the cut card', () => {
    const onTick = vi.fn()
    render(
      <PracticeRunner
        drill={{ ...baseDrill, position: 234 }}
        onTick={onTick}
        onDone={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(onTick).not.toHaveBeenCalled()
  })

  it('stops ticking on unmount', () => {
    const onTick = vi.fn()
    const { unmount } = render(
      <PracticeRunner
        drill={baseDrill}
        onTick={onTick}
        onDone={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(onTick).toHaveBeenCalledTimes(1)

    unmount()

    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(onTick).toHaveBeenCalledTimes(1)
  })
})
