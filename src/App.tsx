import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { SoundEngine } from './audio/SoundEngine'
import { CardReplyForm } from './components/CardReplyForm'
import { LoveStoryIntro } from './components/LoveStoryIntro'
import { ProposalFinale } from './components/ProposalFinale'
import { RadiantFlashOverlay } from './components/RadiantFlashOverlay'
import { ScratchCard } from './components/ScratchCard'
import { SAMPLE_CARDS, type PhotoCardData } from './data/cards'
import { ChristmasScene, type SceneState } from './scene/ChristmasScene'
import {
  readSavedCardReplies,
  submitQuizResponse,
  type CardReplyRecord,
  type QuizAnswerItem,
} from './services/responseStore'
import type { HandGesture, HandTracker } from './vision/HandTracker'

const AdminResponsesView = lazy(() =>
  import('./components/AdminResponsesView').then((m) => ({ default: m.AdminResponsesView })),
)

function getInitialRouteFlags(): {
  isAdmin: boolean
  skipIntro: boolean
  openProposal: boolean
  unlockAllCards: boolean
} {
  if (typeof window === 'undefined') {
    return { isAdmin: false, skipIntro: false, openProposal: false, unlockAllCards: false }
  }
  const params = new URLSearchParams(window.location.search)
  return {
    isAdmin: params.get('admin') === '1',
    skipIntro: params.get('skip') === '1',
    openProposal: params.get('proposal') === '1',
    unlockAllCards: params.get('unlock8') === '1',
  }
}

interface ActivePointer {
  x: number
  y: number
}

interface SingleDragState {
  pointerId: number
  startX: number
  startY: number
  lastX: number
  lastY: number
  startTime: number
  moved: number
}

interface PinchGestureState {
  startDist: number
  startMorph: number
  startedInGalaxy: boolean
  lastRawProgress: number
}

interface CardDragVisual {
  offsetX: number
  offsetY: number
  tiltX: number
  tiltY: number
  dragging: boolean
}

