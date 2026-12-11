import { useCallback, useEffect, useRef, useState } from 'react'

interface ScratchCardProps {
  cardId: string
  imageUrl: string
  alt: string
  isRevealed: boolean
  onReveal: (cardId: string) => void
  onScratchMove?: (speedNorm: number) => void
  onScratchEnd?: () => void
}

interface FoilSparkle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  life: number
  maxLife: number
  color: string
}

const CANVAS_RES = 480
const GRID_SIZE = 32
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE
const BRUSH_RADIUS = 38
const REVEAL_THRESHOLD = 0.36

const SPARKLE_COLORS = ['#fff6d6', '#ffd97d', '#f0be59', '#d49a35']

function drawLuxuryGoldFoil(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.save()
  ctx.globalCompositeOperation = 'source-over'
  ctx.clearRect(0, 0, size, size)

  // Rich brushed champagne-gold metallic base gradient
  const baseGrad = ctx.createLinearGradient(0, 0, size, size)
  baseGrad.addColorStop(0.0, '#c89538')
  baseGrad.addColorStop(0.24, '#f3d485')
  baseGrad.addColorStop(0.46, '#d19e42')
  baseGrad.addColorStop(0.68, '#ffe9ad')
  baseGrad.addColorStop(0.88, '#c69032')
  baseGrad.addColorStop(1.0, '#9e6d1f')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, size, size)

  // Diagonal luxury satin foil sheen sweep
  const sheen = ctx.createLinearGradient(0, size * 0.1, size, size * 0.85)
  sheen.addColorStop(0.0, 'rgba(255, 250, 232, 0.0)')
  sheen.addColorStop(0.42, 'rgba(255, 252, 238, 0.24)')
  sheen.addColorStop(0.5, 'rgba(255, 255, 248, 0.36)')
  sheen.addColorStop(0.58, 'rgba(255, 252, 238, 0.2)')
  sheen.addColorStop(1.0, 'rgba(255, 250, 232, 0.0)')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, size, size)

  // Fine brushed metallic horizontal micro-grain lines
  ctx.lineWidth = 1
  for (let y = 0; y < size; y += 3) {
    const alpha = 0.03 + ((y * 37) % 13) * 0.004
    ctx.strokeStyle = y % 6 === 0 ? `rgba(255, 248, 224, ${alpha})` : `rgba(88, 54, 12, ${alpha})`
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(size, y)
    ctx.stroke()
  }

  // Subtle geometric foil glitter specks
  for (let i = 0; i < 140; i++) {
    const px = ((i * 97 + 31) % 460) + 10
    const py = ((i * 151 + 17) % 460) + 10
    const r = i % 5 === 0 ? 1.8 : 1.0
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 253, 240, 0.45)' : 'rgba(110, 72, 16, 0.16)'
    ctx.beginPath()
    ctx.arc(px, py, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Embossed double ornamental gold-foil inner border
  ctx.strokeStyle = 'rgba(92, 58, 12, 0.38)'
  ctx.lineWidth = 2
  ctx.strokeRect(18, 18, size - 36, size - 36)

  ctx.strokeStyle = 'rgba(255, 248, 224, 0.5)'
  ctx.lineWidth = 1.2
  ctx.strokeRect(25, 25, size - 50, size - 50)

  // Center embossed 4-point luxury star crest
  const cx = size / 2
  const cy = size * 0.43
  ctx.save()
  ctx.translate(cx, cy)

  ctx.strokeStyle = 'rgba(92, 58, 12, 0.34)'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.arc(0, 0, 56, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255, 248, 224, 0.45)'
  ctx.lineWidth = 1.2
  ctx.setLineDash([4, 5])
  ctx.beginPath()
  ctx.arc(0, 0, 48, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // 4-point star emblem
  ctx.fillStyle = 'rgba(255, 250, 232, 0.82)'
  ctx.beginPath()
  ctx.moveTo(0, -30)
  ctx.quadraticCurveTo(5, -5, 30, 0)
  ctx.quadraticCurveTo(5, 5, 0, 30)
  ctx.quadraticCurveTo(-5, 5, -30, 0)
  ctx.quadraticCurveTo(-5, -5, 0, -30)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(122, 80, 18, 0.45)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.restore()

  // Embossed call-to-action etched on the foil
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 22px "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillStyle = 'rgba(66, 40, 8, 0.78)'
  ctx.fillText('CÀO NHẸ ĐỂ MỞ', cx, size * 0.65 + 1)
  ctx.fillStyle = 'rgba(255, 251, 236, 0.88)'
  ctx.fillText('CÀO NHẸ ĐỂ MỞ', cx, size * 0.65)

  ctx.font = '400 15px "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillStyle = 'rgba(72, 44, 10, 0.72)'
  ctx.fillText('✨ Bí mật sau này bật mí ✨', cx, size * 0.725)

  ctx.restore()
}

export function ScratchCard({
  cardId,
  imageUrl,
  alt,
  isRevealed,
  onReveal,
  onScratchMove,
  onScratchEnd,
}: ScratchCardProps) {
  const foilCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const sparkleCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const isScratchingRef = useRef(false)
  const activePointerIdRef = useRef<number | null>(null)
  const lastPtRef = useRef<{ x: number; y: number; time: number } | null>(null)
  const gridRef = useRef<Uint8Array>(new Uint8Array(TOTAL_CELLS))
  const scratchedCountRef = useRef(0)
  const revealedTriggeredRef = useRef(isRevealed)
  const lastVibrateRef = useRef(0)

  const sparklesRef = useRef<FoilSparkle[]>([])
  const sparkleRafRef = useRef<number | null>(null)

  const prevCardIdRef = useRef<string | null>(null)
  const [clearingFoil, setClearingFoil] = useState(false)
  const [foilRemoved, setFoilRemoved] = useState(isRevealed)

  // Reset scratch state cleanly whenever opening a different card
  useEffect(() => {
    const isNewCard = prevCardIdRef.current !== cardId
    prevCardIdRef.current = cardId

    if (!isNewCard && revealedTriggeredRef.current) {
      return
    }

    revealedTriggeredRef.current = isRevealed
    setClearingFoil(false)
    setFoilRemoved(isRevealed)
    gridRef.current.fill(0)
    scratchedCountRef.current = 0
    isScratchingRef.current = false
    activePointerIdRef.current = null
    lastPtRef.current = null
    sparklesRef.current = []
  }, [cardId, isRevealed])

  // Always paint fresh gold foil once the foil <canvas> is actually mounted in the DOM
  useEffect(() => {
    if (foilRemoved || isRevealed) return
    const canvas = foilCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (ctx) {
      drawLuxuryGoldFoil(ctx, CANVAS_RES)
    }
  }, [cardId, foilRemoved, isRevealed])

  // Cleanup sparkle animation loop & stop scratch audio on unmount
  useEffect(() => {
    return () => {
      onScratchEnd?.()
      if (sparkleRafRef.current !== null) {
        cancelAnimationFrame(sparkleRafRef.current)
        sparkleRafRef.current = null
      }
    }
  }, [onScratchEnd])

  const runSparkleLoop = useCallback(() => {
    if (sparkleRafRef.current !== null) return

    const tick = () => {
      const canvas = sparkleCanvasRef.current
      const list = sparklesRef.current
      if (!canvas || list.length === 0) {
        if (canvas) {
          const ctx = canvas.getContext('2d')
          ctx?.clearRect(0, 0, CANVAS_RES, CANVAS_RES)
        }
        sparkleRafRef.current = null
        return
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) {
        sparkleRafRef.current = null
        return
      }

      ctx.clearRect(0, 0, CANVAS_RES, CANVAS_RES)
      for (let i = list.length - 1; i >= 0; i--) {
        const s = list[i]
        s.x += s.vx
        s.y += s.vy
        s.vy += 0.14 // gentle metallic dust gravity
        s.life += 1
        if (s.life >= s.maxLife) {
          list.splice(i, 1)
          continue
        }
        const alpha = 1 - s.life / s.maxLife
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.fillStyle = s.color
        ctx.shadowColor = '#ffd97d'
        ctx.shadowBlur = 6
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      sparkleRafRef.current = requestAnimationFrame(tick)
    }

    sparkleRafRef.current = requestAnimationFrame(tick)
  }, [])

  const spawnSparkles = useCallback(
    (x: number, y: number, count: number, burstSpeed = 2.6) => {
      const list = sparklesRef.current
      for (let i = 0; i < count; i++) {
        if (list.length > 90) break
        const angle = Math.random() * Math.PI * 2
        const speed = 0.6 + Math.random() * burstSpeed
        list.push({
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.9,
          size: 2.0 + Math.random() * 2.8,
          life: 0,
          maxLife: 20 + Math.floor(Math.random() * 18),
          color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
        })
      }
      runSparkleLoop()
    },
    [runSparkleLoop],
  )

  const triggerReveal = useCallback(() => {
    if (revealedTriggeredRef.current) return
    revealedTriggeredRef.current = true
    onScratchEnd?.()
    setClearingFoil(true)
    spawnSparkles(CANVAS_RES * 0.5, CANVAS_RES * 0.5, 32, 6.2)
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(14)
      } catch {
        // Ignore on unsupported browsers
      }
    }
    onReveal(cardId)
    window.setTimeout(() => {
      setFoilRemoved(true)
    }, 460)
  }, [cardId, onReveal, onScratchEnd, spawnSparkles])

  const markGridCircle = useCallback((cx: number, cy: number, radiusPx: number) => {
    const grid = gridRef.current
    const gxCenter = (cx / CANVAS_RES) * GRID_SIZE
    const gyCenter = (cy / CANVAS_RES) * GRID_SIZE
    const gRadius = (radiusPx / CANVAS_RES) * GRID_SIZE
    const rSq = gRadius * gRadius

    const minX = Math.max(0, Math.floor(gxCenter - gRadius))
    const maxX = Math.min(GRID_SIZE - 1, Math.ceil(gxCenter + gRadius))
    const minY = Math.max(0, Math.floor(gyCenter - gRadius))
    const maxY = Math.min(GRID_SIZE - 1, Math.ceil(gyCenter + gRadius))

    for (let gy = minY; gy <= maxY; gy++) {
      const dy = gy + 0.5 - gyCenter
      for (let gx = minX; gx <= maxX; gx++) {
        const dx = gx + 0.5 - gxCenter
        if (dx * dx + dy * dy <= rSq) {
          const idx = gy * GRID_SIZE + gx
          if (grid[idx] === 0) {
            grid[idx] = 1
            scratchedCountRef.current++
          }
        }
      }
    }
  }, [])

  const scratchAt = useCallback(
    (x: number, y: number, prev: { x: number; y: number } | null) => {
      const canvas = foilCanvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'

      const stampBrush = (px: number, py: number) => {
        const grad = ctx.createRadialGradient(px, py, BRUSH_RADIUS * 0.58, px, py, BRUSH_RADIUS)
        grad.addColorStop(0, 'rgba(0, 0, 0, 1)')
        grad.addColorStop(0.82, 'rgba(0, 0, 0, 0.94)')
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(px, py, BRUSH_RADIUS, 0, Math.PI * 2)
        ctx.fill()
        markGridCircle(px, py, BRUSH_RADIUS * 0.88)
      }

      if (!prev) {
        stampBrush(x, y)
      } else {
        const dx = x - prev.x
        const dy = y - prev.y
        const dist = Math.hypot(dx, dy)
        const steps = Math.max(1, Math.ceil(dist / 7))
        for (let i = 1; i <= steps; i++) {
          const t = i / steps
          const jitterX = (Math.random() - 0.5) * 2.5
          const jitterY = (Math.random() - 0.5) * 2.5
          stampBrush(prev.x + dx * t + jitterX, prev.y + dy * t + jitterY)
        }
      }

      ctx.restore()

      spawnSparkles(x, y, 2, 2.2)

      // Subtle tactile buzz on supported mobile devices while scratching
      const now = performance.now()
      if (now - lastVibrateRef.current > 85 && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        lastVibrateRef.current = now
        try {
          navigator.vibrate(4)
        } catch {
          // Ignore on iOS / restricted environments
        }
      }

      if (scratchedCountRef.current / TOTAL_CELLS >= REVEAL_THRESHOLD) {
        triggerReveal()
      }
    },
    [markGridCircle, spawnSparkles, triggerReveal],
  )

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * CANVAS_RES,
      y: ((e.clientY - rect.top) / Math.max(rect.height, 1)) * CANVAS_RES,
    }
  }

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (revealedTriggeredRef.current) return
      // Stop propagation so scratching never drags/closes the card container underneath
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      isScratchingRef.current = true
      activePointerIdRef.current = e.pointerId
      const pt = getCanvasCoords(e)
      const now = performance.now()
      lastPtRef.current = { x: pt.x, y: pt.y, time: now }
      scratchAt(pt.x, pt.y, null)
      onScratchMove?.(0.32)
    },
    [onScratchMove, scratchAt],
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isScratchingRef.current || activePointerIdRef.current !== e.pointerId) return
      e.stopPropagation()
      const pt = getCanvasCoords(e)
      const prev = lastPtRef.current
      const now = performance.now()
      scratchAt(pt.x, pt.y, prev)

      if (prev) {
        const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y)
        const dt = Math.max(now - prev.time, 8)
        if (dist > 1.2) {
          const speedNorm = Math.min(1, dist / dt / 1.45)
          onScratchMove?.(Math.max(0.18, speedNorm))
        }
      }
      lastPtRef.current = { x: pt.x, y: pt.y, time: now }
    },
    [onScratchMove, scratchAt],
  )

  const handlePointerEnd = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (activePointerIdRef.current !== e.pointerId) return
      e.stopPropagation()
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
      isScratchingRef.current = false
      activePointerIdRef.current = null
      lastPtRef.current = null
      onScratchEnd?.()
    },
    [onScratchEnd],
  )

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-[14px] border border-[#f5d07a]/25 bg-[#f7efe0]">
      {/* Underlying crisp vector illustration */}
      <img
        src={imageUrl}
        alt={alt}
        draggable={false}
        className="h-full w-full object-cover select-none"
      />

      {/* Interactive gold-foil scratch-off layer (only mounted when card hasn't been scratched yet) */}
      {!foilRemoved && (
        <canvas
          ref={foilCanvasRef}
          width={CANVAS_RES}
          height={CANVAS_RES}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          aria-label="Cào lớp nhũ vàng để mở bức ảnh"
          className={`absolute inset-0 h-full w-full cursor-crosshair touch-none transition-all duration-500 ease-out ${
            clearingFoil ? 'pointer-events-none scale-105 opacity-0' : 'opacity-100'
          }`}
        />
      )}

      {/* Lightweight golden foil sparkle dust layer */}
      <canvas
        ref={sparkleCanvasRef}
        width={CANVAS_RES}
        height={CANVAS_RES}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    </div>
  )
}
