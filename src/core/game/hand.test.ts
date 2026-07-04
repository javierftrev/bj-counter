import { describe, it, expect } from 'vitest'
import { handValue, isBust, isBlackjack, isPair, pairValue, cardValue } from './hand'
import type { Card, Rank } from '../counting/hi-lo'

function cards(...ranks: Rank[]): Card[] {
  return ranks.map((rank) => ({ rank, suit: 'spades' as const }))
}

describe('handValue', () => {
  it('suma totales duros', () => {
    expect(handValue(cards('T', '6'))).toEqual({ total: 16, isSoft: false })
    expect(handValue(cards('7', '9'))).toEqual({ total: 16, isSoft: false })
    expect(handValue(cards('2', '3', '4'))).toEqual({ total: 9, isSoft: false })
  })

  it('el As cuenta 11 mientras no reviente (soft)', () => {
    expect(handValue(cards('A', '6'))).toEqual({ total: 17, isSoft: true })
    expect(handValue(cards('A', 'K'))).toEqual({ total: 21, isSoft: true })
  })

  it('el As cae a 1 cuando 11 revienta', () => {
    expect(handValue(cards('A', '6', 'T'))).toEqual({ total: 17, isSoft: false })
    expect(handValue(cards('A', 'A'))).toEqual({ total: 12, isSoft: true })
    expect(handValue(cards('A', 'A', '9'))).toEqual({ total: 21, isSoft: true })
    expect(handValue(cards('A', 'A', 'T', '9'))).toEqual({ total: 21, isSoft: false })
  })

  it('detecta bust', () => {
    expect(isBust(cards('T', '6', '9'))).toBe(true)
    expect(isBust(cards('A', '6', '9'))).toBe(false)
  })
})

describe('isBlackjack / isPair', () => {
  it('blackjack es 21 con exactamente 2 cartas', () => {
    expect(isBlackjack(cards('A', 'Q'))).toBe(true)
    expect(isBlackjack(cards('A', '5', '5'))).toBe(false)
    expect(isBlackjack(cards('7', '7', '7'))).toBe(false)
  })

  it('pares por valor: T y Q son par de dieces', () => {
    expect(isPair(cards('8', '8'))).toBe(true)
    expect(isPair(cards('T', 'Q'))).toBe(true)
    expect(isPair(cards('A', 'A'))).toBe(true)
    expect(isPair(cards('8', '9'))).toBe(false)
    expect(isPair(cards('8', '8', '8'))).toBe(false)
  })

  it('pairValue: A,A → 11; T,K → 10', () => {
    expect(pairValue(cards('A', 'A'))).toBe(11)
    expect(pairValue(cards('T', 'K'))).toBe(10)
    expect(pairValue(cards('4', '4'))).toBe(4)
  })

  it('cardValue de figuras es 10 y As 11', () => {
    expect(cardValue('J')).toBe(10)
    expect(cardValue('A')).toBe(11)
    expect(cardValue('2')).toBe(2)
  })
})
