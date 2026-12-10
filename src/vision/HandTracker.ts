import type { HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision'

export type HandGesture = 'NONE' | 'FIST' | 'OPEN_PALM' | 'PINCH'

export interface HandPosition {
  x: number
  y: number
}

export interface HandTrackerCallbacks {
  onGestureChange?: (gesture: HandGesture) => void
  onHandMove?: (position: HandPosition | null) => void
}

const WASM_CDN_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm'
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

const HYSTERESIS_MS = 250
const PINCH_ENTER_THRESHOLD = 0.055
const PINCH_EXIT_THRESHOLD = 0.074

const HAND_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
]

const FINGERTIP_INDICES = new Set([4, 8, 12, 16, 20])

function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function classifyRawGesture(
  lm: NormalizedLandmark[],
  currentlyPinching: boolean,
): HandGesture {
  if (lm.length < 21) return 'NONE'

  const wrist = lm[0]
  const middleMcp = lm[9]
  const palmSize = Math.max(dist2D(wrist, middleMcp), 0.05)

  const checkFinger = (tipIdx: number, pipIdx: number, mcpIdx: number) => {
    const tipToWrist = dist2D(lm[tipIdx], wrist)
    const pipToWrist = dist2D(lm[pipIdx], wrist)
    const tipToMcp = dist2D(lm[tipIdx], lm[mcpIdx])
    const tipToCenter = dist2D(lm[tipIdx], middleMcp)

    const extended = tipToWrist > pipToWrist * 1.12 && tipToMcp > palmSize * 0.44
    const curled = tipToWrist < pipToWrist * 1.06 || tipToCenter < palmSize * 0.72
    return { extended, curled }
  }

  const index = checkFinger(8, 6, 5)
  const middle = checkFinger(12, 10, 9)
  const ring = checkFinger(16, 14, 13)
  const pinky = checkFinger(20, 18, 17)

  const thumbExtended =
    dist2D(lm[4], lm[17]) > dist2D(lm[3], lm[17]) * 1.07 &&
    dist2D(lm[4], lm[5]) > palmSize * 0.35

  const extendedCount =
    (thumbExtended ? 1 : 0) +
    (index.extended ? 1 : 0) +
    (middle.extended ? 1 : 0) +
    (ring.extended ? 1 : 0) +
    (pinky.extended ? 1 : 0)

  const curledNonThumb =
    (index.curled ? 1 : 0) +
    (middle.curled ? 1 : 0) +
    (ring.curled ? 1 : 0) +
    (pinky.curled ? 1 : 0)

  // Check closed FIST first so a tight fist never falsely triggers pinch
  if (curledNonThumb === 4 && dist2D(lm[4], middleMcp) < palmSize * 0.92) {
    return 'FIST'
  }

  // Normalized pinch distance between thumb tip (#4) and index tip (#8)
  const pinchDist = dist2D(lm[4], lm[8])
  const pinchThreshold = currentlyPinching ? PINCH_EXIT_THRESHOLD : PINCH_ENTER_THRESHOLD
  if (pinchDist < pinchThreshold) {
    return 'PINCH'
  }

  // Open palm: 4+ fingers extended
  if (extendedCount >= 4) {
    return 'OPEN_PALM'
  }

  return 'NONE'
}

export class HandTracker {
  private readonly callbacks: HandTrackerCallbacks
  private previewCanvas: HTMLCanvasElement | null = null

  private landmarker: HandLandmarker | null = null
  private video: HTMLVideoElement | null = null
  private stream: MediaStream | null = null

  private active = false
  private sessionToken = 0
  private rafId: number | null = null
  private lastVideoTime = -1

  // Debounce / hysteresis state
  private confirmedGesture: HandGesture = 'NONE'
  private pendingGesture: HandGesture = 'NONE'
  private pendingSince = 0

  // Smoothed palm position
  private smoothX: number | null = null
  private smoothY: number | null = null

  constructor(callbacks: HandTrackerCallbacks) {
    this.callbacks = callbacks
  }

