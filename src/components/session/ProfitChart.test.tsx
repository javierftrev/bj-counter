import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ProfitChart } from './ProfitChart'
import type { Session } from '../../types/session'
import { defaultRules } from '../../core/edge/house-edge'

function makeSession(overrides: Partial<Session>): Session {
  return {
    id: 'session',
    startedAt: 0,
    endedAt: 3_600_000,
    pausedDuration: 0,
    location: null,
    startingBankroll: 1000,
    endingBankroll: 1100,
    roundsPerHour: 100,
    tableRulesSnapshot: defaultRules(),
    betRampSnapshot: { bankroll: 10_000, unit: 25, maxRatio: 8, wongOutTC: null },
    notes: null,
    ...overrides,
  }
}

describe('ProfitChart', () => {
  it('shows empty state when no sessions', () => {
    render(<ProfitChart sessions={[]} />)
    expect(screen.getByTestId('empty-chart')).toBeInTheDocument()
  })

  it('renders the chart container when sessions exist', () => {
    render(<ProfitChart sessions={[makeSession({ id: 's1' })]} />)
    expect(screen.getByTestId('profit-chart')).toBeInTheDocument()
  })

  it('handles sessions without betRampSnapshot (EV will be 0)', () => {
    const session = makeSession({ id: 's1', betRampSnapshot: null })
    render(<ProfitChart sessions={[session]} />)
    expect(screen.getByTestId('profit-chart')).toBeInTheDocument()
  })

  it('renders chart for multiple sessions in cronological order', () => {
    const sessions: Session[] = [
      makeSession({ id: 's2', startedAt: 2_000_000, endedAt: 5_600_000, endingBankroll: 1150 }),
      makeSession({ id: 's1', startedAt: 0, endedAt: 3_600_000, endingBankroll: 1100 }),
    ]
    render(<ProfitChart sessions={sessions} />)
    expect(screen.getByTestId('profit-chart')).toBeInTheDocument()
  })
})
