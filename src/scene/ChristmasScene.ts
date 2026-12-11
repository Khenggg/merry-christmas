import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  FogExp2,
  Group,
  HalfFloatType,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  Raycaster,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
  type Material,
  type Texture,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import type { PhotoCardData } from '../data/cards'

export type SceneState = 'TREE' | 'GALAXY' | 'FOCUS'

export interface ChristmasSceneOptions {
  container: HTMLElement
  cards: PhotoCardData[]
  onStateChange?: (state: SceneState, focusedCard: PhotoCardData | null) => void
  onMorphChange?: (morph: number) => void
}

interface OrnamentDatum {
  treePos: Vector3
  galaxyPos: Vector3
  baseScale: number
  galaxyScaleMult: number
  rot: Euler
  rotSpeed: Vector3
  phase: number
  delay: number
}

interface CardRuntime {
  data: PhotoCardData
  group: Group
  photoMaterial: MeshBasicMaterial
  borderMaterial: MeshBasicMaterial
  photoTexture: Texture
  revealed: boolean
  treePos: Vector3
  treeQuat: Quaternion
  treeScale: number
  galaxyPos: Vector3
  galaxyScale: number
  floatPhase: number
  floatSpeed: number
  tiltZ: number
}

const TREE_HEIGHT = 10.2
const TREE_Y_MIN = -5.0
const TREE_BASE_RADIUS = 4.35
const MAX_GALAXY_ZOOM_BOOST = 4.6
const PINCH_ZOOM_EXTRA_RANGE = 0.65

// Keep galaxy disc centered on local XZ so worldGroup.rotation.y spins the Milky Way around its own core!
// The cinematic ~50° elliptical tilt toward the camera is driven smoothly by worldGroup.rotation.x as morph -> 1.
function tiltIntoGalaxyPlane(x: number, y: number, z: number): [number, number, number] {
  return [x, y, z]
}

function dampFactor(speed: number, delta: number): number {
  return 1 - Math.exp(-speed * delta)
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

/**
 * Layered scalloped evergreen silhouette widening gracefully toward the base.
 */
function treeRadiusAt(t: number): number {
  const c = MathUtils.clamp(t, 0, 1)
  const cone = TREE_BASE_RADIUS * Math.pow(1 - c, 0.96)
  // 7 distinct luxury pine tiers that flare subtly outward at each bough layer
  const tierCycle = (c * 7.0) % 1.0
  const tierFlare = 1.0 + 0.16 * Math.pow(1.0 - tierCycle, 1.5) * (1.0 - c * 0.45)
  return cone * tierFlare
}

/**
 * Soft radial-glow texture for golden stardust particles & bokeh.
 */
function createGlowTexture(size = 128): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const h = size / 2
    const grad = ctx.createRadialGradient(h, h, 0, h, h, h)
    grad.addColorStop(0.0, 'rgba(255, 253, 242, 1.0)')
    grad.addColorStop(0.16, 'rgba(255, 238, 186, 0.94)')
    grad.addColorStop(0.42, 'rgba(245, 200, 108, 0.36)')
    grad.addColorStop(0.74, 'rgba(205, 148, 56, 0.08)')
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Crisp 4-point diamond starburst ray texture for the apex golden star & galactic core.
 */
function createStarburstTexture(size = 256): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const h = size / 2
    // Soft core aura
    const core = ctx.createRadialGradient(h, h, 0, h, h, h * 0.65)
    core.addColorStop(0.0, 'rgba(255, 250, 230, 0.95)')
    core.addColorStop(0.22, 'rgba(255, 224, 140, 0.45)')
    core.addColorStop(0.6, 'rgba(235, 178, 72, 0.1)')
    core.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)')
    ctx.fillStyle = core
    ctx.fillRect(0, 0, size, size)

    // Razor-sharp horizontal & vertical starlight spikes
    const drawRay = (angle: number, len: number, width: number, alpha: number) => {
      ctx.save()
      ctx.translate(h, h)
      ctx.rotate(angle)
      const g = ctx.createLinearGradient(-len, 0, len, 0)
      g.addColorStop(0.0, 'rgba(255, 225, 148, 0)')
      g.addColorStop(0.42, `rgba(255, 238, 190, ${alpha * 0.45})`)
      g.addColorStop(0.5, `rgba(255, 254, 246, ${alpha})`)
      g.addColorStop(0.58, `rgba(255, 238, 190, ${alpha * 0.45})`)
      g.addColorStop(1.0, 'rgba(255, 225, 148, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.ellipse(0, 0, len, width, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    drawRay(0, h * 0.96, 3.2, 0.92)
    drawRay(Math.PI / 2, h * 0.96, 3.2, 0.92)
    drawRay(Math.PI / 4, h * 0.56, 2.0, 0.48)
    drawRay(-Math.PI / 4, h * 0.56, 2.0, 0.48)
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Faceted crystalline 3D 5-pointed star geometry for the tree crown.
 */
function createFacetedStarGeometry(
  outerRadius = 0.72,
  innerRadius = 0.29,
  depth = 0.24,
): BufferGeometry {
  const points = 5
  const ring: Array<[number, number]> = []
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points + Math.PI / 2
    const r = i % 2 === 0 ? outerRadius : innerRadius
    ring.push([Math.cos(angle) * r, Math.sin(angle) * r])
  }

  const vertices: number[] = []
  const totalRing = ring.length
  for (let i = 0; i < totalRing; i++) {
    const [x1, y1] = ring[i]
    const [x2, y2] = ring[(i + 1) % totalRing]
    vertices.push(0, 0, depth, x1, y1, 0, x2, y2, 0)
    vertices.push(0, 0, -depth, x2, y2, 0, x1, y1, 0)
  }

  const geom = new BufferGeometry()
  geom.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geom.computeVertexNormals()
  return geom
}

/**
 * Warm champagne-gold studio PMREM environment for luxury metallic PBR ornaments.
 */
function createLuxuryStudioEnvironment(renderer: WebGLRenderer): WebGLRenderTarget {
  const pmrem = new PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()

  const envScene = new Scene()
  envScene.background = new Color('#090812')

  const panelGeom = new PlaneGeometry(8, 8)
  const panelConfigs: Array<{
    pos: [number, number, number]
    color: string
    scale: [number, number, number]
  }> = [
    { pos: [0, 9, 4], color: '#ffe6a8', scale: [1.6, 1.6, 1] },
    { pos: [9, 3, 5], color: '#ffd072', scale: [1.2, 1.8, 1] },
    { pos: [-9, 2, 4], color: '#f7dfa8', scale: [1.2, 1.6, 1] },
    { pos: [0, -7, 6], color: '#7a4d22', scale: [1.6, 1.0, 1] },
    { pos: [0, 4, -10], color: '#ffd98a', scale: [1.4, 1.2, 1] },
  ]

  const tempMats: MeshBasicMaterial[] = []
  for (const cfg of panelConfigs) {
    const mat = new MeshBasicMaterial({
      color: new Color(cfg.color).multiplyScalar(2.3),
      side: DoubleSide,
    })
    tempMats.push(mat)
    const mesh = new Mesh(panelGeom, mat)
    mesh.position.set(...cfg.pos)
    mesh.scale.set(...cfg.scale)
    mesh.lookAt(0, 0, 0)
    envScene.add(mesh)
  }

  const rt = pmrem.fromScene(envScene, 0.04)
  panelGeom.dispose()
  for (const m of tempMats) m.dispose()
  pmrem.dispose()
  return rt
}

/**
 * Procedural brushed champagne-gold scratch-off mystery foil texture shown on
 * 3D floating cards before the user scratches & reveals them.
 */
function createMysteryFoilTexture(maxAnisotropy: number): CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const baseGrad = ctx.createLinearGradient(0, 0, size, size)
    baseGrad.addColorStop(0.0, '#bd8b32')
    baseGrad.addColorStop(0.26, '#ecd084')
    baseGrad.addColorStop(0.48, '#c9963c')
    baseGrad.addColorStop(0.72, '#f9e3a6')
    baseGrad.addColorStop(1.0, '#96681d')
    ctx.fillStyle = baseGrad
    ctx.fillRect(0, 0, size, size)

    // Satin metallic diagonal gleam
    const sheen = ctx.createLinearGradient(0, size * 0.08, size, size * 0.88)
    sheen.addColorStop(0.0, 'rgba(255, 250, 232, 0)')
    sheen.addColorStop(0.44, 'rgba(255, 250, 232, 0.24)')
    sheen.addColorStop(0.5, 'rgba(255, 254, 245, 0.36)')
    sheen.addColorStop(0.56, 'rgba(255, 250, 232, 0.2)')
    sheen.addColorStop(1.0, 'rgba(255, 250, 232, 0)')
    ctx.fillStyle = sheen
    ctx.fillRect(0, 0, size, size)

    // Brushed gold grain
    ctx.lineWidth = 1
    for (let y = 0; y < size; y += 4) {
      ctx.strokeStyle = y % 8 === 0 ? 'rgba(255, 248, 224, 0.06)' : 'rgba(84, 52, 12, 0.06)'
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(size, y)
      ctx.stroke()
    }

    // Engraved ornamental double frame
    ctx.strokeStyle = 'rgba(86, 54, 12, 0.42)'
    ctx.lineWidth = 3
    ctx.strokeRect(24, 24, size - 48, size - 48)
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(34, 34, size - 68, size - 68)

    // Central embossed crest + 4-point star
    const cx = size / 2
    const cy = size * 0.46
    ctx.save()
    ctx.translate(cx, cy)
    ctx.strokeStyle = 'rgba(86, 54, 12, 0.36)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(0, 0, 74, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = 'rgba(255, 251, 236, 0.88)'
    ctx.beginPath()
    ctx.moveTo(0, -44)
    ctx.quadraticCurveTo(7, -7, 44, 0)
    ctx.quadraticCurveTo(7, 7, 0, 44)
    ctx.quadraticCurveTo(-7, 7, -44, 0)
    ctx.quadraticCurveTo(-7, -7, 0, -44)
    ctx.closePath()
    ctx.fill()
    ctx.restore()

    // Subtle label
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '600 24px Georgia, serif'
    ctx.fillStyle = 'rgba(72, 44, 10, 0.8)'
    ctx.fillText('SCRATCH ✨', cx, size * 0.78)
  }

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = Math.min(4, maxAnisotropy)
  tex.generateMipmaps = true
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}

/**
 * Procedural luxury ringed champagne-gold Saturn-inspired planet texture (512x512)
 * with back ring arc, banded shaded sphere, planet shadow, and crisp front ring arc.
 */
