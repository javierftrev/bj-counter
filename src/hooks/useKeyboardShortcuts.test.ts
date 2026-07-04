import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useKeyboardShortcuts } from './useKeyboardShortcuts'

describe('useKeyboardShortcuts', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('calls matching handler when key pressed', () => {
    const handler = vi.fn()
    renderHook(() => useKeyboardShortcuts({ '+': handler }))

    document.dispatchEvent(new KeyboardEvent('keydown', { key: '+' }))
    expect(handler).toHaveBeenCalledOnce()
  })

  it('does not call handler for unmapped keys', () => {
    const handler = vi.fn()
    renderHook(() => useKeyboardShortcuts({ '+': handler }))

    document.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }))
    expect(handler).not.toHaveBeenCalled()
  })

  it('skips handlers when target is an input element', () => {
    const handler = vi.fn()
    renderHook(() => useKeyboardShortcuts({ r: handler }))

    const input = document.createElement('input')
    document.body.appendChild(input)

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))

    expect(handler).not.toHaveBeenCalled()
  })

  it('skips handlers when target is contentEditable', () => {
    const handler = vi.fn()
    renderHook(() => useKeyboardShortcuts({ x: handler }))

    const div = document.createElement('div')
    div.setAttribute('contenteditable', 'true')
    document.body.appendChild(div)

    div.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }))

    expect(handler).not.toHaveBeenCalled()
  })

  it('cleans up listener on unmount', () => {
    const handler = vi.fn()
    const { unmount } = renderHook(() => useKeyboardShortcuts({ a: handler }))

    unmount()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    expect(handler).not.toHaveBeenCalled()
  })

  it('uses latest handler reference (re-renders are picked up)', () => {
    const handler1 = vi.fn()
    const handler2 = vi.fn()
    const { rerender } = renderHook(
      ({ h }: { h: typeof handler1 }) => useKeyboardShortcuts({ q: h }),
      { initialProps: { h: handler1 } },
    )

    rerender({ h: handler2 })
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'q' }))

    expect(handler1).not.toHaveBeenCalled()
    expect(handler2).toHaveBeenCalledOnce()
  })
})
