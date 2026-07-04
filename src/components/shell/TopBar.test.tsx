import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TopBar } from './TopBar'

describe('TopBar', () => {
  it('renders the bj-counter brand', () => {
    render(<TopBar />)
    expect(screen.getByText('bj-counter')).toBeInTheDocument()
  })

  it('shows the training label', () => {
    render(<TopBar />)
    expect(screen.getByText('Training')).toBeInTheDocument()
  })

  it('has banner role from header element', () => {
    render(<TopBar />)
    expect(screen.getByRole('banner')).toBeInTheDocument()
  })
})
