import { useEffect, useRef } from 'react'

/**
 * Sizes a canvas to its container at a fixed logical resolution (w x h),
 * scaling for devicePixelRatio. Draw code always works in logical units.
 */
export function useCanvas(w, h) {
  const canvasRef = useRef(null)
  const ctxRef = useRef(null)
  const scaleRef = useRef(1)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = () => {
      const cssW = canvas.parentElement.clientWidth
      const cssH = (cssW * h) / w
      const dpr = window.devicePixelRatio || 1
      canvas.style.width = cssW + 'px'
      canvas.style.height = cssH + 'px'
      canvas.width = Math.round(cssW * dpr)
      canvas.height = Math.round(cssH * dpr)
      scaleRef.current = cssW / w
      const ctx = canvas.getContext('2d')
      ctx.setTransform((cssW * dpr) / w, 0, 0, (cssH * dpr) / h, 0, 0)
      ctxRef.current = ctx
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas.parentElement)
    return () => ro.disconnect()
  }, [w, h])

  /** Converts a pointer event to logical canvas coordinates. */
  const toLocal = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return { x: ((e.clientX - rect.left) / rect.width) * w, y: ((e.clientY - rect.top) / rect.height) * h }
  }

  return { canvasRef, ctxRef, toLocal }
}
