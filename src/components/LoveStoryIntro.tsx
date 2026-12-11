import gsap from 'gsap'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  LOVE_STORY_CHAPTERS,
  REPLY_MOOD_OPTIONS,
  type StoryChapter,
  type StorySceneId,
} from '../data/story'
import type { QuizAnswerItem } from '../services/responseStore'
import { StoryAtmosphereCanvas, type AtmosphereMode } from './StoryAtmosphereCanvas'

interface LoveStoryIntroProps {
  audioPlaying: boolean
  onToggleAudio: () => void
  onStartStoryMusic?: () => void
  onBeginReveal: (result: {
    answers: QuizAnswerItem[]
    note: string
    dodgeCount: number
  }) => void
  onRevealComplete: () => void
  onChapterSound?: (chapterIndex: number) => void
  onUiTap?: () => void
}

type FullMood = StoryChapter['mood'] | 'epilogue'

const SKY_BACKDROPS: Record<FullMood, string> = {
  midnight:
    'radial-gradient(ellipse 90% 65% at 50% 24%, #152142 0%, #090e20 55%, #04050c 100%)',
  rain_cafe:
    'radial-gradient(ellipse 92% 68% at 46% 32%, #242126 0%, #101524 52%, #06070d 100%)',
  dorm_night:
    'radial-gradient(ellipse 92% 68% at 50% 30%, #111c33 0%, #090f1f 55%, #04060d 100%)',
  saigon:
    'radial-gradient(ellipse 95% 72% at 52% 40%, #302847 0%, #17162b 54%, #060711 100%)',
  gaming:
    'radial-gradient(ellipse 95% 70% at 50% 34%, #2c1e54 0%, #14132d 52%, #060612 100%)',
  dec_sunset:
    'radial-gradient(ellipse 100% 72% at 50% 28%, #6d4324 0%, #2f202a 52%, #090812 100%)',
  dec_sixth:
    'radial-gradient(ellipse 98% 72% at 50% 30%, #5b2c4b 0%, #25152f 52%, #080612 100%)',
  warm_chat:
    'radial-gradient(ellipse 95% 72% at 50% 38%, #652f3d 0%, #2a162b 54%, #0a0612 100%)',
  wrapped_gold:
    'radial-gradient(ellipse 95% 70% at 50% 26%, #4a371c 0%, #171529 54%, #06060f 100%)',
  distance_sky:
    'radial-gradient(ellipse 100% 70% at 50% 26%, #1f2b54 0%, #121734 52%, #05060f 100%)',
  golden:
    'radial-gradient(ellipse 95% 68% at 50% 26%, #493317 0%, #191426 54%, #06060d 100%)',
  epilogue:
    'radial-gradient(ellipse 95% 65% at 50% 22%, #3a2a18 0%, #141222 55%, #05050b 100%)',
}

/** Deterministic star field covering full panoramic bleed (-340..760) */
const SKY_STARS = [
  { x: -240, y: 74, r: 1.4, o: 0.55 },
  { x: -150, y: 148, r: 1.8, o: 0.72 },
  { x: -60, y: 62, r: 1.2, o: 0.48 },
  { x: 24, y: 88, r: 1.7, o: 0.78 },
  { x: 64, y: 168, r: 1.2, o: 0.52 },
  { x: 96, y: 54, r: 2.0, o: 0.85 },
  { x: 142, y: 122, r: 1.3, o: 0.6 },
  { x: 186, y: 74, r: 1.5, o: 0.7 },
  { x: 224, y: 146, r: 1.8, o: 0.8 },
  { x: 268, y: 66, r: 1.4, o: 0.66 },
  { x: 312, y: 118, r: 2.1, o: 0.88 },
  { x: 356, y: 82, r: 1.3, o: 0.58 },
  { x: 392, y: 174, r: 1.6, o: 0.68 },
  { x: 475, y: 92, r: 1.8, o: 0.74 },
  { x: 580, y: 152, r: 1.4, o: 0.55 },
  { x: 680, y: 84, r: 1.9, o: 0.72 },
] as const

/**
 * Articulated Little Fox (Linh / ông chã) SVG rig for animated vector chapters (III–VIII & Epilogue).
 */
function LittleFoxRig({
  x,
  y,
  scale = 1,
  mood,
  lookRight = false,
  facingUp = false,
  wearingHeadset = false,
  holdingKeycard = false,
  holdingPhone = false,
}: {
  x: number
  y: number
  scale?: number
  mood: 'lonely' | 'curious' | 'happy' | 'moved'
  lookRight?: boolean
  facingUp?: boolean
  wearingHeadset?: boolean
  holdingKeycard?: boolean
  holdingPhone?: boolean
}) {
  const scarfColor = mood === 'lonely' ? '#4a5f7a' : '#23735b'
  const eyeShiftX = lookRight ? 3 : 0
  const eyeShiftY = facingUp ? -2.2 : 0

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="fox-root">
        <ellipse cx="0" cy="49" rx="28" ry="6.5" fill="#04050a" opacity="0.4" />

        {/* Articulated Fluffy Tail */}
        <g className="fox-tail">
          <path
            d={
              mood === 'lonely'
                ? 'M-18 40 C-52 40 -54 14 -28 10 C-18 9 -12 22 -14 36 Z'
                : 'M-18 38 C-56 30 -56 -4 -28 -6 C-16 -6 -12 16 -14 34 Z'
            }
            fill="#df7835"
            stroke="#2f1a12"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d={
              mood === 'lonely'
                ? 'M-49 23 C-46 13 -36 10 -28 10 C-23 15 -26 24 -35 26 C-42 27 -47 26 -49 23 Z'
                : 'M-50 6 C-48 -4 -38 -7 -28 -6 C-23 1 -26 11 -35 14 C-42 15 -49 13 -50 6 Z'
            }
            fill="#fff5e6"
          />
        </g>

        <g className="fox-body">
          <path
            d="M-21 8 C-26 30 -21 46 -5 47 L11 47 C25 46 27 30 20 8 Z"
            fill="#e6823e"
            stroke="#2f1a12"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M-9 17 C-12 31 -10 44 2 45 C13 44 14 31 10 17 Z" fill="#fff6e8" />
          <ellipse cx="-8" cy="45" rx="6.5" ry="4" fill="#3a231b" />
          <ellipse cx="10" cy="45" rx="6.5" ry="4" fill="#3a231b" />

          <rect
            x="-21"
            y="6"
            width="42"
            height="10.5"
            rx="5.2"
            fill={scarfColor}
            stroke="#2f1a12"
            strokeWidth="2.3"
          />
          <g className="fox-scarf-tail">
            <path
              d="M6 15 L18 15 L22 36 L9 36 Z"
              fill={scarfColor}
              stroke="#2f1a12"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            {mood !== 'lonely' && (
              <>
                <line x1="8.5" y1="24" x2="19.5" y2="24" stroke="#f5d07a" strokeWidth="2.4" />
                <line x1="9.5" y1="30" x2="20.5" y2="30" stroke="#f5d07a" strokeWidth="1.8" />
              </>
            )}
          </g>

          {holdingKeycard && (
            <g className="fox-keycard" transform="translate(22 18)">
              <path
                d="M-6 4 Q6 3 16 1"
                fill="none"
                stroke="#e6823e"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M-6 4 Q6 3 16 1"
                fill="none"
                stroke="#2f1a12"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="24" cy="0" r="20" fill="#ffd97d" opacity="0.3" />
              <rect
                x="15"
                y="-8"
                width="18"
                height="13"
                rx="2.6"
                transform="rotate(-12 24 -1)"
                fill="#fff4cf"
                stroke="#d49d3e"
                strokeWidth="1.8"
              />
              <rect
                x="18"
                y="-4"
                width="5"
                height="4"
                rx="1"
                transform="rotate(-12 24 -1)"
                fill="#e2aa42"
              />
            </g>
          )}

          {holdingPhone && (
            <g transform="translate(18 22)">
              <rect
                x="-9"
                y="-6"
                width="20"
                height="13"
                rx="3"
                transform="rotate(-8 1 0)"
                fill="#182038"
                stroke="#f5d07a"
                strokeWidth="1.7"
              />
              <rect
                x="-6.5"
                y="-3.8"
                width="15"
                height="8.6"
                rx="1.5"
                transform="rotate(-8 1 0)"
                fill="#ffe5a3"
                opacity="0.78"
              />
            </g>
          )}
        </g>

        <g className="fox-head">
          <g className="fox-ear-l">
            <path
              d="M-21 -19 L-31 -49 L-5 -31 Z"
              fill="#e6823e"
              stroke="#2f1a12"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path d="M-19 -23 L-25 -40 L-10 -30 Z" fill="#f7c8a6" />
          </g>
          <g className="fox-ear-r">
            <path
              d="M21 -19 L31 -49 L5 -31 Z"
              fill="#e6823e"
              stroke="#2f1a12"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path d="M19 -23 L25 -40 L10 -30 Z" fill="#f7c8a6" />
          </g>

          <path
            d="M-30 -10 C-30 -31 -14 -38 0 -38 C14 -38 30 -31 30 -10 C30 7 16 14 0 14 C-16 14 -30 7 -30 -10 Z"
            fill="#e6823e"
            stroke="#2f1a12"
            strokeWidth="2.8"
          />
          <path
            d="M-28 -7 C-18 -9 -8 -5 0 2 C8 -5 18 -9 28 -7 C26 7 14 13 0 13 C-14 13 -26 7 -28 -7 Z"
            fill="#fff6e8"
          />

          {mood === 'lonely' ? (
            <g className="fox-eyes">
              <path d="M-15 -10 Q-10 -6.5 -5 -10" fill="none" stroke="#2c1910" strokeWidth="2.3" strokeLinecap="round" />
              <path d="M5 -10 Q10 -6.5 15 -10" fill="none" stroke="#2c1910" strokeWidth="2.3" strokeLinecap="round" />
            </g>
          ) : mood === 'happy' ? (
            <g className="fox-eyes">
              <path d="M-15 -9 Q-10 -15 -5 -9" fill="none" stroke="#2c1910" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M5 -9 Q10 -15 15 -9" fill="none" stroke="#2c1910" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          ) : (
            <g className="fox-eyes">
              <g className="fox-eye-open">
                <circle cx={-10 + eyeShiftX} cy={-10 + eyeShiftY} r="3.3" fill="#26150e" />
                <circle cx={10 + eyeShiftX} cy={-10 + eyeShiftY} r="3.3" fill="#26150e" />
                <circle cx={-11 + eyeShiftX} cy={-11.3 + eyeShiftY} r="1.25" fill="#fffdf5" />
                <circle cx={9 + eyeShiftX} cy={-11.3 + eyeShiftY} r="1.25" fill="#fffdf5" />
                {mood === 'moved' && (
                  <>
                    <circle cx={-8.8 + eyeShiftX} cy={-8.4 + eyeShiftY} r="0.9" fill="#d9f0ff" />
                    <circle cx={11.2 + eyeShiftX} cy={-8.4 + eyeShiftY} r="0.9" fill="#d9f0ff" />
                  </>
                )}
              </g>
              <g className="fox-eye-blink" opacity="0">
                <path d="M-14 -10 Q-10 -8 -6 -10" fill="none" stroke="#26150e" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M6 -10 Q10 -8 14 -10" fill="none" stroke="#26150e" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            </g>
          )}

          {mood !== 'lonely' && (
            <>
              <ellipse cx="-18" cy="-2.5" rx="4.5" ry="2.4" fill="#f39880" opacity="0.7" />
              <ellipse cx="18" cy="-2.5" rx="4.5" ry="2.4" fill="#f39880" opacity="0.7" />
            </>
          )}

          <ellipse cx="0" cy="-1.5" rx="3.2" ry="2.2" fill="#26150e" />
          <path d="M-4.5 2.5 Q0 6.8 4.5 2.5" fill="none" stroke="#26150e" strokeWidth="2" strokeLinecap="round" />

          {wearingHeadset && (
            <g>
              <path d="M-29 -12 C-31 -43 31 -43 29 -12" fill="none" stroke="#282d46" strokeWidth="4.4" strokeLinecap="round" />
              <rect x="-34" y="-18" width="9" height="17" rx="4.5" fill="#242942" stroke="#f5d07a" strokeWidth="1.5" />
              <rect x="25" y="-18" width="9" height="17" rx="4.5" fill="#242942" stroke="#f5d07a" strokeWidth="1.5" />
              <path d="M28 -6 Q24 5 12 6" fill="none" stroke="#373e5e" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="11" cy="6" r="2.7" fill="#5ce6b8" />
            </g>
          )}
        </g>
      </g>
    </g>
  )
}

