import gsap from 'gsap'
import { useEffect, useRef } from 'react'

interface RadiantFlashOverlayProps {
  origin: { x: number; y: number }
  onPeak: () => void
  onComplete: () => void
}

/**
 * Full-screen cinematic radiant white-gold starburst flash:
 * erupts from the clicked "Mở bất ngờ cuối cùng" button, swells to blinding
 * pure white-gold brilliance (swapping to the kneeling proposal scene at peak),
 * then gently subsides downward to reveal the starlit aurora & ring box.
 */
export function RadiantFlashOverlay({
  origin,
  onPeak,
  onComplete,
}: RadiantFlashOverlayProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const onPeakRef = useRef(onPeak)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onPeakRef.current = onPeak
    onCompleteRef.current = onComplete
  }, [onComplete, onPeak])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const ctx = gsap.context(() => {
      const veil = root.querySelector('.flash-veil')
      const core = root.querySelector('.flash-core')
      const ring = root.querySelector('.flash-shock-ring')
      const rays = root.querySelector('.flash-rays')

      if (reducedMotion) {
        const tl = gsap.timeline({
          onComplete: () => onCompleteRef.current(),
        })
        tl.to(veil, { opacity: 1, duration: 0.25 })
          .add(() => onPeakRef.current())
          .to(veil, { opacity: 0, duration: 0.45, delay: 0.1 })
        return
      }

      const tl = gsap.timeline({
        onComplete: () => onCompleteRef.current(),
      })

      // 1. Erupting brilliant white-gold core + shockwave ring + spinning starburst rays
      tl.fromTo(
        core,
        { scale: 0.08, opacity: 0.95 },
        { scale: 18, opacity: 1, duration: 0.62, ease: 'power2.in' },
        0,
      )
      tl.fromTo(
        ring,
        { scale: 0.12, opacity: 0.95 },
        { scale: 14, opacity: 0, duration: 0.72, ease: 'power2.out' },
        0.04,
      )
      tl.fromTo(
        rays,
        { scale: 0.15, rotation: 0, opacity: 0 },
        {
          scale: 4.2,
          rotation: 42,
          keyframes: [
            { opacity: 0.92, duration: 0.35 },
            { opacity: 0.95, duration: 0.32 },
            { opacity: 0, duration: 0.85 },
          ],
          duration: 1.52,
          ease: 'power2.out',
        },
        0,
      )

      // 2. Full-screen blinding pure white-gold wash peaks at 0.62s
      tl.fromTo(
        veil,
        { opacity: 0 },
        { opacity: 1, duration: 0.44, ease: 'power2.in' },
        0.18,
      )

      // 3. Exact blinding whiteout peak -> mount kneeling proposal scene underneath
      tl.add(() => onPeakRef.current(), 0.64)

      // 4. Brief suspended luminous breath, then gently subside to reveal the kneeling scene!
      tl.to(
        core,
        { opacity: 0, duration: 0.65, ease: 'power2.out' },
        0.76,
      )
      tl.to(
        veil,
        { opacity: 0, duration: 1.05, ease: 'power2.out' },
        0.8,
      )
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="fixed inset-0 z-90 overflow-hidden pointer-events-auto"
    >
      {/* Full-viewport blinding warm ivory-gold veil */}
      <div
        className="flash-veil absolute inset-0 opacity-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, #ffffff 0%, #fffdf0 42%, #ffe9ad 78%, #f5d07a 100%)',
        }}
      />

      {/* Expanding radial starburst anchored right at the button click origin */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: `${origin.x}px`,
          top: `${origin.y}px`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        {/* Spinning 12-ray golden-white starburst */}
        <svg
          viewBox="-200 -200 400 400"
          className="flash-rays h-[420px] w-[420px] overflow-visible"
        >
          <defs>
            <radialGradient id="rf-ray-grad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="45%" stopColor="#fff3c4" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#f5d07a" stopOpacity="0" />
            </radialGradient>
          </defs>
          {Array.from({ length: 12 }).map((_, idx) => {
            const deg = idx * 30
            const wide = idx % 2 === 0 ? 11 : 5
            return (
              <polygon
                key={idx}
                points={`0,0 -${wide},-195 ${wide},-195`}
                transform={`rotate(${deg})`}
                fill="url(#rf-ray-grad)"
              />
            )
          })}
        </svg>

        {/* Expanding luminous shockwave halo ring */}
        <div
          className="flash-shock-ring absolute top-1/2 left-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#fff9e2]"
          style={{
            boxShadow: '0 0 42px 14px rgba(255, 240, 186, 0.9)',
          }}
        />

        {/* Pure blinding white-gold starburst core */}
        <div
          className="flash-core absolute top-1/2 left-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              'radial-gradient(circle, #ffffff 0%, #fffbe8 42%, rgba(255, 224, 138, 0.85) 72%, rgba(245, 208, 122, 0) 100%)',
          }}
        />
      </div>
    </div>
  )
}
