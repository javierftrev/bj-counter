import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { BottomNav } from './BottomNav'

function renderWithRouter() {
  return render(
    <MemoryRouter>
      <BottomNav />
    </MemoryRouter>,
  )
}

describe('BottomNav', () => {
  it('shows the 5 training tabs', () => {
    renderWithRouter()
    expect(screen.getByText('Entrenar')).toBeInTheDocument()
    expect(screen.getByText('Índices')).toBeInTheDocument()
    expect(screen.getByText('Betting')).toBeInTheDocument()
    expect(screen.getByText('Sesiones')).toBeInTheDocument()
    expect(screen.getByText('Ajustes')).toBeInTheDocument()
  })

  it('renders exactly 5 tab links', () => {
    renderWithRouter()
    expect(screen.getAllByRole('link')).toHaveLength(5)
  })

  it('has a navigation landmark', () => {
    renderWithRouter()
    expect(screen.getByRole('navigation', { name: /principal/i })).toBeInTheDocument()
  })
})
