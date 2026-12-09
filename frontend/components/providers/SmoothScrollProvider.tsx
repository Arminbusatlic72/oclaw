'use client'

import {useEffect} from 'react'
import type Lenis from 'lenis'

type SmoothScrollProviderProps = {
  children: React.ReactNode
}

export default function SmoothScrollProvider({children}: SmoothScrollProviderProps) {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotion.matches) return

    let lenis: Lenis | undefined
    let disposed = false
    let started = false

    const initialize = async () => {
      if (started) return
      started = true
      const {default: Lenis} = await import('lenis')
      if (disposed || reducedMotion.matches) return

      lenis = new Lenis({
        autoRaf: true,
        smoothWheel: true,
        syncTouch: false,
        lerp: 0.085,
      })
    }

    const start = () => {
      void initialize().catch(() => {
        // Native scrolling remains available if the optional chunk fails to load.
      })
    }
    const cancel =
      typeof window.requestIdleCallback === 'function'
        ? (() => {
            const id = window.requestIdleCallback(start, {timeout: 1200})
            return () => window.cancelIdleCallback(id)
          })()
        : (() => {
            const id = window.setTimeout(start, 200)
            return () => window.clearTimeout(id)
          })()

    window.addEventListener('wheel', start, {once: true, passive: true})

    return () => {
      disposed = true
      cancel()
      window.removeEventListener('wheel', start)
      lenis?.destroy()
    }
  }, [])

  return <>{children}</>
}
