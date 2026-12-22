import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

/** True while the page is scrolling down (used to shrink the header). */
export function useScrollDirection(threshold = 8) {
  const [hidden, setHidden] = useState(false)
  const lastY = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - lastY.current) < threshold) return
      setHidden(y > 120 && y > lastY.current)
      lastY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])

  return hidden
}

/** Haptic feedback where the platform supports the Vibration API. */
export function useHaptics() {
  return (duration = 8) => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(duration)
    }
  }
}

/** Long-press handler (touch and mouse). */
export function useLongPress(callback: () => void, delay = 500) {
  const timer = useRef<number | null>(null)
  const start = () => {
    timer.current = window.setTimeout(callback, delay)
  }
  const clear = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }
  return {
    onTouchStart: start,
    onTouchEnd: clear,
    onTouchMove: clear,
    onMouseDown: start,
    onMouseUp: clear,
    onMouseLeave: clear,
  }
}

/** Edge-swipe back gesture on touch devices. */
export function useSwipeBack() {
  useEffect(() => {
    let startX = 0
    let startY = 0
    let tracking = false

    const onStart = (e: TouchEvent) => {
      const touch = e.touches[0]
      tracking = touch.clientX < 28
      startX = touch.clientX
      startY = touch.clientY
    }
    const onEnd = (e: TouchEvent) => {
      if (!tracking) return
      tracking = false
      const touch = e.changedTouches[0]
      const dx = touch.clientX - startX
      const dy = Math.abs(touch.clientY - startY)
      if (dx > 70 && dy < 60) window.history.back()
    }

    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchend', onEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchend', onEnd)
    }
  }, [])
}

/** Restore the scroll position when returning to a route (state retention). */
export function useScrollRestoration() {
  const location = useLocation()
  const positions = useRef(new Map<string, number>())

  useEffect(() => {
    const key = location.pathname + location.search
    const saved = positions.current.get(key)
    if (saved !== undefined) {
      window.scrollTo(0, saved)
    } else {
      window.scrollTo(0, 0)
    }
    return () => {
      positions.current.set(key, window.scrollY)
    }
  }, [location.pathname, location.search])
}

/** Horizontal swipe to change the active tab on touch devices. */
export function useSwipeTabs<T extends string>(order: readonly T[], active: T, setActive: (tab: T) => void) {
  const start = useRef<{ x: number; y: number } | null>(null)

  return {
    onTouchStart: (e: React.TouchEvent) => {
      const touch = e.touches[0]
      start.current = { x: touch.clientX, y: touch.clientY }
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!start.current) return
      const touch = e.changedTouches[0]
      const dx = touch.clientX - start.current.x
      const dy = Math.abs(touch.clientY - start.current.y)
      start.current = null
      if (Math.abs(dx) < 60 || dy > 60) return
      const index = order.indexOf(active)
      const next = dx < 0 ? order[index + 1] : order[index - 1]
      if (next) setActive(next)
    },
  }
}
