import { useEffect, useRef } from 'react'

/** Runs `tick(dt)` every animation frame (dt in seconds, clamped) unless paused. */
export function useGameLoop(tick, paused) {
  const tickRef = useRef(tick)
  tickRef.current = tick

  useEffect(() => {
    let raf
    let last = performance.now()
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!paused) tickRef.current(dt)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [paused])
}
