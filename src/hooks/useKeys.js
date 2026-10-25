import { useEffect, useRef } from 'react'

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ',
  'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', '1', '2', '3', '4', 'Tab',
])

const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)

/**
 * Tracks held keys and forwards key presses to `onDown`.
 * Game keys call preventDefault so the page never scrolls during play.
 */
export function useKeys(onDown, active = true) {
  const held = useRef(new Set())
  const onDownRef = useRef(onDown)
  onDownRef.current = onDown

  useEffect(() => {
    if (!active) return
    const down = (e) => {
      if (isTyping(e.target)) return
      if (GAME_KEYS.has(e.key)) e.preventDefault()
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (!held.current.has(k)) onDownRef.current?.(k, e)
      held.current.add(k)
    }
    const up = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      held.current.delete(k)
    }
    const blur = () => held.current.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [active])

  return held
}
