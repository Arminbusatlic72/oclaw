'use client'

import {useEffect, type RefObject} from 'react'

export default function useParallax(ref: RefObject<HTMLElement | null>, speed: number): void {
  useEffect(() => {
    const element = ref.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!element || reducedMotion.matches) return

    let disposed = false
    let stop: (() => void) | undefined

    async function initialize(element: HTMLElement) {
      const [{gsap}, {ScrollTrigger}] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ])
      if (disposed || reducedMotion.matches) return

      gsap.registerPlugin(ScrollTrigger)
      gsap.set(element, {willChange: 'transform'})
      const setY = gsap.quickSetter(element, 'y', 'px')
      const trigger = ScrollTrigger.create({
        trigger: element,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const distance = window.innerHeight * speed
          const offset = (self.progress - 0.5) * distance * 2
          setY(-offset)
        },
      })

      stop = () => {
        trigger.kill()
        gsap.set(element, {clearProps: 'transform,willChange'})
      }
    }

    void initialize(element).catch(() => {
      // The image remains visible if the optional animation fails to load.
    })

    return () => {
      disposed = true
      stop?.()
    }
  }, [ref, speed])
}
