import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { EdgeDisplay } from './EdgeDisplay'
import { defaultRules } from '../../core/edge/house-edge'

describe('EdgeDisplay', () => {
  it('shows the anchor edge for default 6-deck S17 DAS NoSurrender 3:2 + cut card', () => {
    render(<EdgeDisplay rules={defaultRules()} />)
    expect(screen.getByTestId('edge-value').textContent).toBe('+0.43%')
  })

  it('shows higher edge for 6:5 blackjack payout', () => {
    render(<EdgeDisplay rules={{ ...defaultRules(), blackjackPayout: '6:5' }} />)
    expect(screen.getByTestId('edge-value').textContent).toBe('+1.82%')
  })

  it('warns when edge is high (>1%)', () => {
    render(<EdgeDisplay rules={{ ...defaultRules(), blackjackPayout: '6:5' }} />)
    expect(screen.getByText(/Edge alta/i)).toBeInTheDocument()
  })

  it('does not warn for typical positive edge', () => {
    render(<EdgeDisplay rules={defaultRules()} />)
    expect(screen.queryByText(/Edge alta/i)).not.toBeInTheDocument()
  })

  it('shows player advantage label for negative edge', () => {
    render(<EdgeDisplay rules={{ ...defaultRules(), decks: 1 }} />)
    expect(screen.getByText(/Ventaja del jugador/i)).toBeInTheDocument()
  })
})
