const BGM_CANDIDATE_URLS = ['./audio/vet-mua-piano.mp3', './audio/christmas-lofi.mp3'] as const
const BGM_BASE_VOLUME = 0.42
const BGM_DUCK_FACTOR = 0.48

type AudioContextCtor = typeof AudioContext

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null
  const win = window as Window & { webkitAudioContext?: AudioContextCtor }
  return window.AudioContext ?? win.webkitAudioContext ?? null
}

/**
 * Generates a warm, dark velvet stereo hall reverb impulse response
 * so celesta chimes and galaxy swells sound lush and cinematic instead of dry.
 */
function createVelvetReverbBuffer(
  ctx: AudioContext,
  durationSec = 2.1,
  decay = 2.9,
): AudioBuffer {
  const sampleRate = ctx.sampleRate
  const length = Math.floor(sampleRate * durationSec)
  const buffer = ctx.createBuffer(2, length, sampleRate)

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    let lp = 0
    for (let i = 0; i < length; i++) {
      const t = i / length
      const env = Math.pow(1 - t, decay)
      const white = Math.random() * 2 - 1
      // Soft one-pole lowpass smooths harsh highs for warm luxury hall decay
      lp = lp * 0.72 + white * 0.28
      data[i] = lp * env
    }
  }
  return buffer
}

/**
 * Generates a seamless 2-second pink+white hybrid noise buffer
 * used for velvet whooshes and tactile ASMR gold-foil scratching.
 */
function createTexturedNoiseBuffer(ctx: AudioContext, durationSec = 2.0): AudioBuffer {
  const sampleRate = ctx.sampleRate
  const length = Math.floor(sampleRate * durationSec)
  const buffer = ctx.createBuffer(1, length, sampleRate)
  const data = buffer.getChannelData(0)

  let b0 = 0
  let b1 = 0
  let b2 = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    b0 = 0.997 * b0 + white * 0.029
    b1 = 0.985 * b1 + white * 0.032
    b2 = 0.95 * b2 + white * 0.048
    const pink = (b0 + b1 + b2 + white * 0.18) * 0.55
    // Blend subtle crispness for realistic metallic foil scrape grain
    data[i] = pink * 0.65 + white * 0.35
  }
  return buffer
}

// Soulful rainy-night 6/8 piano progression in B♭ Major (inspired by Vết Mưa ballad mood)
// 8 bars × 6 eighth-notes per bar (rolling raindrop left-hand arpeggio + tender right-hand melody)
// Progression: Ebmaj7 -> Dm7 -> Cm7 -> Bbmaj7 | Ebmaj7 -> Dm7 -> Cm9 -> F9sus4
const RAIN_PIANO_LEFT: ReadonlyArray<readonly number[]> = [
  [155.56, 233.08, 311.13, 392.0, 311.13, 293.66], // Ebmaj7 (Eb3 Bb3 Eb4 G4 Eb4 D4)
  [146.83, 220.0, 293.66, 349.23, 293.66, 261.63], // Dm7    (D3 A3 D4 F4 D4 C4)
  [130.81, 196.0, 261.63, 311.13, 261.63, 233.08], // Cm7    (C3 G3 C4 Eb4 C4 Bb3)
  [116.54, 174.61, 233.08, 293.66, 349.23, 293.66], // Bbmaj7 (Bb2 F3 Bb3 D4 F4 D4)
  [155.56, 233.08, 311.13, 392.0, 466.16, 392.0], // Ebmaj7 (Eb3 Bb3 Eb4 G4 Bb4 G4)
  [146.83, 220.0, 293.66, 349.23, 440.0, 349.23], // Dm7    (D3 A3 D4 F4 A4 F4)
  [130.81, 196.0, 261.63, 311.13, 392.0, 293.66], // Cm9    (C3 G3 C4 Eb4 G4 D4)
  [174.61, 233.08, 261.63, 349.23, 311.13, 293.66], // F9sus4 (F3 Bb3 C4 F4 Eb4 D4)
]