function createRingedPlanetTexture(size = 512): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const cx = size * 0.5
    const cy = size * 0.5
    const r = size * 0.205
    const tilt = -0.34

    // Soft distant atmospheric halo
    const aura = ctx.createRadialGradient(cx, cy, r * 0.65, cx, cy, r * 2.15)
    aura.addColorStop(0.0, 'rgba(245, 204, 128, 0.24)')
    aura.addColorStop(0.45, 'rgba(182, 128, 86, 0.08)')
    aura.addColorStop(1.0, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = aura
    ctx.fillRect(0, 0, size, size)

    const drawRingHalf = (front: boolean) => {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(tilt)
      ctx.scale(1, 0.34)
      const startAngle = front ? 0 : Math.PI
      const endAngle = front ? Math.PI : Math.PI * 2
      const rings: Array<{ rad: number; width: number; color: string }> = [
        { rad: r * 1.38, width: 7, color: 'rgba(220, 178, 114, 0.24)' },
        { rad: r * 1.56, width: 12, color: 'rgba(248, 214, 146, 0.52)' },
        { rad: r * 1.72, width: 5, color: 'rgba(255, 238, 198, 0.62)' },
        { rad: r * 1.88, width: 10, color: 'rgba(218, 172, 114, 0.38)' },
        { rad: r * 2.06, width: 5, color: 'rgba(176, 142, 118, 0.22)' },
      ]
      for (const ring of rings) {
        ctx.beginPath()
        ctx.arc(0, 0, ring.rad, startAngle, endAngle)
        ctx.strokeStyle = ring.color
        ctx.lineWidth = ring.width
        ctx.stroke()
      }
      ctx.restore()
    }

    // 1. Back half of concentric Saturn rings
    drawRingHalf(false)

    // 2. Banded shaded planetary sphere
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.clip()

    const baseGrad = ctx.createRadialGradient(
      cx - r * 0.42,
      cy - r * 0.38,
      r * 0.08,
      cx + r * 0.12,
      cy + r * 0.14,
      r * 1.25,
    )
    baseGrad.addColorStop(0.0, '#fff0cc')
    baseGrad.addColorStop(0.32, '#e3b36e')
    baseGrad.addColorStop(0.68, '#7a523b')
    baseGrad.addColorStop(1.0, '#130e1c')
    ctx.fillStyle = baseGrad
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2)

    // Subtle atmospheric cloud bands tilted along planet equator
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(tilt)
    const bands = [
      { y: -r * 0.52, h: r * 0.14, c: 'rgba(255, 234, 188, 0.16)' },
      { y: -r * 0.22, h: r * 0.16, c: 'rgba(196, 134, 86, 0.22)' },
      { y: r * 0.08, h: r * 0.15, c: 'rgba(252, 218, 152, 0.18)' },
      { y: r * 0.34, h: r * 0.14, c: 'rgba(128, 76, 62, 0.24)' },
    ]
    for (const b of bands) {
      ctx.fillStyle = b.c
      ctx.fillRect(-r * 1.2, b.y, r * 2.4, b.h)
    }
    ctx.restore()

    // Deep night-side crescent shadow so planet blends luxuriously into midnight space
    const nightGrad = ctx.createRadialGradient(
      cx - r * 0.45,
      cy - r * 0.38,
      r * 0.55,
      cx + r * 0.38,
      cy + r * 0.34,
      r * 1.38,
    )
    nightGrad.addColorStop(0.0, 'rgba(0, 0, 0, 0)')
    nightGrad.addColorStop(0.55, 'rgba(10, 8, 22, 0.42)')
    nightGrad.addColorStop(1.0, 'rgba(5, 5, 14, 0.94)')
    ctx.fillStyle = nightGrad
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
    ctx.restore()

    // 3. Front half of rings passing gracefully over the sphere
    drawRingHalf(true)
  }

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Procedural velvety crescent planet / moon texture (384x384) with sunlit atmospheric rim.
 */
function createCrescentPlanetTexture(
  rimHex: string,
  midHex: string,
  haloRgba: string,
  size = 384,
): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const cx = size * 0.5
    const cy = size * 0.5
    const r = size * 0.31

    const aura = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.58)
    aura.addColorStop(0.0, haloRgba)
    aura.addColorStop(1.0, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = aura
    ctx.fillRect(0, 0, size, size)

    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.clip()

    const g = ctx.createRadialGradient(
      cx + r * 0.42,
      cy - r * 0.34,
      r * 0.08,
      cx - r * 0.16,
      cy + r * 0.16,
      r * 1.3,
    )
    g.addColorStop(0.0, rimHex)
    g.addColorStop(0.36, midHex)
    g.addColorStop(0.76, '#13162b')
    g.addColorStop(1.0, '#060711')
    ctx.fillStyle = g
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2)

    // Subtle painterly crater / atmospheric cloud mottling
    for (let i = 0; i < 9; i++) {
      const mx = cx + (Math.cos(i * 2.1) * 0.45) * r
      const my = cy + (Math.sin(i * 1.7) * 0.42) * r
      const mr = r * (0.12 + (i % 3) * 0.08)
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.045)' : 'rgba(6, 8, 18, 0.14)'
      ctx.beginPath()
      ctx.arc(mx, my, mr, 0, Math.PI * 2)
      ctx.fill()
    }

    // Crisp shadow hemisphere carving a luminous crescent edge
    const crescent = ctx.createRadialGradient(
      cx - r * 0.32,
      cy + r * 0.24,
      r * 0.12,
      cx - r * 0.24,
      cy + r * 0.18,
      r * 1.04,
    )
    crescent.addColorStop(0.0, 'rgba(5, 6, 14, 0.92)')
    crescent.addColorStop(0.66, 'rgba(8, 10, 22, 0.68)')
    crescent.addColorStop(1.0, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = crescent
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
    ctx.restore()
  }

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Procedural distant spiral galaxy texture (384x384) with glowing core and feathered dust arms.
 */
