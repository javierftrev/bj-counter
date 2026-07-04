import { useEffect, useRef, useState } from 'react'
import { nanoid } from 'nanoid'
import { mulberry32 } from '../core/random/rng'
import { useTrainingStore } from '../stores/training-store'
import type { DrillType, DrillMiss } from '../types/training'

export interface QuizAnswer {
  readonly given: string
  readonly correct: string
  readonly isCorrect: boolean
  readonly explanation: string | null
}

/**
 * Sesión de quiz genérica para los drills: genera preguntas con un rng
 * seedeado, lleva score y racha, acumula misses para el review, y guarda el
 * DrillResult al salir del drill (unmount) si hubo al menos una respuesta.
 */
export function useQuizSession<Q>(drillType: DrillType, generate: (rng: () => number) => Q) {
  const recordResult = useTrainingStore((s) => s.recordResult)

  const rngRef = useRef<(() => number) | null>(null)
  if (rngRef.current === null) {
    rngRef.current = mulberry32(Date.now() & 0x7fffffff)
  }
  const rng = rngRef.current

  const [question, setQuestion] = useState<Q>(() => generate(rng))
  const [answered, setAnswered] = useState<QuizAnswer | null>(null)
  const [index, setIndex] = useState(1)
  const [correctCount, setCorrectCount] = useState(0)
  const [streak, setStreak] = useState(0)

  const missesRef = useRef<DrillMiss[]>([])
  const statsRef = useRef({ questions: 0, correct: 0 })

  const submit = (answer: QuizAnswer, prompt: string) => {
    if (answered !== null) return
    setAnswered(answer)
    statsRef.current.questions += 1
    if (answer.isCorrect) {
      statsRef.current.correct += 1
      setCorrectCount((c) => c + 1)
      setStreak((s) => s + 1)
    } else {
      setStreak(0)
      missesRef.current.push({ prompt, given: answer.given, correct: answer.correct })
    }
  }

  const next = () => {
    setAnswered(null)
    setQuestion(generate(rng))
    setIndex((i) => i + 1)
  }

  useEffect(() => {
    return () => {
      const { questions, correct } = statsRef.current
      if (questions === 0) return
      recordResult({
        id: nanoid(),
        timestamp: Date.now(),
        drillType,
        questions,
        correct,
        misses: missesRef.current.slice(0, 50),
      })
    }
    // recordResult de zustand es estable; drillType es constante por pantalla.
  }, [drillType, recordResult])

  const answeredCount = answered !== null ? index : index - 1

  return { question, answered, index, answeredCount, correctCount, streak, submit, next }
}