const RAIN_PIANO_MELODY: ReadonlyArray<readonly (number | null)[]> = [
  [587.33, null, 698.46, 622.25, null, 587.33], // D5 . F5 Eb5 . D5
  [523.25, null, 587.33, 466.16, null, null], // C5 . D5 Bb4 . .
  [466.16, null, 523.25, 587.33, null, 523.25], // Bb4 . C5 D5 . C5
  [466.16, null, null, 392.0, null, null], // Bb4 . . G4 . .
  [698.46, null, 783.99, 698.46, 622.25, 587.33], // F5 . G5 F5 Eb5 D5
  [587.33, null, 698.46, 523.25, null, null], // D5 . F5 C5 . .
  [622.25, null, 587.33, 523.25, 466.16, 523.25], // Eb5 . D5 C5 Bb4 C5
  [587.33, null, null, 523.25, null, null], // D5 . . C5 . .
]

export class SoundEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private reverbSend: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null

  // Continuous ASMR gold-foil scratch chain
  private scratchSource: AudioBufferSourceNode | null = null
  private scratchFilter: BiquadFilterNode | null = null
  private scratchGain: GainNode | null = null
  private scratchStopTimer: number | null = null

  // Background Music (MP3 if provided, else built-in 6/8 Rainy-Night Felt Piano)
  private bgmActive = false
  private bgmUserMuted = false
  private bgmDuckTimer: number | null = null
  private bgmAudioEl: HTMLAudioElement | null = null
  private bgmElFadeRaf: number | null = null
  private bgmSynthGain: GainNode | null = null
  private bgmSynthTimer: number | null = null
  private bgmStep = 0
  private resolvedMp3Url: string | null | undefined = undefined

  private disposed = false

  /**
   * Unlocks / resumes Web Audio cleanly inside any user gesture (required on iOS Safari).
   */
  public unlock(): AudioContext | null {
    if (this.disposed) return null
    if (!this.ctx) {
      const Ctor = getAudioContextCtor()
      if (!Ctor) return null
      const ctx = new Ctor()
      const master = ctx.createGain()
      master.gain.value = 0.85

      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -14
      compressor.knee.value = 18
      compressor.ratio.value = 4
      compressor.attack.value = 0.006
      compressor.release.value = 0.18

      // Lush stereo velvet concert-hall reverb bus
      const reverbSend = ctx.createGain()
      reverbSend.gain.value = 0.42
      const convolver = ctx.createConvolver()
      convolver.buffer = createVelvetReverbBuffer(ctx, 2.0, 2.8)
      const reverbReturn = ctx.createGain()
      reverbReturn.gain.value = 0.72

      master.connect(compressor)
      reverbSend.connect(convolver)
      convolver.connect(reverbReturn)
      reverbReturn.connect(compressor)
      compressor.connect(ctx.destination)

      this.ctx = ctx
      this.masterGain = master
      this.reverbSend = reverbSend
      this.noiseBuffer = createTexturedNoiseBuffer(ctx, 2.0)
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  /**
   * Warm harmonic crystal celesta / Swiss music box voice.
   */
  private playCelestaNote(
    freq: number,
    startTime: number,
    volume: number,
    duration = 1.15,
    reverbAmount = 0.55,
  ): void {
    const ctx = this.ctx
    const master = this.masterGain
    const reverb = this.reverbSend
    if (!ctx || !master || !reverb) return

    const noteBus = ctx.createGain()
    noteBus.gain.setValueAtTime(0.0001, startTime)
    noteBus.gain.linearRampToValueAtTime(volume, startTime + 0.008)
    noteBus.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)

    // Fundamental warm bell sine
    const osc1 = ctx.createOscillator()
    osc1.type = 'sine'
    osc1.frequency.setValueAtTime(freq, startTime)

    // Shimmering 2nd partial
    const osc2 = ctx.createOscillator()
    osc2.type = 'triangle'
    osc2.frequency.setValueAtTime(freq * 2.002, startTime)
    const g2 = ctx.createGain()
    g2.gain.setValueAtTime(0.16, startTime)
    g2.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.42)

    // Delicate crystalline upper ping
    const osc3 = ctx.createOscillator()
    osc3.type = 'sine'
    osc3.frequency.setValueAtTime(freq * 3.99, startTime)
    const g3 = ctx.createGain()
    g3.gain.setValueAtTime(0.045, startTime)
    g3.gain.exponentialRampToValueAtTime(0.0005, startTime + duration * 0.2)

    osc1.connect(noteBus)
    osc2.connect(g2)
    g2.connect(noteBus)
    osc3.connect(g3)
    g3.connect(noteBus)

    noteBus.connect(master)
    if (reverbAmount > 0) {
      const send = ctx.createGain()
      send.gain.value = reverbAmount
      noteBus.connect(send)
      send.connect(reverb)
    }

    const stopAt = startTime + duration + 0.05
    osc1.start(startTime)
    osc2.start(startTime)
    osc3.start(startTime)
    osc1.stop(stopAt)
    osc2.stop(stopAt)
    osc3.stop(stopAt)
  }

  /**
   * Filtered velvet noise air swell (used for galaxy burst/collapse & card glide).
   */
  private playAirSwell(
    fromHz: number,
    toHz: number,
    durationSec: number,
    peakGain: number,
    q = 1.1,
  ): void {
    const ctx = this.ctx
    const master = this.masterGain
    const reverb = this.reverbSend
    const buf = this.noiseBuffer
    if (!ctx || !master || !reverb || !buf) return

    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.setValueAtTime(q, now)
    filter.frequency.setValueAtTime(fromHz, now)
    filter.frequency.exponentialRampToValueAtTime(toHz, now + durationSec)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(peakGain, now + durationSec * 0.34)
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)

    src.connect(filter)
    filter.connect(env)
    env.connect(master)
    env.connect(reverb)

    src.start(now, Math.random() * 1.2)
    src.stop(now + durationSec + 0.05)
  }

  // --- 1. Scene Transition SFX ---

  /** TREE -> GALAXY: Lush velvet burst + ascending champagne-gold shimmer arpeggio */
  public playTreeToGalaxy(): void {
    const ctx = this.unlock()
    if (!ctx) return
    const now = ctx.currentTime

    this.playAirSwell(300, 1750, 0.72, 0.13, 0.9)

    // Ascending Cmaj9 crystal celesta shimmer
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98]
    notes.forEach((freq, i) => {
      this.playCelestaNote(freq, now + i * 0.052, 0.075 - i * 0.006, 1.35, 0.72)
    })
  }

  /** GALAXY -> TREE: Gentle reverse suction swell + settled warm celesta triad */
  public playGalaxyToTree(): void {
    const ctx = this.unlock()
    if (!ctx) return
    const now = ctx.currentTime

    this.playAirSwell(1550, 320, 0.58, 0.11, 1.0)

    const notes = [987.77, 783.99, 587.33, 523.25]
    notes.forEach((freq, i) => {
      this.playCelestaNote(freq, now + i * 0.058, 0.068 - i * 0.006, 1.15, 0.65)
    })
  }

  // --- 2. Card Open / Close SFX ---

  /** GALAXY -> FOCUS: Crisp soft glide + clear crystal chime */
  public playCardOpen(): void {
    const ctx = this.unlock()
    if (!ctx) return
    const now = ctx.currentTime

    this.playAirSwell(750, 1850, 0.2, 0.06, 1.4)
    this.playCelestaNote(987.77, now, 0.05, 0.65, 0.5)
    this.playCelestaNote(1318.51, now + 0.032, 0.075, 0.95, 0.65)
  }

  /** FOCUS -> GALAXY: Whisper-soft downward air swish */
  public playCardClose(): void {
    const ctx = this.unlock()
    if (!ctx) return
    this.playAirSwell(1450, 480, 0.15, 0.055, 1.2)
  }

  // --- 3. Real-time ASMR Gold-Foil Scratch & Reveal SFX ---

  /**
   * Modulates real-time filtered metallic-paper grain noise proportional to finger scratch speed.
   * Stops immediately when the finger pauses.
   */
  public updateScratch(speedNorm: number): void {
    const ctx = this.unlock()
    if (!ctx || !this.masterGain || !this.noiseBuffer) return

    if (!this.scratchSource || !this.scratchFilter || !this.scratchGain) {
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer
      src.loop = true

      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = 1.5
      bp.frequency.value = 2600

      const sheen = ctx.createBiquadFilter()
      sheen.type = 'highshelf'
      sheen.frequency.value = 5200
      sheen.gain.value = 3.5

      const gain = ctx.createGain()
      gain.gain.value = 0.0001

      src.connect(bp)
      bp.connect(sheen)
      sheen.connect(gain)
      gain.connect(this.masterGain)
      src.start()

      this.scratchSource = src
      this.scratchFilter = bp
      this.scratchGain = gain
    }

    const now = ctx.currentTime
    const clamped = Math.max(0.12, Math.min(1, speedNorm))
    const targetFreq = 2100 + clamped * 2300
    const targetGain = 0.04 + clamped * 0.11

    this.scratchFilter.frequency.setTargetAtTime(targetFreq, now, 0.025)
    this.scratchGain.gain.setTargetAtTime(targetGain, now, 0.02)

    this.duckBgmTemporarily(520)

    if (this.scratchStopTimer !== null) {
      window.clearTimeout(this.scratchStopTimer)
    }
    this.scratchStopTimer = window.setTimeout(() => {
      this.stopScratch()
    }, 95)
  }

  public stopScratch(): void {
    if (this.scratchStopTimer !== null) {
      window.clearTimeout(this.scratchStopTimer)
      this.scratchStopTimer = null
    }
    if (this.ctx && this.scratchGain) {
      this.scratchGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.035)
    }
  }

  /** Card auto-revealed (>= 44% scratched): Sparkling luxury Christmas chime flourish! */
  public playCardReveal(): void {
    this.stopScratch()
    const ctx = this.unlock()
    if (!ctx) return
    const now = ctx.currentTime

    this.duckBgmTemporarily(1100)
    // Radiant Dmaj9 sparkle cascade
    const notes = [587.33, 739.99, 880.0, 1108.73, 1318.51, 1760.0]
    notes.forEach((freq, i) => {
      this.playCelestaNote(freq, now + i * 0.044, 0.088 - i * 0.007, 1.55, 0.78)
    })
  }

  /** Celebratory music-box cadence when all 8/8 cards have been scratched & revealed! */
  public playAllCardsUnlocked(): void {
    const ctx = this.unlock()
    if (!ctx) return
    const now = ctx.currentTime + 0.32

    this.duckBgmTemporarily(2200)
    const melody = [783.99, 880.0, 783.99, 659.25, 1046.5, 987.77, 880.0, 1046.5]
    melody.forEach((freq, i) => {
      this.playCelestaNote(freq, now + i * 0.145, 0.085, 1.6, 0.8)
    })
    // Warm supporting C major harmony underneath
    this.playCelestaNote(261.63, now, 0.065, 2.2, 0.7)
    this.playCelestaNote(392.0, now + 0.58, 0.06, 2.0, 0.7)
    this.playCelestaNote(523.25, now + 1.02, 0.07, 2.4, 0.8)
  }

  // --- 4. Subtle UI Feedback ---

  /** Whisper-quiet luxury glass tap on UI buttons */
  public playUiTap(): void {
    const ctx = this.unlock()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(1480, now)
    osc.frequency.exponentialRampToValueAtTime(1060, now + 0.028)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.042, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.04)
  }

  /** Emotional progression of felt-piano/celesta chords in B♭ Major matching all 10 story layers */
  public playStoryChapter(chapterIndex: number): void {
    const ctx = this.unlock()
    if (!ctx) return
    const now = ctx.currentTime

    // Harmonizes softly with B♭ Major rainy-night felt piano across all 10 emotional steps
    const chords: ReadonlyArray<readonly number[]> = [
      [349.23, 466.16], // 0 Prologue: quiet open fifth
      [293.66, 349.23, 440.0], // 1 Café matcha rain (Dm)
      [261.63, 311.13, 392.0], // 2 Midnight dorm room (Cm)
      [311.13, 392.0, 466.16, 587.33], // 3 Saigon keycard + TikTok (Ebmaj7)
      [261.63, 311.13, 392.0, 587.33], // 4 Toro SSS + mic on (Cm9)
      [349.23, 440.0, 523.25, 698.46], // 5 15:51 Dec 3rd sunset (Fmaj7)
      [311.13, 392.0, 466.16, 587.33, 698.46], // 6 19:02 Dec 6th turning point (Ebmaj9)
      [311.13, 392.0, 466.16, 698.46], // 7 Everyday warmth & inside jokes (Ebmaj9)
      [233.08, 349.23, 466.16, 587.33], // 8 Real Love Wrapped numbers (Bbmaj7)
      [293.66, 349.23, 466.16, 587.33], // 9 Saigon - Khánh Hòa sky (Bbmaj7/D)
      [233.08, 349.23, 466.16, 587.33, 698.46], // 10 Christmas wish & promise (Bbmaj9)
      [311.13, 392.0, 587.33, 698.46], // 11 Epilogue letter
    ]
    const chord = chords[Math.max(0, Math.min(chapterIndex, chords.length - 1))]
    chord.forEach((freq, i) => {
      this.playCelestaNote(freq, now + i * 0.068, 0.056 - i * 0.004, 1.5, 0.72)
    })
  }

  /** Grand luminous celesta chord lifting the curtain onto the 3D Christmas Tree */
  public playIntroComplete(): void {
    const ctx = this.unlock()
    if (!ctx) return
    const now = ctx.currentTime
    this.playAirSwell(340, 1620, 0.7, 0.11, 1.0)
    const chord = [466.16, 587.33, 698.46, 932.33, 1174.66] // Radiant Bbmaj9 bloom
    chord.forEach((freq, i) => {
      this.playCelestaNote(freq, now + i * 0.055, 0.078 - i * 0.005, 1.7, 0.78)
    })
  }

  /** Cute playful upward boing/pop chime whenever the runaway "Không" button dodges a tap */
  public playQuizDodge(): void {
    const ctx = this.unlock()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(340, now)
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.095)
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.16)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.11, now + 0.014)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.2)
  }

  /** Blinding radiant light-burst swell when she taps "Mở bất ngờ cuối cùng" */
  public playProposalFlash(): void {
    const ctx = this.unlock()
    if (!ctx) return
    const now = ctx.currentTime
    this.duckBgmTemporarily(2000)
    // Dramatic rising luminous shimmer leading into the blinding peak (~0.62s)
    this.playAirSwell(280, 3200, 0.72, 0.14, 1.35)
    const riseNotes = [466.16, 587.33, 698.46, 932.33, 1174.66, 1396.91, 1864.66]
    riseNotes.forEach((freq, i) => {
      this.playCelestaNote(freq, now + 0.04 + i * 0.075, 0.068 + i * 0.004, 1.8, 0.85)
    })
    // Peak blinding diamond-chime bloom right as the screen turns pure white-gold
    this.playCelestaNote(2349.32, now + 0.6, 0.085, 2.3, 0.9)
    this.playCelestaNote(1760.0, now + 0.63, 0.065, 2.2, 0.82)
  }

  /** Romantic shimmering celesta & harp cascade when she taps "Có, em đồng ý!" */
  public playProposalAccepted(): void {
    const ctx = this.unlock()
    if (!ctx) return
    const now = ctx.currentTime
    this.duckBgmTemporarily(2200)
    this.playAirSwell(420, 2200, 0.9, 0.1, 1.15)
    // Lush ascending Bbmaj9 -> Fadd9 -> Bbmaj9 romantic fanfare
    const notes = [466.16, 587.33, 698.46, 880.0, 932.33, 1174.66, 1396.91, 1864.66]
    notes.forEach((freq, i) => {
      this.playCelestaNote(freq, now + i * 0.085, 0.082 - i * 0.004, 2.2, 0.85)
    })
  }

  // --- 5. Background Rainy-Night Felt Piano (MP3 or Built-in Web Audio 6/8 Piano Solo) ---

  public isBgmPlaying(): boolean {
    return this.bgmActive
  }

  /** Starts soft piano automatically on story begin unless the user explicitly muted it */
  public async ensureBgmStarted(): Promise<boolean> {
    if (this.bgmUserMuted || this.bgmActive) return this.bgmActive
    await this.startBgm()
    return this.bgmActive
  }

  public async toggleBgm(): Promise<boolean> {
    if (this.bgmActive) {
      this.bgmUserMuted = true
      this.stopBgm()
      return false
    }
    this.bgmUserMuted = false
    await this.startBgm()
    return this.bgmActive
  }

  private async resolveAvailableMp3(): Promise<string | null> {
    if (this.resolvedMp3Url !== undefined) return this.resolvedMp3Url
    for (const url of BGM_CANDIDATE_URLS) {
      try {
        const res = await fetch(url, { method: 'HEAD' })
        const ct = res.headers.get('content-type') || ''
        if (res.ok && (ct.startsWith('audio/') || ct.includes('octet-stream'))) {
          this.resolvedMp3Url = url
          return url
        }
      } catch {
        // Try next candidate
      }
    }
    this.resolvedMp3Url = null
    return null
  }

  private async startBgm(): Promise<void> {
    const ctx = this.unlock()
    if (!ctx) return
    this.bgmActive = true

    const mp3Url = await this.resolveAvailableMp3()
    if (!this.bgmActive || this.disposed) return

    if (mp3Url) {
      try {
        let el = this.bgmAudioEl
        if (!el) {
          el = new Audio(mp3Url)
          el.loop = true
          el.volume = 0
          this.bgmAudioEl = el
        }
        el.volume = 0
        await el.play()
        this.fadeAudioElement(el, BGM_BASE_VOLUME, 1500)
        return
      } catch {
        // Fall through smoothly to built-in 6/8 rainy-night felt piano solo
      }
    }

    this.startBuiltInRainPianoBgm()
  }

  private stopBgm(): void {
    this.bgmActive = false
    if (this.bgmDuckTimer !== null) {
      window.clearTimeout(this.bgmDuckTimer)
      this.bgmDuckTimer = null
    }

    if (this.bgmAudioEl) {
      const el = this.bgmAudioEl
      this.fadeAudioElement(el, 0, 360, () => el.pause())
    }

    if (this.bgmSynthTimer !== null) {
      window.clearInterval(this.bgmSynthTimer)
      this.bgmSynthTimer = null
    }
    if (this.ctx && this.bgmSynthGain) {
      this.bgmSynthGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.14)
    }
  }

  private startBuiltInRainPianoBgm(): void {
    const ctx = this.ctx
    const master = this.masterGain
    const reverb = this.reverbSend
    if (!ctx || !master || !reverb) return

    if (!this.bgmSynthGain) {
      const g = ctx.createGain()
      g.gain.value = 0.0001
      g.connect(master)
      const rev = ctx.createGain()
      rev.gain.value = 0.62
      g.connect(rev)
      rev.connect(reverb)
      this.bgmSynthGain = g
    }

    const bgmBus = this.bgmSynthGain
    bgmBus.gain.cancelScheduledValues(ctx.currentTime)
    bgmBus.gain.setValueAtTime(Math.max(bgmBus.gain.value, 0.0001), ctx.currentTime)
    bgmBus.gain.linearRampToValueAtTime(BGM_BASE_VOLUME, ctx.currentTime + 1.6)

    const playStep = () => {
      if (!this.bgmActive || !this.ctx || !this.bgmSynthGain) return
      const now = this.ctx.currentTime
      const stepInCycle = this.bgmStep % 48 // 8 bars × 6 eighth-notes (6/8 rolling meter)
      const bar = Math.floor(stepInCycle / 6)
      const beatInBar = stepInCycle % 6
      this.bgmStep++

      // Rolling left-hand felt piano raindrop arpeggio (accent gently on beat 0 & beat 3)
      const leftFreq = RAIN_PIANO_LEFT[bar][beatInBar]
      const leftVel = beatInBar === 0 ? 0.115 : beatInBar === 3 ? 0.082 : 0.064
      const leftDur = beatInBar === 0 ? 2.65 : 1.75
      this.playFeltPianoNote(leftFreq, now + 0.008, leftVel, leftDur, bgmBus, false)

      // Expressive right-hand ballad melody singing warmly over the raindrop accompaniment
      const melFreq = RAIN_PIANO_MELODY[bar][beatInBar]
      if (melFreq) {
        const humanRubato = 0.016 + (beatInBar % 2) * 0.009
        const melVel = beatInBar === 0 ? 0.125 : 0.098
        this.playFeltPianoNote(melFreq, now + humanRubato, melVel, 2.15, bgmBus, true)
      }
    }

    playStep()
    if (this.bgmSynthTimer !== null) {
      window.clearInterval(this.bgmSynthTimer)
    }
    // Gentle 6/8 rainy ballad pulse (~395ms per eighth-note)
    this.bgmSynthTimer = window.setInterval(playStep, 395)
  }

  /**
   * Warm acoustic felt-piano voice: rich fundamental + decaying 2nd/3rd harmonics
   * shaped through a damped lowpass envelope to mimic soft wool-felt piano hammers.
   */
  private playFeltPianoNote(
    freq: number,
    startTime: number,
    volume: number,
    duration: number,
    dest: AudioNode,
    isMelody: boolean,
  ): void {
    const ctx = this.ctx
    if (!ctx) return

    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.Q.setValueAtTime(0.65, startTime)
    // Bright warm hammer strike decaying into intimate dark wood body
    const startCut = isMelody ? Math.min(freq * 4.4, 3400) : Math.min(freq * 3.2, 1650)
    const endCut = isMelody ? Math.max(freq * 1.4, 620) : Math.max(freq * 1.2, 340)
    lp.frequency.setValueAtTime(startCut, startTime)
    lp.frequency.exponentialRampToValueAtTime(endCut, startTime + duration * 0.85)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startTime)
    env.gain.linearRampToValueAtTime(volume, startTime + 0.014)
    env.gain.exponentialRampToValueAtTime(volume * 0.34, startTime + 0.42)
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)

    // Fundamental string
    const osc1 = ctx.createOscillator()
    osc1.type = 'triangle'
    osc1.frequency.setValueAtTime(freq, startTime)

    // Warm slightly detuned unison string for acoustic richness
    const osc2 = ctx.createOscillator()
    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(freq * 1.0012, startTime)
    const g2 = ctx.createGain()
    g2.gain.value = 0.55

    // Soft 2nd harmonic overtone (decays faster than fundamental like real piano wire)
    const osc3 = ctx.createOscillator()
    osc3.type = 'sine'
    osc3.frequency.setValueAtTime(freq * 2, startTime)
    const g3 = ctx.createGain()
    g3.gain.setValueAtTime(isMelody ? 0.24 : 0.14, startTime)
    g3.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(duration * 0.45, 0.75))

    osc1.connect(lp)
    osc2.connect(g2)
    g2.connect(lp)
    osc3.connect(g3)
    g3.connect(lp)
    lp.connect(env)
    env.connect(dest)

    osc1.start(startTime)
    osc2.start(startTime)
    osc3.start(startTime)
    osc1.stop(startTime + duration + 0.08)
    osc2.stop(startTime + duration + 0.08)
    osc3.stop(startTime + duration + 0.08)
  }

  private duckBgmTemporarily(holdMs: number): void {
    if (!this.bgmActive) return

    if (this.bgmAudioEl && !this.bgmAudioEl.paused) {
      this.fadeAudioElement(this.bgmAudioEl, BGM_BASE_VOLUME * BGM_DUCK_FACTOR, 120)
    }
    if (this.ctx && this.bgmSynthGain) {
      this.bgmSynthGain.gain.setTargetAtTime(
        BGM_BASE_VOLUME * BGM_DUCK_FACTOR,
        this.ctx.currentTime,
        0.06,
      )
    }

    if (this.bgmDuckTimer !== null) {
      window.clearTimeout(this.bgmDuckTimer)
    }
    this.bgmDuckTimer = window.setTimeout(() => {
      this.bgmDuckTimer = null
      if (!this.bgmActive) return
      if (this.bgmAudioEl && !this.bgmAudioEl.paused) {
        this.fadeAudioElement(this.bgmAudioEl, BGM_BASE_VOLUME, 450)
      }
      if (this.ctx && this.bgmSynthGain) {
        this.bgmSynthGain.gain.setTargetAtTime(BGM_BASE_VOLUME, this.ctx.currentTime, 0.22)
      }
    }, holdMs)
  }

  private fadeAudioElement(
    el: HTMLAudioElement,
    target: number,
    durationMs: number,
    onDone?: () => void,
  ): void {
    if (this.bgmElFadeRaf !== null) {
      cancelAnimationFrame(this.bgmElFadeRaf)
      this.bgmElFadeRaf = null
    }
    const startVol = el.volume
    const startTime = performance.now()

    const step = (now: number) => {
      const p = Math.min((now - startTime) / Math.max(durationMs, 1), 1)
      const eased = 1 - Math.pow(1 - p, 3)
      el.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased))
      if (p < 1) {
        this.bgmElFadeRaf = requestAnimationFrame(step)
      } else {
        this.bgmElFadeRaf = null
        onDone?.()
      }
    }
    this.bgmElFadeRaf = requestAnimationFrame(step)
  }

  public dispose(): void {
    this.disposed = true
    this.stopScratch()
    this.stopBgm()

    if (this.bgmElFadeRaf !== null) {
      cancelAnimationFrame(this.bgmElFadeRaf)
      this.bgmElFadeRaf = null
    }
    if (this.bgmAudioEl) {
      this.bgmAudioEl.pause()
      this.bgmAudioEl.src = ''
      this.bgmAudioEl = null
    }
    if (this.scratchSource) {
      try {
        this.scratchSource.stop()
      } catch {
        // Ignore if already stopped
      }
      this.scratchSource = null
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {})
      this.ctx = null
    }
  }
}
