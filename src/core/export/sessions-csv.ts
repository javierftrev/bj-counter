import {
  sessionDurationMs,
  sessionProfit,
  sessionExpenses,
  sessionNetProfit,
  sessionDollarsPerHour,
  estimatedHandsPlayed,
  type Session,
} from '../../types/session'

const HEADER = [
  'fecha',
  'location',
  'horas',
  'manos_est',
  'bankroll_inicial',
  'bankroll_final',
  'profit',
  'gastos',
  'neto',
  'usd_por_hora',
  'notas',
  'campos',
] as const

/** Escapa un campo CSV según RFC 4180 (comillas si trae coma/quote/salto). */
function csvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function fieldsSummary(session: Session): string {
  const fields = session.customFields ?? {}
  return Object.entries(fields)
    .map(([key, value]) => (value !== '' ? `${key}=${value}` : key))
    .join('; ')
}

export function sessionsToCsv(sessions: readonly Session[]): string {
  const rows = sessions.map((s) => {
    const duration = sessionDurationMs(s)
    const hours = duration / 3_600_000
    const perHour = sessionDollarsPerHour(s)
    return [
      new Date(s.startedAt).toISOString(),
      s.location ?? '',
      hours.toFixed(2),
      String(estimatedHandsPlayed(duration, s.roundsPerHour)),
      String(s.startingBankroll),
      s.endingBankroll !== null ? String(s.endingBankroll) : '',
      String(sessionProfit(s)),
      String(sessionExpenses(s)),
      String(sessionNetProfit(s)),
      perHour !== null ? perHour.toFixed(2) : '',
      s.notes ?? '',
      fieldsSummary(s),
    ]
      .map(csvField)
      .join(',')
  })
  return [HEADER.join(','), ...rows].join('\r\n')
}