  public setPreviewCanvas(canvas: HTMLCanvasElement | null): void {
    this.previewCanvas = canvas
    if (canvas) {
      this.drawSkeleton(null, false)
    }
  }

  public isActive(): boolean {
    return this.active
  }

  public async start(): Promise<void> {
    if (this.active) return
    const token = ++this.sessionToken

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Trình duyệt không hỗ trợ truy cập camera (cần kết nối HTTPS).')
    }

    // 1. Request low-res front camera stream first so permission prompt is immediate on user click
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 320 },
          height: { ideal: 240 },
        },
        audio: false,
      })
    } catch (err) {
      const name = err instanceof DOMException ? err.name : ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        throw new Error('Bạn đã tắt quyền camera. Tiếp tục tương tác bằng cảm ứng nhé!')
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        throw new Error('Không tìm thấy camera trước trên thiết bị này.')
      }
      throw new Error('Không thể khởi động camera. Tiếp tục dùng cảm ứng nhé!')
    }

    if (token !== this.sessionToken) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }

    // 2. Prepare hidden video element for MediaPipe VIDEO mode
    const video = document.createElement('video')
    video.srcObject = stream
    video.muted = true
    video.playsInline = true
    video.setAttribute('playsinline', 'true')
    await video.play()

    if (token !== this.sessionToken) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }

    // 3. Lazily import MediaPipe Tasks Vision & initialize HandLandmarker from official CDN
    let landmarker: HandLandmarker
    try {
      const { FilesetResolver, HandLandmarker: HandLandmarkerCtor } = await import(
        '@mediapipe/tasks-vision'
      )
      const vision = await FilesetResolver.forVisionTasks(WASM_CDN_URL)

      try {
        landmarker = await HandLandmarkerCtor.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: HAND_MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.5,
        })
      } catch {
        // Fallback cleanly to CPU delegate on devices without WebGL GPU delegate support
        landmarker = await HandLandmarkerCtor.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: HAND_MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.5,
        })
      }
    } catch {
      stream.getTracks().forEach((t) => t.stop())
      throw new Error('Không thể tải mô hình cử chỉ tay. Kiểm tra mạng và thử lại nhé!')
    }

    if (token !== this.sessionToken) {
      stream.getTracks().forEach((t) => t.stop())
      landmarker.close()
      return
    }

    this.stream = stream
    this.video = video
    this.landmarker = landmarker
    this.active = true
    this.lastVideoTime = -1
    this.confirmedGesture = 'NONE'
    this.pendingGesture = 'NONE'
    this.pendingSince = performance.now()
    this.smoothX = null
    this.smoothY = null

    this.drawSkeleton(null, false)
    this.rafId = requestAnimationFrame(this.loop)
  }

  public stop(): void {
    this.sessionToken++
    this.active = false

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop())
      this.stream = null
    }

    if (this.video) {
      this.video.pause()
      this.video.srcObject = null
      this.video = null
    }

    if (this.landmarker) {
      this.landmarker.close()
      this.landmarker = null
    }

    this.confirmedGesture = 'NONE'
    this.pendingGesture = 'NONE'
    this.smoothX = null
    this.smoothY = null
    this.callbacks.onHandMove?.(null)
    this.drawSkeleton(null, false)
  }

  private readonly loop = (): void => {
    if (!this.active || !this.video || !this.landmarker) return
    this.rafId = requestAnimationFrame(this.loop)

    if (this.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return
    if (this.video.currentTime === this.lastVideoTime) return
    this.lastVideoTime = this.video.currentTime

    const now = performance.now()
    let landmarks: NormalizedLandmark[] | null = null

    try {
      const result = this.landmarker.detectForVideo(this.video, now)
      if (result.landmarks && result.landmarks.length > 0) {
        landmarks = result.landmarks[0]
      }
    } catch {
      return
    }

    if (!landmarks) {
      this.smoothX = null
      this.smoothY = null
      this.callbacks.onHandMove?.(null)
      this.updateDebouncedGesture('NONE', now)
      this.drawSkeleton(null, false)
      return
    }

    // Mirrored palm tracking (landmark #9: middle finger MCP)
    const mirroredX = 1 - landmarks[9].x
    const rawY = landmarks[9].y
    if (this.smoothX === null || this.smoothY === null) {
      this.smoothX = mirroredX
      this.smoothY = rawY
    } else {
      this.smoothX += (mirroredX - this.smoothX) * 0.28
      this.smoothY += (rawY - this.smoothY) * 0.28
    }

    this.callbacks.onHandMove?.({ x: this.smoothX, y: this.smoothY })

    const rawGesture = classifyRawGesture(landmarks, this.confirmedGesture === 'PINCH')
    this.updateDebouncedGesture(rawGesture, now)

    this.drawSkeleton(landmarks, this.confirmedGesture === 'PINCH' || rawGesture === 'PINCH')
  }

  private updateDebouncedGesture(rawGesture: HandGesture, now: number): void {
    if (rawGesture !== this.pendingGesture) {
      this.pendingGesture = rawGesture
      this.pendingSince = now
      return
    }

    if (
      this.pendingGesture !== this.confirmedGesture &&
      now - this.pendingSince >= HYSTERESIS_MS
    ) {
      this.confirmedGesture = this.pendingGesture
      this.callbacks.onGestureChange?.(this.confirmedGesture)
    }
  }

  private drawSkeleton(landmarks: NormalizedLandmark[] | null, isPinching: boolean): void {
    const canvas = this.previewCanvas
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const cssSize = 88
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const targetPx = Math.round(cssSize * dpr)
    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx
      canvas.height = targetPx
    }

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, cssSize, cssSize)

    // Subtle luxury midnight radar backdrop
    const bgGrad = ctx.createRadialGradient(
      cssSize * 0.5,
      cssSize * 0.5,
      6,
      cssSize * 0.5,
      cssSize * 0.5,
      cssSize * 0.65,
    )
    bgGrad.addColorStop(0, 'rgba(22, 18, 30, 0.72)')
    bgGrad.addColorStop(1, 'rgba(5, 5, 10, 0.92)')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, cssSize, cssSize)

    if (!landmarks) {
      // Minimal idle crosshair indicator when awaiting hand
      ctx.strokeStyle = 'rgba(245, 208, 122, 0.22)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(cssSize / 2, cssSize / 2, 16, 0, Math.PI * 2)
      ctx.stroke()

      ctx.fillStyle = 'rgba(245, 208, 122, 0.55)'
      ctx.beginPath()
      ctx.arc(cssSize / 2, cssSize / 2, 2.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      return
    }

    // Project mirrored normalized landmarks cleanly into the 88x88 square preview
    const pad = 10
    const span = cssSize - pad * 2
    const pts = landmarks.map((p) => ({
      x: pad + (1 - p.x) * span,
      y: pad + p.y * span,
    }))

    // Glowing gold/white bone connections
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.shadowColor = 'rgba(255, 217, 125, 0.85)'
    ctx.shadowBlur = 6
    ctx.strokeStyle = 'rgba(255, 236, 188, 0.9)'
    ctx.lineWidth = 1.5

    ctx.beginPath()
    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const a = pts[startIdx]
      const b = pts[endIdx]
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
    }
    ctx.stroke()

    // Joint nodes
    ctx.shadowBlur = 5
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i]
      const isTip = FINGERTIP_INDICES.has(i)
      ctx.fillStyle = isTip ? '#ffd97d' : '#fffaf0'
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, isTip ? 2.4 : 1.5, 0, Math.PI * 2)
      ctx.fill()
    }

    // Highlight pinch contact point with a subtle gold halo
    if (isPinching) {
      const mx = (pts[4].x + pts[8].x) * 0.5
      const my = (pts[4].y + pts[8].y) * 0.5
      ctx.shadowColor = '#ffd97d'
      ctx.shadowBlur = 10
      ctx.strokeStyle = '#ffd97d'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(mx, my, 6.5, 0, Math.PI * 2)
      ctx.stroke()
    }

    ctx.restore()
  }
}
