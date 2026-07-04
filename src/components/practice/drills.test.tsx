import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ReactNode } from 'react'
import { BasicStrategyDrill } from './BasicStrategyDrill'
import { DeviationsDrill } from './DeviationsDrill'
import { TcConversionDrill } from './TcConversionDrill'
import { BetSpreadDrill } from './BetSpreadDrill'
import { PracticeHub } from './PracticeHub'
import { TrainingStats } from './TrainingStats'
import { useTrainingStore } from '../../stores/training-store'
import { usePracticeStore } from '../../stores/practice-store'
import { useTableSetupStore } from '../../stores/table-setup-store'
import { useBetRampStore, SUGGESTED_SPREAD_ID } from '../../stores/bet-ramp-store'
import { usePreferencesStore } from '../../stores/preferences-store'
import { DEFAULT_PREFERENCES } from '../../types/preferences'
import { defaultRules } from '../../core/edge/house-edge'
import { getDb, resetDb } from '../../db/db'
import type { DrillResult } from '../../types/training'

function wrap(children: ReactNode) {
  return render(<MemoryRouter>{children}</MemoryRouter>)
}

function resetStores() {
  localStorage.clear()
  useTrainingStore.setState({ results: [], hydrated: true })
  usePracticeStore.setState({ activeDrill: null, history: [], hydrated: true })
  useTableSetupStore.setState({ currentRules: defaultRules(), presets: [], currentPresetId: null })
  useBetRampStore.setState({
    input: { bankroll: 10_000, unit: 25, maxRatio: 8, wongOutTC: null },
    customSpreads: [],
    activeSpreadId: SUGGESTED_SPREAD_ID,
  })
  usePreferencesStore.setState({ preferences: DEFAULT_PREFERENCES })
}

describe('BasicStrategyDrill', () => {
  beforeEach(resetStores)
  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('muestra la mano, responde y avanza con feedback', () => {
    wrap(<BasicStrategyDrill />)
    expect(screen.getAllByTestId('mini-card').length).toBeGreaterThanOrEqual(3)
    expect(screen.getByTestId('quiz-score').textContent).toBe('0/0')

    fireEvent.click(screen.getByRole('button', { name: 'Hit' }))
    expect(screen.getByTestId('quiz-feedback')).toBeInTheDocument()
    expect(screen.getByTestId('quiz-score').textContent).toMatch(/^[01]\/1$/)

    fireEvent.click(screen.getByTestId('quiz-next'))
    expect(screen.queryByTestId('quiz-feedback')).not.toBeInTheDocument()
  })

  it('al salir guarda el DrillResult de la sesión', () => {
    const view = wrap(<BasicStrategyDrill />)
    fireEvent.click(screen.getByRole('button', { name: 'Stand' }))
    view.unmount()

    const results = useTrainingStore.getState().results
    expect(results).toHaveLength(1)
    expect(results[0]?.drillType).toBe('basicStrategy')
    expect(results[0]?.questions).toBe(1)
  })

  it('sin respuestas no guarda nada al salir', () => {
    const view = wrap(<BasicStrategyDrill />)
    view.unmount()
    expect(useTrainingStore.getState().results).toHaveLength(0)
  })
})

describe('TcConversionDrill', () => {
  beforeEach(resetStores)
  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('validar la respuesta computada correctamente da acierto', () => {
    wrap(<TcConversionDrill />)
    const rc = Number(screen.getByTestId('tc-question-rc').textContent?.replace('+', ''))
    const decks = Number(screen.getByTestId('tc-question-decks').textContent)
    const correct = Math.floor(rc / decks)

    fireEvent.change(screen.getByLabelText(/True count/), { target: { value: String(correct) } })
    fireEvent.click(screen.getByRole('button', { name: 'Validar' }))

    expect(screen.getByTestId('quiz-feedback').textContent).toMatch(/Correcto/)
    expect(screen.getByTestId('quiz-score').textContent).toBe('1/1')
  })

  it('una respuesta equivocada muestra la correcta', () => {
    wrap(<TcConversionDrill />)
    const rc = Number(screen.getByTestId('tc-question-rc').textContent?.replace('+', ''))
    const decks = Number(screen.getByTestId('tc-question-decks').textContent)
    const wrong = Math.floor(rc / decks) + 5

    fireEvent.change(screen.getByLabelText(/True count/), { target: { value: String(wrong) } })
    fireEvent.click(screen.getByRole('button', { name: 'Validar' }))

    expect(screen.getByTestId('quiz-feedback').textContent).toMatch(/✗/)
  })
})