function createDistantGalaxyTexture(
  coreRgba: string,
  armRgba: string,
  outerRgba: string,
  size = 384,
): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const cx = size * 0.5
    const cy = size * 0.5

    // Soft galactic outer haze
    const haze = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.46)
    haze.addColorStop(0.0, coreRgba)
    haze.addColorStop(0.28, armRgba)
    haze.addColorStop(0.68, outerRgba)
    haze.addColorStop(1.0, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = haze
    ctx.fillRect(0, 0, size, size)

    // Two logarithmic swirling stardust spiral arms
    ctx.save()
    ctx.translate(cx, cy)
    for (let arm = 0; arm < 2; arm++) {
      const baseAngle = arm * Math.PI
      for (let i = 0; i < 140; i++) {
        const t = i / 140
        const radius = 8 + Math.pow(t, 0.9) * (size * 0.39)
        const angle = baseAngle + t * 4.4 + (Math.sin(i * 12.7) * 0.24)
        const px = Math.cos(angle) * radius
        const py = Math.sin(angle) * radius * 0.62
        const dotR = (1 - t * 0.65) * (2.2 + (i % 4) * 1.4)
        const alpha = (1 - t) * 0.34
        ctx.fillStyle = i % 5 === 0 ? `rgba(255, 246, 220, ${(alpha * 1.6).toFixed(3)})` : armRgba
        ctx.globalAlpha = alpha
        ctx.beginPath()
        ctx.arc(px, py, dotR, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
    // Bright pinpoint galactic nucleus
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.14)
    core.addColorStop(0.0, 'rgba(255, 250, 234, 0.92)')
    core.addColorStop(0.35, coreRgba)
    core.addColorStop(1.0, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = core
    ctx.beginPath()
    ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Procedural soft cosmic nebula mist veil texture (256x256).
 */
function createNebulaCloudTexture(innerRgba: string, outerRgba: string, size = 256): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const blobs = [
      { x: 0.46, y: 0.48, r: 0.42 },
      { x: 0.62, y: 0.42, r: 0.32 },
      { x: 0.34, y: 0.56, r: 0.3 },
    ]
    for (const b of blobs) {
      const g = ctx.createRadialGradient(
        b.x * size,
        b.y * size,
        4,
        b.x * size,
        b.y * size,
        b.r * size,
      )
      g.addColorStop(0.0, innerRgba)
      g.addColorStop(0.55, outerRgba)
      g.addColorStop(1.0, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, size, size)
    }
  }

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Tapered luminous distant shooting-star streak texture (256x32).
 */
function createShootingStarTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 32
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const g = ctx.createLinearGradient(0, 16, 256, 16)
    g.addColorStop(0.0, 'rgba(255, 224, 148, 0)')
    g.addColorStop(0.68, 'rgba(255, 228, 165, 0.38)')
    g.addColorStop(0.94, 'rgba(255, 250, 232, 0.92)')
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(0, 16)
    ctx.lineTo(240, 12.5)
    ctx.lineTo(254, 16)
    ctx.lineTo(240, 19.5)
    ctx.closePath()
    ctx.fill()

    const head = ctx.createRadialGradient(242, 16, 0, 242, 16, 13)
    head.addColorStop(0.0, 'rgba(255, 254, 244, 0.96)')
    head.addColorStop(0.45, 'rgba(255, 224, 148, 0.45)')
    head.addColorStop(1.0, 'rgba(255, 224, 148, 0)')
    ctx.fillStyle = head
    ctx.fillRect(226, 0, 30, 32)
  }

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Rasterizes SVG data URIs or photo URLs onto crisp 640x640 textures for 3D orbiting cards.
 */
function createCardCanvasTexture(imageUrl: string, maxAnisotropy: number): CanvasTexture {
  const size = 640
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.fillStyle = '#15121d'
    ctx.fillRect(0, 0, size, size)
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = Math.min(4, maxAnisotropy)
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter

  const img = new Image()
  if (!imageUrl.startsWith('data:')) {
    img.crossOrigin = 'anonymous'
  }
  img.decoding = 'async'
  img.onload = () => {
    if (!ctx) return
    ctx.clearRect(0, 0, size, size)
    const srcW = img.naturalWidth || size
    const srcH = img.naturalHeight || size
    const scale = Math.max(size / srcW, size / srcH)
    const drawW = srcW * scale
    const drawH = srcH * scale
    ctx.drawImage(img, (size - drawW) * 0.5, (size - drawH) * 0.5, drawW, drawH)
    texture.needsUpdate = true
  }
  img.src = imageUrl

  return texture
}

export class ChristmasScene {
  private readonly container: HTMLElement
  private readonly onStateChange?: (state: SceneState, focusedCard: PhotoCardData | null) => void
  private readonly onMorphChange?: (morph: number) => void
  private readonly isMobile: boolean

  private readonly renderer: WebGLRenderer
  private readonly scene: Scene
  private readonly camera: PerspectiveCamera
  private readonly composer: EffectComposer
  private readonly bloomPass: UnrealBloomPass
  private readonly pmremTarget: WebGLRenderTarget
  private readonly glowTexture: CanvasTexture
  private readonly starburstTexture: CanvasTexture
  private readonly mysteryTexture: CanvasTexture

  private readonly worldGroup: Group
  private readonly backdropGroup: Group
  private readonly backdropTextures: Texture[] = []
  private readonly distantGalaxySprites: Array<{ sprite: Sprite; speed: number; baseOpacity: number }> = []
  private readonly planetSprites: Array<{
    sprite: Sprite
    baseY: number
    bobAmp: number
    bobSpeed: number
    phase: number
    baseOpacity: number
  }> = []
  private readonly nebulaSprites: Array<{ sprite: Sprite; baseOpacity: number }> = []
  private shootingStarSprite: Sprite | null = null
  private shootingStarTimer = 2.4
  private shootingStarLife = -1
  private shootingStarDuration = 1.15
  private readonly shootingStarStart = new Vector3()
  private readonly shootingStarEnd = new Vector3()

  // GPU-morphed Stardust Particles
  private readonly particleCount: number
  private readonly particlePoints: Points
  private readonly particleMaterial: ShaderMaterial

  // Refined Jewel Ornaments
  private readonly sphereMesh: InstancedMesh
  private readonly cubeMesh: InstancedMesh
  private readonly sphereOrnaments: OrnamentDatum[] = []
  private readonly cubeOrnaments: OrnamentDatum[] = []

  // Apex 5-pointed star (morphs into radiant galactic core in GALAXY mode!)
  private readonly starGroup: Group
  private readonly starMesh: Mesh
  private readonly starBurstSprite: Sprite
  private readonly galaxyCoreSprite: Sprite
  private readonly starTreePos = new Vector3(0, TREE_Y_MIN + TREE_HEIGHT + 0.44, 0)
  private readonly starGalaxyPos = new Vector3(0, 0, 0)

  // Floating photo cards
  private readonly cardRuntimes: CardRuntime[] = []
  private readonly cardHitMeshes: Mesh[] = []

  // State & continuous analog morphing (0 = TREE, 1 = GALAXY)
  private state: SceneState = 'TREE'
  private focusedCardId: string | null = null
  private morph = 0
  private targetMorph = 0
  private isPinchMorphing = false
  private zoomBoost = 0 // subtle live camera zoom during pinch/wheel in GALAXY
  private targetZoomBoost = 0
  private focusBlur = 0
  private lastReportedMorph = -1

  // Camera calibration
  private baseCameraZ = 18.5
  private currentCameraZ = 18.5

  // Orbit rotation & inertia
  private rotY = 0
  private rotX = 0
  private velY = 0
  private velX = 0
  private handTargetRotY: number | null = null
  private handTargetRotX: number | null = null
  private autoRotateFactor = 1.0

  // Lifecycle
  private disposed = false
  private rafId: number | null = null
  private lastTimestamp = 0
  private elapsed = 0
  private readonly resizeObserver: ResizeObserver

  // Reusable scratch math objects (zero GC per frame)
  private readonly raycaster = new Raycaster()
  private readonly pointerNdc = new Vector2()
  private readonly dummyObj = new Object3D()
  private readonly scratchVecA = new Vector3()
  private readonly scratchVecB = new Vector3()
  private readonly scratchVecC = new Vector3()
  private readonly scratchQuatA = new Quaternion()
  private readonly scratchQuatB = new Quaternion()
  private readonly scratchMat4 = new Matrix4()
  private readonly borderTreeColor = new Color('#c99d4c').multiplyScalar(0.62)
  private readonly borderGalaxyColor = new Color('#f5d07a').multiplyScalar(1.12)

  constructor(options: ChristmasSceneOptions) {
    this.container = options.container
    this.onStateChange = options.onStateChange
    this.onMorphChange = options.onMorphChange

    this.isMobile =
      window.innerWidth < 768 ||
      /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

    // Balanced luxury GPU particle density on BOTH mobile & desktop (6,000 tree/galaxy + 1,500 orbiting outside)
    // Runs 100% in the GPU vertex shader in 1 draw call so iPhone 14+ holds locked 60 FPS.
    this.particleCount = 7500

    this.container.replaceChildren()

    const width = Math.max(this.container.clientWidth || window.innerWidth, 1)
    const height = Math.max(this.container.clientHeight || window.innerHeight, 1)

    this.renderer = new WebGLRenderer({
      antialias: false, // EffectComposer renders to its own FBO; false saves a redundant MSAA resolve on mobile Metal
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    })
    this.renderer.setClearColor(0x040408, 1)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(width, height)
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.domElement.style.display = 'block'
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.container.appendChild(this.renderer.domElement)

    this.scene = new Scene()
    this.scene.background = new Color('#040408')
    this.scene.fog = new FogExp2('#040408', 0.015)

    this.pmremTarget = createLuxuryStudioEnvironment(this.renderer)
    this.scene.environment = this.pmremTarget.texture
    this.scene.environmentIntensity = 0.8

    this.camera = new PerspectiveCamera(48, width / height, 0.1, 200)
    this.calibrateCameraForViewport(width, height, true)

    // Post-processing with critical bloom threshold calibration (0.88)
    const supportsHalfFloat =
      this.renderer.capabilities.isWebGL2 ||
      Boolean(this.renderer.extensions.get('EXT_color_buffer_half_float'))
    const renderTarget = new WebGLRenderTarget(width, height, {
      type: supportsHalfFloat ? HalfFloatType : UnsignedByteType,
      samples: this.isMobile ? 0 : 4,
    })
    this.composer = new EffectComposer(this.renderer, renderTarget)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloomPass = new UnrealBloomPass(
      new Vector2(width, height),
      0.75, // strength
      0.5, // radius
      0.88, // threshold
    )
    this.composer.addPass(this.bloomPass)
    this.composer.addPass(new OutputPass())

    this.worldGroup = new Group()
    this.scene.add(this.worldGroup)

    this.backdropGroup = new Group()
    this.scene.add(this.backdropGroup)

    this.glowTexture = createGlowTexture(128)
    this.starburstTexture = createStarburstTexture(256)
    this.mysteryTexture = createMysteryFoilTexture(this.renderer.capabilities.getMaxAnisotropy())

    this.setupLights()

    // 0. Deep-Space Cosmic Backdrop (Ringed Saturn Planet, Crescent Moon, Distant Galaxies, Nebulae & Shooting Star)
    this.createCosmicBackdrop()

    // 1. GPU Stardust Particles (Sculpted Tree <-> Tilted Milky Way Spiral Galaxy)
    const particleSetup = this.createStardustParticles()
    this.particleMaterial = particleSetup.material
    this.particlePoints = particleSetup.points
    this.worldGroup.add(this.particlePoints)

    // 2. Refined Jewel Ornaments (300 micro spheres + 100 mini golden gift cubes)
    const ornamentSetup = this.createOrnaments()
    this.sphereMesh = ornamentSetup.sphereMesh
    this.cubeMesh = ornamentSetup.cubeMesh
    this.worldGroup.add(this.sphereMesh)
    this.worldGroup.add(this.cubeMesh)

    // 3. Apex 5-Pointed Star + Galactic Core Glow
    const starSetup = this.createTopStarAndCore()
    this.starGroup = starSetup.starGroup
    this.starMesh = starSetup.starMesh
    this.starBurstSprite = starSetup.starBurstSprite
    this.galaxyCoreSprite = starSetup.galaxyCoreSprite
    this.starGroup.position.copy(this.starTreePos)
    this.worldGroup.add(this.starGroup)
    this.worldGroup.add(this.galaxyCoreSprite)

    // 4. Floating Photo Cards
    this.createPhotoCards(options.cards)

    this.resizeObserver = new ResizeObserver(() => this.handleResize())
    this.resizeObserver.observe(this.container)
    window.addEventListener('resize', this.handleResize)

    this.lastTimestamp = performance.now()
    this.rafId = requestAnimationFrame(this.animate)
  }

  private setupLights(): void {
    this.scene.add(new AmbientLight(0xfff1d6, 0.36))

    const warmFront = new PointLight(0xffd482, 30, 28, 1.45)
    warmFront.position.set(1.8, 2.2, 6.2)
    this.scene.add(warmFront)

    const crownLight = new PointLight(0xffe7ad, 24, 24, 1.45)
    crownLight.position.set(0, 6.2, 2.0)
    this.scene.add(crownLight)

    const leftRim = new PointLight(0xf5b95b, 18, 26, 1.45)
    leftRim.position.set(-6.0, -1.2, 4.5)
    this.scene.add(leftRim)

    const backWarm = new PointLight(0xffa86b, 14, 26, 1.5)
    backWarm.position.set(5.4, 0.8, -4.6)
    this.scene.add(backWarm)

    // Soft jewel-emerald under-rim fill so pine foliage & emerald ornaments glow richly
    const emeraldFill = new PointLight(0x28c775, 11, 22, 1.5)
    emeraldFill.position.set(3.2, -2.4, 4.8)
    this.scene.add(emeraldFill)
  }

  /**
   * Builds a restrained, atmospheric deep-space cosmic backdrop pushed far away (z: -48..-74)
   * with microscopic distant stars, whisper-soft nebula washes, tiny faraway ringed planet &
   * crescent moon, and a faint distant spiral galaxy — giving vast cosmic depth with zero clutter.
   */
  private createCosmicBackdrop(): void {
    // 1. Microscopic Deep-Space Pinpoint Starfield (650 tiny faint far stars)
    const starCount = 650
    const starPositions = new Float32Array(starCount * 3)
    const starColors = new Float32Array(starCount * 3)
    const starPalette = [
      new Color('#dce8ff'),
      new Color('#ffe8ba'),
      new Color('#a8c4f5'),
      new Color('#e8d4e8'),
    ]

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3
      const spreadX = (Math.random() - 0.5) * 145
      const spreadY = (Math.random() - 0.5) * 110
      const depthZ = -44 - Math.random() * 34
      starPositions[i3] = spreadX
      starPositions[i3 + 1] = spreadY
      starPositions[i3 + 2] = depthZ

      const col = starPalette[i % starPalette.length]
      const dim = 0.2 + Math.random() * 0.42
      starColors[i3] = col.r * dim
      starColors[i3 + 1] = col.g * dim
      starColors[i3 + 2] = col.b * dim
    }

    const starGeom = new BufferGeometry()
    starGeom.setAttribute('position', new BufferAttribute(starPositions, 3))
    starGeom.setAttribute('color', new BufferAttribute(starColors, 3))
    const starMat = new PointsMaterial({
      size: 0.24,
      map: this.glowTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
      toneMapped: false,
    })
    const deepStars = new Points(starGeom, starMat)
    deepStars.frustumCulled = false
    this.backdropGroup.add(deepStars)

    // 2. Whisper-Soft Deep-Space Nebula Washes (far away at z=-68..-72, ultra-low contrast)
    const nebulaConfigs = [
      {
        inner: 'rgba(54, 82, 178, 0.14)',
        outer: 'rgba(24, 36, 98, 0.04)',
        pos: [-16, 22, -68] as const,
        scale: [58, 42] as const,
        opacity: 0.42,
      },
      {
        inner: 'rgba(148, 82, 138, 0.12)',
        outer: 'rgba(62, 32, 86, 0.03)',
        pos: [18, 12, -70] as const,
        scale: [54, 40] as const,
        opacity: 0.36,
      },
      {
        inner: 'rgba(32, 126, 94, 0.11)',
        outer: 'rgba(16, 58, 56, 0.03)',
        pos: [-12, -26, -68] as const,
        scale: [52, 36] as const,
        opacity: 0.36,
      },
    ]

    for (const cfg of nebulaConfigs) {
      const tex = createNebulaCloudTexture(cfg.inner, cfg.outer)
      this.backdropTextures.push(tex)
      const mat = new SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: cfg.opacity,
        depthWrite: false,
        blending: AdditiveBlending,
        fog: false,
        toneMapped: false,
      })
      const sprite = new Sprite(mat)
      sprite.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2])
      sprite.scale.set(cfg.scale[0], cfg.scale[1], 1)
      this.backdropGroup.add(sprite)
      this.nebulaSprites.push({ sprite, baseOpacity: cfg.opacity })
    }

    // 3. Faint Distant Spiral Galaxies tucked far into empty dark space (ZERO overlap behind tree!)
    const galaxyConfigs = [
      {
        core: 'rgba(242, 206, 162, 0.56)',
        arm: 'rgba(156, 114, 212, 0.28)',
        outer: 'rgba(72, 50, 132, 0.08)',
        pos: [-12.5, -24.5, -58] as const,
        scale: [10.5, 5.4] as const,
        rot: -0.38,
        speed: 0.028,
        opacity: 0.42,
      },
      // Subtle panoramic outer galaxies visible on wide desktop screens only
      {
        core: 'rgba(245, 220, 168, 0.48)',
        arm: 'rgba(72, 184, 142, 0.24)',
        outer: 'rgba(28, 88, 78, 0.06)',
        pos: [34, -14, -62] as const,
        scale: [14, 7.2] as const,
        rot: 0.3,
        speed: -0.022,
        opacity: 0.38,
      },
      {
        core: 'rgba(240, 212, 162, 0.46)',
        arm: 'rgba(116, 142, 224, 0.22)',
        outer: 'rgba(42, 58, 126, 0.06)',
        pos: [-36, 10, -64] as const,
        scale: [15, 7.6] as const,
        rot: 0.24,
        speed: 0.02,
        opacity: 0.36,
      },
    ]

    for (const cfg of galaxyConfigs) {
      const tex = createDistantGalaxyTexture(cfg.core, cfg.arm, cfg.outer)
      this.backdropTextures.push(tex)
      const mat = new SpriteMaterial({
        map: tex,
        color: 0xc2c2c2,
        transparent: true,
        opacity: cfg.opacity,
        depthWrite: false,
        blending: AdditiveBlending,
        fog: false,
        toneMapped: false,
        rotation: cfg.rot,
      })
      const sprite = new Sprite(mat)
      sprite.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2])
      sprite.scale.set(cfg.scale[0], cfg.scale[1], 1)
      this.backdropGroup.add(sprite)
      this.distantGalaxySprites.push({ sprite, speed: cfg.speed, baseOpacity: cfg.opacity })
    }

    // 4. Tiny Faraway Ringed Champagne Planet (pushed far back at z=-54, clean upper-right space)
    const ringedTex = createRingedPlanetTexture(512)
    this.backdropTextures.push(ringedTex)
    const ringedMat = new SpriteMaterial({
      map: ringedTex,
      color: 0xc8c8c8,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    })
    const ringedPlanet = new Sprite(ringedMat)
    ringedPlanet.position.set(12.2, 20.5, -54)
    ringedPlanet.scale.set(5.4, 5.4, 1)
    this.backdropGroup.add(ringedPlanet)
    this.planetSprites.push({
      sprite: ringedPlanet,
      baseY: 20.5,
      bobAmp: 0.14,
      bobSpeed: 0.34,
      phase: 0.2,
      baseOpacity: 0.62,
    })

    // 5. Tiny Faraway Crescent Sapphire Moon (pushed far back at z=-58, clean upper-left space)
    const sapphireTex = createCrescentPlanetTexture('#d8e6ff', '#4b6eb5', 'rgba(118, 158, 236, 0.16)')
    this.backdropTextures.push(sapphireTex)
    const sapphireMat = new SpriteMaterial({
      map: sapphireTex,
      color: 0xc2c2c2,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    })
    const sapphirePlanet = new Sprite(sapphireMat)
    sapphirePlanet.position.set(-13.2, 16.8, -58)
    sapphirePlanet.scale.set(3.4, 3.4, 1)
    this.backdropGroup.add(sapphirePlanet)
    this.planetSprites.push({
      sprite: sapphirePlanet,
      baseY: 16.8,
      bobAmp: 0.11,
      bobSpeed: 0.28,
      phase: 1.9,
      baseOpacity: 0.54,
    })

    // 6. Occasional Graceful Distant Shooting Star
    const shootTex = createShootingStarTexture()
    this.backdropTextures.push(shootTex)
    const shootMat = new SpriteMaterial({
      map: shootTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
      toneMapped: false,
    })
    const shootSprite = new Sprite(shootMat)
    shootSprite.scale.set(6.8, 0.72, 1)
    this.backdropGroup.add(shootSprite)
    this.shootingStarSprite = shootSprite
  }

  private createStardustParticles(): {
    material: ShaderMaterial
    points: Points
  } {
    const count = this.particleCount
    const treePositions = new Float32Array(count * 3)
    const galaxyPositions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const galaxyColors = new Float32Array(count * 3)
    const meta = new Float32Array(count * 4) // [size, phase, delay, isBokeh]

    const warmGold = new Color('#ffd97d')
    const brightChampagne = new Color('#ffefc6')
    const softWhite = new Color('#fffaf0')
    const deepGold = new Color('#e0a03a')
    // Rich luxury Christmas evergreen palette (deep forest -> vibrant pine -> frosted emerald tip)
    const deepPine = new Color('#147846')
    const lushEmerald = new Color('#22ab64')
    const brightJade = new Color('#47d98b')
    const pineGold = new Color('#85cf74')
    const tempColor = new Color()
    const tempGalaxyColor = new Color()

    const treeSpirals = 5
    const galaxyArms = 3

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      const i4 = i * 4

      // --- 1. TREE TARGET: 80% (6,000) Sculpted Golden Pine + 20% (1,500) Orbiting Fireflies & Ambient Stars ---
      const bucket = i / count
      let tx: number
      let ty: number
      let tz: number
      let sizeMult = 1.0
      // aMeta.w encodes particle role: 0 = core tree/disc, 1 = orbiting firefly, 2 = ambient bokeh star
      let particleRole = 0.0

      if (bucket < 0.42) {
        // Dazzling ascending champagne-gold fairy-light garland spirals
        const t = 1 - Math.sqrt(Math.random())
        const arm = i % treeSpirals
        const turns = 6.8
        const angle =
          t * Math.PI * 2 * turns +
          (arm * Math.PI * 2) / treeSpirals +
          (Math.random() - 0.5) * 0.28
        const rSurf = treeRadiusAt(t)
        const r = Math.max(0.03, rSurf * (0.9 + Math.random() * 0.14))
        tx = Math.cos(angle) * r
        tz = Math.sin(angle) * r
        ty = TREE_Y_MIN + t * TREE_HEIGHT + (Math.random() - 0.5) * 0.16
        sizeMult = 1.05 + Math.random() * 0.45
      } else if (bucket < 0.8) {
        // Dense luminous evergreen pine tiers with delicate sparkling outer fringes
        const t = 1 - Math.pow(Math.random(), 0.52)
        const angle = Math.random() * Math.PI * 2
        const rSurf = treeRadiusAt(t)
        const r = rSurf * (0.28 + 0.78 * Math.pow(Math.random(), 0.42))
        tx = Math.cos(angle) * r
        tz = Math.sin(angle) * r
        ty = TREE_Y_MIN + t * TREE_HEIGHT + (Math.random() - 0.5) * 0.2
        sizeMult = 0.64 + Math.random() * 0.65
      } else if (bucket < 0.92) {
        // 900 Glowing Golden Fireflies orbiting closely around the entire tree silhouette
        const t = Math.random()
        const angle = Math.random() * Math.PI * 2
        const rSurf = treeRadiusAt(t)
        const r = rSurf + 0.45 + Math.pow(Math.random(), 0.85) * 3.45
        tx = Math.cos(angle) * r
        tz = Math.sin(angle) * r
        ty = TREE_Y_MIN - 0.7 + t * (TREE_HEIGHT + 1.8) + (Math.random() - 0.5) * 0.6
        sizeMult = 0.85 + Math.pow(Math.random(), 1.5) * 1.15
        particleRole = 1.0
      } else {
        // 600 Deep ambient starlight & floating golden bokeh dust filling the vertical 9:16 frame
        const angle = Math.random() * Math.PI * 2
        const r = 1.8 + Math.pow(Math.random(), 0.7) * 7.8
        tx = Math.cos(angle) * r
        tz = Math.sin(angle) * r
        ty = (Math.random() - 0.48) * 18.5
        sizeMult = 0.75 + Math.pow(Math.random(), 1.4) * 1.35
        particleRole = 2.0
      }

      treePositions[i3] = tx
      treePositions[i3 + 1] = ty
      treePositions[i3 + 2] = tz

      // --- 2. GALAXY TARGET: 80% (6,000) Tilted Golden Milky Way Disc + 20% (1,500) Orbiting Fireflies ---
      let gx: number
      let gy: number
      let gz: number

      if (bucket < 0.17) {
        // Radiant luminous galactic core bulge
        const rNorm = Math.pow(Math.random(), 1.55)
        const radius = rNorm * 1.65
        const theta = Math.random() * Math.PI * 2
        const rawX = Math.cos(theta) * radius
        const rawZ = Math.sin(theta) * radius
        const rawY = (Math.random() - 0.5) * (0.55 * (1 - rNorm * 0.6))
        ;[gx, gy, gz] = tiltIntoGalaxyPlane(rawX, rawY, rawZ)
      } else if (bucket < 0.8) {
        // Crisp sweeping golden logarithmic spiral arms sized to frame luxuriously on 9:16 mobile!
        const arm = i % galaxyArms
        const rNorm = Math.pow(Math.random(), 0.78)
        const radius = 0.85 + rNorm * 5.65
        const spiralAngle = radius * 1.18
        const armOffset = (arm * Math.PI * 2) / galaxyArms
        const scatter = (Math.random() - 0.5) * (0.18 + rNorm * 0.34)
        const theta = armOffset + spiralAngle + scatter

        const rawX = Math.cos(theta) * radius
        const rawZ = Math.sin(theta) * radius
        const discThickness = 0.22 + (1.0 - rNorm) * 0.28
        const rawY = (Math.random() - 0.5) * discThickness
        ;[gx, gy, gz] = tiltIntoGalaxyPlane(rawX, rawY, rawZ)
      } else if (bucket < 0.92) {
        // 900 Orbiting golden cosmic fireflies swirling smoothly around the spiral disc
        const theta = Math.random() * Math.PI * 2
        const radius = 2.6 + Math.pow(Math.random(), 0.75) * 6.4
        gx = Math.cos(theta) * radius
        gz = Math.sin(theta) * radius
        gy = (Math.random() - 0.5) * 7.8
      } else {
        // 600 Deep 3D spherical golden bokeh nebula filling top, bottom, foreground & background
        const u = Math.random()
        const v = Math.random()
        const theta = u * Math.PI * 2
        const phi = Math.acos(2 * v - 1)
        const radius = 3.8 + Math.pow(Math.random(), 0.75) * 8.6
        gx = radius * Math.sin(phi) * Math.cos(theta)
        gy = radius * Math.cos(phi) * 1.05
        gz = radius * Math.sin(phi) * Math.sin(theta)
      }

      galaxyPositions[i3] = gx
      galaxyPositions[i3 + 1] = gy
      galaxyPositions[i3 + 2] = gz

      // --- 3. COLOR PALETTE: Lush Emerald Pine Foliage + Champagne Fairy Lights on TREE,
      // morphing smoothly into Golden Milky Way + subtle emerald aurora wisps in GALAXY ---
      const cRand = Math.random()

      // Galaxy color stays predominantly champagne-gold with a gentle touch of emerald nebula
      if (cRand < 0.44) {
        tempGalaxyColor.copy(warmGold)
      } else if (cRand < 0.74) {
        tempGalaxyColor.copy(brightChampagne)
      } else if (cRand < 0.86) {
        tempGalaxyColor.copy(softWhite)
      } else if (cRand < 0.94) {
        tempGalaxyColor.copy(deepGold)
      } else {
        tempGalaxyColor.copy(lushEmerald)
      }

      // Tree color: pine-tier boughs (0.42..0.80) glow in rich layered emerald/pine green,
      // while spiral garlands (0..0.42) shimmer as warm gold fairy lights wrapped around green pine!
      if (bucket >= 0.42 && bucket < 0.8) {
        if (cRand < 0.34) {
          tempColor.copy(deepPine)
        } else if (cRand < 0.72) {
          tempColor.copy(lushEmerald)
        } else if (cRand < 0.9) {
          tempColor.copy(brightJade)
        } else {
          tempColor.copy(pineGold)
        }
      } else if (bucket < 0.42) {
        // Ascending fairy-light garlands: ~76% champagne gold/cream + ~24% bright emerald accents
        if (cRand < 0.4) {
          tempColor.copy(warmGold)
        } else if (cRand < 0.65) {
          tempColor.copy(brightChampagne)
        } else if (cRand < 0.76) {
          tempColor.copy(softWhite)
        } else if (cRand < 0.9) {
          tempColor.copy(lushEmerald)
        } else {
          tempColor.copy(brightJade)
        }
      } else {
        // Surrounding 1,500 fireflies & ambient stars: mostly warm champagne gold + delicate emerald glints
        if (cRand < 0.48) {
          tempColor.copy(warmGold)
        } else if (cRand < 0.78) {
          tempColor.copy(brightChampagne)
        } else if (cRand < 0.88) {
          tempColor.copy(softWhite)
        } else {
          tempColor.copy(brightJade)
        }
      }

      colors[i3] = tempColor.r
      colors[i3 + 1] = tempColor.g
      colors[i3 + 2] = tempColor.b

      galaxyColors[i3] = tempGalaxyColor.r
      galaxyColors[i3 + 1] = tempGalaxyColor.g
      galaxyColors[i3 + 2] = tempGalaxyColor.b

      // Staggered organic delay based on height & randomness for liquid-gold vortex unraveling
      const normalizedH = MathUtils.clamp((ty - TREE_Y_MIN) / TREE_HEIGHT, 0, 1)
      const delay = MathUtils.clamp(normalizedH * 0.55 + Math.random() * 0.45, 0, 1)

      meta[i4] = (0.48 + Math.pow(Math.random(), 2.0) * 1.45) * sizeMult
      meta[i4 + 1] = Math.random() * Math.PI * 2
      meta[i4 + 2] = delay
      meta[i4 + 3] = particleRole
    }

    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(treePositions, 3))
    geometry.setAttribute('aGalaxyPos', new BufferAttribute(galaxyPositions, 3))
    geometry.setAttribute('aColor', new BufferAttribute(colors, 3))
    geometry.setAttribute('aGalaxyColor', new BufferAttribute(galaxyColors, 3))
    geometry.setAttribute('aMeta', new BufferAttribute(meta, 4))

    const material = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uFocusBlur: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uBaseSize: { value: 23.5 },
        uTexture: { value: this.glowTexture },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aGalaxyPos;
        attribute vec3 aColor;
        attribute vec3 aGalaxyColor;
        attribute vec4 aMeta; // x=size, y=phase, z=delay, w=role (0=core, 1=firefly, 2=bokeh)

        uniform float uTime;
        uniform float uMorph;
        uniform float uFocusBlur;
        uniform float uPixelRatio;
        uniform float uBaseSize;

        varying vec3 vColor;
        varying float vTwinkle;
        varying float vBokeh;
        varying float vFocusBlur;

        void main() {
          float size = aMeta.x;
          float phase = aMeta.y;
          float delay = aMeta.z;
          float role = aMeta.w;
          float isFirefly = step(0.5, role) * (1.0 - step(1.5, role));
          float isAmbient = step(1.5, role);

          // Staggered per-particle smooth morph progress
          float p = smoothstep(delay * 0.22, 1.0 - (1.0 - delay) * 0.14, uMorph);

          // Mix base coordinates
          vec3 pos = mix(position, aGalaxyPos, p);

          // Live continuous 3D orbital dance for surrounding golden fireflies & ambient stardust!
          if (role > 0.5) {
            float dir = mod(phase, 2.0) > 1.0 ? 1.0 : -1.0;
            float orbitSpeed = isFirefly * (0.22 + mod(phase, 0.28)) + isAmbient * (0.07 + mod(phase, 0.1));
            float orbitAngle = uTime * orbitSpeed * dir;
            float oc = cos(orbitAngle);
            float os = sin(orbitAngle);
            pos.xz = mat2(oc, -os, os, oc) * pos.xz;
            // Gentle firefly flutter & rising breath
            pos.y += sin(uTime * (0.9 + mod(phase, 0.7)) + phase * 2.3) * (isFirefly * 0.42 + isAmbient * 0.25);
            pos.xz *= 1.0 + cos(uTime * 0.75 + phase * 1.9) * (isFirefly * 0.08 + isAmbient * 0.04);
          }

          // Cinematic helical vortex swirl & radial breath during TREE <-> GALAXY transition
          float arc = sin(p * 3.14159265);
          float swirlAngle = arc * (2.4 + (1.0 - delay) * 1.65);
          float c = cos(swirlAngle);
          float s = sin(swirlAngle);
          pos.xz = mat2(c, -s, s, c) * pos.xz;
          pos.xz *= (1.0 + arc * 0.18);
          pos.y += arc * (0.45 - delay) * 1.1;

          // Rich firefly pulsing twinkle
          float rawSin = sin(uTime * (1.8 + mod(phase, 1.8)) + phase * 3.7);
          float twinkle = role > 0.5 ? (0.42 + 0.58 * (0.5 + 0.5 * rawSin)) : (0.56 + 0.44 * rawSin);
          pos.y += sin(uTime * 0.65 + phase) * 0.05 * (0.4 + 0.6 * p);

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          float dist = max(-mvPosition.z, 1.4);

          // Soft bokeh bloom expansion for ambient bokeh stars & during FOCUS defocus
          float bokehBoost = 1.0 + isAmbient * (0.28 + p * 0.52) + uFocusBlur * (1.45 + isAmbient * 0.9);
          float ptSize = uBaseSize * size * bokehBoost * (0.86 + 0.28 * twinkle) * uPixelRatio / dist;
          gl_PointSize = clamp(ptSize, 1.3, 46.0);

          vColor = mix(aColor, aGalaxyColor, smoothstep(0.12, 0.88, p));
          vTwinkle = twinkle;
          vBokeh = isAmbient * (0.35 + 0.65 * p);
          vFocusBlur = uFocusBlur;

          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTexture;

        varying vec3 vColor;
        varying float vTwinkle;
        varying float vBokeh;
        varying float vFocusBlur;

        void main() {
          vec2 uv = gl_PointCoord;
          vec4 tex = texture2D(uTexture, uv);
          if (tex.a < 0.012) discard;

          // Creamy f/1.4 bokeh softening when focused or foreground bokeh particle
          float distFromCenter = length(uv - 0.5) * 2.0;
          float softDisc = smoothstep(1.0, 0.28, distFromCenter);
          float alphaMask = mix(tex.a, softDisc * 0.48, clamp(vFocusBlur * 0.85 + vBokeh * 0.35, 0.0, 0.92));

          // Calibrated HDR boost above UnrealBloomPass threshold (0.88) on bright sparkles,
          // softly toned down during FOCUS so background becomes creamy golden bokeh
          float hdrBoost = mix(1.08 + 0.82 * vTwinkle, 0.82 + 0.34 * vTwinkle, vFocusBlur);
          float finalAlpha = alphaMask * (0.58 + 0.42 * vTwinkle) * mix(1.0, 0.55, vFocusBlur);

          gl_FragColor = vec4(vColor * hdrBoost, finalAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })

    const points = new Points(geometry, material)
    points.frustumCulled = false
    return { material, points }
  }

  private createOrnaments(): {
    sphereMesh: InstancedMesh
    cubeMesh: InstancedMesh
  } {
    const sphereCount = 300
    const cubeCount = 100
    const totalCount = sphereCount + cubeCount

    const sphereGeom = new SphereGeometry(1, 16, 14)
    const cubeGeom = new RoundedBoxGeometry(1.5, 1.5, 1.5, 3, 0.26)

    const ornamentMat = new MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.85,
      roughness: 0.2,
      envMapIntensity: 1.2,
    })

    const sphereMesh = new InstancedMesh(sphereGeom, ornamentMat, sphereCount)
    const cubeMesh = new InstancedMesh(cubeGeom, ornamentMat, cubeCount)
    sphereMesh.frustumCulled = false
    cubeMesh.frustumCulled = false

    const palette = [
      new Color('#f5d07a'), // champagne gold
      new Color('#c82333'), // ruby red
      new Color('#1fa35d'), // vibrant jewel emerald green
      new Color('#136e3f'), // deep pine emerald green
    ]

    const goldenAngle = Math.PI * (3 - Math.sqrt(5))
    let sIdx = 0
    let cIdx = 0

    for (let i = 0; i < totalCount; i++) {
      const isSphere = sIdx < sphereCount && (cIdx >= cubeCount || i % 4 !== 3)

      // Delicate jewel placement nestled gracefully inside the scalloped tree tiers
      const u = (i + 0.5) / totalCount
      const t = 0.05 + (1 - Math.pow(u, 0.62)) * 0.88
      const angle = i * goldenAngle + (Math.random() - 0.5) * 0.24
      const rCone = treeRadiusAt(t)
      const rTree = rCone * (0.82 + Math.random() * 0.22)

      const treePos = new Vector3(
        Math.cos(angle) * rTree,
        TREE_Y_MIN + t * TREE_HEIGHT + (Math.random() - 0.5) * 0.15,
        Math.sin(angle) * rTree,
      )

      // Ornaments orbit inside & around the tilted Milky Way spiral disc
      const gRadius = 1.6 + Math.pow(Math.random(), 0.78) * 5.8
      const gTheta = (i % 3) * ((Math.PI * 2) / 3) + gRadius * 1.15 + (Math.random() - 0.5) * 0.75
      const rawGX = Math.cos(gTheta) * gRadius
      const rawGZ = Math.sin(gTheta) * gRadius
      const rawGY = (Math.random() - 0.5) * (isSphere ? 1.2 : 2.6)
      const [gx, gy, gz] = tiltIntoGalaxyPlane(rawGX, rawGY, rawGZ)
      const galaxyPos = new Vector3(gx, gy, gz)

      // Petite, refined jewelry scale so the lush stardust tree shines through!
      const baseScale =
        (1.12 - t * 0.36) *
        (isSphere ? 0.055 + Math.random() * 0.048 : 0.062 + Math.random() * 0.05)

      const datum: OrnamentDatum = {
        treePos,
        galaxyPos,
        baseScale,
        galaxyScaleMult: isSphere ? 0.85 : 1.35, // mini golden gift boxes look gorgeous orbiting the galaxy!
        rot: new Euler(
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
        ),
        rotSpeed: new Vector3(
          (Math.random() - 0.5) * 0.9,
          (Math.random() - 0.5) * 1.1,
          (Math.random() - 0.5) * 0.8,
        ),
        phase: Math.random() * Math.PI * 2,
        delay: MathUtils.clamp(t * 0.5 + Math.random() * 0.5, 0, 1),
      }

      // Weighted luxury ratio with rich emerald presence: ~38% champagne gold, ~24% ruby, ~38% layered emerald
      // Mini gift boxes keep golden-emerald festive sparkle!
      const colorPick = Math.random()
      const color = !isSphere
        ? colorPick < 0.64
          ? palette[0]
          : colorPick < 0.78
            ? palette[1]
            : colorPick < 0.9
              ? palette[2]
              : palette[3]
        : colorPick < 0.36
          ? palette[0]
          : colorPick < 0.6
            ? palette[1]
            : colorPick < 0.82
              ? palette[2]
              : palette[3]

      this.dummyObj.position.copy(datum.treePos)
      this.dummyObj.rotation.copy(datum.rot)
      this.dummyObj.scale.setScalar(datum.baseScale)
      this.dummyObj.updateMatrix()

      if (isSphere) {
        sphereMesh.setMatrixAt(sIdx, this.dummyObj.matrix)
        sphereMesh.setColorAt(sIdx, color)
        this.sphereOrnaments.push(datum)
        sIdx++
      } else {
        cubeMesh.setMatrixAt(cIdx, this.dummyObj.matrix)
        cubeMesh.setColorAt(cIdx, color)
        this.cubeOrnaments.push(datum)
        cIdx++
      }
    }

    sphereMesh.instanceMatrix.needsUpdate = true
    cubeMesh.instanceMatrix.needsUpdate = true
    if (sphereMesh.instanceColor) sphereMesh.instanceColor.needsUpdate = true
    if (cubeMesh.instanceColor) cubeMesh.instanceColor.needsUpdate = true

    return { sphereMesh, cubeMesh }
  }

  private createTopStarAndCore(): {
    starGroup: Group
    starMesh: Mesh
    starBurstSprite: Sprite
    galaxyCoreSprite: Sprite
  } {
    const starGroup = new Group()

    const starGeom = createFacetedStarGeometry(0.72, 0.29, 0.24)
    const starMat = new MeshStandardMaterial({
      color: new Color('#ffeaab'),
      emissive: new Color('#f7c64d'),
      emissiveIntensity: 1.2,
      metalness: 0.76,
      roughness: 0.14,
    })
    const starMesh = new Mesh(starGeom, starMat)
    starGroup.add(starMesh)

    // Crisp 4-point diamond starburst flare behind the 5-pointed star
    const burstMat = new SpriteMaterial({
      map: this.starburstTexture,
      color: new Color('#ffe296').multiplyScalar(1.1),
      transparent: true,
      opacity: 0.78,
      blending: AdditiveBlending,
      depthWrite: false,
    })
    const starBurstSprite = new Sprite(burstMat)
    starBurstSprite.scale.set(2.9, 2.9, 1)
    starGroup.add(starBurstSprite)

    // Radiant golden galactic core glow (fades in smoothly when morph -> 1!)
    const coreMat = new SpriteMaterial({
      map: this.glowTexture,
      color: new Color('#ffde8a').multiplyScalar(1.25),
      transparent: true,
      opacity: 0.0,
      blending: AdditiveBlending,
      depthWrite: false,
    })
    const galaxyCoreSprite = new Sprite(coreMat)
    galaxyCoreSprite.position.set(0, 0, 0)
    galaxyCoreSprite.scale.set(5.6, 3.8, 1)

    return { starGroup, starMesh, starBurstSprite, galaxyCoreSprite }
  }

  private createPhotoCards(cards: PhotoCardData[]): void {
    const count = cards.length
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy()

    const photoGeom = new PlaneGeometry(1.0, 1.0)
    const backGeom = new PlaneGeometry(1.05, 1.05)

    const borderThickness = 0.032
    const borderOuter = 1.0 + borderThickness * 2
    const borderDepth = 0.018
    const topBarGeom = new BoxGeometry(borderOuter, borderThickness, borderDepth)
    const sideBarGeom = new BoxGeometry(borderThickness, 1.0, borderDepth)

    const backMaterial = new MeshStandardMaterial({
      color: 0x110e18,
      metalness: 0.55,
      roughness: 0.48,
    })

    // Balanced 8-card 3D orbit ring around the tilted Milky Way spiral plane:
    // Evenly spaced at 45° intervals with alternating inner/outer radii so ALL 8 cards stay
    // clearly separated, inside the 390px mobile viewport, and effortless to tap at any angle!
    const mobileScaleXZ = this.isMobile ? 0.8 : 1.0
    const curatedGalaxyCoords: Array<[number, number, number, number]> = Array.from(
      { length: count },
      (_, idx) => {
        const angle = (idx / Math.max(count, 1)) * Math.PI * 2 + 0.32
        const radius = (idx % 2 === 0 ? 3.55 : 2.55) * mobileScaleXZ
        const yOffset = idx % 2 === 0 ? 0.72 : -0.68
        const tiltZ = idx % 2 === 0 ? -0.05 : 0.05
        return [Math.cos(angle) * radius, yOffset, Math.sin(angle) * radius, tiltZ]
      },
    )

    for (let i = 0; i < count; i++) {
      const cardData = cards[i]
      const group = new Group()
      const photoTexture = createCardCanvasTexture(cardData.imageUrl, maxAnisotropy)

      // Unscratched cards start wearing the luxury gold-foil mystery cover in 3D space!
      // Once scratched in FOCUS, markCardRevealed() swaps map -> photoTexture cleanly.
      const photoMaterial = new MeshBasicMaterial({
        map: this.mysteryTexture,
        color: 0xc8c8c8,
        toneMapped: false,
        transparent: true,
        opacity: 1,
      })

      const photoMesh = new Mesh(photoGeom, photoMaterial)
      photoMesh.position.z = 0.011
      photoMesh.userData.cardId = cardData.id
      group.add(photoMesh)

      const backMesh = new Mesh(backGeom, backMaterial)
      backMesh.position.z = -0.01
      backMesh.rotation.y = Math.PI
      backMesh.userData.cardId = cardData.id
      group.add(backMesh)

      const borderMaterial = new MeshBasicMaterial({
        color: this.borderTreeColor.clone(),
        toneMapped: false,
        transparent: true,
        opacity: 1,
      })

      const halfEdge = 0.5 + borderThickness * 0.5
      const topBar = new Mesh(topBarGeom, borderMaterial)
      topBar.position.set(0, halfEdge, 0)
      const bottomBar = new Mesh(topBarGeom, borderMaterial)
      bottomBar.position.set(0, -halfEdge, 0)
      const leftBar = new Mesh(sideBarGeom, borderMaterial)
      leftBar.position.set(-halfEdge, 0, 0)
      const rightBar = new Mesh(sideBarGeom, borderMaterial)
      rightBar.position.set(halfEdge, 0, 0)
      group.add(topBar, bottomBar, leftBar, rightBar)

      // TREE: tucked delicately & discreetly along the outer spiral so tree stays pure & sculptural
      const t = 0.16 + (i / Math.max(count - 1, 1)) * 0.62
      const treeAngle = i * 2.3 + 0.4
      const rTree = treeRadiusAt(t) * 0.94
      const treePos = new Vector3(
        Math.cos(treeAngle) * rTree,
        TREE_Y_MIN + t * TREE_HEIGHT,
        Math.sin(treeAngle) * rTree,
      )
      this.dummyObj.position.copy(treePos)
      this.dummyObj.lookAt(treePos.x * 2.1, treePos.y + 0.5, treePos.z * 2.1)
      const treeQuat = this.dummyObj.quaternion.clone()
      const treeScale = 0.28

      // GALAXY: curated 3D orbit around the tilted Milky Way spiral disc
      const preset = curatedGalaxyCoords[i % curatedGalaxyCoords.length]
      const galaxyPos = new Vector3(preset[0], preset[1], preset[2])
      const galaxyScale = this.isMobile ? 1.18 : 1.32

      group.position.copy(treePos)
      group.quaternion.copy(treeQuat)
      group.scale.setScalar(treeScale)

      this.worldGroup.add(group)
      this.cardHitMeshes.push(photoMesh, backMesh)

      this.cardRuntimes.push({
        data: cardData,
        group,
        photoMaterial,
        borderMaterial,
        photoTexture,
        revealed: false,
        treePos,
        treeQuat,
        treeScale,
        galaxyPos,
        galaxyScale,
        floatPhase: i * 1.12,
        floatSpeed: 0.78 + (i % 4) * 0.15,
        tiltZ: preset[3],
      })
    }
  }

  private calibrateCameraForViewport(width: number, height: number, immediate = false): void {
    const aspect = width / Math.max(height, 1)
    const fov =
      aspect < 0.85
        ? MathUtils.lerp(55, 48, MathUtils.clamp((aspect - 0.44) / 0.41, 0, 1))
        : 46

    this.camera.fov = fov
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()

    const vFovRad = MathUtils.degToRad(fov)
    const tanHalfV = Math.tan(vFovRad * 0.5)

    // Generous portrait 9:16 mobile fit: entire sculpted tree + 5-pointed star + 2-line MERRY CHRISTMAS header
    const zForHeight = 7.7 / tanHalfV
    const zForWidth = 4.9 / (tanHalfV * Math.max(aspect, 0.36))
    this.baseCameraZ = Math.max(zForHeight, zForWidth) + 1.8

    if (immediate) {
      this.currentCameraZ = this.baseCameraZ
      this.camera.position.set(0, 0.25, this.currentCameraZ)
      this.camera.lookAt(0, 0.25, 0)
    }
  }

  private readonly handleResize = (): void => {
    if (this.disposed) return
    const width = Math.max(this.container.clientWidth || window.innerWidth, 1)
    const height = Math.max(this.container.clientHeight || window.innerHeight, 1)

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(width, height)
    this.composer.setSize(width, height)
    this.bloomPass.setSize(width, height)
    this.particleMaterial.uniforms.uPixelRatio.value = this.renderer.getPixelRatio()

    this.calibrateCameraForViewport(width, height, false)
  }

  public getState(): SceneState {
    return this.state
  }

  public getMorphProgress(): number {
    return this.morph
  }

  /**
   * Unified continuous pinch-zoom level:
   * - [0..1]: TREE (0) -> GALAXY (1)
   * - (1..1.65]: zooming closer inside GALAXY
   */
  public getPinchLevel(): number {
    if (this.state === 'GALAXY' && this.morph > 0.92) {
      const zoomNorm = MathUtils.clamp(this.targetZoomBoost / MAX_GALAXY_ZOOM_BOOST, 0, 1)
      return 1.0 + zoomNorm * PINCH_ZOOM_EXTRA_RANGE
    }
    return this.morph
  }

  public getFocusedCard(): PhotoCardData | null {
    if (!this.focusedCardId) return null
    return this.cardRuntimes.find((c) => c.data.id === this.focusedCardId)?.data ?? null
  }

  public setState(nextState: SceneState, cardId?: string): void {
    if (this.disposed) return

    let nextFocusedId: string | null = null
    if (nextState === 'FOCUS') {
      const target =
        (cardId ? this.cardRuntimes.find((c) => c.data.id === cardId) : null) ??
        this.findCenterMostCardRuntime()
      if (!target) {
        nextState = 'GALAXY'
      } else {
        nextFocusedId = target.data.id
      }
    }

    const changed = this.state !== nextState || this.focusedCardId !== nextFocusedId
    this.state = nextState
    this.focusedCardId = nextFocusedId
    this.isPinchMorphing = false
    this.targetMorph = nextState === 'TREE' ? 0 : 1
    this.targetZoomBoost = 0

    if (nextState === 'TREE') {
      this.handTargetRotY = null
      this.handTargetRotX = null
    }

    if (changed) {
      this.onStateChange?.(this.state, this.getFocusedCard())
    }
  }

  // --- Continuous Tactile Multi-Touch Pinch / Spread Morph Controls ---

  public beginPinchMorph(): void {
    if (this.disposed) return
    this.isPinchMorphing = true
  }

  /**
   * Drives live analog pinch-to-zoom directly from 2-finger spread/pinch:
   * - < 0: subtle rubber-band zoom-out on TREE
   * - [0..1]: continuous vortex morph between TREE (0) and GALAXY (1)
   * - (1..1.65]: smooth closer zoom inside GALAXY (preserved on finger release!)
   */
  public setPinchMorphProgress(rawProgress: number): void {
    if (this.disposed) return
    this.isPinchMorphing = true
    this.targetMorph = MathUtils.clamp(rawProgress, 0, 1)

    if (rawProgress > 1.0) {
      const extraNorm = MathUtils.clamp((rawProgress - 1.0) / PINCH_ZOOM_EXTRA_RANGE, 0, 1)
      this.targetZoomBoost = extraNorm * MAX_GALAXY_ZOOM_BOOST
    } else if (rawProgress < 0) {
      this.targetZoomBoost = MathUtils.clamp(rawProgress * 3.0, -2.0, 0)
    } else {
      this.targetZoomBoost = 0
    }
  }

  public endPinchMorph(finalRawProgress: number, startedInGalaxy: boolean): void {
    if (this.disposed) return
    this.isPinchMorphing = false

    if (this.state === 'FOCUS') {
      if (finalRawProgress < 0.85) {
        this.releaseFocus()
      }
      return
    }

    // Symmetric, natural pinch-to-zoom hysteresis:
    // - From TREE: pinching OUT past 0.22 cleanly expands into GALAXY
    // - From GALAXY: pinching IN past 0.72 cleanly shrinks back into TREE
    const shouldOpenGalaxy = startedInGalaxy
      ? finalRawProgress > 0.72
      : finalRawProgress >= 0.22

    if (shouldOpenGalaxy) {
      const preservedZoom =
        finalRawProgress > 1.0
          ? MathUtils.clamp((finalRawProgress - 1.0) / PINCH_ZOOM_EXTRA_RANGE, 0, 1) *
            MAX_GALAXY_ZOOM_BOOST
          : 0
      this.setState('GALAXY')
      this.targetZoomBoost = preservedZoom
    } else {
      this.setState('TREE')
      this.targetZoomBoost = 0
    }
  }

  public applyWheelZoom(deltaY: number): void {
    if (this.disposed) return
    if (this.state === 'FOCUS') {
      if (deltaY > 22) this.releaseFocus()
      return
    }

    // Smoothly zoom between TREE and GALAXY without ever leaving the scene stuck mid-morph
    if (this.state === 'TREE') {
      if (deltaY < -6) {
        this.setState('GALAXY')
      }
      return
    }

    // In GALAXY: zoom in gently brings camera closer; zoom out pulls back then shrinks to TREE
    if (deltaY < 0) {
      this.targetZoomBoost = MathUtils.clamp(
        this.targetZoomBoost - deltaY * 0.015,
        0,
        MAX_GALAXY_ZOOM_BOOST,
      )
    } else if (this.targetZoomBoost > 0.2) {
      this.targetZoomBoost = MathUtils.clamp(
        this.targetZoomBoost - deltaY * 0.018,
        0,
        MAX_GALAXY_ZOOM_BOOST,
      )
    } else if (deltaY > 18) {
      this.targetZoomBoost = 0
      this.setState('TREE')
    }
  }

  public selectCenterMostCard(): PhotoCardData | null {
    const runtime = this.findCenterMostCardRuntime()
    if (!runtime) return null
    this.setState('FOCUS', runtime.data.id)
    return runtime.data
  }

  public releaseFocus(): void {
    if (this.state === 'FOCUS') {
      this.setState('GALAXY')
    }
  }

  public markCardRevealed(cardId: string): void {
    if (this.disposed) return
    const card = this.cardRuntimes.find((c) => c.data.id === cardId)
    if (!card || card.revealed) return
    card.revealed = true
    card.photoMaterial.map = card.photoTexture
    card.photoMaterial.needsUpdate = true
  }

  public applyDragDelta(dxPx: number, dyPx: number): void {
    if (this.state === 'FOCUS') return
    const width = Math.max(this.container.clientWidth || window.innerWidth, 1)
    const height = Math.max(this.container.clientHeight || window.innerHeight, 1)
    const sensY = (dxPx / width) * 5.0
    const sensX = (dyPx / height) * 2.5

    this.rotY += sensY
    this.rotX = MathUtils.clamp(this.rotX + sensX, -0.58, 0.62)

    this.velY = sensY * 22
    this.velX = sensX * 16
    this.handTargetRotY = null
    this.handTargetRotX = null
  }

  public applyHandSteering(normX: number, normY: number): void {
    if (this.state !== 'GALAXY') return
    this.handTargetRotY = (normX - 0.5) * Math.PI * 2.4
    this.handTargetRotX = MathUtils.clamp((normY - 0.5) * 0.95, -0.48, 0.52)
  }

  public clearHandSteering(): void {
    this.handTargetRotY = null
    this.handTargetRotX = null
  }

  public hitTestCardAt(clientX: number, clientY: number): string | null {
    // Allow tapping ANY visible card as soon as the galaxy begins opening (morph >= 0.16),
    // regardless of camera zoom distance or orbit angle!
    if (this.disposed || this.morph < 0.16) return null
    const rect = this.renderer.domElement.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null

    // Ensure world matrices reflect the latest animation frame before picking
    this.scene.updateMatrixWorld(true)
    this.camera.updateMatrixWorld(true)

    const localX = clientX - rect.left
    const localY = clientY - rect.top
    this.pointerNdc.x = (localX / rect.width) * 2 - 1
    this.pointerNdc.y = -(localY / rect.height) * 2 + 1

    // 1. Exact 3D raycast first (handles overlapping cards in exact front-to-back order)
    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const hits = this.raycaster.intersectObjects(this.cardHitMeshes, false)
    for (const hit of hits) {
      const id = hit.object.userData.cardId
      if (typeof id === 'string') return id
    }

    // 2. Generous zoom-independent screen-space magnetic hitbox so ALL 8 cards
    // (front, side, back, zoomed-in or zoomed-out) open reliably on the very first tap!
    const vFovRad = MathUtils.degToRad(this.camera.fov)
    const tanHalfV = Math.tan(vFovRad * 0.5)
    const padPx = this.isMobile ? 28 : 22

    let bestId: string | null = null
    let bestScore = Infinity

    for (const card of this.cardRuntimes) {
      card.group.getWorldPosition(this.scratchVecA)
      this.scratchVecB.copy(this.scratchVecA).project(this.camera)
      if (this.scratchVecB.z < -1 || this.scratchVecB.z > 1) continue

      const screenX = (this.scratchVecB.x * 0.5 + 0.5) * rect.width
      const screenY = (-this.scratchVecB.y * 0.5 + 0.5) * rect.height

      const distToCam = this.scratchVecA.distanceTo(this.camera.position)
      const cardWorldSize = Math.max(card.group.scale.x, 0.75) * 1.1
      const visibleHeightAtDist = 2 * distToCam * tanHalfV
      const halfSizePx = ((cardWorldSize / Math.max(visibleHeightAtDist, 0.1)) * rect.height) * 0.5
      const hitHalfPx = Math.max(halfSizePx + padPx, this.isMobile ? 42 : 34)

      const dx = Math.abs(localX - screenX)
      const dy = Math.abs(localY - screenY)
      if (dx <= hitHalfPx && dy <= hitHalfPx) {
        // Score primarily by how directly the user tapped this card, with mild front-card tie-break
        const distPx = Math.hypot(dx, dy)
        const score = distPx + distToCam * 1.15
        if (score < bestScore) {
          bestId = card.data.id
          bestScore = score
        }
      }
    }

    return bestId
  }

  private findCenterMostCardRuntime(): CardRuntime | null {
    if (this.cardRuntimes.length === 0) return null
    this.worldGroup.updateMatrixWorld(true)

    let bestRuntime: CardRuntime | null = null
    let bestScore = Infinity

    for (const card of this.cardRuntimes) {
      card.group.getWorldPosition(this.scratchVecA)
      this.scratchVecB.copy(this.scratchVecA).project(this.camera)
      if (this.scratchVecB.z > 1) continue

      const screenDist = Math.hypot(this.scratchVecB.x, this.scratchVecB.y)
      const depthBias = this.scratchVecA.distanceTo(this.camera.position) * 0.02
      const score = screenDist + depthBias
      if (score < bestScore) {
        bestScore = score
        bestRuntime = card
      }
    }

    return bestRuntime ?? this.cardRuntimes[0]
  }

  private readonly animate = (now: number): void => {
    if (this.disposed) return
    this.rafId = requestAnimationFrame(this.animate)

    const delta = Math.min((now - this.lastTimestamp) / 1000, 0.05)
    this.lastTimestamp = now
    this.elapsed += delta

    // Smooth continuous morph & focus bokeh blur
    const morphSpeed = this.isPinchMorphing ? 14.0 : 3.2
    this.morph = MathUtils.lerp(this.morph, this.targetMorph, dampFactor(morphSpeed, delta))
    this.zoomBoost = MathUtils.lerp(
      this.zoomBoost,
      this.targetZoomBoost,
      dampFactor(10.0, delta),
    )

    const targetBlur = this.state === 'FOCUS' ? 1.0 : 0.0
    this.focusBlur = MathUtils.lerp(this.focusBlur, targetBlur, dampFactor(5.5, delta))

    if (Math.abs(this.morph - this.lastReportedMorph) > 0.015) {
      this.lastReportedMorph = this.morph
      this.onMorphChange?.(this.morph)
    }

    this.updateSceneMotion(delta)
    this.updateCosmicBackdrop(delta)
    this.updateParticles()
    this.updateOrnaments(delta)
    this.updateTopStarAndCore(delta)
    this.updatePhotoCards(delta)

    this.composer.render()
  }

  private updateCosmicBackdrop(delta: number): void {
    // Ultra-gentle parallax so distant planets & galaxies feel truly light-years away
    const targetX = -Math.sin(this.rotY * 0.35) * 0.75
    const targetY = this.rotX * 1.1
    this.backdropGroup.position.x = MathUtils.lerp(
      this.backdropGroup.position.x,
      targetX,
      dampFactor(2.8, delta),
    )
    this.backdropGroup.position.y = MathUtils.lerp(
      this.backdropGroup.position.y,
      targetY,
      dampFactor(2.8, delta),
    )

    // Soften backdrop slightly during FOCUS card inspection so the focused photo stays crisp
    const dimFactor = 1.0 - this.focusBlur * 0.5
    const galaxyBoost = MathUtils.lerp(1.0, 1.15, this.morph)

    for (const item of this.distantGalaxySprites) {
      const mat = item.sprite.material as SpriteMaterial
      mat.rotation += item.speed * delta
      mat.opacity = Math.min(1, item.baseOpacity * galaxyBoost * dimFactor)
    }

    for (const item of this.planetSprites) {
      item.sprite.position.y =
        item.baseY + Math.sin(this.elapsed * item.bobSpeed + item.phase) * item.bobAmp
      const mat = item.sprite.material as SpriteMaterial
      mat.opacity = item.baseOpacity * dimFactor
    }

    for (const item of this.nebulaSprites) {
      const mat = item.sprite.material as SpriteMaterial
      mat.opacity = Math.min(1, item.baseOpacity * galaxyBoost * dimFactor)
    }

    // Periodic graceful distant shooting star across the upper cosmic sky
    if (this.shootingStarSprite) {
      const mat = this.shootingStarSprite.material as SpriteMaterial
      if (this.shootingStarLife < 0) {
        this.shootingStarTimer -= delta
        if (this.shootingStarTimer <= 0) {
          this.shootingStarLife = 0
          this.shootingStarDuration = 0.95 + Math.random() * 0.4
          this.shootingStarTimer = 4.6 + Math.random() * 4.2
          const fromRight = Math.random() > 0.35
          const startX = fromRight ? 9 + Math.random() * 10 : -18 + Math.random() * 7
          const startY = 16 + Math.random() * 12
          const dx = fromRight ? -(14 + Math.random() * 8) : 14 + Math.random() * 8
          const dy = -(8 + Math.random() * 6)
          this.shootingStarStart.set(startX, startY, -50)
          this.shootingStarEnd.set(startX + dx, startY + dy, -50)
          mat.rotation = Math.atan2(dy, dx)
        }
      } else {
        this.shootingStarLife += delta
        const p = this.shootingStarLife / this.shootingStarDuration
        if (p >= 1) {
          this.shootingStarLife = -1
          mat.opacity = 0
        } else {
          this.shootingStarSprite.position.lerpVectors(
            this.shootingStarStart,
            this.shootingStarEnd,
            p,
          )
          const fade = p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75
          mat.opacity = fade * 0.85 * dimFactor
        }
      }
    }
  }

  private updateSceneMotion(delta: number): void {
    // Pull gently closer into the swirling spiral galaxy disc as morph -> 1, plus live 2-finger zoom!
    const baseStateZ = MathUtils.lerp(this.baseCameraZ, this.baseCameraZ * 0.86, this.morph)
    const targetCamZ = Math.max(8.5, baseStateZ - this.zoomBoost)

    this.currentCameraZ = MathUtils.lerp(
      this.currentCameraZ,
      targetCamZ,
      dampFactor(4.5, delta),
    )
    const camY = MathUtils.lerp(0.28, 0.05, this.morph)
    this.camera.position.set(0, camY, this.currentCameraZ)
    this.camera.lookAt(0, camY, 0)

    const targetAutoFactor = this.state === 'FOCUS' ? 0.2 : 1.0
    this.autoRotateFactor = MathUtils.lerp(
      this.autoRotateFactor,
      targetAutoFactor,
      dampFactor(4.5, delta),
    )

    // Orbit rotation: user vertical offset layers cleanly on top of automatic TREE (upright) -> GALAXY (~50° open disc) tilt
    const baseMorphTiltX = MathUtils.lerp(0.05, 0.86, this.morph)
    const baseMorphTiltZ = MathUtils.lerp(0.0, -0.16, this.morph)

    if (this.state === 'GALAXY' && this.handTargetRotY !== null && this.handTargetRotX !== null) {
      const steerAlpha = dampFactor(4.4, delta)
      this.rotY = MathUtils.lerp(this.rotY, this.handTargetRotY, steerAlpha)
      this.rotX = MathUtils.lerp(this.rotX, this.handTargetRotX, steerAlpha)
      this.velY = 0
      this.velX = 0
    } else {
      const baseAutoSpeed = MathUtils.lerp(0.24, 0.2, this.morph)
      this.rotY += (baseAutoSpeed * this.autoRotateFactor + this.velY * 0.045) * delta
      this.rotX = MathUtils.clamp(
        this.rotX + this.velX * 0.045 * delta,
        -0.55,
        0.55,
      )

      // Gently settle user pitch offset back toward zero so both TREE & GALAXY stay gracefully framed
      if (Math.abs(this.velX) < 0.06) {
        this.rotX = MathUtils.lerp(this.rotX, 0, dampFactor(1.1, delta))
      }

      const inertiaDecay = Math.exp(-3.4 * delta)
      this.velY *= inertiaDecay
      this.velX *= inertiaDecay
    }

    this.worldGroup.rotation.y = this.rotY
    this.worldGroup.rotation.x = MathUtils.clamp(baseMorphTiltX + this.rotX, -0.35, 1.38)
    this.worldGroup.rotation.z = baseMorphTiltZ
  }

  private updateParticles(): void {
    this.particleMaterial.uniforms.uTime.value = this.elapsed
    this.particleMaterial.uniforms.uMorph.value = this.morph
    this.particleMaterial.uniforms.uFocusBlur.value = this.focusBlur
  }

  private updateOrnaments(delta: number): void {
    const spinScale = MathUtils.lerp(1.0, 0.22, this.focusBlur)
    this.updateOrnamentGroup(this.sphereMesh, this.sphereOrnaments, delta, spinScale)
    this.updateOrnamentGroup(this.cubeMesh, this.cubeOrnaments, delta, spinScale)
  }

  private updateOrnamentGroup(
    mesh: InstancedMesh,
    items: OrnamentDatum[],
    delta: number,
    spinScale: number,
  ): void {
    const focusShrink = 1.0 - this.focusBlur * 0.55

    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      const p = smoothstep(item.delay * 0.22, 1.0 - (1.0 - item.delay) * 0.14, this.morph)

      // Match the exact helical vortex swirl of the GPU particle shader!
      this.scratchVecA.lerpVectors(item.treePos, item.galaxyPos, p)
      const arc = Math.sin(p * Math.PI)
      const swirlAngle = arc * (2.4 + (1.0 - item.delay) * 1.65)
      const c = Math.cos(swirlAngle)
      const s = Math.sin(swirlAngle)
      const rx = this.scratchVecA.x * c - this.scratchVecA.z * s
      const rz = this.scratchVecA.x * s + this.scratchVecA.z * c

      const driftY = p * Math.sin(this.elapsed * 0.8 + item.phase) * 0.14
      this.dummyObj.position.set(
        rx * (1.0 + arc * 0.18),
        this.scratchVecA.y + arc * (0.45 - item.delay) * 1.1 + driftY,
        rz * (1.0 + arc * 0.18),
      )

      item.rot.x += item.rotSpeed.x * delta * spinScale
      item.rot.y += item.rotSpeed.y * delta * spinScale
      item.rot.z += item.rotSpeed.z * delta * spinScale
      this.dummyObj.rotation.copy(item.rot)

      const scale =
        item.baseScale * MathUtils.lerp(1.0, item.galaxyScaleMult, p) * focusShrink
      this.dummyObj.scale.setScalar(scale)
      this.dummyObj.updateMatrix()
      mesh.setMatrixAt(i, this.dummyObj.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }

  private updateTopStarAndCore(delta: number): void {
    const p = smoothstep(0.0, 0.85, this.morph)
    this.starGroup.position.lerpVectors(this.starTreePos, this.starGalaxyPos, p)

    // Star shines crisply atop the tree, then dissolves smoothly into the radiant Milky Way core!
    const pulse = 1 + 0.05 * Math.sin(this.elapsed * 2.4)
    const starScale = Math.max(0.001, (1.0 - p * 0.92) * pulse)
    this.starGroup.scale.setScalar(starScale)
    this.starMesh.visible = starScale > 0.08
    const burstMat = this.starBurstSprite.material as SpriteMaterial
    burstMat.opacity = 0.78 * (1.0 - p * 0.75)

    // Gently face camera with subtle 3D shimmer swivel so all 5 points remain unmistakable
    this.worldGroup.getWorldQuaternion(this.scratchQuatA).invert()
    const swivel = Math.sin(this.elapsed * 0.95) * 0.34
    this.dummyObj.rotation.set(0, swivel, 0)
    this.dummyObj.updateMatrix()
    this.scratchQuatB
      .copy(this.scratchQuatA)
      .multiply(this.camera.quaternion)
      .multiply(this.dummyObj.quaternion)
    this.starGroup.quaternion.slerp(this.scratchQuatB, dampFactor(6.0, delta))

    // Radiant warm golden galactic core glows intensely in GALAXY, softens in FOCUS
    const coreMat = this.galaxyCoreSprite.material as SpriteMaterial
    const corePulse = 1 + 0.06 * Math.sin(this.elapsed * 1.9)
    coreMat.opacity = p * 0.62 * (1.0 - this.focusBlur * 0.45)
    this.galaxyCoreSprite.scale.set(6.2 * corePulse, 4.1 * corePulse, 1)
  }

  private updatePhotoCards(delta: number): void {
    this.worldGroup.updateMatrixWorld(true)

    this.worldGroup.getWorldQuaternion(this.scratchQuatA).invert()
    const invWorldMat = this.scratchMat4.copy(this.worldGroup.matrixWorld).invert()

    const cardMorph = smoothstep(0.18, 0.95, this.morph)

    for (let i = 0; i < this.cardRuntimes.length; i++) {
      const card = this.cardRuntimes[i]
      const isFocused = this.state === 'FOCUS' && card.data.id === this.focusedCardId

      if (isFocused) {
        // Fly the actual 3D card smoothly toward screen center, then hand off cleanly to the
        // razor-crisp unified collector card overlay in React so there is zero bloom haze!
        const alpha = dampFactor(8.5, delta)
        this.camera.getWorldDirection(this.scratchVecA)
        this.scratchVecB.copy(this.camera.position).addScaledVector(this.scratchVecA, 4.4)
        this.scratchVecC.copy(this.scratchVecB).applyMatrix4(invWorldMat)

        card.group.position.lerp(this.scratchVecC, alpha)
        this.scratchQuatB.copy(this.scratchQuatA).multiply(this.camera.quaternion)
        card.group.quaternion.slerp(this.scratchQuatB, alpha)

        const targetScale = this.isMobile ? 2.1 : 2.3
        const s = MathUtils.lerp(card.group.scale.x, targetScale, alpha)
        card.group.scale.setScalar(s)

        // Smoothly cross-fade out once right in front of camera so the crisp collector UI takes over seamlessly
        const nextOpacity = MathUtils.lerp(card.photoMaterial.opacity, 0.0, dampFactor(10.0, delta))
        card.photoMaterial.opacity = nextOpacity
        card.borderMaterial.opacity = nextOpacity
      } else {
        const alpha = dampFactor(6.5, delta)
        const bobAmp = cardMorph * (this.state === 'FOCUS' ? 0.08 : 0.22)
        const bobY = Math.sin(this.elapsed * card.floatSpeed + card.floatPhase) * bobAmp

        // Compute blended Tree <-> Galaxy target position with subtle spiral sweep
        this.scratchVecA.lerpVectors(card.treePos, card.galaxyPos, cardMorph)
        this.scratchVecA.y += bobY

        card.group.position.lerp(this.scratchVecA, alpha)

        // Orientation smoothly blends from tree-tucked outward angle -> camera-facing floating card
        this.dummyObj.rotation.set(0, 0, card.tiltZ * cardMorph)
        this.dummyObj.updateMatrix()
        this.scratchQuatB
          .copy(this.scratchQuatA)
          .multiply(this.camera.quaternion)
          .multiply(this.dummyObj.quaternion)

        if (cardMorph < 0.08) {
          card.group.quaternion.slerp(card.treeQuat, alpha)
        } else {
          card.group.quaternion.slerp(this.scratchQuatB, alpha)
        }

        const baseTargetScale = MathUtils.lerp(card.treeScale, card.galaxyScale, cardMorph)
        const finalScale =
          this.state === 'FOCUS' ? baseTargetScale * 0.68 : baseTargetScale
        const s = MathUtils.lerp(card.group.scale.x, finalScale, alpha)
        card.group.scale.setScalar(s)

        // Dim other cards gently behind the bokeh during FOCUS
        const targetOpacity = this.state === 'FOCUS' ? 0.28 : 1.0
        card.photoMaterial.opacity = MathUtils.lerp(
          card.photoMaterial.opacity,
          targetOpacity,
          dampFactor(6.5, delta),
        )
        card.borderMaterial.opacity = card.photoMaterial.opacity
        card.borderMaterial.color.lerp(
          cardMorph > 0.35 ? this.borderGalaxyColor : this.borderTreeColor,
          dampFactor(5.0, delta),
        )
      }
    }
  }

  public dispose(): void {
    if (this.disposed) return
    this.disposed = true

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }

    this.resizeObserver.disconnect()
    window.removeEventListener('resize', this.handleResize)

    const geometries = new Set<BufferGeometry>()
    const materials = new Set<Material>()
    const textures = new Set<Texture>()

    textures.add(this.glowTexture)
    textures.add(this.starburstTexture)
    textures.add(this.mysteryTexture)
    for (const tex of this.backdropTextures) {
      textures.add(tex)
    }
    for (const card of this.cardRuntimes) {
      textures.add(card.photoTexture)
    }

    this.scene.traverse((obj) => {
      if (obj instanceof Mesh || obj instanceof Points || obj instanceof Sprite) {
        if ('geometry' in obj && obj.geometry instanceof BufferGeometry) {
          geometries.add(obj.geometry)
        }
        const mat = obj.material
        if (Array.isArray(mat)) {
          for (const m of mat) materials.add(m)
        } else if (mat) {
          materials.add(mat)
        }
      }
    })

    for (const geom of geometries) geom.dispose()
    for (const mat of materials) mat.dispose()
    for (const tex of textures) tex.dispose()

    this.pmremTarget.dispose()
    this.bloomPass.dispose()
    this.composer.dispose()
    this.renderer.dispose()

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement)
    }
  }
}
