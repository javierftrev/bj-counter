import { describe, it, expect } from 'vitest'
import {
  houseEdge,
  defaultRules,
  wizardCalculatorAnchorRules,
  type TableRules,
  type DeckCount,
} from './house-edge'

const TOLERANCE = 5

describe('wizardCalculatorAnchorRules — match exacto contra screenshot Wizard', () => {
  it('8D S17 DAS double-any resplit4 no-RSA no-HSA OBO no-surrender 3:2 → 0.44686%', () => {
    const rules = wizardCalculatorAnchorRules()
    expect(houseEdge(rules)).toBeCloseTo(0.0044686, TOLERANCE)
  })
})

describe('defaultRules — config canónica para el proyecto', () => {
  it('6D S17 DAS double-any resplit4 OBO no-surrender 3:2 (Vegas Strip clásico)', () => {
    const rules = defaultRules()
    expect(rules.decks).toBe(6)
    expect(rules.dealerSoft17).toBe('stand')
    expect(rules.doubleAfterSplit).toBe(true)
    expect(rules.surrender).toBe('none')
    expect(rules.blackjackPayout).toBe('3:2')
    expect(rules.protectionVsDealerBJ).toBe(true)
  })

  it('6D S17 DAS edge ≈ 0.42686% (Wizard cut card)', () => {
    expect(houseEdge(defaultRules())).toBeCloseTo(0.0042686, TOLERANCE)
  })
})

describe('houseEdge — single-rule deltas (signos correctos)', () => {
  const anchor = wizardCalculatorAnchorRules()

  it('H17 agrega exactamente +0.0022 sobre S17', () => {
    const rules: TableRules = { ...anchor, dealerSoft17: 'hit' }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 + 0.0022, TOLERANCE)
  })

  it('No DAS agrega exactamente +0.0014', () => {
    const rules: TableRules = { ...anchor, doubleAfterSplit: false }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 + 0.0014, TOLERANCE)
  })

  it('Double 9-11 only agrega +0.0009', () => {
    const rules: TableRules = { ...anchor, doublingRestrictions: '9-11' }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 + 0.0009, TOLERANCE)
  })

  it('Double 10-11 only agrega +0.0018', () => {
    const rules: TableRules = { ...anchor, doublingRestrictions: '10-11' }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 + 0.0018, TOLERANCE)
  })

  it('Late surrender resta -0.0008 (favor jugador)', () => {
    const rules: TableRules = { ...anchor, surrender: 'late' }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 - 0.0008, TOLERANCE)
  })

  it('Resplit aces resta -0.0008', () => {
    const rules: TableRules = { ...anchor, resplitAces: true }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 - 0.0008, TOLERANCE)
  })

  it('Hit split aces resta -0.0019', () => {
    const rules: TableRules = { ...anchor, hitSplitAces: true }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 - 0.0019, TOLERANCE)
  })

  it('Blackjack 6:5 es catastrófico — agrega +0.0139', () => {
    const rules: TableRules = { ...anchor, blackjackPayout: '6:5' }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 + 0.0139, TOLERANCE)
  })

  it('Sin protection vs dealer BJ (ENHC equivalente) agrega +0.0011', () => {
    const rules: TableRules = { ...anchor, protectionVsDealerBJ: false }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 + 0.0011, TOLERANCE)
  })

  it('Resplit a 3 hands agrega +0.0001', () => {
    const rules: TableRules = { ...anchor, resplitLimit: 3 }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 + 0.0001, TOLERANCE)
  })

  it('Resplit a 2 hands agrega +0.0010', () => {
    const rules: TableRules = { ...anchor, resplitLimit: 2 }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 + 0.0010, TOLERANCE)
  })
})

describe('houseEdge — efecto del número de decks', () => {
  const anchor = wizardCalculatorAnchorRules()

  it('1 deck resta -0.0048 (single-deck favorece jugador)', () => {
    const rules: TableRules = { ...anchor, decks: 1 }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 - 0.0048, TOLERANCE)
  })

  it('2 decks resta -0.0019', () => {
    const rules: TableRules = { ...anchor, decks: 2 }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 - 0.0019, TOLERANCE)
  })

  it('4 decks resta -0.0006', () => {
    const rules: TableRules = { ...anchor, decks: 4 }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 - 0.0006, TOLERANCE)
  })

  it('5 decks resta -0.0003', () => {
    const rules: TableRules = { ...anchor, decks: 5 }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 - 0.0003, TOLERANCE)
  })

  it('6 decks resta -0.0002', () => {
    const rules: TableRules = { ...anchor, decks: 6 }
    expect(houseEdge(rules)).toBeCloseTo(0.0044686 - 0.0002, TOLERANCE)
  })

  it('8 decks es el baseline (0 delta)', () => {
    expect(houseEdge(anchor)).toBeCloseTo(0.0044686, TOLERANCE)
  })

  it('edge es monótonamente no-decreciente al ir de 1 a 8 decks', () => {
    const decks: readonly DeckCount[] = [1, 2, 4, 5, 6, 8]
    let prev = -Infinity
    for (const d of decks) {
      const e = houseEdge({ ...anchor, decks: d })
      expect(e).toBeGreaterThanOrEqual(prev)
      prev = e
    }
  })
})

describe('houseEdge — combinaciones reales contra valores publicados', () => {
  it('Single deck S17 DAS double-any: ligero player edge', () => {
    const rules: TableRules = {
      decks: 1,
      dealerSoft17: 'stand',
      doubleAfterSplit: true,
      doublingRestrictions: 'any',
      resplitLimit: 4,
      resplitAces: false,
      hitSplitAces: false,
      blackjackPayout: '3:2',
      surrender: 'none',
      protectionVsDealerBJ: true,
    }
    // -0.0048 + 0.0044686 = -0.0003314 (player edge ~0.03%)
    expect(houseEdge(rules)).toBeCloseTo(-0.0003314, TOLERANCE)
  })

  it('Peor common config: 8D H17 No-DAS Double-10/11 NoSurrender 6:5 ENHC', () => {
    const rules: TableRules = {
      decks: 8,
      dealerSoft17: 'hit',
      doubleAfterSplit: false,
      doublingRestrictions: '10-11',
      resplitLimit: 4,
      resplitAces: false,
      hitSplitAces: false,
      blackjackPayout: '6:5',
      surrender: 'none',
      protectionVsDealerBJ: false,
    }
    const expected = 0.0044686 + 0.0022 + 0.0014 + 0.0018 + 0.0139 + 0.0011
    expect(houseEdge(rules)).toBeCloseTo(expected, TOLERANCE)
  })

  it('Mejor common config: 1D S17 DAS Late RSA HSA double-any (player edge)', () => {
    const rules: TableRules = {
      decks: 1,
      dealerSoft17: 'stand',
      doubleAfterSplit: true,
      doublingRestrictions: 'any',
      resplitLimit: 4,
      resplitAces: true,
      hitSplitAces: true,
      blackjackPayout: '3:2',
      surrender: 'late',
      protectionVsDealerBJ: true,
    }
    const expected = 0.0044686 - 0.0048 - 0.0008 - 0.0008 - 0.0019
    expect(houseEdge(rules)).toBeCloseTo(expected, TOLERANCE)
  })
})

