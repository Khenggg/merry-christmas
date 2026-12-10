import { useEffect, useRef } from 'react'

export type AtmosphereMode =
  | 'snow_stars'
  | 'rain_glass'
  | 'saigon_spark'
  | 'arcade_pulse'
  | 'golden_sunbeams'
  | 'cozy_hearts'
  | 'starlight_bridge'

interface StoryAtmosphereCanvasProps {
  mode: AtmosphereMode
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  phase: number
  depth: number
  hue: 'gold' | 'white' | 'rose' | 'blue' | 'mint'
}

interface ShootingStar {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  length: number
}

const HUE_COLORS: Record<Particle['hue'], string> = {
  gold: '255, 224, 146',
  white: '238, 244, 255',
  rose: '255, 178, 168',
  blue: '185, 214, 255',
  mint: '132, 238, 206',
}

/**
 * Lightweight 60fps 2D Canvas atmospheric cinema layer (raindrops, golden sunbeams,
 * Milky Way starlight river, fairy-light bokeh, shooting stars & depth snowfall).
 */
export function StoryAtmosphereCanvas({ mode }: StoryAtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    // Seed particles calibrated per atmosphere mode
    const count = mode === 'rain_glass' ? 68 : mode === 'starlight_bridge' ? 76 : 54
    const particles: Particle[] = []
    for (let i = 0; i < count; i++) {
      const depth = 0.35 + Math.random() * 0.65
      const p: Particle = {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: 0,
        vy: 0,
        size: 1.5 + depth * 3,
        alpha: 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        depth,
        hue: 'gold',
      }

      if (mode === 'rain_glass') {
        p.vx = -(28 + depth * 45)
        p.vy = 240 + depth * 340
        p.size = 10 + depth * 18 // streak length
        p.alpha = 0.14 + depth * 0.26
        p.hue = i % 5 === 0 ? 'gold' : 'blue'
      } else if (mode === 'saigon_spark') {
        p.vx = (Math.random() - 0.5) * 14
        p.vy = -(10 + depth * 22)
        p.size = 1.6 + depth * 4.5
        p.hue = i % 4 === 0 ? 'white' : 'gold'
      } else if (mode === 'arcade_pulse') {
        p.vx = (Math.random() - 0.5) * 20
        p.vy = -(16 + depth * 30)
        p.size = 1.4 + depth * 3.4
        p.hue = i % 3 === 0 ? 'mint' : i % 3 === 1 ? 'rose' : 'gold'
      } else if (mode === 'golden_sunbeams') {
        p.vx = 6 + depth * 12
        p.vy = -(8 + depth * 18)
        p.size = 2.0 + depth * 5.2
        p.alpha = 0.22 + Math.random() * 0.45
        p.hue = i % 4 === 0 ? 'rose' : 'gold'
      } else if (mode === 'cozy_hearts') {
        p.vx = (Math.random() - 0.5) * 12
        p.vy = -(9 + depth * 18)
        p.size = 2.2 + depth * 5.8
        p.alpha = 0.18 + Math.random() * 0.4
        p.hue = i % 2 === 0 ? 'rose' : 'gold'
      } else if (mode === 'starlight_bridge') {
        // River of golden stardust flowing across the upper-middle sky
        p.x = Math.random() * width
        p.y = height * (0.14 + Math.random() * 0.42)
        p.vx = 18 + depth * 26
        p.vy = (Math.random() - 0.5) * 4
        p.size = 1.2 + depth * 3.2
        p.hue = i % 3 === 0 ? 'white' : 'gold'
      } else {
        // snow_stars
        p.vx = -(8 + depth * 16)
        p.vy = 18 + depth * 34
        p.size = 1.4 + depth * 3.2
        p.hue = i % 3 === 0 ? 'gold' : 'white'
      }
      particles.push(p)
    }

    const shootingStars: ShootingStar[] = []
    let nextStarTimer = 1.6

    let rafId = 0
    let lastTime = performance.now()

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      const t = now * 0.001

      ctx.clearRect(0, 0, width, height)

      // Volumetric golden-hour sunbeams for 15:51 · 3/12 scene
      if (mode === 'golden_sunbeams') {
        ctx.save()
        const beamPulse = 0.78 + 0.22 * Math.sin(t * 0.85)
        for (let b = 0; b < 3; b++) {
          const bx = width * (0.15 + b * 0.32) + Math.sin(t * 0.35 + b) * 18
          const grad = ctx.createLinearGradient(bx, 0, bx + width * 0.22, height * 0.68)
          grad.addColorStop(0, `rgba(255, 224, 152, ${0.14 * beamPulse})`)
          grad.addColorStop(0.55, `rgba(245, 185, 118, ${0.05 * beamPulse})`)
          grad.addColorStop(1, 'rgba(245, 185, 118, 0)')
          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.moveTo(bx - 36, 0)
          ctx.lineTo(bx + 54, 0)
          ctx.lineTo(bx + width * 0.34, height * 0.72)
          ctx.lineTo(bx + width * 0.06, height * 0.72)
          ctx.closePath()
          ctx.fill()
        }
        ctx.restore()
      }

      // Update and render particles
      for (const p of particles) {
        if (!reducedMotion) {
          if (mode === 'starlight_bridge') {
            p.x += p.vx * dt
            const archRatio = p.x / Math.max(width, 1)
            const archCenterY = height * (0.31 - Math.sin(archRatio * Math.PI) * 0.13)
            p.y += (archCenterY + Math.sin(t * 1.4 + p.phase) * 28 - p.y) * Math.min(1, dt * 1.6)
            if (p.x > width + 20) {
              p.x = -20
            }
          } else {
            p.x += (p.vx + Math.sin(t * 0.9 + p.phase) * (mode === 'rain_glass' ? 0 : 8)) * dt
            p.y += p.vy * dt
            if (p.y > height + 30) {
              p.y = -24
              p.x = Math.random() * width
            } else if (p.y < -30) {
              p.y = height + 20
              p.x = Math.random() * width
            }
            if (p.x < -30) p.x = width + 24
            if (p.x > width + 30) p.x = -24
          }
        }

        const rgb = HUE_COLORS[p.hue]
        const twinkle = 0.65 + 0.35 * Math.sin(t * 2.2 + p.phase)
        const alpha = p.alpha * twinkle

        if (mode === 'rain_glass') {
          ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`
          ctx.lineWidth = 0.8 + p.depth * 0.85
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(p.x - p.size * 0.14, p.y + p.size)
          ctx.stroke()
        } else {
          // Soft glowing bokeh/firefly dot
          const radius = p.size * (mode === 'cozy_hearts' || mode === 'golden_sunbeams' ? 1.55 : 1.15)
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 2.2)
          g.addColorStop(0, `rgba(${rgb}, ${Math.min(1, alpha * 1.25).toFixed(3)})`)
          g.addColorStop(0.42, `rgba(${rgb}, ${(alpha * 0.45).toFixed(3)})`)
          g.addColorStop(1, `rgba(${rgb}, 0)`)
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(p.x, p.y, radius * 2.2, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // Shooting stars on starry night & long-distance sky modes
      if (!reducedMotion && (mode === 'snow_stars' || mode === 'starlight_bridge')) {
        nextStarTimer -= dt
        if (nextStarTimer <= 0) {
          nextStarTimer = 2.8 + Math.random() * 3.4
          const fromRight = Math.random() > 0.35
          shootingStars.push({
            x: fromRight ? width * (0.55 + Math.random() * 0.4) : width * (0.1 + Math.random() * 0.35),
            y: height * (0.06 + Math.random() * 0.22),
            vx: fromRight ? -(260 + Math.random() * 140) : 240 + Math.random() * 120,
            vy: 135 + Math.random() * 90,
            life: 0,
            maxLife: 0.72 + Math.random() * 0.32,
            length: 68 + Math.random() * 52,
          })
        }

        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const s = shootingStars[i]
          s.life += dt
          s.x += s.vx * dt
          s.y += s.vy * dt
          if (s.life >= s.maxLife) {
            shootingStars.splice(i, 1)
            continue
          }
          const p = s.life / s.maxLife
          const fade = p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75
          const speed = Math.hypot(s.vx, s.vy) || 1
          const tx = s.x - (s.vx / speed) * s.length
          const ty = s.y - (s.vy / speed) * s.length
          const grad = ctx.createLinearGradient(s.x, s.y, tx, ty)
          grad.addColorStop(0, `rgba(255, 248, 222, ${(0.95 * fade).toFixed(3)})`)
          grad.addColorStop(0.4, `rgba(245, 208, 122, ${(0.5 * fade).toFixed(3)})`)
          grad.addColorStop(1, 'rgba(245, 208, 122, 0)')
          ctx.strokeStyle = grad
          ctx.lineWidth = 1.9
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(tx, ty)
          ctx.stroke()
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame)
      }
    }

    rafId = requestAnimationFrame(drawFrame)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [mode])

  return (
    <canvas
      ref={canvasRef}
      data-role="story-fx"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    />
  )
}
