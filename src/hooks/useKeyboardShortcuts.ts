import { useEffect, useRef } from 'react'

export type KeyHandler = (event: KeyboardEvent) => void

export type KeyHandlerMap = Readonly<Record<string, KeyHandler>>

function isEditableElement(target: EventTarget | null): boolean {
  if (target === null) return false
  if (target instanceof HTMLInputElement) return true
  if (target instanceof HTMLTextAreaElement) return true
  if (target instanceof HTMLSelectElement) return true
  if (target instanceof HTMLElement) {
    if (target.isContentEditable) return true
    const ce = target.getAttribute('contenteditable')
    if (ce === 'true' || ce === '') return true
  }
  return false
}

export function useKeyboardShortcuts(handlers: KeyHandlerMap): void {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableElement(event.target)) return
      const handler = handlersRef.current[event.key]
      if (handler !== undefined) {
        handler(event)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])
}
