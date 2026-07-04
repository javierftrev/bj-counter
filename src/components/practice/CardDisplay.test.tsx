import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CardDisplay } from './CardDisplay'

describe('CardDisplay', () => {
  it('renders the rank for a given card', () => {
    render(<CardDisplay card={{ rank: '5', suit: 'spades' }} />)
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText('♠')).toBeInTheDocument()
  })

  it('renders T for ten card', () => {
    render(<CardDisplay card={{ rank: 'T', suit: 'hearts' }} />)
    expect(screen.getByText('T')).toBeInTheDocument()
  })

  it('shows em-dash placeholder when card is null', () => {
    render(<CardDisplay card={null} />)
    expect(screen.getByTestId('card-display').getAttribute('data-empty')).toBe('true')
  })

  it('exposes data-rank attribute for testing', () => {
    render(<CardDisplay card={{ rank: 'A', suit: 'clubs' }} />)
    expect(screen.getByTestId('card-display').getAttribute('data-rank')).toBe('A')
  })

  it('renders without suit when not provided', () => {
    render(<CardDisplay card={{ rank: '7' }} />)
    expect(screen.getByText('7')).toBeInTheDocument()
  })
})
