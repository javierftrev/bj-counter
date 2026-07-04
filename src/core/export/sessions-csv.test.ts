import { describe, it, expect } from 'vitest'
import { sessionsToCsv } from './sessions-csv'
import { defaultRules } from '../edge/house-edge'
import type { Session } from '../../types/session'

function makeSession(overrides: Partial<Session>): Session {
  return {
    id: 's1',
    startedAt: Date.UTC(2026, 6, 4, 20, 0, 0),
    endedAt: Date.UTC(2026, 6, 4, 22, 30, 0),
    pausedDuration: 30 * 60 * 1000,
    location: 'Caliente Centro',
    startingBankroll: 1000,
    endingBankroll: 1350,
    roundsPerHour: 100,
    tableRulesSnapshot: defaultRules(),
    betRampSnapshot: null,
    notes: null,
    ...overrides,
  }
}

describe('sessionsToCsv', () => {
  it('produce header + una fila por sesión con la math correcta', () => {
    const csv = sessionsToCsv([makeSession({ expenses: 150 })])
    const [header, row] = csv.split('\r\n')
    expect(header).toBe(
      'fecha,location,horas,manos_est,bankroll_inicial,bankroll_final,profit,gastos,neto,usd_por_hora,notas,campos',
    )
    const cols = row?.split(',') ?? []
    expect(cols[1]).toBe('Caliente Centro')
    expect(cols[2]).toBe('2.00') // 2.5h − 30min pausa
    expect(cols[3]).toBe('200')
    expect(cols[6]).toBe('350')
    expect(cols[7]).toBe('150')
    expect(cols[8]).toBe('200')
    expect(cols[9]).toBe('175.00')
  })

  it('escapa comas, comillas y saltos según RFC 4180', () => {
    const csv = sessionsToCsv([
      makeSession({
        location: 'Casino "El Grande", Tijuana',
        notes: 'línea 1\nlínea 2',
      }),
    ])
    expect(csv).toContain('"Casino ""El Grande"", Tijuana"')
    expect(csv).toContain('"línea 1\nlínea 2"')
  })

  it('serializa los custom fields como pares', () => {
    const csv = sessionsToCsv([
      makeSession({ customFields: { pen: '75%', heat: 'bajo' } }),
    ])
    expect(csv).toContain('pen=75%; heat=bajo')
  })

  it('sesiones sin cerrar producen campos vacíos sin reventar', () => {
    const csv = sessionsToCsv([makeSession({ endedAt: null, endingBankroll: null })])
    const row = csv.split('\r\n')[1] ?? ''
    expect(row).toContain('0.00')
    expect(Number.isNaN(row.length)).toBe(false)
  })
})
