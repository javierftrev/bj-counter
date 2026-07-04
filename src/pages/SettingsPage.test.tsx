import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SettingsPage } from './SettingsPage'
import { usePreferencesStore } from '../stores/preferences-store'
import { DEFAULT_PREFERENCES } from '../types/preferences'

describe('SettingsPage', () => {
  beforeEach(() => {
    usePreferencesStore.setState({ preferences: DEFAULT_PREFERENCES })
  })

  it('renders all preference controls (el selector de idioma inerte se eliminó en Fase E)', () => {
    render(<SettingsPage />)
    expect(screen.getByLabelText('Tema')).toBeInTheDocument()
    expect(screen.queryByLabelText('Idioma')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Velocidad practice default')).toBeInTheDocument()
    expect(screen.getByLabelText('Vibración háptica')).toBeInTheDocument()
    expect(screen.getByTestId('backup-panel')).toBeInTheDocument()
  })

  it('updates theme via select', () => {
    render(<SettingsPage />)
    fireEvent.change(screen.getByLabelText('Tema'), { target: { value: 'light' } })
    expect(usePreferencesStore.getState().preferences.theme).toBe('light')
  })

  it('updates practice speed via select', () => {
    render(<SettingsPage />)
    fireEvent.change(screen.getByLabelText('Velocidad practice default'), {
      target: { value: 'fast' },
    })
    expect(usePreferencesStore.getState().preferences.defaultPracticeSpeed).toBe('fast')
  })

  it('toggles haptic feedback', () => {
    render(<SettingsPage />)
    expect(usePreferencesStore.getState().preferences.hapticEnabled).toBe(true)
    fireEvent.click(screen.getByLabelText('Vibración háptica'))
    expect(usePreferencesStore.getState().preferences.hapticEnabled).toBe(false)
  })
})