/**
 * Articulated Little Bunny (Như Ngọc / bà chã / công chúa) SVG rig.
 */
function LittleBunnyRig({
  x,
  y,
  scale = 1,
  happyEyes = false,
  holdingPhone = false,
  facingUp = false,
  puzzled = false,
}: {
  x: number
  y: number
  scale?: number
  happyEyes?: boolean
  holdingPhone?: boolean
  facingUp?: boolean
  puzzled?: boolean
}) {
  const eyeShiftY = facingUp ? -2.2 : 0

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="bunny-root">
        <ellipse cx="0" cy="47" rx="24" ry="6" fill="#04050a" opacity="0.4" />
        <circle cx="19" cy="36" r="8.5" fill="#fff9f0" stroke="#2f1a12" strokeWidth="2.5" />

        <g className="bunny-body">
          <path
            d="M-19 8 C-23 27 -19 44 -4 45 L9 45 C22 44 24 27 18 8 Z"
            fill="#fff8ef"
            stroke="#2f1a12"
            strokeWidth="2.7"
            strokeLinejoin="round"
          />
          <ellipse cx="-7" cy="43.5" rx="5.5" ry="3.5" fill="#f3d8cf" stroke="#2f1a12" strokeWidth="1.8" />
          <ellipse cx="9" cy="43.5" rx="5.5" ry="3.5" fill="#f3d8cf" stroke="#2f1a12" strokeWidth="1.8" />

          <rect x="-19" y="4" width="38" height="10" rx="5" fill="#c9463f" stroke="#2f1a12" strokeWidth="2.2" />
          <g className="bunny-scarf-tail">
            <path d="M-15 12 L-5 12 L-8 33 L-18 33 Z" fill="#c9463f" stroke="#2f1a12" strokeWidth="2.2" strokeLinejoin="round" />
            <line x1="-16.5" y1="21" x2="-6.5" y2="21" stroke="#fff2d6" strokeWidth="2.2" />
            <line x1="-17.2" y1="27" x2="-7.2" y2="27" stroke="#f5d07a" strokeWidth="1.7" />
          </g>

          {holdingPhone && (
            <g transform="translate(-20 22)">
              <rect
                x="-11"
                y="-6"
                width="20"
                height="13"
                rx="3"
                transform="rotate(8 -1 0)"
                fill="#1d1832"
                stroke="#f5d07a"
                strokeWidth="1.7"
              />
              <rect
                x="-8.5"
                y="-3.8"
                width="15"
                height="8.6"
                rx="1.5"
                transform="rotate(8 -1 0)"
                fill="#ffbe98"
                opacity="0.82"
              />
            </g>
          )}
        </g>

        <g className="bunny-head">
          <g className="bunny-ear-l">
            <ellipse cx="-9.5" cy="-48" rx="8" ry="23" transform="rotate(-10 -9.5 -48)" fill="#fff8ef" stroke="#2f1a12" strokeWidth="2.7" />
            <ellipse cx="-9.5" cy="-47" rx="3.7" ry="14.5" transform="rotate(-10 -9.5 -47)" fill="#f3b6b0" />
          </g>
          <g className="bunny-ear-r">
            <ellipse cx="10.5" cy="-47" rx="8" ry="23" transform="rotate(11 10.5 -47)" fill="#fff8ef" stroke="#2f1a12" strokeWidth="2.7" />
            <ellipse cx="10.5" cy="-46" rx="3.7" ry="14.5" transform="rotate(11 10.5 -46)" fill="#f3b6b0" />
          </g>

          <ellipse cx="0" cy="-12" rx="25.5" ry="22.5" fill="#fff8ef" stroke="#2f1a12" strokeWidth="2.7" />

          {happyEyes ? (
            <g className="bunny-eyes">
              <path d="M-13 -13 Q-8.5 -19 -4 -13" fill="none" stroke="#26150e" strokeWidth="2.3" strokeLinecap="round" />
              <path d="M4 -13 Q8.5 -19 13 -13" fill="none" stroke="#26150e" strokeWidth="2.3" strokeLinecap="round" />
            </g>
          ) : (
            <g className="bunny-eyes">
              <g className="bunny-eye-open">
                <circle cx="-9" cy={-14 + eyeShiftY} r="2.8" fill="#26150e" />
                <circle cx="9" cy={-14 + eyeShiftY} r="2.8" fill="#26150e" />
                <circle cx="-9.9" cy={-15 + eyeShiftY} r="1.05" fill="#ffffff" />
                <circle cx="8.1" cy={-15 + eyeShiftY} r="1.05" fill="#ffffff" />
              </g>
              <g className="bunny-eye-blink" opacity="0">
                <path d="M-12.5 -14 Q-9 -12 -5.5 -14" fill="none" stroke="#26150e" strokeWidth="2.1" strokeLinecap="round" />
                <path d="M5.5 -14 Q9 -12 12.5 -14" fill="none" stroke="#26150e" strokeWidth="2.1" strokeLinecap="round" />
              </g>
            </g>
          )}

          <ellipse cx="-15.5" cy="-7.5" rx="4.4" ry="2.4" fill="#f3a49e" opacity="0.72" />
          <ellipse cx="15.5" cy="-7.5" rx="4.4" ry="2.4" fill="#f3a49e" opacity="0.72" />
          <ellipse cx="0" cy="-9" rx="2.6" ry="1.9" fill="#d97b79" />
          {puzzled ? (
            <circle cx="0" cy="-2.5" r="2.1" fill="none" stroke="#26150e" strokeWidth="1.7" />
          ) : (
            <path d="M-3.5 -3.8 Q0 -0.5 3.5 -3.8" fill="none" stroke="#26150e" strokeWidth="1.9" strokeLinecap="round" />
          )}
        </g>

        {puzzled && (
          <text x="24" y="-44" fill="#ffe5a3" fontSize="16" fontWeight="600" className="puzzled-mark">
            ?
          </text>
        )}
      </g>
    </g>
  )
}

function SilhouettePines({ color, opacity = 0.55 }: { color: string; opacity?: number }) {
  const trees = [
    { x: -240, y: 422, s: 1.15 },
    { x: -165, y: 418, s: 0.92 },
    { x: -85, y: 415, s: 1.25 },
    { x: -15, y: 422, s: 0.85 },
    { x: 42, y: 414, s: 1.05 },
    { x: 365, y: 416, s: 1.1 },
    { x: 432, y: 420, s: 0.9 },
    { x: 515, y: 416, s: 1.22 },
    { x: 605, y: 422, s: 0.96 },
    { x: 690, y: 418, s: 1.18 },
  ]
  return (
    <g fill={color} opacity={opacity}>
      {trees.map((t, i) => (
        <g key={i} transform={`translate(${t.x} ${t.y}) scale(${t.s})`}>
          <polygon points="0,-118 -26,-52 26,-52" />
          <polygon points="0,-86 -34,-18 34,-18" />
          <polygon points="0,-52 -42,24 42,24" />
        </g>
      ))}
    </g>
  )
}

/**
 * Unified rich animated SVG stage across all 9 chapters & Epilogue.
 */
