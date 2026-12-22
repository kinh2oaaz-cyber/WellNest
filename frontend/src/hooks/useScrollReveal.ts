import { useEffect, useRef } from 'react'

/**
 * Reveal an element once it scrolls into view (IntersectionObserver).
 * Falls back to immediately visible with reduced motion or without support.
 */
export function useScrollReveal<T extends HTMLElement>(options: IntersectionObserverInit = {}) {
  const elementRef = useRef<T | null>(null)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion || !('IntersectionObserver' in window)) {
      element.classList.add('is-visible')
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.classList.add('is-visible')
          observer.unobserve(element)
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px', ...options }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return elementRef
}