function GestureStateIcon({ state }: { state: SceneState }) {
  if (state === 'TREE') {
    // Minimalist glowing Fist icon (Panel 1 mockup)
    return (
      <svg
        viewBox="0 0 36 36"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-7 w-7 text-[#fff2cf] drop-shadow-[0_0_8px_rgba(245,208,122,0.6)]"
        aria-hidden="true"
      >
        <path d="M12.5 16.5v-4a2 2 0 1 1 4 0v3.5" />
        <path d="M16.5 15v-3.5a2 2 0 1 1 4 0v3.5" />
        <path d="M20.5 15.5v-3a2 2 0 1 1 4 0v4.5" />
        <path d="M24.5 16.5v-2a2 2 0 1 1 4 0v6.5c0 4.8-3.4 8-8 8h-3.5c-4.2 0-7.5-3.2-7.5-7.4v-4.1a2 2 0 1 1 4 0" />
        <path d="M13 19.5c2.2-.8 5-.5 6.8.8" />
      </svg>
    )
  }

  if (state === 'GALAXY') {
    // Minimalist glowing Open Palm icon (Panel 2 mockup)
    return (
      <svg
        viewBox="0 0 36 36"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-7 w-7 text-[#fff2cf] drop-shadow-[0_0_8px_rgba(245,208,122,0.6)]"
        aria-hidden="true"
      >
        <path d="M13.5 17.5V9.5a1.6 1.6 0 1 1 3.2 0v7" />
        <path d="M16.7 16V7.8a1.6 1.6 0 1 1 3.2 0V16" />
        <path d="M19.9 16.5V9.5a1.6 1.6 0 1 1 3.2 0v8" />
        <path d="M23.1 18v-5.5a1.5 1.5 0 1 1 3 0v8.3c0 5-3.4 8.2-8.2 8.2h-1.8c-4.2 0-7.1-2.8-8.3-6.6l-1.3-4.2a1.6 1.6 0 1 1 3-1l1.5 3.3" />
      </svg>
    )
  }

  // Minimalist glowing Pinch 2-Fingers icon (Panel 3 mockup)
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-7 w-7 text-[#fff2cf] drop-shadow-[0_0_8px_rgba(245,208,122,0.6)]"
      aria-hidden="true"
    >
      <path d="M10.5 11.5c1.5-1.5 3.6-1.5 5 0" strokeOpacity="0.65" />
      <path d="M12.5 18.5l2.5-6.5a1.6 1.6 0 1 1 3 1.1l-1.7 5.2" />
      <path d="M17.2 17l2.5-7a1.6 1.6 0 1 1 3 1.1l-1.9 6.6" />
      <path d="M21 17.5l2.2-3.8a1.5 1.5 0 1 1 2.6 1.5l-1.5 3.5" />
      <path d="M24.2 18.5c1.2 1.2 1.6 3.1 1 5.1-1 3.4-4 5.4-7.8 5.4-4.1 0-7.2-2.7-7.7-6.7l-.5-3.7a1.6 1.6 0 1 1 3.1-.5l.6 2.8" />
    </svg>
  )
}

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const focusScrollRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<ChristmasScene | null>(null)
  const trackerRef = useRef<HandTracker | null>(null)
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const activePointersRef = useRef<Map<number, ActivePointer>>(new Map())
  const singleDragRef = useRef<SingleDragState | null>(null)
  const pinchRef = useRef<PinchGestureState | null>(null)
  const pinchFocusedRef = useRef<boolean>(false)

  const cardDragStartRef = useRef<{
    pointerId: number
    startX: number
    startY: number
  } | null>(null)

  const initialFlags = getInitialRouteFlags()
  const soundRef = useRef<SoundEngine | null>(null)
  const prevStateRef = useRef<SceneState>('TREE')
  const revealedSetRef = useRef<Set<string>>(
    initialFlags.unlockAllCards ? new Set(SAMPLE_CARDS.map((c) => c.id)) : new Set(),
  )
  const toastTimerRef = useRef<number | null>(null)

  const [adminMode, setAdminMode] = useState(initialFlags.isAdmin)
  const [introPhase, setIntroPhase] = useState<'story' | 'revealing' | 'done'>(
    initialFlags.skipIntro ||
      initialFlags.isAdmin ||
      initialFlags.openProposal ||
      initialFlags.unlockAllCards
      ? 'done'
      : 'story',
  )
  const shouldMountTree = !adminMode && introPhase !== 'story'
  const introDone = introPhase === 'done'

  const [sceneState, setSceneState] = useState<SceneState>('TREE')
  const [focusedCard, setFocusedCard] = useState<PhotoCardData | null>(null)
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(() =>
    initialFlags.unlockAllCards ? new Set(SAMPLE_CARDS.map((c) => c.id)) : new Set(),
  )
  const [proposalOpen, setProposalOpen] = useState<boolean>(initialFlags.openProposal)
  const [proposalAccepted, setProposalAccepted] = useState<boolean>(false)
  const [proposalFromFlash, setProposalFromFlash] = useState<boolean>(false)
  const [flashOrigin, setFlashOrigin] = useState<{ x: number; y: number } | null>(null)
  const [morphProgress, setMorphProgress] = useState(0)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [handActive, setHandActive] = useState(false)
  const [handLoading, setHandLoading] = useState(false)
  const [cardReplies, setCardReplies] = useState<Record<string, CardReplyRecord>>(() =>
    readSavedCardReplies(),
  )
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [cardVisual, setCardVisual] = useState<CardDragVisual>({
    offsetX: 0,
    offsetY: 0,
    tiltX: 0,
    tiltY: 0,
    dragging: false,
  })

  const showToast = useCallback((message: string) => {
    setToastMessage(message)
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null)
      toastTimerRef.current = null
    }, 4200)
  }, [])

  // Initialize luxury Web Audio SFX + Lo-Fi BGM engine
  useEffect(() => {
    const engine = new SoundEngine()
    soundRef.current = engine
    return () => {
      engine.dispose()
      if (soundRef.current === engine) {
        soundRef.current = null
      }
    }
  }, [])

  // Mount Three.js scene ONLY after the story begins revealing (hides tree completely during story!)
  useEffect(() => {
    if (!shouldMountTree) return
    const container = mountRef.current
    if (!container) return

    const scene = new ChristmasScene({
      container,
      cards: SAMPLE_CARDS,
      onStateChange: (nextState, card) => {
        const prevState = prevStateRef.current
        prevStateRef.current = nextState

        // Trigger matching luxury Web Audio transition SFX
        const sound = soundRef.current
        if (sound && prevState !== nextState) {
          if (prevState === 'TREE' && nextState === 'GALAXY') {
            sound.playTreeToGalaxy()
          } else if (nextState === 'TREE') {
            sound.stopScratch()
            sound.playGalaxyToTree()
          } else if (nextState === 'FOCUS') {
            sound.playCardOpen()
          } else if (prevState === 'FOCUS' && nextState === 'GALAXY') {
            sound.stopScratch()
            sound.playCardClose()
          }
        }

        setSceneState(nextState)
        setFocusedCard(card)
        setCardVisual({ offsetX: 0, offsetY: 0, tiltX: 0, tiltY: 0, dragging: false })
        if (nextState !== 'FOCUS') {
          pinchFocusedRef.current = false
        }
      },
      onMorphChange: (m) => {
        setMorphProgress(m)
      },
    })
    sceneRef.current = scene
    // Sync any pre-revealed cards (e.g. ?unlock8=1) onto the 3D scene thumbnails
    revealedSetRef.current.forEach((id) => scene.markCardRevealed(id))

    return () => {
      scene.dispose()
      if (sceneRef.current === scene) {
        sceneRef.current = null
      }
    }
  }, [shouldMountTree])

  // Wheel / trackpad pinch & Safari mobile pinch guard (non-passive so browser zoom never hijacks 2-finger zoom!)
  useEffect(() => {
    if (!shouldMountTree) return
    const el = mountRef.current
    if (!el) return

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const scaledDelta = e.ctrlKey ? e.deltaY * 4 : e.deltaY
      sceneRef.current?.applyWheelZoom(scaledDelta)
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault()
      }
    }

    const onGesture = (e: Event) => {
      e.preventDefault()
    }

    const onWindowBlur = () => {
      activePointersRef.current.clear()
      singleDragRef.current = null
      pinchRef.current = null
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('gesturestart', onGesture, { passive: false })
    el.addEventListener('gesturechange', onGesture, { passive: false })
    window.addEventListener('blur', onWindowBlur)

    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('gesturestart', onGesture)
      el.removeEventListener('gesturechange', onGesture)
      window.removeEventListener('blur', onWindowBlur)
    }
  }, [shouldMountTree])

  // Keyboard Escape support on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sceneRef.current?.releaseFocus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Bind preview canvas to active HandTracker
  useEffect(() => {
    if (handActive && trackerRef.current && previewCanvasRef.current) {
      trackerRef.current.setPreviewCanvas(previewCanvasRef.current)
    }
  }, [handActive])

  // Teardown hand tracker and timers on unmount
  useEffect(() => {
    return () => {
      trackerRef.current?.stop()
      trackerRef.current = null

      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const handleToggleAudio = useCallback(async () => {
    const sound = soundRef.current
    if (!sound) return
    sound.playUiTap()
    const playing = await sound.toggleBgm()
    setAudioPlaying(playing)
  }, [])

  const handleStartStoryMusic = useCallback(async () => {
    const sound = soundRef.current
    if (!sound) return
    const playing = await sound.ensureBgmStarted()
    setAudioPlaying(playing)
  }, [])

  const handleGestureChange = useCallback((gesture: HandGesture) => {
    const scene = sceneRef.current
    if (!scene) return
    const current = scene.getState()

    if (gesture === 'FIST') {
      pinchFocusedRef.current = false
      scene.setState('TREE')
      return
    }

    if (gesture === 'OPEN_PALM') {
      if (current === 'TREE') {
        scene.setState('GALAXY')
      } else if (current === 'FOCUS' && pinchFocusedRef.current) {
        pinchFocusedRef.current = false
        scene.releaseFocus()
      }
      return
    }

    if (gesture === 'PINCH') {
      if (current === 'GALAXY') {
        const picked = scene.selectCenterMostCard()
        if (picked) {
          pinchFocusedRef.current = true
        }
      }
      return
    }

    if (gesture === 'NONE' && current === 'FOCUS' && pinchFocusedRef.current) {
      pinchFocusedRef.current = false
      scene.releaseFocus()
    }
  }, [])

  const handleToggleHandTracking = useCallback(async () => {
    if (handLoading) return
    soundRef.current?.playUiTap()

    if (handActive) {
      trackerRef.current?.stop()
      sceneRef.current?.clearHandSteering()
      pinchFocusedRef.current = false
      setHandActive(false)
      return
    }

    setHandLoading(true)
    try {
      if (!trackerRef.current) {
        const { HandTracker: HandTrackerCtor } = await import('./vision/HandTracker')
        trackerRef.current = new HandTrackerCtor({
          onGestureChange: handleGestureChange,
          onHandMove: (pos) => {
            const scene = sceneRef.current
            if (!scene) return
            if (pos && scene.getState() === 'GALAXY') {
              scene.applyHandSteering(pos.x, pos.y)
            } else {
              scene.clearHandSteering()
            }
          },
        })
      }

      await trackerRef.current.start()
      setHandActive(true)
    } catch (err) {
      trackerRef.current?.stop()
      setHandActive(false)
      const message =
        err instanceof Error
          ? err.message
          : 'Không thể bật nhận diện cử chỉ. Tiếp tục dùng cảm ứng nhé!'
      showToast(message)
    } finally {
      setHandLoading(false)
    }
  }, [handActive, handLoading, handleGestureChange, showToast])

  // --- Unified Mobile Multi-Touch Pinch-to-Morph + Swipe + Orbit Engine ---

  const handleCanvasPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const pointers = activePointersRef.current
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

    const scene = sceneRef.current
    if (!scene) return

    if (pointers.size === 2) {
      // Transition cleanly into continuous 2-finger pinch-to-zoom (phóng to / thu nhỏ)!
      singleDragRef.current = null
      const pts = Array.from(pointers.values())
      const dist = Math.max(Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y), 20)
      const currentLevel = scene.getPinchLevel()
      pinchRef.current = {
        startDist: dist,
        startMorph: currentLevel,
        startedInGalaxy: scene.getState() === 'GALAXY',
        lastRawProgress: currentLevel,
      }
      scene.beginPinchMorph()
      return
    }

    if (pointers.size === 1) {
      pinchRef.current = null
      singleDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        startTime: performance.now(),
        moved: 0,
      }
    }
  }, [])

  const handleCanvasPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const pointers = activePointersRef.current
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

    const scene = sceneRef.current
    if (!scene) return

    // Live 2-finger pinch-to-zoom drives continuous TREE <-> GALAXY expansion & closer zoom!
    if (pointers.size >= 2 && pinchRef.current) {
      const pts = Array.from(pointers.values())
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
      const deltaDist = dist - pinchRef.current.startDist
      // ~115px pinch spread maps smoothly across full TREE -> GALAXY expansion on mobile screens
      const rawProgress = pinchRef.current.startMorph + deltaDist / 115
      pinchRef.current.lastRawProgress = rawProgress
      scene.setPinchMorphProgress(rawProgress)
      return
    }

    const drag = singleDragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return

    const dx = e.clientX - drag.lastX
    const dy = e.clientY - drag.lastY
    drag.lastX = e.clientX
    drag.lastY = e.clientY
    drag.moved += Math.hypot(dx, dy)

    if (drag.moved > 9) {
      scene.applyDragDelta(dx, dy)
    }
  }, [])

  const finishCanvasPointer = useCallback((e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const pointers = activePointersRef.current
    pointers.delete(e.pointerId)

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    const scene = sceneRef.current
    if (!scene) return

    // End 2-finger pinch-to-zoom cleanly (preserving chosen zoom or snapping into TREE/GALAXY)
    if (pinchRef.current && pointers.size < 2) {
      const p = pinchRef.current
      pinchRef.current = null
      scene.endPinchMorph(p.lastRawProgress, p.startedInGalaxy)
      return
    }

    const drag = singleDragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    singleDragRef.current = null
    if (cancelled) return

    const now = performance.now()
    const elapsed = Math.max(now - drag.startTime, 16)
    const totalDx = e.clientX - drag.startX
    const totalDy = e.clientY - drag.startY
    const state = scene.getState()

    // Tap interaction: select ANY floating card at any zoom level once galaxy opens!
    const netDist = Math.hypot(totalDx, totalDy)
    const isTap = netDist < 22 && drag.moved < 34 && elapsed < 700
    if (!isTap) return

    if (state === 'GALAXY' || (state === 'TREE' && scene.getMorphProgress() >= 0.16)) {
      const hitCardId =
        scene.hitTestCardAt(e.clientX, e.clientY) ??
        scene.hitTestCardAt(drag.startX, drag.startY)
      if (hitCardId) {
        scene.setState('FOCUS', hitCardId)
      }
      return
    }

    if (state === 'FOCUS') {
      scene.releaseFocus()
    }
  }, [])

  const handleCanvasPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => finishCanvasPointer(e, false),
    [finishCanvasPointer],
  )

  const handleCanvasPointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => finishCanvasPointer(e, true),
    [finishCanvasPointer],
  )

  // --- Tactile 3D Tilt & Swipe-Down / Pinch-In Dismissal on Focused Collector Card ---

  const handleCardPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    // Never hijack touches inside the inline per-card reply form (textarea / mood chips / submit button)
    if (
      e.target instanceof HTMLElement &&
      e.target.closest('textarea, input, button, label, [data-card-reply-form]')
    ) {
      return
    }
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    const pointers = activePointersRef.current
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointers.size === 2) {
      cardDragStartRef.current = null
      const pts = Array.from(pointers.values())
      pinchRef.current = {
        startDist: Math.max(Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y), 20),
        startMorph: 1.0,
        startedInGalaxy: false,
        lastRawProgress: 1.0,
      }
      return
    }

    cardDragStartRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
    }
    setCardVisual((prev) => ({ ...prev, dragging: true }))
  }, [])

  const handleCardPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation()
    const pointers = activePointersRef.current
    if (pointers.has(e.pointerId)) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }

    // Pinching 2 fingers inward on the focused card shrinks and closes it back to GALAXY!
    if (pointers.size >= 2 && pinchRef.current) {
      const pts = Array.from(pointers.values())
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
      const delta = dist - pinchRef.current.startDist
      pinchRef.current.lastRawProgress = 1.0 + delta / 145
      if (delta < -42) {
        pinchRef.current = null
        pointers.clear()
        sceneRef.current?.releaseFocus()
      }
      return
    }

    const drag = cardDragStartRef.current
    if (!drag || drag.pointerId !== e.pointerId) return

    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    const tiltY = Math.max(-14, Math.min(14, dx * 0.085))
    const tiltX = Math.max(-12, Math.min(12, -dy * 0.07))
    setCardVisual({
      offsetX: dx * 0.25,
      offsetY: Math.max(-36, dy * 0.72),
      tiltX,
      tiltY,
      dragging: true,
    })
  }, [])

  const handleCardPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation()
    activePointersRef.current.delete(e.pointerId)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    if (pinchRef.current && activePointersRef.current.size < 2) {
      const shouldClose = pinchRef.current.lastRawProgress < 0.85
      pinchRef.current = null
      if (shouldClose) {
        sceneRef.current?.releaseFocus()
        return
      }
    }

    const drag = cardDragStartRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    cardDragStartRef.current = null

    const dy = e.clientY - drag.startY
    if (dy > 68) {
      // Swiped card downward -> release cleanly back into the galaxy!
      sceneRef.current?.releaseFocus()
    } else {
      setCardVisual({ offsetX: 0, offsetY: 0, tiltX: 0, tiltY: 0, dragging: false })
    }
  }, [])

  const handleCardReveal = useCallback(
    (cardId: string) => {
      if (revealedSetRef.current.has(cardId)) return
      revealedSetRef.current.add(cardId)
      setRevealedIds(new Set(revealedSetRef.current))
      sceneRef.current?.markCardRevealed(cardId)

      soundRef.current?.playCardReveal()
      if (revealedSetRef.current.size === SAMPLE_CARDS.length) {
        soundRef.current?.playAllCardsUnlocked()
        showToast('💍 Giỏi quá ik, mở hết 8/8 rùi! Còn 1 chuyện bí mật bên dưới nò ✨')
      }
    },
    [showToast],
  )

  const handleOpenProposal = useCallback((e?: React.MouseEvent<HTMLButtonElement>) => {
    if (flashOrigin) return
    const rect = e?.currentTarget.getBoundingClientRect()
    const origin = rect
      ? { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 }
      : { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 }

    soundRef.current?.playProposalFlash()
    setProposalFromFlash(true)
    setFlashOrigin(origin)
  }, [flashOrigin])

  const handleFlashPeak = useCallback(() => {
    sceneRef.current?.releaseFocus()
    setProposalOpen(true)
  }, [])

  const handleFlashComplete = useCallback(() => {
    setFlashOrigin(null)
  }, [])

  const handleProposalAccepted = useCallback(() => {
    setProposalAccepted(true)
  }, [])

  const handleProposalDodgeSound = useCallback(() => {
    soundRef.current?.playQuizDodge()
  }, [])

  const handleProposalAcceptSound = useCallback(() => {
    soundRef.current?.playProposalAccepted()
  }, [])

  const handleSelectCardById = useCallback((cardId: string) => {
    soundRef.current?.playUiTap()
    sceneRef.current?.setState('FOCUS', cardId)
  }, [])

  const handleStepFocusedCard = useCallback(
    (delta: -1 | 1) => {
      if (!focusedCard) return
      soundRef.current?.playUiTap()
      const currentIdx = SAMPLE_CARDS.findIndex((c) => c.id === focusedCard.id)
      const nextIdx = (currentIdx + delta + SAMPLE_CARDS.length) % SAMPLE_CARDS.length
      sceneRef.current?.setState('FOCUS', SAMPLE_CARDS[nextIdx].id)
      focusScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [focusedCard],
  )

  const handleCardReplySaved = useCallback(
    (record: CardReplyRecord) => {
      soundRef.current?.playCardReveal()
      setCardReplies((prev) => ({ ...prev, [record.cardId]: record }))
      showToast(`💌 Anh nhận được lời nhắn tấm ${record.cardNumber} rùi nha!`)
    },
    [showToast],
  )

  const handleScratchMove = useCallback((speedNorm: number) => {
    soundRef.current?.updateScratch(speedNorm)
  }, [])

  const handleScratchEnd = useCallback(() => {
    soundRef.current?.stopScratch()
  }, [])

  const handleStoryBeginReveal = useCallback(
    (result: { answers: QuizAnswerItem[]; note: string; dodgeCount: number }) => {
      soundRef.current?.playIntroComplete()
      setIntroPhase('revealing')
      // Persist asynchronously to /api/responses, configured .env Webhook/Telegram, and localStorage
      void submitQuizResponse(result)
    },
    [],
  )

  const handleStoryRevealComplete = useCallback(() => {
    setIntroPhase('done')
  }, [])

  const handleStoryChapterSound = useCallback((chapterIndex: number) => {
    soundRef.current?.playStoryChapter(chapterIndex)
  }, [])

  const handleStoryUiTap = useCallback(() => {
    soundRef.current?.playUiTap()
  }, [])

  const handleExitAdmin = useCallback(() => {
    const url = new URL(window.location.href)
    url.searchParams.delete('admin')
    url.searchParams.set('skip', '1')
    window.history.replaceState({}, '', url.toString())
    setAdminMode(false)
    setIntroPhase('done')
  }, [])

  const handleBadgeTap = useCallback(() => {
    soundRef.current?.playUiTap()
    const scene = sceneRef.current
    if (!scene) return
    const current = scene.getState()
    if (current === 'TREE') {
      scene.setState('GALAXY')
    } else if (current === 'GALAXY') {
      scene.setState('TREE')
    } else {
      scene.releaseFocus()
    }
  }, [])

  const isFocusedRevealed = focusedCard ? revealedIds.has(focusedCard.id) : false
  const focusedCardIndex = focusedCard
    ? SAMPLE_CARDS.findIndex((c) => c.id === focusedCard.id)
    : -1
  const allCardsRevealed = revealedIds.size >= SAMPLE_CARDS.length

  const hintText =
    sceneState === 'TREE'
      ? handActive
        ? 'Xòe bàn tay để bung cây thông'
        : 'Dùng 2 ngón tay phóng to để mở thiên hà ✨'
      : sceneState === 'GALAXY'
        ? handActive
          ? 'Chụm 2 ngón để mở thẻ • Nắm tay để thu lại'
          : 'Vuốt xoay • Dùng 2 ngón phóng to / thu nhỏ • Chạm thẻ'
        : isFocusedRevealed
          ? 'Vuốt xuống hoặc chạm ra ngoài để đóng'
          : 'Cào lớp nhũ vàng để mở • Chạm ra ngoài để đóng'

  // Live morph indicator bar opacity (visible subtly only during active morph transition!)
  const isMidMorph = morphProgress > 0.04 && morphProgress < 0.96
  const cardDragScale = Math.max(0.84, 1 - Math.max(0, cardVisual.offsetY) / 520)
  const cardDragOpacity = Math.max(0.45, 1 - Math.max(0, cardVisual.offsetY) / 360)

  if (adminMode) {
    return (
      <Suspense
        fallback={
          <div className="flex h-dvh w-screen items-center justify-center bg-[#040408] text-sm text-[#f5d07a]">
            Đang mở trang quản lý câu trả lời...
          </div>
        }
      >
        <AdminResponsesView onExitToScene={handleExitAdmin} />
      </Suspense>
    )
  }

  return (
    <div
      onPointerDownCapture={() => soundRef.current?.unlock()}
      className="relative h-dvh w-screen overflow-hidden bg-[#040408]"
    >
      {/* Fullscreen interactive Three.js WebGL canvas (hidden & unmounted while story plays!) */}
      {shouldMountTree && (
        <div
          ref={mountRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerCancel}
          className="absolute inset-0 h-full w-full touch-none cursor-grab active:cursor-grabbing"
        />
      )}

      {/* Full-screen YouTube-style interactive love journey (NO modal, hides tree completely!) */}
      {introPhase !== 'done' && (
        <LoveStoryIntro
          audioPlaying={audioPlaying}
          onToggleAudio={handleToggleAudio}
          onStartStoryMusic={handleStartStoryMusic}
          onBeginReveal={handleStoryBeginReveal}
          onRevealComplete={handleStoryRevealComplete}
          onChapterSound={handleStoryChapterSound}
          onUiTap={handleStoryUiTap}
        />
      )}

      {/* 3D Christmas Tree UI Overlay — rendered ONLY once the tree emerges */}
      {shouldMountTree && (
        <>
          {/* Subtle luxury radial vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_46%,rgba(4,4,8,0.68)_100%)]"
          />

          {/* Centered luxury 2-line mobile / editorial gold serif header (fades gracefully in FOCUS) */}
          <header
            className={`pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+3.85rem)] z-20 flex flex-col items-center px-6 transition-all duration-700 sm:top-[calc(env(safe-area-inset-top,0px)+1.6rem)] ${
              !introDone || sceneState === 'FOCUS'
                ? '-translate-y-2 opacity-0'
                : 'translate-y-0 opacity-100'
            }`}
          >
            <h1 className="font-luxury-serif gold-title-glow text-center text-[1.68rem] leading-[1.16] font-medium tracking-[0.22em] uppercase sm:text-[2.05rem] sm:tracking-[0.28em]">
              <span className="block sm:inline">MERRY</span>
              <span className="hidden sm:inline"> </span>
              <span className="block sm:inline">CHRISTMAS</span>
            </h1>
          </header>

          {/* Top-left circular glassmorphism music note toggle */}
          <button
            type="button"
            onClick={handleToggleAudio}
            aria-label={audioPlaying ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
            aria-pressed={audioPlaying}
            className={`fixed top-[calc(env(safe-area-inset-top,0px)+0.95rem)] left-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-[#f5d07a]/25 bg-[#0c0b14]/60 text-[#f5d07a] shadow-[0_0_20px_rgba(0,0,0,0.45)] backdrop-blur-md transition duration-300 hover:border-[#f5d07a]/55 active:scale-95 sm:top-6 sm:left-6 ${
              !introDone ? 'opacity-0' : sceneState === 'FOCUS' ? 'opacity-65' : 'opacity-100'
            }`}
          >
            {audioPlaying ? (
              <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
                <span className="animate-eq-1 h-full w-[2px] origin-bottom rounded-full bg-[#ffd97d]" />
                <span className="animate-eq-2 h-full w-[2px] origin-bottom rounded-full bg-[#ffd97d]" />
                <span className="animate-eq-3 h-full w-[2px] origin-bottom rounded-full bg-[#ffd97d]" />
              </span>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[18px] w-[18px] opacity-85"
                aria-hidden="true"
              >
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            )}
          </button>

          {/* Top-right dark translucent hand-tracking pill */}
          <button
            type="button"
            onClick={handleToggleHandTracking}
            disabled={handLoading}
            aria-pressed={handActive}
            className={`fixed top-[calc(env(safe-area-inset-top,0px)+0.95rem)] right-4 z-30 flex h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-medium tracking-wide backdrop-blur-md transition duration-300 active:scale-95 sm:top-6 sm:right-6 sm:px-4 sm:text-[13px] ${
              handActive
                ? 'border-[#f5d07a]/65 bg-[#f5d07a]/18 text-[#fff0c8] shadow-[0_0_24px_rgba(245,208,122,0.22)]'
                : 'border-[#f5d07a]/25 bg-[#0c0b14]/60 text-[#f2e4c4]/90 shadow-[0_0_20px_rgba(0,0,0,0.45)] hover:border-[#f5d07a]/50'
            } ${!introDone ? 'opacity-0' : sceneState === 'FOCUS' && !handActive ? 'opacity-65' : 'opacity-100'} disabled:cursor-wait disabled:opacity-70`}
          >
            {handLoading ? (
              <>
                <span
                  className="h-3 w-3 animate-spin rounded-full border border-[#f5d07a]/40 border-t-[#f5d07a]"
                  aria-hidden="true"
                />
                <span>Đang bật...</span>
              </>
            ) : handActive ? (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-[#ffd97d] shadow-[0_0_8px_#ffd97d]" />
                <span>Tắt cử chỉ</span>
              </>
            ) : (
              <span>Cử chỉ tay ✋</span>
            )}
          </button>

          {/* Non-blocking luxury toast (camera permission denied / unavailable) */}
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+7.4rem)] z-40 flex justify-center px-5 transition-all duration-300 sm:top-20 ${
              toastMessage ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
            }`}
          >
            {toastMessage && (
              <div className="max-w-sm rounded-full border border-[#f5d07a]/30 bg-[#0b0a14]/86 px-4 py-2 text-center text-xs text-[#f6e6c4] shadow-[0_8px_30px_rgba(0,0,0,0.65)] backdrop-blur-md">
                {toastMessage}
              </div>
            )}
          </div>

          {/* Unified Luxury Collector Card Overlay in FOCUS mode (Scratch -> Caption + Inline Per-Card Reply Form + Stepper) */}
          {sceneState === 'FOCUS' && focusedCard && (
            <div
              ref={focusScrollRef}
              onClick={() => sceneRef.current?.releaseFocus()}
              className="fixed inset-0 z-25 overflow-y-auto px-4 pt-14 pb-8 touch-pan-y sm:px-5 sm:py-16"
            >
              <div className="mx-auto flex min-h-full w-full flex-col items-center justify-start gap-2.5 sm:justify-center sm:gap-3">
                <div
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={handleCardPointerDown}
                  onPointerMove={handleCardPointerMove}
                  onPointerUp={handleCardPointerUp}
                  onPointerCancel={handleCardPointerUp}
                  style={{
                    transform: `perspective(900px) translate3d(${cardVisual.offsetX}px, ${cardVisual.offsetY}px, 0) rotateX(${cardVisual.tiltX}deg) rotateY(${cardVisual.tiltY}deg) scale(${cardDragScale})`,
                    opacity: cardDragOpacity,
                    transition: cardVisual.dragging
                      ? 'none'
                      : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease',
                  }}
                  className={`animate-card-reveal w-[min(88vw,346px)] rounded-[22px] border border-[#f5d07a]/75 bg-[#12101a]/92 p-3 shadow-[0_0_45px_rgba(245,208,122,0.22),0_24px_64px_rgba(0,0,0,0.82)] backdrop-blur-xl ${
                    isFocusedRevealed ? 'touch-pan-y' : 'touch-none'
                  }`}
                >
                  {/* Interactive gold-foil scratch-off photo frame (smoothly compacts once revealed so photo + text + reply form all show cleanly even on 360x615!) */}
                  <div
                    className={`mx-auto transition-all duration-400 ${
                      isFocusedRevealed ? 'w-[min(100%,214px)] sm:w-[258px]' : 'w-full'
                    }`}
                  >
                    <ScratchCard
                      key={focusedCard.id}
                      cardId={focusedCard.id}
                      imageUrl={focusedCard.imageUrl}
                      alt={focusedCard.caption || 'Kỷ niệm Giáng sinh'}
                      isRevealed={isFocusedRevealed}
                      onReveal={handleCardReveal}
                      onScratchMove={handleScratchMove}
                      onScratchEnd={handleScratchEnd}
                    />
                  </div>

                  {/* Show teasing prompt while covered; once scratched reveal caption + inline per-card reply form */}
                  {!isFocusedRevealed ? (
                    <p className="px-2 pt-3.5 pb-1.5 text-center text-[13.5px] leading-relaxed font-normal text-[#f5d07a]/85 sm:text-[14px]">
                      Lấy ngón tay cào nhẹ lớp nhũ vàng ik bé iu ✨
                    </p>
                  ) : (
                    <>
                      {focusedCard.caption.trim() && (
                        <p className="animate-card-reveal px-1.5 pt-3 pb-0.5 text-center text-[14px] leading-relaxed font-normal whitespace-pre-line text-[#f8ecd2] sm:text-[14.5px]">
                          {focusedCard.caption}
                        </p>
                      )}
                      <CardReplyForm
                        key={`reply-${focusedCard.id}`}
                        cardId={focusedCard.id}
                        cardNumber={focusedCardIndex + 1}
                        totalCards={SAMPLE_CARDS.length}
                        cardCaption={focusedCard.caption}
                        savedReply={cardReplies[focusedCard.id]}
                        onReplySaved={handleCardReplySaved}
                        onUiTap={handleStoryUiTap}
                      />
                    </>
                  )}
                </div>

                {/* Quick Prev / Card Index / Next stepper so all 8 cards are effortless to browse & scratch */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-3 rounded-full border border-[#f5d07a]/30 bg-[#0d0c16]/82 px-2.5 py-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-md"
                >
                  <button
                    type="button"
                    onClick={() => handleStepFocusedCard(-1)}
                    aria-label="Thẻ trước"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#f5d07a]/25 bg-[#161425] text-sm text-[#f8e7c4] transition hover:border-[#f5d07a]/65 active:scale-95"
                  >
                    ‹
                  </button>
                  <span className="min-w-[66px] text-center text-xs font-medium tracking-wider text-[#f5d07a]">
                    Thẻ {focusedCardIndex + 1} / {SAMPLE_CARDS.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStepFocusedCard(1)}
                    aria-label="Thẻ tiếp theo"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#f5d07a]/25 bg-[#161425] text-sm text-[#f8e7c4] transition hover:border-[#f5d07a]/65 active:scale-95"
                  >
                    ›
                  </button>
                </div>

                {/* Grand Finale CTA once all 8 photos have been scratched (opens ONLY on explicit tap with radiant flash!) */}
                {allCardsRevealed && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleOpenProposal(e)
                    }}
                    className="animate-card-reveal cursor-pointer rounded-full border border-[#fff2c2] bg-gradient-to-r from-[#d49d3e] via-[#fae092] to-[#d9a446] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#171005] shadow-[0_0_32px_rgba(255,224,138,0.62)] transition hover:brightness-110 active:scale-95"
                  >
                    {proposalAccepted
                      ? '💍 Coi lại lúc anh tỏ tình nò ✨'
                      : '💍 Ơ khoan còn 1 bất ngờ cuối nè ✨'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Persistent Grand Finale CTA pill in TREE / GALAXY once all 8 cards are scratched (opens ONLY when tapped!) */}
          {introDone && !proposalOpen && sceneState !== 'FOCUS' && (allCardsRevealed || proposalAccepted) && (
            <div
              className={`fixed inset-x-0 z-30 flex justify-center px-4 ${
                sceneState === 'GALAXY'
                  ? 'bottom-[calc(env(safe-area-inset-bottom,0px)+8.1rem)]'
                  : 'bottom-[calc(env(safe-area-inset-bottom,0px)+5.0rem)]'
              }`}
            >
              <button
                type="button"
                onClick={handleOpenProposal}
                className="animate-card-reveal cursor-pointer rounded-full border border-[#fff2c2] bg-gradient-to-r from-[#d49d3e] via-[#fae092] to-[#d9a446] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#171005] shadow-[0_0_34px_rgba(255,224,138,0.65)] transition hover:brightness-110 active:scale-95"
              >
                {proposalAccepted
                  ? '💍 Coi lại lúc anh tỏ tình nò ✨'
                  : '💍 Ơ khoan còn 1 bất ngờ cuối nè ✨'}
              </button>
            </div>
          )}

          {/* Grand Finale Proposal Scene (Kneeling Fox + TLEE Box & Ring + Runaway No -> Joyful Hug!) */}
          {proposalOpen && (
            <ProposalFinale
              initialAccepted={proposalAccepted}
              entranceDelaySec={proposalFromFlash ? 0.3 : 0}
              audioPlaying={audioPlaying}
              onToggleAudio={handleToggleAudio}
              onClose={() => {
                setProposalOpen(false)
                setProposalFromFlash(false)
              }}
              onAccepted={handleProposalAccepted}
              onDodgeSound={handleProposalDodgeSound}
              onAcceptSound={handleProposalAcceptSound}
              onUiTap={handleStoryUiTap}
            />
          )}

          {/* Blinding Radiant Starburst Flash Overlay bridging button tap -> kneeling proposal scene */}
          {flashOrigin && (
            <RadiantFlashOverlay
              origin={flashOrigin}
              onPeak={handleFlashPeak}
              onComplete={handleFlashComplete}
            />
          )}

          {/* Minimalist 8-Card Quick-Pick & Scratch/Reply Progress Strip in GALAXY mode */}
          {introDone && sceneState === 'GALAXY' && (
            <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+5.05rem)] z-30 flex justify-center px-4">
              <div className="flex items-center gap-1.5 rounded-full border border-[#f5d07a]/28 bg-[#0b0a15]/78 px-2.5 py-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-md">
                {SAMPLE_CARDS.map((card, idx) => {
                  const opened = revealedIds.has(card.id)
                  const replied = Boolean(cardReplies[card.id])
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleSelectCardById(card.id)}
                      aria-label={`Mở thẻ số ${idx + 1}${replied ? ' (đã gửi phản hồi)' : opened ? ' (đã cào)' : ' (chưa cào)'}`}
                      className={`relative flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border text-[11px] font-semibold transition active:scale-90 ${
                        replied
                          ? 'border-[#f5d07a]/85 bg-[#362611]/90 text-[#ffe8ad] shadow-[0_0_10px_rgba(245,208,122,0.3)]'
                          : opened
                            ? 'border-[#5ce6a4]/65 bg-[#18382a]/85 text-[#bffae0]'
                            : 'border-[#f5d07a]/40 bg-[#f5d07a]/15 text-[#ffe8ad] hover:border-[#ffd97d] hover:bg-[#f5d07a]/28'
                      }`}
                    >
                      {replied ? '💌' : opened ? '✓' : idx + 1}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Subtle hairline morph progress indicator while pinching/expanding */}
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+3.4rem)] z-20 flex justify-center transition-opacity duration-300 ${
              isMidMorph ? 'opacity-85' : 'opacity-0'
            }`}
          >
            <div className="h-[2px] w-28 overflow-hidden rounded-full bg-[#f5d07a]/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#d49d3e] to-[#fff0c2]"
                style={{ width: `${Math.round(morphProgress * 100)}%` }}
              />
            </div>
          </div>

          {/* Bottom-center subtle dynamic Vietnamese hint */}
          {introDone && (
            <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] z-20 flex justify-center pr-20 pl-5 sm:px-24">
              <p className="text-center text-[11.5px] font-light tracking-wide text-[#f5e7c6]/60 transition-opacity duration-300 sm:text-[13px]">
                {hintText}
              </p>
            </div>
          )}

          {/* Bottom-right Gesture Badge: 54px luxury hand icon when camera off, 88px live vector skeleton when camera on */}
          {introDone &&
            (handActive ? (
              <div
                className="pointer-events-none fixed right-4 bottom-[calc(env(safe-area-inset-bottom,0px)+1.15rem)] z-30 h-[88px] w-[88px] overflow-hidden rounded-xl border border-[#f5d07a]/45 bg-[#07070e]/82 shadow-[0_8px_28px_rgba(0,0,0,0.68),0_0_18px_rgba(245,208,122,0.16)] backdrop-blur-md sm:right-6 sm:bottom-6"
                aria-label="Khung mô phỏng cử chỉ tay"
              >
                <canvas ref={previewCanvasRef} className="block h-[88px] w-[88px]" />
              </div>
            ) : (
              <button
                type="button"
                onClick={handleBadgeTap}
                aria-label={
                  sceneState === 'TREE'
                    ? 'Bung thiên hà 3D'
                    : sceneState === 'GALAXY'
                      ? 'Thu lại cây thông'
                      : 'Đóng thẻ'
                }
                className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom,0px)+1.05rem)] z-30 flex h-[54px] w-[54px] items-center justify-center rounded-xl border border-[#f5d07a]/35 bg-[#0d0c15]/75 shadow-[0_8px_26px_rgba(0,0,0,0.65),0_0_14px_rgba(245,208,122,0.12)] backdrop-blur-md transition duration-200 hover:border-[#f5d07a]/65 active:scale-95 sm:right-6 sm:bottom-6"
              >
                <GestureStateIcon state={sceneState} />
              </button>
            ))}
        </>
      )}
    </div>
  )
}

export default App