function AnimatedVectorStage({
  sceneId,
  isEpilogue,
  stageRef,
}: {
  sceneId: StorySceneId | 'epilogue'
  isEpilogue: boolean
  stageRef: React.RefObject<SVGSVGElement | null>
}) {
  return (
    <svg
      ref={stageRef}
      viewBox="0 0 420 780"
      preserveAspectRatio="xMidYMid meet"
      className="pointer-events-none h-full w-full overflow-visible"
      role="img"
      aria-label="Khung cảnh hoạt họa câu chuyện của Linh và Như Ngọc"
    >
      <defs>
        <radialGradient id="v-moon-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8e0" stopOpacity="0.62" />
          <stop offset="42%" stopColor="#cfe0ff" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="v-cafe-window" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a1224" />
          <stop offset="56%" stopColor="#162642" />
          <stop offset="100%" stopColor="#243554" />
        </linearGradient>
        <radialGradient id="v-lamp-amber" cx="50%" cy="6%" r="86%">
          <stop offset="0%" stopColor="#ffdfa0" stopOpacity="0.44" />
          <stop offset="50%" stopColor="#d99442" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="v-matcha" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f7f2e0" />
          <stop offset="28%" stopColor="#a0cc7a" />
          <stop offset="100%" stopColor="#437840" />
        </linearGradient>
        <radialGradient id="v-phone-cone" cx="50%" cy="85%" r="75%">
          <stop offset="0%" stopColor="#a8ceff" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#6c9ce6" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="v-ground-cold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b2942" />
          <stop offset="42%" stopColor="#11192c" />
          <stop offset="100%" stopColor="#05070e" />
        </linearGradient>
        <radialGradient id="v-gold-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffdc82" stopOpacity="0.48" />
          <stop offset="50%" stopColor="#e59a3a" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="v-sunset-orb" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff3c4" stopOpacity="0.88" />
          <stop offset="32%" stopColor="#ffbc6e" stopOpacity="0.48" />
          <stop offset="68%" stopColor="#e37b64" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="v-gaming-aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd97d" stopOpacity="0.34" />
          <stop offset="52%" stopColor="#8359d6" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="v-warm-bloom" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#ec8372" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="v-star-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fffbe4" stopOpacity="0.95" />
          <stop offset="32%" stopColor="#f5d07a" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="v-aurora-1" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#278c6a" stopOpacity="0" />
          <stop offset="32%" stopColor="#35a87e" stopOpacity="0.24" />
          <stop offset="68%" stopColor="#f5d07a" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#f5d07a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="v-aurora-2" x1="1" y1="0" x2="0" y2="0.5">
          <stop offset="0%" stopColor="#f5d07a" stopOpacity="0" />
          <stop offset="45%" stopColor="#e9b456" stopOpacity="0.22" />
          <stop offset="78%" stopColor="#9c5bb5" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#9c5bb5" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="v-elev-inside" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe5a3" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#8c5f28" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id="v-sea-shimmer" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1b2b52" />
          <stop offset="50%" stopColor="#273e6e" />
          <stop offset="100%" stopColor="#162344" />
        </linearGradient>
        <linearGradient id="v-ground-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#26202e" />
          <stop offset="44%" stopColor="#13101b" />
          <stop offset="100%" stopColor="#05050a" />
        </linearGradient>
        <clipPath id="elev-door-clip">
          <rect x="-46" y="-68" width="92" height="136" rx="10" />
        </clipPath>
        <clipPath id="cafe-win-clip">
          <rect x="134" y="114" width="262" height="260" rx="20" />
        </clipPath>
        <clipPath id="dorm-win-clip">
          <rect x="30" y="132" width="136" height="190" rx="14" />
        </clipPath>
      </defs>

      <g className="scene-camera">
        {sceneId !== 'cafe_matcha' && sceneId !== 'midnight_room' && (
          <g className="sky-stars">
            {SKY_STARS.map((s, idx) => (
              <circle key={idx} className="twinkle-star" cx={s.x} cy={s.y} r={s.r} fill="#fff2cf" opacity={s.o} />
            ))}
          </g>
        )}

        {/* ===================== SCENE 0: PROLOGUE ===================== */}
        {sceneId === 'prologue' && (
          <g>
            <g transform="translate(298 152)">
              <circle cx="0" cy="0" r="92" fill="url(#v-moon-glow)" />
              <path d="M-8 -30 A31 31 0 1 0 26 16 A24 24 0 1 1 -8 -30 Z" fill="#fff4d2" opacity="0.92" />
            </g>

            {/* Golden heart-loop constellation ribbon drawing across the winter sky */}
            <path
              className="draw-stroke"
              pathLength={1}
              d="M-30 214 C52 172 122 136 186 170 C248 202 264 246 210 276 C154 246 170 200 232 168 C300 132 368 170 458 142"
              fill="none"
              stroke="#f5d07a"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeOpacity="0.68"
            />
            <g className="constellation-dots" fill="#fff4cf">
              <circle cx="96" cy="160" r="2.6" />
              <circle cx="186" cy="170" r="3" />
              <circle cx="210" cy="276" r="3.4" />
              <circle cx="232" cy="168" r="3" />
              <circle cx="334" cy="156" r="2.6" />
            </g>

            <SilhouettePines color="#0d1529" opacity={0.78} />
            <path d="M-360 454 Q-80 400 210 426 T780 454 L780 940 L-360 940 Z" fill="url(#v-ground-cold)" />
            <LittleFoxRig x={210} y={390} scale={0.98} mood="curious" facingUp />
          </g>
        )}

        {/* ===================== SCENE 1: SAIGON RAINY CAFÉ & ICED MATCHA ===================== */}
        {sceneId === 'cafe_matcha' && (
          <g>
            {/* Cozy dark timber café interior wall across panoramic bleed */}
            <rect x="-360" y="0" width="1140" height="440" fill="#18151d" opacity="0.72" />

            {/* Large Rainy Saigon Window overlooking wet street, motorbikes & umbrella couple */}
            <rect x="130" y="110" width="270" height="268" rx="22" fill="#0b101d" stroke="#423947" strokeWidth="4" />
            <g clipPath="url(#cafe-win-clip)">
              <rect x="134" y="114" width="262" height="260" fill="url(#v-cafe-window)" />

              {/* Warm blurred Saigon night streetlights */}
              <circle cx="182" cy="204" r="28" fill="#ffd48a" opacity="0.2" />
              <circle cx="348" cy="182" r="34" fill="#f5a976" opacity="0.18" />
              <circle cx="272" cy="236" r="20" fill="#9bc2ff" opacity="0.15" />

              {/* Wet Saigon street & reflective puddle streaks */}
              <rect x="134" y="330" width="262" height="48" fill="#0c1324" />
              <ellipse cx="182" cy="354" rx="26" ry="5" fill="#ffd48a" opacity="0.16" />
              <ellipse cx="334" cy="358" rx="34" ry="5" fill="#f5a976" opacity="0.14" />

              {/* Distant passing Saigon motorbike headlight gliding across wet street */}
              <g className="passing-bike" opacity="0.48">
                <ellipse cx="215" cy="336" rx="18" ry="5" fill="#ffe6a8" opacity="0.45" />
                <circle cx="204" cy="322" r="5" fill="#090e1c" />
                <path d="M196 336 L216 336 L212 325 L200 326 Z" fill="#090e1c" />
                <circle cx="220" cy="331" r="2.8" fill="#fff5cc" />
              </g>

              {/* Distant silhouetted couple walking together under an umbrella */}
              <g className="passing-couple" opacity="0.42" fill="#070c18">
                <path d="M276 286 Q312 258 348 286 Z" />
                <line x1="312" y1="272" x2="312" y2="324" stroke="#070c18" strokeWidth="2.4" />
                <circle cx="300" cy="300" r="7.5" />
                <path d="M290 310 Q300 306 309 312 L307 350 L292 350 Z" />
                <circle cx="322" cy="304" r="6.8" />
                <path d="M313 313 Q322 309 330 314 L329 350 L315 350 Z" />
              </g>

              {/* Subtle window glass panes */}
              <line x1="265" y1="114" x2="265" y2="374" stroke="#28354f" strokeWidth="2.5" opacity="0.6" />
              <line x1="134" y1="258" x2="396" y2="258" stroke="#28354f" strokeWidth="2" opacity="0.45" />
            </g>

            {/* Swaying Warm Edison Pendant Lamp casting volumetric amber cone over Fox & Matcha */}
            <g className="cafe-lamp" transform="translate(86 80)">
              <line x1="0" y1="0" x2="0" y2="56" stroke="#3c333b" strokeWidth="2.4" />
              <polygon points="0,66 -92,298 118,298" fill="url(#v-lamp-amber)" />
              <path d="M-24 68 Q0 46 24 68 Z" fill="#4f3b2c" stroke="#211815" strokeWidth="2" />
              <ellipse cx="0" cy="70" rx="14" ry="5" fill="#fff0c2" opacity="0.92" />
              <circle cx="0" cy="72" r="5" fill="#ffdf8e" />
            </g>

            {/* Warm Mahogany Café Counter spanning panoramic bleed */}
            <rect x="-360" y="378" width="1140" height="22" fill="#463128" />
            <rect x="-360" y="398" width="1140" height="542" fill="#181216" />
            <line x1="-360" y1="378" x2="780" y2="378" stroke="#7c5746" strokeWidth="2.2" opacity="0.72" />

            {/* Lonely Little Fox sitting alone at the counter gazing softly at the rain */}
            <LittleFoxRig x={126} y={338} scale={1.05} mood="lonely" />

            {/* Iced Green Matcha Latte Glass (detailed cream swirl + ice cubes + straw) */}
            <g transform="translate(242 344)">
              <line x1="4" y1="-26" x2="-4" y2="10" stroke="#ecf2ea" strokeWidth="3" strokeLinecap="round" />
              <path
                d="M-16 -10 L16 -10 L12 34 Q11 37 7 37 L-7 37 Q-11 37 -12 34 Z"
                fill="url(#v-matcha)"
                stroke="#dce8d6"
                strokeOpacity="0.7"
                strokeWidth="1.8"
              />
              <rect x="-10" y="-4" width="7.5" height="6.5" rx="1.6" fill="#ffffff" opacity="0.58" transform="rotate(-8 -6 -1)" />
              <rect x="2" y="-2" width="7.5" height="6.5" rx="1.6" fill="#ffffff" opacity="0.48" transform="rotate(11 5 1)" />
              <ellipse cx="0" cy="-10" rx="16" ry="3.4" fill="#f7f2e3" stroke="#d4decb" strokeWidth="1.2" />
            </g>

            {/* Open Study Notebook + Pen on Wooden Counter */}
            <g transform="translate(324 378)">
              <path d="M-30 6 L0 -4 L30 6 L0 16 Z" fill="#e6decb" opacity="0.88" stroke="#635348" strokeWidth="1.2" />
              <line x1="0" y1="-4" x2="0" y2="16" stroke="#8f7e70" strokeWidth="1.3" />
              <line x1="-18" y1="3" x2="-5" y2="7" stroke="#9e8f80" strokeWidth="1.2" />
              <line x1="6" y1="3" x2="19" y2="7" stroke="#9e8f80" strokeWidth="1.2" />
            </g>
          </g>
        )}

        {/* ===================== SCENE 2: KTX DORM BEDROOM AT 01:05 AM ===================== */}
        {sceneId === 'midnight_room' && (
          <g>
            {/* Quiet midnight dorm wall */}
            <rect x="-360" y="0" width="1140" height="440" fill="#0d1324" opacity="0.75" />

            {/* Rain-Streaked Dorm Balcony Window on the Left */}
            <rect x="26" y="128" width="144" height="198" rx="16" fill="#070c18" stroke="#2c3b5c" strokeWidth="3.5" />
            <g clipPath="url(#dorm-win-clip)">
              <rect x="30" y="132" width="136" height="190" fill="#0c162c" />
              {/* Distant KTX campus buildings & blurry midnight bokeh */}
              <rect x="38" y="216" width="38" height="106" fill="#15213d" />
              <rect x="88" y="196" width="48" height="126" fill="#182747" />
              <circle cx="58" cy="242" r="9" fill="#ffd98a" opacity="0.22" />
              <circle cx="114" cy="224" r="11" fill="#82c0ff" opacity="0.22" />
              <rect x="102" y="248" width="6" height="8" rx="1" fill="#ffe19e" opacity="0.45" />
              <rect x="118" y="264" width="6" height="8" rx="1" fill="#ffe19e" opacity="0.35" />
              <line x1="98" y1="132" x2="98" y2="322" stroke="#243352" strokeWidth="2.4" />
            </g>
            {/* Draped dark bedroom curtain beside window */}
            <path d="M160 124 Q174 220 166 336 L192 336 Q198 220 186 124 Z" fill="#16213b" opacity="0.88" />

            {/* Background Dorm Study Desk, Bookshelf & Switched-Off Lamp (Right) */}
            <g opacity="0.72">
              <rect x="288" y="164" width="82" height="14" rx="2" fill="#1c2742" />
              <rect x="296" y="142" width="12" height="22" rx="1" fill="#2c3d63" />
              <rect x="311" y="146" width="10" height="18" rx="1" fill="#3a4c75" />
              <rect x="324" y="140" width="13" height="24" rx="1" fill="#253457" />
              {/* Desk surface & off desk lamp */}
              <rect x="274" y="308" width="118" height="10" rx="2" fill="#1b2640" />
              <line x1="338" y1="308" x2="324" y2="262" stroke="#2e3f63" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M312 266 Q324 252 336 266 Z" fill="#283759" />
            </g>

            {/* Drifting heavy midnight overthinking cloud wisps above Fox */}
            <g className="thought-clouds" fill="#6f8ec2" opacity="0.22">
              <ellipse cx="222" cy="196" rx="46" ry="16" />
              <ellipse cx="256" cy="206" rx="34" ry="13" />
              <circle cx="212" cy="236" r="7" />
              <circle cx="204" cy="254" r="4.5" />
            </g>

            {/* Cozy Dark Dorm Bed, Headboard & Pillow spanning panoramic foreground */}
            <rect x="66" y="314" width="286" height="72" rx="14" fill="#1a243d" stroke="#273557" strokeWidth="2.5" />
            <ellipse cx="164" cy="356" rx="54" ry="24" fill="#243354" />
            <path d="M-360 392 Q210 364 780 392 L780 940 L-360 940 Z" fill="#141d33" />
            <path d="M-360 412 Q210 388 780 412 L780 940 L-360 940 Z" fill="#0d1324" opacity="0.82" />

            {/* Soft Blue-White Flickering Smartphone Screen Cone Lighting Up Fox's Face */}
            <ellipse className="dorm-phone-glow" cx="228" cy="336" rx="82" ry="64" fill="url(#v-phone-cone)" />

            {/* Curled-up Lonely Little Fox on Bed Scrolling Late-Night Comics */}
            <LittleFoxRig x={198} y={336} scale={1.06} mood="lonely" />

            {/* Glowing Smartphone held up in front of Fox with tiny comic-scroll light bars */}
            <g transform="translate(242 350) rotate(-14)">
              <rect x="-11" y="-16" width="22" height="32" rx="4.5" fill="#16213b" stroke="#9ec4ff" strokeWidth="1.8" />
              <rect x="-8" y="-12" width="16" height="24" rx="2" fill="#82b4ff" opacity="0.72" />
              <rect className="comic-bar" x="-6" y="-8" width="12" height="5" rx="1" fill="#ffffff" opacity="0.65" />
              <rect className="comic-bar" x="-6" y="0" width="12" height="6" rx="1" fill="#dbeaff" opacity="0.52" />
            </g>
          </g>
        )}

        {/* ===================== SCENE 3: SAIGON ELEVATOR & KEYCARD ===================== */}
        {sceneId === 'saigon_lobby' && (
          <g>
            {/* Saigon Midnight Skyline */}
            <g fill="#141428" opacity="0.88">
              <rect x="-260" y="280" width="70" height="160" />
              <rect x="-175" y="242" width="60" height="200" />
              <rect x="-90" y="272" width="76" height="170" />
              <rect x="10" y="254" width="54" height="186" />
              <rect x="74" y="222" width="62" height="218" />
              <polygon points="318,158 330,158 338,440 310,440" />
              <rect x="352" y="244" width="58" height="196" />
              <rect x="430" y="266" width="68" height="174" />
              <rect x="520" y="232" width="72" height="208" />
            </g>
            <g fill="#ffd98a" opacity="0.45">
              <rect x="88" y="244" width="6" height="8" rx="1" />
              <rect x="106" y="262" width="6" height="8" rx="1" />
              <rect x="88" y="284" width="6" height="8" rx="1" />
              <rect x="321" y="206" width="6" height="8" rx="1" />
              <rect x="366" y="268" width="6" height="8" rx="1" />
              <rect x="382" y="292" width="6" height="8" rx="1" />
            </g>

            {/* Starry Time Arc -> Floating TikTok Bubble */}
            <path
              className="draw-stroke"
              pathLength={1}
              d="M54 202 C108 130 190 120 260 154"
              fill="none"
              stroke="#f5d07a"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.68"
            />
            <text x="148" y="130" textAnchor="middle" fill="#f5d07a" fontSize="11.5" fontWeight="500" letterSpacing="1.4" opacity="0.9">
              1,5 năm sau...
            </text>
            <g transform="translate(264 176)">
              <g className="tiktok-bubble">
                <rect x="-102" y="-22" width="204" height="44" rx="16" fill="#141326" fillOpacity="0.92" stroke="#f5d07a" strokeOpacity="0.54" strokeWidth="1.3" />
                <circle cx="-78" cy="0" r="11" fill="#231f3a" stroke="#6ee7d8" strokeWidth="1.2" />
                <text x="-78" y="4.5" textAnchor="middle" fill="#fff5d8" fontSize="12">♪</text>
                <text x="-58" y="-3" fill="#f5d07a" fontSize="9.5" fontWeight="600" letterSpacing="0.8">TIKTOK • NHƯ NGỌC</text>
                <text x="-58" y="11" fill="#fff4dd" fontSize="11.5">“Dạo này anh khỏe không?”</text>
              </g>
            </g>

            <path d="M-360 416 Q210 406 780 416 L780 940 L-360 940 Z" fill="#191628" />

            {/* Animated Sliding Glass Elevator Doors + Glowing Floor Indicator */}
            <g transform="translate(210 314)">
              <circle className="door-glow" cx="0" cy="18" r="108" fill="url(#v-gold-halo)" opacity="0" />
              {/* Digital floor display above elevator */}
              <rect x="-24" y="-88" width="48" height="16" rx="5" fill="#121424" stroke="#f5d07a" strokeOpacity="0.48" strokeWidth="1.1" />
              <text x="0" y="-76.5" textAnchor="middle" fill="#ffe299" fontSize="9.5" fontWeight="600" letterSpacing="1.5">
                ▲ 12
              </text>
              {/* Warm golden interior revealed as doors slide open! */}
              <g clipPath="url(#elev-door-clip)">
                <rect x="-46" y="-68" width="92" height="136" fill="url(#v-elev-inside)" />
                {/* Sliding Left & Right Doors */}
                <rect className="elev-door-l" x="-46" y="-68" width="46" height="136" fill="#1f2540" fillOpacity="0.88" stroke="#f5d07a" strokeOpacity="0.35" strokeWidth="1.2" />
                <rect className="elev-door-r" x="0" y="-68" width="46" height="136" fill="#1f2540" fillOpacity="0.88" stroke="#f5d07a" strokeOpacity="0.35" strokeWidth="1.2" />
              </g>
              <rect x="-46" y="-68" width="92" height="136" rx="10" fill="none" stroke="#f5d07a" strokeOpacity="0.48" strokeWidth="2" />
              {/* Card Reader Pad */}
              <rect x="-64" y="-6" width="13" height="24" rx="3" fill="#202438" stroke="#7d8aa8" strokeWidth="1.2" />
              <circle className="reader-led" cx="-57.5" cy="2" r="3.2" fill="#5ce6a4" />
            </g>

            <g className="fox-approach">
              <LittleFoxRig x={124} y={350} scale={1.02} mood="curious" lookRight holdingKeycard />
            </g>
            <LittleBunnyRig x={294} y={354} scale={1.02} puzzled />
          </g>
        )}

        {/* ===================== SCENE 4: TORO SSS & LIVE VOICE MIC ===================== */}
        {sceneId === 'toro_mic' && (
          <g>
            <circle cx="210" cy="224" r="215" fill="url(#v-gaming-aura)" />

            <g transform="translate(210 152)">
              <g className="sss-badge">
                <circle cx="0" cy="0" r="64" fill="url(#v-gold-halo)" opacity="0.68" />
                <path d="M-24 -28 C-40 -40 -40 -56 -22 -60 C-26 -49 -22 -40 -12 -34 Z" fill="#f5d07a" stroke="#fff4d2" strokeWidth="1.2" />
                <path d="M24 -28 C40 -40 40 -56 22 -60 C26 -49 22 -40 12 -34 Z" fill="#f5d07a" stroke="#fff4d2" strokeWidth="1.2" />
                <polygon points="0,-38 34,-21 34,15 0,38 -34,15 -34,-21" fill="#1d1838" stroke="#ffd97d" strokeWidth="2.4" />
                <polygon points="0,-30 26,-16 26,11 0,29 -26,11 -26,-16" fill="none" stroke="#ffd97d" strokeOpacity="0.4" strokeWidth="1.2" />
                <text x="0" y="9" textAnchor="middle" fill="#fff1be" fontSize="23" fontWeight="700" letterSpacing="2">SSS</text>
                <rect x="-74" y="45" width="148" height="25" rx="12.5" fill="#16142e" fillOpacity="0.9" stroke="#f5d07a" strokeOpacity="0.45" strokeWidth="1.1" />
                <text x="0" y="61.5" textAnchor="middle" fill="#f8e6be" fontSize="11" fontWeight="500">Toro SSS • Bật mic 🎙️</text>
              </g>
            </g>

            {/* Live Animated 7-Bar Mic Audio Equalizer Pulse Between Them */}
            <g transform="translate(210 278)">
              {[-24, -16, -8, 0, 8, 16, 24].map((bx, i) => (
                <rect
                  key={i}
                  className="mic-eq-bar"
                  x={bx - 2}
                  y="-12"
                  width="4"
                  height="24"
                  rx="2"
                  fill={i % 2 === 0 ? '#ffd97d' : '#ffad96'}
                  opacity="0.88"
                />
              ))}
            </g>

            {/* Voice Wave Arcs */}
            <g fill="none" strokeLinecap="round">
              <path className="mic-wave-bunny" d="M246 312 Q236 326 246 340" stroke="#ffb88c" strokeWidth="2.4" />
              <path className="mic-wave-bunny" d="M234 302 Q220 326 234 350" stroke="#ffd97d" strokeWidth="2.1" />
              <path className="mic-wave-fox" d="M174 312 Q184 326 174 340" stroke="#6ee7c0" strokeWidth="2.4" />
              <path className="mic-wave-fox" d="M186 302 Q200 326 186 350" stroke="#f5d07a" strokeWidth="2.0" />
            </g>

            <path d="M-360 402 Q210 382 780 402 L780 940 L-360 940 Z" fill="#141128" />
            <LittleFoxRig x={116} y={336} scale={1.0} mood="curious" lookRight wearingHeadset holdingPhone />
            <LittleBunnyRig x={304} y={340} scale={1.0} happyEyes holdingPhone />
          </g>
        )}

        {/* ===================== SCENE 5: 15:51 · 3/12 GOLDEN SUNSET BREAKTHROUGH ===================== */}
        {sceneId === 'dec_third_quote' && (
          <g>
            {/* Radiant Golden-Hour Sun bursting through parting dark clouds! */}
            <g transform="translate(210 198)">
              <circle className="sunset-glow" cx="0" cy="0" r="175" fill="url(#v-sunset-orb)" />
            </g>
            {/* Parting Rain Clouds sliding away left & right via GSAP */}
            <g className="cloud-part-l" fill="#1c192b" opacity="0.72">
              <ellipse cx="48" cy="156" rx="88" ry="34" />
              <ellipse cx="105" cy="172" rx="64" ry="26" />
            </g>
            <g className="cloud-part-r" fill="#1c192b" opacity="0.72">
              <ellipse cx="372" cy="152" rx="92" ry="35" />
              <ellipse cx="315" cy="170" rx="62" ry="25" />
            </g>

            {/* Dorm Balcony Railings overlooking Golden Twilight */}
            <path d="M-360 412 L780 412 L780 940 L-360 940 Z" fill="#19131e" />
            <line x1="-360" y1="364" x2="780" y2="364" stroke="#4a3846" strokeWidth="3.5" />
            {[-40, 20, 80, 140, 200, 260, 320, 380, 440].map((rx) => (
              <line key={rx} x1={rx} y1="364" x2={rx} y2="412" stroke="#3a2c38" strokeWidth="2.4" />
            ))}

            {/* Deeply moved Fox holding glowing phone with glistening eyes */}
            <LittleFoxRig x={210} y={356} scale={1.0} mood="moved" holdingPhone />
          </g>
        )}

        {/* ===================== SCENE 5B: 19:02 · 06/12 TURNING POINT ("NHƯNG EM MUỐN ANH LÀ CƠ HỘI") ===================== */}
        {sceneId === 'dec_sixth_choice' && (
          <g>
            {/* Warm rose-gold promise halo blooming between Fox & Bunny */}
            <g transform="translate(210 306)">
              <circle className="sixth-halo" cx="0" cy="0" r="132" fill="url(#v-warm-bloom)" />
            </g>

            {/* Golden heart-arc connecting Fox's paw & Bunny's paw across the night */}
            <path
              className="draw-stroke"
              pathLength={1}
              d="M154 316 C178 274 242 274 266 316"
              fill="none"
              stroke="#ffd97d"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeOpacity="0.82"
            />

            {/* Floating glowing golden-rose heart pulsing gently right between them */}
            <g transform="translate(210 288)">
              <g className="sixth-heart">
                <circle cx="0" cy="-3" r="22" fill="#ff9eb0" opacity="0.22" />
                <path
                  d="M0 8 C-7.5 1.8 -14 -2.8 -14 -8.2 C-14 -12.4 -10.6 -15.2 -6.5 -15.2 C-3.2 -15.2 -1 -13.1 0 -11 C1 -13.1 3.2 -15.2 6.5 -15.2 C10.6 -15.2 14 -12.4 14 -8.2 C14 -2.8 7.5 1.8 0 8 Z"
                  fill="#ff9eb0"
                  stroke="#ffe6ad"
                  strokeWidth="1.2"
                />
              </g>
            </g>

            {/* Starlit twilight ground positioned cleanly above lower-third narration */}
            <path d="M-360 374 Q210 352 780 374 L780 940 L-360 940 Z" fill="#1e1326" />

            {/* Fox & Bunny leaning warmly toward each other on their 37-minute Dec 6 call */}
            <LittleFoxRig x={148} y={322} scale={0.82} mood="happy" lookRight holdingPhone />
            <LittleBunnyRig x={272} y={324} scale={0.82} happyEyes holdingPhone />
          </g>
        )}

        {/* ===================== SCENE 6: EVERYDAY WARMTH & REAL INSIDE-JOKE MESSAGES ===================== */}
        {sceneId === 'everyday_warmth' && (
          <g>
            <circle cx="210" cy="272" r="220" fill="url(#v-warm-bloom)" />

            <g>
              <path className="draw-stroke" pathLength={1} d="M-120 96 Q80 128 210 106 T540 92" fill="none" stroke="#f5d07a" strokeOpacity="0.45" strokeWidth="1.5" />
              {[34, 92, 152, 210, 270, 328, 386].map((bx, i) => (
                <g key={i} transform={`translate(${bx} ${106 + (i % 2) * 6})`}>
                  <g className="fairy-bulb">
                    <circle cx="0" cy="5" r="11" fill="#ffd97d" opacity="0.2" />
                    <circle cx="0" cy="5" r="3.5" fill="#fff3c4" />
                  </g>
                </g>
              ))}
            </g>

            {/* 4 REAL Iconic Messages & Inside Jokes from their Messenger export */}
            <g transform="translate(154 146)">
              <g className="chat-lantern-1">
                <rect x="-122" y="-15" width="244" height="30" rx="15" fill="#1f1122" fillOpacity="0.88" stroke="#f5d07a" strokeOpacity="0.46" strokeWidth="1.2" />
                <text x="0" y="4" textAnchor="middle" fill="#fff3d6" fontSize="10.6">“Ghen với con mèo • Đi yêu con mèo đi!” 🐱</text>
              </g>
            </g>
            <g transform="translate(260 182)">
              <g className="chat-lantern-2">
                <rect x="-126" y="-15" width="252" height="30" rx="15" fill="#221324" fillOpacity="0.88" stroke="#f5b895" strokeOpacity="0.48" strokeWidth="1.2" />
                <text x="0" y="4" textAnchor="middle" fill="#fff3d6" fontSize="10.6">“/im lặng bà xã dễ thưn quá” · 01:24 🌙</text>
              </g>
            </g>
            <g transform="translate(168 218)">
              <g className="chat-lantern-3">
                <rect x="-128" y="-16" width="256" height="32" rx="16" fill="#2a1426" fillOpacity="0.92" stroke="#ffd97d" strokeOpacity="0.54" strokeWidth="1.3" />
                <text x="0" y="4" textAnchor="middle" fill="#fff6df" fontSize="10.6" fontWeight="500">“Chắc e đập cty anh luôn quá” · 11:37 😆</text>
              </g>
            </g>
            <g transform="translate(274 254)">
              <g className="chat-lantern-4">
                <rect x="-104" y="-15" width="208" height="30" rx="15" fill="#311728" fillOpacity="0.92" stroke="#ffad9e" strokeOpacity="0.58" strokeWidth="1.3" />
                <text x="0" y="4" textAnchor="middle" fill="#fff5de" fontSize="10.8">“Em iuuuuuu anh hihi 🥺” · 07/12</text>
              </g>
            </g>

            {/* Open study notebook & glowing call ribbon between them */}
            <path className="draw-stroke" pathLength={1} d="M150 338 Q210 302 270 338" fill="none" stroke="#ffd97d" strokeWidth="1.7" strokeOpacity="0.72" />
            <path d="M-360 382 Q-40 356 210 368 T780 382 L780 940 L-360 940 Z" fill="#261321" />
            <g transform="translate(210 358)">
              <path d="M-22 5 L0 -2 L22 5 L0 12 Z" fill="#f2e6d5" opacity="0.82" />
              <line x1="0" y1="-2" x2="0" y2="12" stroke="#9e8772" strokeWidth="1.2" />
            </g>

            <LittleFoxRig x={128} y={326} scale={0.82} mood="happy" holdingPhone />
            <LittleBunnyRig x={292} y={329} scale={0.82} happyEyes holdingPhone />
          </g>
        )}

        {/* ===================== SCENE 6B: LOVE WRAPPED — REAL NUMBERS (29/11 – 09/12) ===================== */}
        {sceneId === 'our_numbers' && (
          <g>
            {/* Subtle golden celestial rings behind the Love Wrapped stat cards */}
            <g transform="translate(210 250)">
              <circle cx="0" cy="0" r="190" fill="url(#v-gold-halo)" opacity="0.42" />
              <circle
                className="wrapped-ring-1"
                cx="0"
                cy="0"
                r="142"
                fill="none"
                stroke="#f5d07a"
                strokeOpacity="0.18"
                strokeWidth="1.1"
                strokeDasharray="4 8"
              />
              <circle
                className="wrapped-ring-2"
                cx="0"
                cy="0"
                r="102"
                fill="none"
                stroke="#ffe9b3"
                strokeOpacity="0.14"
                strokeWidth="1"
              />
            </g>
            <SilhouettePines color="#141222" opacity={0.45} />
            <path d="M-360 462 Q210 434 780 462 L780 940 L-360 940 Z" fill="url(#v-ground-gold)" />
          </g>
        )}

        {/* ===================== SCENE 7: KTX KHU A TP.HCM <-> ĐÔNG NINH KHÁNH HÒA ===================== */}
        {sceneId === 'long_distance' && (
          <g>
            {/* Glowing full crescent moon in upper center sky */}
            <g transform="translate(210 128)">
              <circle cx="0" cy="0" r="56" fill="url(#v-gold-halo)" opacity="0.55" />
              <path d="M-6 -20 A21 21 0 1 0 18 11 A16 16 0 1 1 -6 -20 Z" fill="#fff4d2" opacity="0.92" />
            </g>

            {/* Left Horizon: KTX Khu A ĐHQG TP.HCM Dormitory Silhouette */}
            <g fill="#121833">
              <rect x="-120" y="302" width="66" height="120" />
              <rect x="-42" y="278" width="76" height="144" rx="3" />
              <rect x="44" y="262" width="84" height="160" rx="3" />
              <rect x="136" y="314" width="44" height="108" />
            </g>
            {/* Warm lit KTX Dorm Windows */}
            <g fill="#ffd98a" opacity="0.5">
              {[56, 74, 92, 110].map((wx) =>
                [282, 302, 322].map((wy) => <rect key={`${wx}-${wy}`} x={wx} y={wy} width="8" height="9" rx="1" />),
              )}
            </g>

            {/* Right Horizon: Serene Moonlit Coastal Đông Ninh, Khánh Hòa + Shimmering Sea */}
            <path d="M235 418 Q315 352 440 368 T780 398 L780 440 L235 440 Z" fill="#141e3c" />
            <rect x="215" y="406" width="565" height="26" fill="url(#v-sea-shimmer)" opacity="0.72" />
            {/* Tiny coastal lighthouse/home lights */}
            <g fill="#ffe29e" opacity="0.75">
              <circle cx="290" cy="382" r="2.2" />
              <circle cx="322" cy="374" r="2.5" />
              <circle cx="352" cy="386" r="2.2" />
              <circle cx="380" cy="378" r="2.0" />
            </g>

            {/* Arching Golden Starlight Bridge connecting Saigon <-> Khánh Hòa */}
            <path
              className="draw-stroke"
              pathLength={1}
              d="M110 342 Q210 186 312 344"
              fill="none"
              stroke="#ffd97d"
              strokeWidth="2"
              strokeDasharray="4 6"
              strokeOpacity="0.82"
            />

            {/* Animated Glowing Paper Airplane flying smoothly across the distance! */}
            <g className="paper-plane" transform="translate(210 250)">
              <circle cx="0" cy="0" r="16" fill="#ffd97d" opacity="0.28" />
              <polygon points="-14,6 15,-2 -10,-9 -5,-1" fill="#fff7dd" stroke="#d49d3e" strokeWidth="1.2" />
              <line x1="-5" y1="-1" x2="15" y2="-2" stroke="#d49d3e" strokeWidth="1" />
            </g>

            {/* Foreground Silhouetted Crests */}
            <path d="M-360 426 Q80 392 210 426 T780 426 L780 940 L-360 940 Z" fill="#0d1122" />

            {/* Fox on Left (KTX Khu A) & Bunny on Right (Đông Ninh) gazing across the sky */}
            <LittleFoxRig x={104} y={366} scale={0.92} mood="happy" lookRight facingUp />
            <LittleBunnyRig x={316} y={370} scale={0.92} happyEyes facingUp />
          </g>
        )}

        {/* ===================== SCENE 8 (CHRISTMAS PROMISE) & EPILOGUE ===================== */}
        {(sceneId === 'christmas_promise' || isEpilogue) && (
          <g>
            <g className="aurora-band">
              <path d="M-320 172 Q-40 96 210 152 T760 122 L760 248 Q420 192 210 236 T-320 264 Z" fill="url(#v-aurora-1)" />
              <path d="M-320 132 Q40 208 270 126 T760 190 L760 272 Q390 222 180 256 T-320 214 Z" fill="url(#v-aurora-2)" />
            </g>

            {!isEpilogue && (
              <>
                <path className="draw-stroke" pathLength={1} d="M126 374 C102 282 284 252 210 156" fill="none" stroke="#f5d07a" strokeOpacity="0.48" strokeWidth="1.6" strokeDasharray="4 6" />
                <path className="draw-stroke" pathLength={1} d="M294 374 C318 282 136 252 210 156" fill="none" stroke="#ffe7a3" strokeOpacity="0.42" strokeWidth="1.4" strokeDasharray="3 7" />
              </>
            )}

            <g transform={isEpilogue ? 'translate(210 82) scale(0.58)' : 'translate(210 148)'}>
              <g className="hero-star">
                <circle className="star-halo-pulse" cx="0" cy="0" r="84" fill="url(#v-star-halo)" />
                <line x1="-54" y1="0" x2="54" y2="0" stroke="#fff7dc" strokeOpacity="0.5" strokeWidth="1.2" />
                <line x1="0" y1="-54" x2="0" y2="54" stroke="#fff7dc" strokeOpacity="0.5" strokeWidth="1.2" />
                <polygon
                  points="0,-26 7,-9 25.5,-7.5 11.4,4.8 15.8,23 0,13.2 -15.8,23 -11.4,4.8 -25.5,-7.5 -7,-9"
                  fill="#ffeca8"
                  stroke="#fffbf0"
                  strokeWidth="1.4"
                />
              </g>
            </g>

            <SilhouettePines color="#141120" opacity={isEpilogue ? 0.38 : 0.72} />
            <path
              d={
                isEpilogue
                  ? 'M-360 256 Q-40 220 210 230 T780 256 L780 940 L-360 940 Z'
                  : 'M-360 416 Q-40 374 210 386 T780 416 L780 940 L-360 940 Z'
              }
              fill="url(#v-ground-gold)"
            />

            <LittleFoxRig
              x={isEpilogue ? 176 : 166}
              y={isEpilogue ? 196 : 344}
              scale={isEpilogue ? 0.74 : 0.98}
              mood="happy"
              facingUp={!isEpilogue}
            />
            <LittleBunnyRig
              x={isEpilogue ? 244 : 254}
              y={isEpilogue ? 199 : 348}
              scale={isEpilogue ? 0.74 : 0.98}
              happyEyes
              facingUp={!isEpilogue}
            />
          </g>
        )}
      </g>
    </svg>
  )
}