describe('DeviationsDrill', () => {
  beforeEach(resetStores)
  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('muestra el TC del escenario y acepta una respuesta', () => {
    wrap(<DeviationsDrill />)
    expect(screen.getByTestId('deviation-tc')).toBeInTheDocument()

    const buttons = screen
      .getAllByRole('button')
      .filter((b) => ['Hit', 'Stand', 'Double', 'Split', 'Surrender', 'Take', 'Pass'].includes(b.textContent ?? ''))
    expect(buttons.length).toBeGreaterThan(0)
    fireEvent.click(buttons[0] as HTMLElement)
    expect(screen.getByTestId('quiz-feedback')).toBeInTheDocument()
  })
})

describe('BetSpreadDrill', () => {
  beforeEach(resetStores)
  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('pregunta con el TC y las opciones del spread activo', () => {
    wrap(<BetSpreadDrill />)
    expect(screen.getByTestId('bet-question-tc')).toBeInTheDocument()
    const options = screen.getByTestId('bet-options').querySelectorAll('button')
    expect(options.length).toBeGreaterThan(1)

    fireEvent.click(options[0] as HTMLElement)
    expect(screen.getByTestId('quiz-feedback')).toBeInTheDocument()
  })
})

describe('PracticeHub', () => {
  beforeEach(resetStores)
  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('lista los 6 drills y el link a stats', () => {
    wrap(<PracticeHub />)
    for (const id of ['counting', 'basic', 'deviations', 'tc', 'bets', 'free']) {
      expect(screen.getByTestId(`hub-${id}`)).toBeInTheDocument()
    }
    expect(screen.getByTestId('hub-stats-link')).toBeInTheDocument()
  })

  it('muestra banner de resume cuando hay drill de conteo interrumpido', () => {
    usePracticeStore.setState({
      activeDrill: {
        id: 'current',
        shoeSeed: 1,
        deckCount: 6,
        speed: 'medium',
        position: 30,
        startedAt: Date.now(),
        lastActionAt: Date.now(),
      },
      hydrated: true,
    })
    wrap(<PracticeHub />)
    expect(screen.getByTestId('hub-resume-banner')).toBeInTheDocument()
  })

  it('muestra el accuracy del último resultado por drill', () => {
    const result: DrillResult = {
      id: 'r1',
      timestamp: Date.now(),
      drillType: 'basicStrategy',
      questions: 10,
      correct: 9,
      misses: [],
    }
    useTrainingStore.setState({ results: [result], hydrated: true })
    wrap(<PracticeHub />)
    expect(screen.getByTestId('hub-basic').textContent).toMatch(/90%/)
  })
})

describe('TrainingStats', () => {
  beforeEach(resetStores)
  afterEach(async () => {
    await getDb().delete()
    resetDb()
  })

  it('agrega accuracy por drill y lista problem hands', () => {
    const now = Date.now()
    useTrainingStore.setState({
      results: [
        {
          id: 'a',
          timestamp: now - 1000,
          drillType: 'deviations',
          questions: 10,
          correct: 8,
          misses: [{ prompt: '15 vs T @ TC -1', given: 'Surrender', correct: 'Hit' }],
        },
        {
          id: 'b',
          timestamp: now - 2000,
          drillType: 'deviations',
          questions: 10,
          correct: 6,
          misses: [],
        },
      ],
      hydrated: true,
    })
    wrap(<TrainingStats />)

    const row = screen.getByTestId('stats-row-deviations')
    // 14/20 = 70% en ambas ventanas.
    expect(row.textContent).toMatch(/70%/)
    expect(screen.getByTestId('misses-list').textContent).toMatch(/15 vs T/)
  })
})
