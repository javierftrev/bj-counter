import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PracticeResult } from './PracticeResult'
import type { PracticeRound } from '../../types/practice'

const correctRound: PracticeRound = {
  id: 'r1',
  timestamp: Date.now(),
  deckCount: 6,
  speed: 'medium',
  cardsShown: 100,
  finalRcCorrect: 5,
  finalRcUser: 5,
  durationMs: 60_000,
  accuracy: 1,
}

const wrongRound: PracticeRound = {
  ...correctRound,
  id: 'r2',
  finalRcUser: 3,
  accuracy: 0,
}

describe('PracticeResult', () => {
  it('shows perfect headline for accuracy=1', () => {
    render(<PracticeResult round={correctRound} onNewDrill={vi.fn()} />)
    expect(screen.getByTestId('result-headline').textContent).toMatch(/Perfecto/)
  })

  it('shows off headline for accuracy=0', () => {
    render(<PracticeResult round={wrongRound} onNewDrill={vi.fn()} />)
    expect(screen.getByTestId('result-headline').textContent).toMatch(/Off/)
  })

  it('shows user count, correct count, cards seen, and duration', () => {
    render(<PracticeResult round={correctRound} onNewDrill={vi.fn()} />)
    expect(screen.getAllByText('+5')).toHaveLength(2)
    expect(screen.getByText('100')).toBeInTheDocument()
    expect(screen.getByText('1:00')).toBeInTheDocument()
  })

  it('shows diff hint only when wrong', () => {
    const { rerender } = render(<PracticeResult round={correctRound} onNewDrill={vi.fn()} />)
    expect(screen.queryByTestId('diff-hint')).not.toBeInTheDocument()

    rerender(<PracticeResult round={wrongRound} onNewDrill={vi.fn()} />)
    expect(screen.getByTestId('diff-hint').textContent).toMatch(/-2/)
  })

  it('calls onNewDrill when Nuevo drill clicked', () => {
    const onNewDrill = vi.fn()
    render(<PracticeResult round={correctRound} onNewDrill={onNewDrill} />)
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo drill' }))
    expect(onNewDrill).toHaveBeenCalledOnce()
  })

  it('formats positive RC with +sign and negative without', () => {
    const negRound = { ...correctRound, finalRcCorrect: -3, finalRcUser: -3 }
    render(<PracticeResult round={negRound} onNewDrill={vi.fn()} />)
    expect(screen.getAllByText('-3')).toHaveLength(2)
  })
})