export function LoveStoryIntro({
  audioPlaying,
  onToggleAudio,
  onStartStoryMusic,
  onBeginReveal,
  onRevealComplete,
  onChapterSound,
  onUiTap,
}: LoveStoryIntroProps) {
  const [step, setStep] = useState(0) // 0..8 = 9 animated scenes, 9 = epilogue reply
  const [autoPlay, setAutoPlay] = useState(false)
  const [selectedMood, setSelectedMood] = useState<string>(REPLY_MOOD_OPTIONS[0].value)
  const [note, setNote] = useState('')
  const [revealing, setRevealing] = useState(false)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<SVGSVGElement | null>(null)
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const subtitleRef = useRef<HTMLDivElement | null>(null)

  const totalSteps = LOVE_STORY_CHAPTERS.length + 1
  const isEpilogue = step >= LOVE_STORY_CHAPTERS.length
  const currentChapter = !isEpilogue ? LOVE_STORY_CHAPTERS[step] : null
  const activeSceneId: StorySceneId | 'epilogue' = currentChapter ? currentChapter.id : 'epilogue'
  const activeMood: FullMood = currentChapter ? currentChapter.mood : 'epilogue'
  const activeAtmosphere: AtmosphereMode = currentChapter ? currentChapter.atmosphere : 'snow_stars'

  // Optional YouTube-style Auto-Play cinema timer (pauses cleanly on Epilogue)
  useEffect(() => {
    if (!autoPlay || isEpilogue || revealing || !currentChapter) return
    const timer = window.setTimeout(() => {
      const nextStep = Math.min(step + 1, totalSteps - 1)
      onChapterSound?.(nextStep)
      setStep(nextStep)
      if (nextStep >= LOVE_STORY_CHAPTERS.length) {
        setAutoPlay(false)
      }
    }, currentChapter.autoPlayMs)
    return () => window.clearTimeout(timer)
  }, [autoPlay, currentChapter, isEpilogue, onChapterSound, revealing, step, totalSteps])

  // GSAP animations for floating live HUD overlays (15:51 Dec 3rd quotes, 01:05 clock, distance pill)
  useEffect(() => {
    const overlay = overlayRef.current
    if (!overlay) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const ctx = gsap.context(() => {
      const cards = overlay.querySelectorAll('.hud-pop')
      if (cards.length === 0) return
      if (reducedMotion) {
        gsap.set(cards, { opacity: 1, y: 0, scale: 1 })
        return
      }
      gsap.fromTo(
        cards,
        { opacity: 0, y: 14, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.56,
          stagger: 0.14,
          delay: 0.18,
          ease: 'power2.out',
        },
      )
    }, overlay)

    return () => ctx.revert()
  }, [step])

  // GSAP character & environment choreography across ALL 9 animated SVG chapters & Epilogue
  useEffect(() => {
    const svg = stageRef.current
    if (!svg) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const ctx = gsap.context(() => {
      const cam = svg.querySelector('.scene-camera')
      if (cam && !reducedMotion) {
        gsap.fromTo(
          cam,
          { scale: 1.045, y: 8, svgOrigin: '210 360' },
          { scale: 1, y: 0, duration: 1.65, ease: 'power2.out' },
        )
      }

      if (!reducedMotion) {
        svg.querySelectorAll('.twinkle-star').forEach((star, i) => {
          gsap.to(star, {
            opacity: 0.22 + (i % 3) * 0.14,
            duration: 1.8 + (i % 4) * 0.65,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: (i * 0.23) % 2.4,
          })
        })
      }

      const drawStrokes = svg.querySelectorAll('.draw-stroke')
      if (drawStrokes.length > 0) {
        if (reducedMotion) {
          gsap.set(drawStrokes, { strokeDasharray: 1, strokeDashoffset: 0 })
        } else {
          gsap.fromTo(
            drawStrokes,
            { strokeDasharray: 1, strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              duration: 1.55,
              stagger: 0.22,
              ease: 'power2.inOut',
              delay: activeSceneId === 'saigon_lobby' ? 0.6 : 0.25,
            },
          )
        }
      }

      // Articulated Fox & Bunny breathing, scarf breeze, blinking
      const foxRoot = svg.querySelector('.fox-root')
      const foxHead = svg.querySelector('.fox-head')
      const foxEarL = svg.querySelector('.fox-ear-l')
      const foxEarR = svg.querySelector('.fox-ear-r')
      const foxTail = svg.querySelector('.fox-tail')
      const foxScarf = svg.querySelector('.fox-scarf-tail')
      const bunnyRoot = svg.querySelector('.bunny-root')
      const bunnyHead = svg.querySelector('.bunny-head')
      const bunnyEarL = svg.querySelector('.bunny-ear-l')
      const bunnyEarR = svg.querySelector('.bunny-ear-r')
      const bunnyScarf = svg.querySelector('.bunny-scarf-tail')

      if (!reducedMotion) {
        if (foxRoot) {
          gsap.to(foxRoot, {
            scaleY: 1.024,
            scaleX: 0.992,
            transformOrigin: '50% 100%',
            duration: 2.1,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          })
        }
        if (bunnyRoot) {
          gsap.to(bunnyRoot, {
            scaleY: 1.024,
            scaleX: 0.99,
            transformOrigin: '50% 100%',
            duration: 2.0,
            delay: 0.35,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          })
        }
        if (foxScarf) {
          gsap.to(foxScarf, { rotation: -6, transformOrigin: '50% 0%', duration: 2.3, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        if (bunnyScarf) {
          gsap.to(bunnyScarf, { rotation: 6, transformOrigin: '50% 0%', duration: 2.2, delay: 0.4, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }

        const wireBlink = (openSel: string, blinkSel: string, offset: number) => {
          const openEl = svg.querySelector(openSel)
          const blinkEl = svg.querySelector(blinkSel)
          if (!openEl || !blinkEl) return
          const blinkTl = gsap.timeline({ repeat: -1, repeatDelay: 3.1 + offset, delay: 1.4 + offset })
          blinkTl
            .set(openEl, { opacity: 0 })
            .set(blinkEl, { opacity: 1 })
            .to({}, { duration: 0.13 })
            .set(openEl, { opacity: 1 })
            .set(blinkEl, { opacity: 0 })
        }
        wireBlink('.fox-eye-open', '.fox-eye-blink', 0)
        wireBlink('.bunny-eye-open', '.bunny-eye-blink', 0.85)
      }

      // Scene 0: Prologue constellation dots bloom & Fox tail sway
      if (activeSceneId === 'prologue' && !reducedMotion) {
        gsap.fromTo(
          svg.querySelectorAll('.constellation-dots circle'),
          { scale: 0, opacity: 0, transformOrigin: '50% 50%' },
          { scale: 1, opacity: 0.95, duration: 0.6, stagger: 0.2, delay: 0.4, ease: 'power2.out' },
        )
        if (foxTail) {
          gsap.to(foxTail, { rotation: 5, transformOrigin: '85% 85%', duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
      }

      // Scene 1: Rainy Saigon Café — swaying pendant lamp, passing couple & motorbike, drooping lonely Fox
      if (activeSceneId === 'cafe_matcha' && !reducedMotion) {
        if (foxEarL) gsap.set(foxEarL, { rotation: -15, transformOrigin: '75% 85%' })
        if (foxEarR) gsap.set(foxEarR, { rotation: 15, transformOrigin: '25% 85%' })
        if (foxHead) {
          gsap.fromTo(
            foxHead,
            { rotation: -2, y: 0, transformOrigin: '50% 90%' },
            { rotation: -7, y: 2.5, duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut' },
          )
        }
        const lamp = svg.querySelector('.cafe-lamp')
        if (lamp) {
          gsap.fromTo(
            lamp,
            { rotation: -3.2, svgOrigin: '86 80' },
            { rotation: 3.2, duration: 3.4, repeat: -1, yoyo: true, ease: 'sine.inOut' },
          )
        }
        const couple = svg.querySelector('.passing-couple')
        if (couple) {
          gsap.fromTo(couple, { x: -30 }, { x: 24, duration: 8.5, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        const bike = svg.querySelector('.passing-bike')
        if (bike) {
          gsap.fromTo(bike, { x: -75, opacity: 0 }, { x: 165, keyframes: [{ opacity: 0.55, duration: 1.0 }, { opacity: 0, duration: 2.8 }], duration: 3.8, repeat: -1, repeatDelay: 2.2, ease: 'none' })
        }
      }

      // Scene 2: Midnight Dorm Room at 01:05 AM — flickering phone glow, drifting thought clouds, tired Fox
      if (activeSceneId === 'midnight_room' && !reducedMotion) {
        if (foxEarL) gsap.set(foxEarL, { rotation: -17, transformOrigin: '75% 85%' })
        if (foxEarR) gsap.set(foxEarR, { rotation: 17, transformOrigin: '25% 85%' })
        if (foxHead) {
          gsap.fromTo(
            foxHead,
            { rotation: 4, y: 1, transformOrigin: '50% 90%' },
            { rotation: 9, y: 3, duration: 3.0, repeat: -1, yoyo: true, ease: 'sine.inOut' },
          )
        }
        const phoneGlow = svg.querySelector('.dorm-phone-glow')
        if (phoneGlow) {
          gsap.to(phoneGlow, { opacity: 0.65, scale: 1.08, transformOrigin: '50% 50%', duration: 2.1, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        const thoughts = svg.querySelector('.thought-clouds')
        if (thoughts) {
          gsap.to(thoughts, { y: -10, x: 8, opacity: 0.34, duration: 3.8, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        svg.querySelectorAll('.comic-bar').forEach((bar, i) => {
          gsap.to(bar, { y: -4, opacity: 0.28, duration: 1.8, delay: i * 0.6, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        })
      }

      // Scene 3: Saigon elevator doors slide open!
      if (activeSceneId === 'saigon_lobby') {
        const foxApproach = svg.querySelector('.fox-approach')
        const doorGlow = svg.querySelector('.door-glow')
        const doorL = svg.querySelector('.elev-door-l')
        const doorR = svg.querySelector('.elev-door-r')
        const tiktokBubble = svg.querySelector('.tiktok-bubble')
        const puzzledMark = svg.querySelector('.puzzled-mark')

        if (reducedMotion) {
          if (doorGlow) gsap.set(doorGlow, { opacity: 0.9 })
          if (tiktokBubble) gsap.set(tiktokBubble, { opacity: 1 })
        } else {
          if (foxApproach) {
            gsap.fromTo(foxApproach, { x: -64, opacity: 0 }, { x: 0, opacity: 1, duration: 1.15, ease: 'power2.out' })
          }
          if (doorL && doorR) {
            gsap.to(doorL, { x: -30, duration: 1.35, delay: 0.75, ease: 'power2.inOut' })
            gsap.to(doorR, { x: 30, duration: 1.35, delay: 0.75, ease: 'power2.inOut' })
          }
          if (doorGlow) {
            gsap.fromTo(
              doorGlow,
              { scale: 0.45, opacity: 0, transformOrigin: '50% 50%' },
              { scale: 1, opacity: 0.92, duration: 1.35, delay: 0.7, ease: 'power2.out' },
            )
          }
          if (puzzledMark) {
            gsap.to(puzzledMark, { y: -5, opacity: 0.35, duration: 1.5, repeat: -1, yoyo: true, ease: 'sine.inOut' })
          }
          if (tiktokBubble) {
            gsap.fromTo(
              tiktokBubble,
              { y: 12, scale: 0.9, opacity: 0, transformOrigin: '50% 50%' },
              { y: 0, scale: 1, opacity: 1, duration: 0.85, delay: 1.15, ease: 'power2.out' },
            )
          }
        }
      }

      // Scene 4: Toro SSS + live bouncing mic equalizer
      if (activeSceneId === 'toro_mic' && !reducedMotion) {
        const sssBadge = svg.querySelector('.sss-badge')
        if (sssBadge) {
          gsap.fromTo(sssBadge, { scale: 0.72, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, duration: 0.95, ease: 'power2.out' })
        }
        svg.querySelectorAll('.mic-eq-bar').forEach((bar, i) => {
          gsap.fromTo(
            bar,
            { scaleY: 0.28, transformOrigin: '50% 50%' },
            {
              scaleY: 0.95 + (i % 3) * 0.14,
              duration: 0.34 + (i % 4) * 0.09,
              repeat: -1,
              yoyo: true,
              delay: i * 0.08,
              ease: 'sine.inOut',
            },
          )
        })
        svg.querySelectorAll('.mic-wave-bunny').forEach((wave, i) => {
          gsap.fromTo(
            wave,
            { opacity: 0, x: 8, scale: 0.86, transformOrigin: '50% 50%' },
            {
              x: -10,
              scale: 1.06,
              keyframes: [{ opacity: 0.9, duration: 0.45 }, { opacity: 0, duration: 0.95 }],
              duration: 1.4,
              delay: 0.35 + i * 0.24,
              repeat: -1,
              repeatDelay: 0.45,
              ease: 'power1.out',
            },
          )
        })
        if (foxEarL && foxEarR) {
          gsap.fromTo(foxEarL, { rotation: -12, transformOrigin: '75% 85%' }, { rotation: 4, duration: 0.65, delay: 0.75, ease: 'power2.out' })
          gsap.fromTo(foxEarR, { rotation: 12, transformOrigin: '25% 85%' }, { rotation: -4, duration: 0.65, delay: 0.75, ease: 'power2.out' })
        }
        svg.querySelectorAll('.mic-wave-fox').forEach((wave, i) => {
          gsap.fromTo(
            wave,
            { opacity: 0, x: -6, scale: 0.86, transformOrigin: '50% 50%' },
            {
              x: 10,
              scale: 1.05,
              keyframes: [{ opacity: 0.88, duration: 0.45 }, { opacity: 0, duration: 0.95 }],
              duration: 1.4,
              delay: 0.95 + i * 0.24,
              repeat: -1,
              repeatDelay: 0.55,
              ease: 'power1.out',
            },
          )
        })
      }

      // Scene 5: 15:51 · 3/12 clouds parting to golden warmth!
      if (activeSceneId === 'dec_third_quote' && !reducedMotion) {
        const cloudL = svg.querySelector('.cloud-part-l')
        const cloudR = svg.querySelector('.cloud-part-r')
        const sunGlow = svg.querySelector('.sunset-glow')
        if (cloudL) gsap.to(cloudL, { x: -55, opacity: 0.28, duration: 2.8, ease: 'power2.out' })
        if (cloudR) gsap.to(cloudR, { x: 55, opacity: 0.28, duration: 2.8, ease: 'power2.out' })
        if (sunGlow) {
          gsap.fromTo(
            sunGlow,
            { scale: 0.78, opacity: 0.6, transformOrigin: '50% 50%' },
            { scale: 1.08, opacity: 1, duration: 2.6, repeat: -1, yoyo: true, ease: 'sine.inOut' },
          )
        }
      }

      // Scene 5B: Dec 6 turning point heart bloom & gentle wag
      if (activeSceneId === 'dec_sixth_choice' && !reducedMotion) {
        const sixthHeart = svg.querySelector('.sixth-heart')
        const sixthHalo = svg.querySelector('.sixth-halo')
        if (sixthHeart) {
          gsap.fromTo(
            sixthHeart,
            { scale: 0.4, opacity: 0, transformOrigin: '50% 50%' },
            { scale: 1, opacity: 1, duration: 0.85, delay: 0.45, ease: 'back.out(1.6)' },
          )
          gsap.to(sixthHeart, {
            scale: 1.12,
            y: -4,
            duration: 1.6,
            delay: 1.3,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          })
        }
        if (sixthHalo) {
          gsap.to(sixthHalo, { scale: 1.08, opacity: 0.85, transformOrigin: '50% 50%', duration: 2.5, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        if (foxTail) gsap.to(foxTail, { rotation: 11, transformOrigin: '85% 85%', duration: 1.4, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      }

      // Scene 6B: Love Wrapped rotating celestial gold rings
      if (activeSceneId === 'our_numbers' && !reducedMotion) {
        const ring1 = svg.querySelector('.wrapped-ring-1')
        const ring2 = svg.querySelector('.wrapped-ring-2')
        if (ring1) gsap.to(ring1, { rotation: 360, transformOrigin: '50% 50%', duration: 36, repeat: -1, ease: 'none' })
        if (ring2) gsap.to(ring2, { scale: 1.06, opacity: 0.25, transformOrigin: '50% 50%', duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      }

      // Scene 6: Everyday warmth & real messages
      if (activeSceneId === 'everyday_warmth' && !reducedMotion) {
        gsap.fromTo(
          svg.querySelectorAll('.fairy-bulb'),
          { scale: 0, opacity: 0, transformOrigin: '50% 50%' },
          { scale: 1, opacity: 1, duration: 0.55, stagger: 0.09, delay: 0.3, ease: 'power2.out' },
        )
        ;['.chat-lantern-1', '.chat-lantern-2', '.chat-lantern-3', '.chat-lantern-4'].forEach(
          (sel, i) => {
            const el = svg.querySelector(sel)
            if (!el) return
            gsap.fromTo(el, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.25 + i * 0.35, ease: 'power2.out' })
            gsap.to(el, { y: -5, duration: 2.4 + i * 0.25, delay: 1.0 + i * 0.35, repeat: -1, yoyo: true, ease: 'sine.inOut' })
          },
        )
        if (foxHead) gsap.to(foxHead, { rotation: 6, transformOrigin: '50% 90%', duration: 2.5, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        if (bunnyHead) gsap.to(bunnyHead, { rotation: -6, transformOrigin: '50% 90%', duration: 2.5, delay: 0.3, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        if (foxTail) gsap.to(foxTail, { rotation: 12, transformOrigin: '85% 85%', duration: 1.3, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      }

      // Scene 7: Paper airplane gliding across Saigon <-> Khánh Hòa!
      if (activeSceneId === 'long_distance' && !reducedMotion) {
        const plane = svg.querySelector('.paper-plane')
        if (plane) {
          gsap.fromTo(
            plane,
            { x: 112, y: 318, rotation: -32, opacity: 0 },
            {
              keyframes: [
                { x: 162, y: 266, rotation: -18, opacity: 1, duration: 1.1, ease: 'sine.out' },
                { x: 214, y: 248, rotation: 2, opacity: 1, duration: 1.1, ease: 'sine.inOut' },
                { x: 274, y: 274, rotation: 24, opacity: 1, duration: 1.1, ease: 'sine.in' },
                { x: 310, y: 316, rotation: 34, opacity: 0, duration: 0.75, ease: 'power1.in' },
              ],
              repeat: -1,
              repeatDelay: 0.65,
            },
          )
        }
        if (foxTail) gsap.to(foxTail, { rotation: 8, transformOrigin: '85% 85%', duration: 2.0, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      }

      // Scene 8 & Epilogue: Aurora & rising radiant 5-pointed star
      if ((activeSceneId === 'christmas_promise' || isEpilogue) && !reducedMotion) {
        const heroStar = svg.querySelector('.hero-star')
        if (heroStar && !isEpilogue) {
          gsap.fromTo(
            heroStar,
            { y: 36, scale: 0.55, opacity: 0, transformOrigin: '50% 50%' },
            { y: 0, scale: 1, opacity: 1, duration: 1.45, ease: 'power3.out' },
          )
        }
        const starHalo = svg.querySelector('.star-halo-pulse')
        if (starHalo) {
          gsap.to(starHalo, { scale: 1.14, opacity: 0.72, transformOrigin: '50% 50%', duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        const aurora = svg.querySelector('.aurora-band')
        if (aurora) {
          gsap.to(aurora, { x: 24, y: -8, duration: 5.5, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        if (foxTail) gsap.to(foxTail, { rotation: 9, transformOrigin: '85% 85%', duration: 1.6, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        if (bunnyEarL && bunnyEarR) {
          gsap.to(bunnyEarL, { rotation: -4, transformOrigin: '60% 92%', duration: 2.1, repeat: -1, yoyo: true, ease: 'sine.inOut' })
          gsap.to(bunnyEarR, { rotation: 4, transformOrigin: '40% 92%', duration: 2.1, delay: 0.2, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
      }
    }, svg)

    return () => ctx.revert()
  }, [activeSceneId, isEpilogue])

  // Lyrical YouTube-style subtitle beat reveal
  useEffect(() => {
    const el = subtitleRef.current
    if (!el) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const ctx = gsap.context(() => {
      const items = el.querySelectorAll('.story-beat')
      if (items.length === 0) return
      if (reducedMotion) {
        gsap.set(items, { opacity: 1, y: 0 })
        return
      }
      gsap.fromTo(
        items,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.68,
          stagger: 0.42,
          delay: 0.16,
          ease: 'power2.out',
        },
      )
    }, el)

    return () => ctx.revert()
  }, [step])

  const handleNext = useCallback(() => {
    if (revealing) return
    if (step === 0) {
      onStartStoryMusic?.()
    }
    const nextStep = Math.min(step + 1, totalSteps - 1)
    onChapterSound?.(nextStep)
    setStep(nextStep)
  }, [onChapterSound, onStartStoryMusic, revealing, step, totalSteps])

  const handlePrev = useCallback(() => {
    if (revealing || step <= 0) return
    onUiTap?.()
    setStep((s) => Math.max(0, s - 1))
  }, [onUiTap, revealing, step])

  const handleToggleAutoPlay = useCallback(() => {
    onUiTap?.()
    if (!autoPlay) {
      onStartStoryMusic?.()
    }
    setAutoPlay((prev) => !prev)
  }, [autoPlay, onStartStoryMusic, onUiTap])

  const handleUnlockTree = useCallback(() => {
    if (revealing) return
    setAutoPlay(false)
    setRevealing(true)

    onBeginReveal({
      answers: [
        {
          questionId: 'story-mood',
          question: 'Cảm xúc của bà chã sau khi xem câu chuyện của hai đứa',
          answer: selectedMood,
        },
      ],
      note,
      dodgeCount: 0,
    })

    const root = containerRef.current
    if (root) {
      gsap.to(root, {
        opacity: 0,
        scale: 1.04,
        duration: 1.15,
        delay: 0.25,
        ease: 'power2.inOut',
        onComplete: onRevealComplete,
      })
    } else {
      window.setTimeout(onRevealComplete, 950)
    }
  }, [note, onBeginReveal, onRevealComplete, revealing, selectedMood])

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-40 h-dvh w-screen overflow-hidden bg-[#04050c] ${
        revealing ? 'pointer-events-none' : ''
      }`}
    >
      {/* 1. Full-Screen Atmospheric Sky Backdrop (ZERO modal box, ZERO tree behind!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-1000 ease-out"
        style={{ background: SKY_BACKDROPS[activeMood] }}
      />

      {/* 2. Unified Full-Viewport Animated SVG Short Film Stage across all 9 chapters & Epilogue */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <AnimatedVectorStage
          key={activeSceneId}
          sceneId={activeSceneId}
          isEpilogue={isEpilogue}
          stageRef={stageRef}
        />
      </div>

      {/* 3. Live 60 FPS Atmospheric Cinema FX Canvas (rain, golden sunbeams, Milky Way bridge, shooting stars, snow) */}
      <StoryAtmosphereCanvas mode={activeAtmosphere} />

      {/* 4. Subtle Top & Bottom Cinematic Gradient Scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-25 h-28 bg-gradient-to-b from-[#04050c]/88 via-[#04050c]/32 to-transparent"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-25 bg-gradient-to-t from-[#04050b] via-[#05060f]/90 to-transparent transition-all duration-700 ${
          isEpilogue ? 'h-[60%]' : 'h-[48%]'
        }`}
      />

      {/* 5. Contextual Live Cinematic HUD Overlays (01:05 clock, 15:51 3/12 real quotes, KTX <-> Khánh Hòa distance pill) */}
      <div
        ref={overlayRef}
        key={`hud-${step}`}
        className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top,0px)+4.6rem)] z-30 mx-auto w-full max-w-[440px] px-5"
      >
        {activeSceneId === 'midnight_room' && (
          <div className="hud-pop inline-flex items-center gap-2 rounded-full border border-[#9cb9e8]/30 bg-[#070b18]/72 px-3.5 py-1 text-xs font-medium tracking-[0.14em] text-[#cfe0ff] backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#8fb9ff] shadow-[0_0_8px_#8fb9ff]" />
            01:05 AM
          </div>
        )}

        {activeSceneId === 'dec_third_quote' && (
          <div className="mx-auto mt-1 flex max-w-[350px] flex-col gap-2">
            <div className="hud-pop self-center rounded-full border border-[#ffd97d]/45 bg-[#1b121b]/78 px-3.5 py-1 text-[11px] font-medium tracking-[0.14em] text-[#ffe29a] backdrop-blur-md">
              15:51 · 03/12 • NHƯ NGỌC
            </div>
            <div className="hud-pop rounded-2xl border border-[#f5d07a]/35 bg-[#17111e]/82 px-3.5 py-2.5 text-[12px] leading-relaxed text-[#fff5df] shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md">
              “Anh buồn bực hay muốn chia sẻ gì thì còn có em nè, ăn uống đầy đủ giữ sức khỏe thể chất với tinh thần cho tốt ngennn... em nói vậy cho anh biết còn người để quan tâm anh ngenn”
            </div>
            <div className="hud-pop flex flex-wrap justify-center gap-1.5">
              <span className="rounded-full border border-[#ffd97d]/45 bg-[#2a1a1d]/86 px-3 py-1 text-[11px] text-[#ffe9b3] backdrop-blur-md">
                “Ráng giữ sức khỏe nghen”
              </span>
              <span className="rounded-full border border-[#ffd97d]/50 bg-[#2d1c1d]/88 px-3 py-1 text-[11px] font-medium text-[#fff0c2] backdrop-blur-md">
                “Còn năm nữa em dô giờ á • Đủ sức quậy với em á”
              </span>
            </div>
          </div>
        )}

        {activeSceneId === 'dec_sixth_choice' && (
          <div className="mx-auto flex max-w-[344px] flex-col gap-1.5">
            <div className="hud-pop self-center rounded-full border border-[#ffadbd]/45 bg-[#241224]/82 px-3 py-0.5 text-[10.5px] font-medium tracking-[0.14em] text-[#ffd4de] backdrop-blur-md">
              19:02 · 06/12 • NHƯ NGỌC
            </div>
            <div className="hud-pop rounded-2xl border border-[#f5d07a]/42 bg-[#1a1021]/86 px-3.5 py-2 text-center text-[12px] leading-relaxed text-[#fff5df] shadow-[0_12px_30px_rgba(0,0,0,0.5)] backdrop-blur-md">
              “Em và anh cả hai đều có nhiều cơ hội —{' '}
              <span className="font-semibold text-[#ffe399]">Nhưng em muốn anh là cơ hội.</span>”
            </div>
            <div className="hud-pop flex flex-wrap justify-center gap-1.5">
              <span className="rounded-full border border-[#ffd97d]/40 bg-[#2a1726]/86 px-2.5 py-0.5 text-[10.5px] text-[#ffe9b3] backdrop-blur-md">
                19:41 • “Ok bà chã”
              </span>
              <span className="rounded-full border border-[#ffadbd]/45 bg-[#2d1727]/88 px-2.5 py-0.5 text-[10.5px] font-medium text-[#ffdfe6] backdrop-blur-md">
                07/12 • “ông xã bot😛”
              </span>
            </div>
          </div>
        )}

        {activeSceneId === 'our_numbers' && (
          <div className="mx-auto flex max-w-[344px] flex-col gap-2">
            <div className="hud-pop self-center rounded-full border border-[#ffd97d]/45 bg-[#1b1520]/84 px-3 py-0.5 text-[10.5px] font-medium tracking-[0.14em] text-[#ffe399] backdrop-blur-md">
              29/11 – 09/12 • CON SỐ THẬT CỦA HAI ĐỨA
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="hud-pop rounded-2xl border border-[#f5d07a]/32 bg-[#131120]/84 px-3 py-2 text-center backdrop-blur-md">
                <div className="font-story-serif gold-title-glow text-[1.28rem] leading-none font-bold">
                  1.830
                </div>
                <div className="mt-1 text-[10.5px] leading-tight text-[#f5e7c6]/82">
                  tin nhắn (Ngọc 1.141 • Linh 689)
                </div>
              </div>
              <div className="hud-pop rounded-2xl border border-[#f5d07a]/32 bg-[#131120]/84 px-3 py-2 text-center backdrop-blur-md">
                <div className="font-story-serif gold-title-glow text-[1.28rem] leading-none font-bold">
                  43g 48p
                </div>
                <div className="mt-1 text-[10.5px] leading-tight text-[#f5e7c6]/82">
                  40 cuộc gọi nghe giọng nhau
                </div>
              </div>
              <div className="hud-pop rounded-2xl border border-[#f5d07a]/32 bg-[#131120]/84 px-3 py-2 text-center backdrop-blur-md">
                <div className="font-story-serif gold-title-glow text-[1.28rem] leading-none font-bold">
                  6g 49p
                </div>
                <div className="mt-1 text-[10.5px] leading-tight text-[#f5e7c6]/82">
                  kỷ lục call xuyên đêm (409 phút)
                </div>
              </div>
              <div className="hud-pop rounded-2xl border border-[#f5d07a]/32 bg-[#131120]/84 px-3 py-2 text-center backdrop-blur-md">
                <div className="font-story-serif gold-title-glow text-[1.28rem] leading-none font-bold">
                  192
                </div>
                <div className="mt-1 text-[10.5px] leading-tight text-[#f5e7c6]/82">
                  tin nhắn thức khuya sau 0h
                </div>
              </div>
            </div>
            <div className="hud-pop self-center rounded-full border border-[#f5d07a]/36 bg-[#171324]/86 px-3 py-1 text-center text-[10.5px] text-[#ffe9b3] backdrop-blur-md">
              anh kanggg bánh bao <span className="text-[#f5d07a]">→</span> ăm chã kheng{' '}
              <span className="text-[#f5d07a]">→</span> ông xã bot😛
            </div>
          </div>
        )}

        {activeSceneId === 'long_distance' && (
          <div className="hud-pop mx-auto flex w-fit items-center gap-2 rounded-full border border-[#f5d07a]/38 bg-[#0b1024]/78 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[#fff1cf] shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md">
            <span>KTX Khu A · TP.HCM</span>
            <span className="text-[#f5d07a]">✦ ─── ✦</span>
            <span>Đông Ninh · Khánh Hòa</span>
          </div>
        )}
      </div>

      {/* 6. Top Minimalist Story Progress Bar + Chapter Tag + Auto-Play + Music Toggle */}
      <header className="fixed inset-x-0 top-0 z-50 mx-auto w-full max-w-[540px] px-4 pt-[calc(env(safe-area-inset-top,0px)+0.85rem)] sm:px-6">
        <div
          className="flex items-center gap-1"
          role="progressbar"
          aria-valuenow={step + 1}
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-label={`Lớp nội dung ${step + 1} trên ${totalSteps}`}
        >
          {Array.from({ length: totalSteps }).map((_, idx) => (
            <div key={idx} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/16">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  idx <= step
                    ? 'w-full bg-gradient-to-r from-[#d49d3e] via-[#f8db92] to-[#fff5d6]'
                    : 'w-0 bg-[#f5d07a]'
                }`}
              />
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="font-story-serif text-[13px] font-semibold tracking-[0.22em] text-[#f5d07a]/92 uppercase drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
            {currentChapter ? currentChapter.chapterLabel : 'CHƯƠNG CUỐI'}
          </span>

          <div className="flex items-center gap-2">
            {!isEpilogue && (
              <button
                type="button"
                onClick={handleToggleAutoPlay}
                aria-pressed={autoPlay}
                className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-medium tracking-wide backdrop-blur-md transition duration-300 active:scale-95 ${
                  autoPlay
                    ? 'border-[#ffd97d]/70 bg-[#f5d07a]/22 text-[#fff4d4]'
                    : 'border-[#f5d07a]/28 bg-[#070812]/50 text-[#f5e7c6]/85 hover:border-[#f5d07a]/55'
                }`}
              >
                <span aria-hidden="true">{autoPlay ? '⏸' : '▶'}</span>
                <span>{autoPlay ? 'Đang phát' : 'Tự phát'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioPlaying ? 'Tắt nhạc piano nền' : 'Bật nhạc piano nền'}
              aria-pressed={audioPlaying}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#f5d07a]/28 bg-[#070812]/50 text-[#f5d07a] backdrop-blur-md transition duration-300 hover:border-[#f5d07a]/60 active:scale-95"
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
                  className="h-4 w-4 opacity-90"
                  aria-hidden="true"
                >
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 7. Lower-Third Cinematic Narration & Interactive Layer Controls (never clips top on short mobile browser bars!) */}
      <main className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[65dvh] w-full max-w-[460px] overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] touch-pan-y sm:px-6 sm:pb-7">
        <div ref={subtitleRef} key={step}>
          {!isEpilogue && currentChapter ? (
            <div className="text-center">
              <h1 className="story-beat font-story-serif gold-title-glow text-[1.52rem] leading-[1.18] font-semibold tracking-[0.02em] sm:text-[1.92rem]">
                {currentChapter.title}
              </h1>

              <div className="mt-2.5 space-y-1.5 text-[13px] leading-[1.58] text-[#fbf1d9]/94 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] sm:mt-3 sm:space-y-2 sm:text-[14.8px]">
                {currentChapter.lines.map((line, i) => (
                  <p key={i} className="story-beat">
                    {line}
                  </p>
                ))}
              </div>

              <div className="story-beat mt-4 flex items-center justify-center gap-3 sm:mt-5">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Quay lại lớp trước"
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/18 bg-[#0b0d19]/65 text-base text-[#f5e7c6]/82 backdrop-blur-md transition hover:border-[#f5d07a]/55 active:scale-95 sm:h-12 sm:w-12"
                  >
                    ←
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  className={`flex-1 max-w-[310px] cursor-pointer rounded-full border px-5 py-3 text-center text-[13.5px] font-semibold tracking-wide backdrop-blur-md transition duration-300 active:scale-[0.98] sm:py-3.5 sm:text-[14px] ${
                    currentChapter.mood === 'golden'
                      ? 'border-[#ffeab0]/85 bg-gradient-to-r from-[#d49d3e] via-[#f5d07a] to-[#d9a446] text-[#171005] shadow-[0_0_32px_rgba(245,208,122,0.42)] hover:brightness-105'
                      : 'border-[#f5d07a]/45 bg-[#0c0a16]/62 text-[#fff4d9] shadow-[0_0_24px_rgba(245,208,122,0.16)] hover:border-[#f5d07a]/75 hover:bg-[#f5d07a]/22'
                  }`}
                >
                  {currentChapter.buttonLabel}
                </button>
              </div>
            </div>
          ) : (
            /* Seamless Full-Screen Epilogue Letter Integrated Cleanly Below Fox & Bunny on All Phone Viewports */
            <div className="pt-1">
              <div className="story-beat text-center">
                <p className="font-story-serif text-[11px] font-semibold tracking-[0.22em] text-[#f5d07a]/90 uppercase">
                  NHẮN RIÊNG CHO ÔNG CHÃ
                </p>
                <h2 className="font-story-serif mt-1 text-[1.18rem] leading-snug font-semibold text-[#fff5dc] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-[1.4rem]">
                  Đọc xong bà chã thấy sao hẻ? 💌
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[#f5e7c6]/70">
                  Cục cưng cứ ghi thoải mái nha, chỉ có mình anh đọc thui :3
                </p>
              </div>

              <div className="story-beat mt-2.5 grid grid-cols-2 gap-2 sm:mt-3.5 sm:gap-2.5">
                {REPLY_MOOD_OPTIONS.map((opt) => {
                  const active = selectedMood === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onUiTap?.()
                        setSelectedMood(opt.value)
                      }}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-2 text-left text-[11.5px] font-medium backdrop-blur-md transition active:scale-[0.98] sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-xs ${
                        active
                          ? 'border-[#ffd97d] bg-[#f5d07a]/24 text-[#fff9ea] shadow-[0_0_20px_rgba(245,208,122,0.24)]'
                          : 'border-white/15 bg-[#0c0d19]/58 text-[#f5e7c6]/86 hover:border-[#f5d07a]/48'
                      }`}
                    >
                      <span className="text-sm leading-none sm:text-base" aria-hidden="true">
                        {opt.emoji}
                      </span>
                      <span className="leading-tight">{opt.label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="story-beat mt-2.5 sm:mt-3">
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  maxLength={320}
                  placeholder="Nhắn cho ông xã bot đôi dòng đi nè (hoặc ước gì Noel này cứ ghi nha)..."
                  className="w-full resize-none rounded-2xl border border-[#f5d07a]/30 bg-[#090914]/65 px-3.5 py-2.5 text-[13px] text-[#fff5dc] placeholder-[#f5e7c6]/42 backdrop-blur-md outline-none transition focus:border-[#f5d07a]/80 focus:shadow-[0_0_24px_rgba(245,208,122,0.18)] select-text sm:px-4 sm:py-3 sm:text-sm"
                />
              </div>

              <div className="story-beat mt-3 flex items-center gap-2.5 sm:mt-4 sm:gap-3">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Quay lại chương trước"
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/18 bg-[#0b0d19]/65 text-base text-[#f5e7c6]/82 backdrop-blur-md transition hover:border-[#f5d07a]/55 active:scale-95 sm:h-12 sm:w-12"
                >
                  ←
                </button>

                <button
                  type="button"
                  onClick={handleUnlockTree}
                  disabled={revealing}
                  className="flex-1 cursor-pointer rounded-full border border-[#ffeab0]/90 bg-gradient-to-r from-[#d49d3e] via-[#f5d07a] to-[#d9a446] px-5 py-3 text-center text-[13.5px] font-semibold tracking-wide text-[#171005] shadow-[0_0_36px_rgba(245,208,122,0.48)] transition duration-200 hover:brightness-105 active:scale-[0.98] disabled:opacity-75 sm:py-3.5 sm:text-[14px]"
                >
                  Mở quà Noel nò 🎄
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* 8. Luminous Golden Stardust Veil during final transition into 3D Christmas Tree */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-50 bg-[radial-gradient(circle_at_center,rgba(255,232,168,0.52)_0%,rgba(245,208,122,0.18)_45%,rgba(4,4,8,0.25)_100%)] transition-opacity duration-500 ${
          revealing ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  )
}
