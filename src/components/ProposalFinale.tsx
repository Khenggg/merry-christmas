import gsap from 'gsap'
import { useCallback, useEffect, useRef, useState } from 'react'
import { submitQuizResponse } from '../services/responseStore'
import { StoryAtmosphereCanvas } from './StoryAtmosphereCanvas'

interface ProposalFinaleProps {
  initialAccepted?: boolean
  entranceDelaySec?: number
  audioPlaying: boolean
  onToggleAudio: () => void
  onClose: () => void
  onAccepted: (dodgeCount: number) => void
  onDodgeSound?: () => void
  onAcceptSound?: () => void
  onUiTap?: () => void
}

const DODGE_TEASES = [
  'Ủa khoan, nút Không chạy mất tiêu rùi kìa =)))',
  'Bấm cỡ nào cũng hok dính đâu bà chã ơiii :3',
  'Đừng đuổi nữa mò, bấm Có ik công chúa nhỏ 🥺',
  'Nó chạy nhanh hơn cả 7749 chiếc máy bay luôn ó 😂',
  'Tàn ác với ngừi già như tui quó, bấm Có đi nè 💛',
  'Ông xã bot quỳ mỏi gối rùi đó bà chã ui 🦊💍',
] as const

const SKY_STARS = [
  { x: -220, y: 74, r: 1.5, o: 0.6 },
  { x: -110, y: 122, r: 1.8, o: 0.72 },
  { x: 26, y: 82, r: 1.6, o: 0.78 },
  { x: 74, y: 152, r: 1.3, o: 0.55 },
  { x: 118, y: 64, r: 2.0, o: 0.85 },
  { x: 174, y: 118, r: 1.4, o: 0.65 },
  { x: 256, y: 68, r: 1.7, o: 0.78 },
  { x: 312, y: 128, r: 2.0, o: 0.86 },
  { x: 368, y: 88, r: 1.5, o: 0.65 },
  { x: 468, y: 112, r: 1.8, o: 0.72 },
  { x: 580, y: 84, r: 1.5, o: 0.58 },
] as const

/**
 * Detailed vector illustration of the exact dark forest-emerald TLEE JEWELRY box
 * & sterling-silver solitaire ring with 6-prong center stone + graduated shoulder stones.
 */
function TleeRingBoxShowcase() {
  return (
    <g transform="translate(210 176) scale(0.92)">
      <g className="ring-showcase">
        {/* Soft radiant diamond & champagne aura */}
        <circle className="ring-aura" cx="0" cy="-6" r="108" fill="url(#p-diamond-aura)" />

        {/* Upward conical shimmer beam emanating from inside the dark emerald velvet box */}
        <polygon
          className="box-light-beam"
          points="-34,26 34,26 78,-84 -78,-84"
          fill="url(#p-box-beam)"
          opacity="0.72"
        />

        {/* Hinged Forest-Emerald Velvet Box Lid (tilted open behind cushion, with TLEE gold crest clearly above ring!) */}
        <g transform="translate(0 18)">
          <g className="tlee-lid-open">
            {/* Outer dark forest-emerald lid shell */}
            <rect
              x="-50"
              y="-82"
              width="100"
              height="82"
              rx="8"
              fill="url(#p-emerald-box)"
              stroke="#2a5a45"
              strokeWidth="1.6"
            />
            {/* Signature thin gold-foil inner border */}
            <rect
              x="-42"
              y="-74"
              width="84"
              height="66"
              rx="5"
              fill="none"
              stroke="#ebd087"
              strokeWidth="1.1"
              strokeOpacity="0.88"
            />
            {/* Delicate TLEE butterfly-diamond gold crest perched cleanly above the ring */}
            <g transform="translate(0 -57) scale(0.66)" fill="none" stroke="#f0d58c" strokeWidth="1.5">
              {/* Central tiny diamond top */}
              <polygon points="0,-11 6,-5 0,2 -6,-5" fill="none" />
              {/* Graceful looping butterfly ribbons */}
              <path d="M-3 -3 C-24 -16 -30 4 -10 4 C-22 10 -12 18 -1 4" strokeLinecap="round" />
              <path d="M3 -3 C24 -16 30 4 10 4 C22 10 12 18 1 4" strokeLinecap="round" />
              <path d="M0 2 L0 12" strokeLinecap="round" />
            </g>
            {/* Subtle embossed gold TLEE JEWELRY script positioned clearly above the diamond */}
            <text
              x="0"
              y="-38"
              textAnchor="middle"
              fill="#f1d994"
              fontSize="6.8"
              fontWeight="600"
              letterSpacing="1.6"
              opacity="0.94"
            >
              TLEE JEWELRY
            </text>
          </g>
        </g>

        {/* Bottom Open Box Base & Deep Black-Emerald Velvet Cushion */}
        <g transform="translate(0 22)">
          {/* Soft drop shadow beneath floating showcase box */}
          <ellipse cx="0" cy="48" rx="54" ry="9" fill="#03040a" opacity="0.58" />
          {/* Box front wall */}
          <path
            d="M-50 4 L50 4 L45 40 Q44 44 39 44 L-39 44 Q-44 44 -45 40 Z"
            fill="url(#p-emerald-front)"
            stroke="#2c5c47"
            strokeWidth="1.5"
          />
          {/* Gold metallic front clasp accent */}
          <rect x="-10" y="13" width="20" height="3.2" rx="1.6" fill="#e8c876" opacity="0.85" />
          {/* Velvet box interior tray */}
          <polygon
            points="-50,4 -42,-12 42,-12 50,4"
            fill="#07130e"
            stroke="#234d3b"
            strokeWidth="1.3"
          />
          {/* Plush dark velvet ring pillow with center slot */}
          <ellipse cx="0" cy="-2" rx="34" ry="8.5" fill="#0c1d16" />
          <line x1="-22" y1="-2" x2="22" y2="-2" stroke="#030806" strokeWidth="2.4" strokeLinecap="round" />
        </g>

        {/* Rising Gleaming Sterling-Silver Solitaire Ring (matching uploaded TLEE photo!) */}
        <g transform="translate(0 -4)">
          <g className="rising-ring">
            {/* Slender gleaming sterling silver band (oval angled perspective) */}
            <ellipse
              cx="0"
              cy="6"
              rx="23"
              ry="24"
              fill="none"
              stroke="url(#p-silver-band)"
              strokeWidth="4.6"
            />
            {/* Inner subtle shadow rim for realistic 3D metallic depth */}
            <ellipse
              cx="0"
              cy="6"
              rx="20.8"
              ry="21.8"
              fill="none"
              stroke="#68788f"
              strokeWidth="0.9"
              opacity="0.6"
            />
            {/* Specular silver highlight arc along bottom-right shank */}
            <path
              d="M15 22 A23 24 0 0 0 22 9"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.88"
            />

            {/* Left Shoulder Graduated Accent Stones (2 close stones + 1 bezel outer stone) */}
            <g>
              <circle cx="-11.5" cy="-14.5" r="2.7" fill="url(#p-gem)" stroke="#c7d3e3" strokeWidth="0.7" />
              <circle cx="-16" cy="-10.8" r="2.2" fill="url(#p-gem)" stroke="#c7d3e3" strokeWidth="0.7" />
              <circle cx="-21.4" cy="-2.2" r="2.5" fill="url(#p-gem)" stroke="#d9e3f0" strokeWidth="0.9" />
            </g>

            {/* Right Shoulder Graduated Accent Stones */}
            <g>
              <circle cx="11.5" cy="-14.5" r="2.7" fill="url(#p-gem)" stroke="#c7d3e3" strokeWidth="0.7" />
              <circle cx="16" cy="-10.8" r="2.2" fill="url(#p-gem)" stroke="#c7d3e3" strokeWidth="0.7" />
              <circle cx="21.4" cy="-2.2" r="2.5" fill="url(#p-gem)" stroke="#d9e3f0" strokeWidth="0.9" />
            </g>

            {/* Crown Center Round Solitaire Diamond held by 6 delicate silver prongs */}
            <g transform="translate(0 -19)">
              <circle cx="0" cy="0" r="16" fill="url(#p-gem-halo)" />
              {/* Faceted round brilliant diamond */}
              <circle cx="0" cy="0" r="8.2" fill="url(#p-gem)" stroke="#dbe4f0" strokeWidth="0.9" />
              {/* Internal pavilion & table crystal facets */}
              <polygon
                points="0,-5.2 4.6,-2.4 4.6,2.4 0,5.2 -4.6,2.4 -4.6,-2.4"
                fill="#ffffff"
                fillOpacity="0.62"
                stroke="#b7c6db"
                strokeWidth="0.55"
              />
              <line x1="-7.2" y1="-3" x2="7.2" y2="3" stroke="#ffffff" strokeWidth="0.65" opacity="0.82" />
              <line x1="7.2" y1="-3" x2="-7.2" y2="3" stroke="#ffffff" strokeWidth="0.65" opacity="0.82" />
              <line x1="0" y1="-7.6" x2="0" y2="7.6" stroke="#ffffff" strokeWidth="0.65" opacity="0.78" />
              {/* 6 tiny gleaming silver prongs around the solitaire */}
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = ((deg - 90) * Math.PI) / 180
                return (
                  <circle
                    key={deg}
                    cx={Math.cos(rad) * 8.3}
                    cy={Math.sin(rad) * 8.3}
                    r="1.45"
                    fill="#eef3fa"
                    stroke="#7b8aa0"
                    strokeWidth="0.55"
                  />
                )
              })}

              {/* Primary 4-point diamond star glint */}
              <g transform="translate(5.5 -6)">
                <g className="diamond-glint-1">
                  <path
                    d="M0 -13 Q1.3 -1.3 13 0 Q1.3 1.3 0 13 Q-1.3 1.3 -13 0 Q-1.3 -1.3 0 -13 Z"
                    fill="#ffffff"
                  />
                </g>
              </g>
              {/* Secondary warm champagne glint */}
              <g transform="translate(-8 -3)">
                <g className="diamond-glint-2">
                  <path
                    d="M0 -8 Q0.9 -0.9 8 0 Q0.9 0.9 0 8 Q-0.9 0.9 -8 0 Q-0.9 -0.9 0 -8 Z"
                    fill="#fff2c2"
                  />
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

/**
 * Kneeling Little Fox (Linh / ông chã) on one knee holding up the open dark-emerald TLEE ring box.
 */
function KneelingFoxRig({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="fox-propose-enter">
        <g className="fox-kneel-breathe">
          {/* Ground shadow under kneeling stance */}
          <ellipse cx="4" cy="48" rx="36" ry="7" fill="#04050a" opacity="0.46" />

          {/* Fluffy Tail sweeping warmly behind kneeling body */}
          <g className="fox-tail">
            <path
              d="M-20 34 C-56 26 -58 -6 -30 -8 C-18 -8 -13 14 -16 32 Z"
              fill="#df7835"
              stroke="#2f1a12"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M-51 4 C-49 -6 -39 -9 -30 -8 C-25 -1 -28 9 -37 12 C-44 13 -50 11 -51 4 Z"
              fill="#fff5e6"
            />
          </g>

          {/* Kneeling Legs & Torso (back knee resting on snow, front knee raised upright) */}
          <g className="fox-body">
            {/* Back thigh & resting knee/foot on snow */}
            <path
              d="M-16 26 C-26 36 -25 46 -12 46 L2 46 C6 46 6 38 -2 34 Z"
              fill="#cf6b2c"
              stroke="#2f1a12"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <ellipse cx="-20" cy="45" rx="6.5" ry="3.8" fill="#3a231b" />

            {/* Slightly forward-leaning upper torso */}
            <path
              d="M-19 6 C-22 23 -16 38 -2 39 L12 39 C22 38 22 22 17 6 Z"
              fill="#e6823e"
              stroke="#2f1a12"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Cream belly fur */}
            <path d="M-5 15 C-7 25 -4 35 6 36 C14 35 15 24 12 15 Z" fill="#fff6e8" />

            {/* Front bent knee (classic one-knee proposal stance!) */}
            <path
              d="M6 25 C18 24 25 27 25 35 L25 45 L14 45 L14 36 C10 36 4 34 2 29 Z"
              fill="#e6823e"
              stroke="#2f1a12"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <ellipse cx="21" cy="45" rx="7" ry="4" fill="#3a231b" />

            {/* Emerald-Gold Knit Scarf */}
            <rect
              x="-19"
              y="3"
              width="39"
              height="10"
              rx="5"
              fill="#23735b"
              stroke="#2f1a12"
              strokeWidth="2.3"
            />
            <g className="fox-scarf-tail">
              <path
                d="M-14 12 L-3 12 L-8 31 L-19 31 Z"
                fill="#23735b"
                stroke="#2f1a12"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <line x1="-16" y1="20" x2="-6" y2="20" stroke="#f5d07a" strokeWidth="2.2" />
              <line x1="-17.5" y1="26" x2="-7.5" y2="26" stroke="#f5d07a" strokeWidth="1.7" />
            </g>

            {/* Outstretched Paws Holding the Open Dark-Emerald TLEE Ring Box */}
            <g transform="translate(22 14)">
              <g className="fox-ring-offer">
                {/* Outstretched arm */}
                <path
                  d="M-8 3 Q8 1 22 -3"
                  fill="none"
                  stroke="#e6823e"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M-8 3 Q8 1 22 -3"
                  fill="none"
                  stroke="#2f1a12"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
                <circle cx="23" cy="-3" r="4.3" fill="#3a231b" />

                {/* Tiny Radiant Open Forest-Emerald Ring Box held in paw */}
                <g transform="translate(32 -8)">
                  <circle cx="0" cy="-6" r="22" fill="url(#p-diamond-aura)" opacity="0.72" />
                  {/* Open box lid */}
                  <rect
                    x="-10"
                    y="-17"
                    width="20"
                    height="12"
                    rx="2.4"
                    transform="rotate(-14 0 -5)"
                    fill="#163c2d"
                    stroke="#ebd087"
                    strokeWidth="1.1"
                  />
                  {/* Box base */}
                  <rect
                    x="-10"
                    y="-5"
                    width="20"
                    height="11"
                    rx="2.4"
                    fill="#123125"
                    stroke="#2d5f49"
                    strokeWidth="1.2"
                  />
                  {/* Miniature sparkling silver ring peeking out */}
                  <circle cx="0" cy="-6" r="4.4" fill="none" stroke="#eef4fc" strokeWidth="1.6" />
                  <circle cx="0" cy="-10.5" r="2.2" fill="#ffffff" />
                </g>
              </g>
            </g>
          </g>

          {/* Little Fox Head tilted slightly upward with hopeful glistening eyes & warm blush */}
          <g transform="translate(2 -6) rotate(-7)">
            <g className="fox-head">
              <g className="fox-ear-l">
                <path
                  d="M-20 -17 L-30 -47 L-4 -29 Z"
                  fill="#e6823e"
                  stroke="#2f1a12"
                  strokeWidth="2.7"
                  strokeLinejoin="round"
                />
                <path d="M-18 -21 L-24 -38 L-9 -28 Z" fill="#f7c8a6" />
              </g>
              <g className="fox-ear-r">
                <path
                  d="M20 -17 L30 -47 L4 -29 Z"
                  fill="#e6823e"
                  stroke="#2f1a12"
                  strokeWidth="2.7"
                  strokeLinejoin="round"
                />
                <path d="M18 -21 L24 -38 L9 -28 Z" fill="#f7c8a6" />
              </g>

              <path
                d="M-29 -9 C-29 -29 -13 -36 0 -36 C13 -36 29 -29 29 -9 C29 7 15 14 0 14 C-15 14 -29 7 -29 -9 Z"
                fill="#e6823e"
                stroke="#2f1a12"
                strokeWidth="2.7"
              />
              <path
                d="M-27 -6 C-17 -8 -8 -4 0 2 C8 -4 17 -8 27 -6 C25 7 13 13 0 13 C-13 13 -25 7 -27 -6 Z"
                fill="#fff6e8"
              />

              {/* Hopeful sparkling eyes looking up-right toward Bunny */}
              <g className="fox-eye-open">
                <circle cx="-7" cy="-11" r="3.4" fill="#26150e" />
                <circle cx="13" cy="-11" r="3.4" fill="#26150e" />
                <circle cx="-6" cy="-12.5" r="1.35" fill="#ffffff" />
                <circle cx="14" cy="-12.5" r="1.35" fill="#ffffff" />
                <circle cx="-8" cy="-9.5" r="0.8" fill="#ffe6a8" />
                <circle cx="12" cy="-9.5" r="0.8" fill="#ffe6a8" />
              </g>
              <g className="fox-eye-blink" opacity="0">
                <path d="M-11 -11 Q-7 -9 -3 -11" fill="none" stroke="#26150e" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M9 -11 Q13 -9 17 -11" fill="none" stroke="#26150e" strokeWidth="2.2" strokeLinecap="round" />
              </g>

              {/* Shy rosy cheeks */}
              <ellipse cx="-16" cy="-2" rx="4.8" ry="2.6" fill="#f58d7c" opacity="0.82" />
              <ellipse cx="19" cy="-2" rx="4.8" ry="2.6" fill="#f58d7c" opacity="0.82" />

              <ellipse cx="3" cy="-1.5" rx="3.1" ry="2.1" fill="#26150e" />
              <path d="M-1.5 2.5 Q3 6.8 7.5 2.5" fill="none" stroke="#26150e" strokeWidth="2" strokeLinecap="round" />
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

/**
 * Blushing, sweetly surprised Little Bunny (Như Ngọc / bà chã) watching Fox kneel with the ring!
 */
function SurprisedBunnyRig({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="bunny-propose-root">
        <ellipse cx="0" cy="47" rx="24" ry="6" fill="#04050a" opacity="0.42" />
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

          {/* Red-Gold Cozy Scarf */}
          <rect x="-19" y="4" width="38" height="10" rx="5" fill="#c9463f" stroke="#2f1a12" strokeWidth="2.2" />
          <g className="bunny-scarf-tail">
            <path d="M5 12 L15 12 L18 33 L8 33 Z" fill="#c9463f" stroke="#2f1a12" strokeWidth="2.2" strokeLinejoin="round" />
            <line x1="6.5" y1="21" x2="16.5" y2="21" stroke="#fff2d6" strokeWidth="2.2" />
            <line x1="7.2" y1="27" x2="17.2" y2="27" stroke="#f5d07a" strokeWidth="1.7" />
          </g>

          {/* Cute surprised paws tucked warmly near chin/chest */}
          <ellipse cx="-10" cy="18" rx="5.2" ry="4.2" fill="#fff8ef" stroke="#2f1a12" strokeWidth="2.1" />
          <ellipse cx="4" cy="18" rx="5.2" ry="4.2" fill="#fff8ef" stroke="#2f1a12" strokeWidth="2.1" />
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

          {/* Sparkling wide eyes looking softly left toward kneeling Fox */}
          <g className="bunny-eye-open">
            <circle cx="-11" cy="-13" r="3.3" fill="#26150e" />
            <circle cx="7" cy="-13" r="3.3" fill="#26150e" />
            <circle cx="-12" cy="-14.3" r="1.25" fill="#ffffff" />
            <circle cx="6" cy="-14.3" r="1.25" fill="#ffffff" />
            <circle cx="-9.8" cy="-11.6" r="0.8" fill="#ffe6a8" />
            <circle cx="8.2" cy="-11.6" r="0.8" fill="#ffe6a8" />
          </g>
          <g className="bunny-eye-blink" opacity="0">
            <path d="M-14.5 -13 Q-11 -11 -7.5 -13" fill="none" stroke="#26150e" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M3.5 -13 Q7 -11 10.5 -13" fill="none" stroke="#26150e" strokeWidth="2.1" strokeLinecap="round" />
          </g>

          {/* Extra warm rosy blush */}
          <ellipse cx="-16.5" cy="-6.5" rx="5.2" ry="2.8" fill="#f58d8a" opacity="0.85" />
          <ellipse cx="14.5" cy="-6.5" rx="5.2" ry="2.8" fill="#f58d8a" opacity="0.85" />
          <ellipse cx="-2" cy="-8.5" rx="2.5" ry="1.8" fill="#d97b79" />
          {/* Cute tiny "o" / shy smile of touched surprise */}
          <path d="M-5.2 -3.4 Q-2 -0.2 1.2 -3.4" fill="none" stroke="#26150e" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Little floating sparkle + heart surprise cues above Bunny */}
        <g className="bunny-flutter" transform="translate(-26 -42)">
          <path d="M0 -8 Q1 -1 8 0 Q1 1 0 8 Q-1 1 -8 0 Q-1 -1 0 -8 Z" fill="#ffe49e" />
        </g>
        <g className="bunny-flutter-2" transform="translate(26 -38)">
          <path
            d="M0 3 C-4 -1 -8 -3 -8 -6.5 C-8 -9 -6 -10.5 -3.8 -10.5 C-1.8 -10.5 -0.6 -9.2 0 -8 C0.6 -9.2 1.8 -10.5 3.8 -10.5 C6 -10.5 8 -9 8 -6.5 C8 -3 4 -1 0 3 Z"
            fill="#ff9e9e"
            opacity="0.9"
          />
        </g>
      </g>
    </g>
  )
}

/**
 * Joyful Animated Hugging Couple (Little Fox & Little Bunny tightly embracing after "Có, em đồng ý!")
 * complete with cheeks touching, happy ^ ^ eyes, wagging fox tail, intertwined scarves,
 * floating hearts, and the tiny sparkling silver ring gleaming on Little Bunny's paw!
 */
function HuggingFoxBunnyRig() {
  return (
    <g transform="translate(210 296) scale(1.06)">
      {/* Radiant rose-gold embrace glow behind the hugging couple */}
      <circle className="hug-aura" cx="0" cy="-12" r="128" fill="url(#p-hug-aura)" />

      {/* Ground shadow beneath embracing couple */}
      <ellipse cx="0" cy="54" rx="54" ry="9" fill="#04050a" opacity="0.48" />

      {/* Floating Hearts rising joyously out of the hug */}
      {[
        { x: 0, y: -74, s: 1.35, c: '#ff8da1', cls: 'hug-heart-1' },
        { x: -34, y: -58, s: 0.92, c: '#ffd97d', cls: 'hug-heart-2' },
        { x: 36, y: -62, s: 0.96, c: '#ffa99e', cls: 'hug-heart-3' },
        { x: -16, y: -96, s: 0.72, c: '#ffe7a3', cls: 'hug-heart-4' },
        { x: 20, y: -92, s: 0.78, c: '#ff96aa', cls: 'hug-heart-5' },
      ].map((h, i) => (
        <g key={i} transform={`translate(${h.x} ${h.y}) scale(${h.s})`}>
          <g className={h.cls}>
            <path
              d="M0 7 C-7 1 -13 -3 -13 -8.5 C-13 -12.5 -9.8 -15.2 -6 -15.2 C-3 -15.2 -1 -13.2 0 -11.2 C1 -13.2 3 -15.2 6 -15.2 C9.8 -15.2 13 -12.5 13 -8.5 C13 -3 7 1 0 7 Z"
              fill={h.c}
            />
          </g>
        </g>
      ))}

      {/* Main animated gentle hug sway & joyful squeeze */}
      <g className="hug-embrace-root">
        {/* === FOX (LEFT, LEANING IN WARMLY) === */}
        <g className="hug-fox-slide">
          {/* Excitedly wagging fluffy fox tail behind him */}
          <g className="hug-fox-tail">
            <path
              d="M-36 38 C-74 26 -74 -10 -44 -12 C-31 -12 -26 12 -30 34 Z"
              fill="#df7835"
              stroke="#2f1a12"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M-67 0 C-65 -10 -54 -13 -44 -12 C-39 -5 -42 5 -52 8 C-59 9 -66 7 -67 0 Z"
              fill="#fff5e6"
            />
          </g>

          {/* Fox body leaning lovingly into Bunny */}
          <path
            d="M-38 8 C-42 29 -36 47 -20 49 L-2 49 C11 47 11 28 5 7 Z"
            fill="#e6823e"
            stroke="#2f1a12"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M-24 18 C-26 30 -24 44 -14 46 C-4 45 -3 31 -7 18 Z" fill="#fff6e8" />
          <ellipse cx="-26" cy="48" rx="6.5" ry="4" fill="#3a231b" />
          <ellipse cx="-9" cy="48" rx="6.5" ry="4" fill="#3a231b" />

          {/* Fox emerald scarf */}
          <rect x="-38" y="4" width="42" height="10" rx="5" fill="#23735b" stroke="#2f1a12" strokeWidth="2.2" />
          <g className="fox-scarf-tail">
            <path d="M-34 12 L-23 12 L-27 33 L-38 33 Z" fill="#23735b" stroke="#2f1a12" strokeWidth="2.2" strokeLinejoin="round" />
            <line x1="-35.5" y1="21" x2="-25.5" y2="21" stroke="#f5d07a" strokeWidth="2.2" />
            <line x1="-36.5" y1="27" x2="-26.5" y2="27" stroke="#f5d07a" strokeWidth="1.7" />
          </g>

          {/* Fox head tilted gently right, cheek pressed warmly against Bunny's cheek */}
          <g transform="translate(-18 -14) rotate(8)">
            <path d="M-20 -16 L-30 -46 L-5 -28 Z" fill="#e6823e" stroke="#2f1a12" strokeWidth="2.7" strokeLinejoin="round" />
            <path d="M-18 -20 L-24 -37 L-9 -27 Z" fill="#f7c8a6" />
            <path d="M19 -16 L28 -44 L4 -28 Z" fill="#e6823e" stroke="#2f1a12" strokeWidth="2.7" strokeLinejoin="round" />
            <path d="M17 -20 L23 -36 L8 -27 Z" fill="#f7c8a6" />

            <path
              d="M-28 -8 C-28 -28 -13 -35 0 -35 C13 -35 28 -28 28 -8 C28 8 14 15 0 15 C-14 15 -28 8 -28 -8 Z"
              fill="#e6823e"
              stroke="#2f1a12"
              strokeWidth="2.7"
            />
            <path
              d="M-26 -5 C-16 -7 -7 -3 0 3 C7 -3 16 -7 26 -5 C24 8 13 14 0 14 C-13 14 -24 8 -26 -5 Z"
              fill="#fff6e8"
            />
            {/* Joyful closed smiling eyes ^ ^ */}
            <path d="M-13 -8 Q-8 -15 -3 -8" fill="none" stroke="#26150e" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M6 -8 Q11 -15 16 -8" fill="none" stroke="#26150e" strokeWidth="2.5" strokeLinecap="round" />
            {/* Warm rosy cheeks */}
            <ellipse cx="-16" cy="-1" rx="4.8" ry="2.6" fill="#f58d7c" opacity="0.82" />
            <ellipse cx="17" cy="-1" rx="4.8" ry="2.6" fill="#f58d7c" opacity="0.88" />
            <ellipse cx="2" cy="-1" rx="3" ry="2" fill="#26150e" />
            <path d="M-3 3 Q2 8 7 3" fill="none" stroke="#26150e" strokeWidth="2.1" strokeLinecap="round" />
          </g>
        </g>

        {/* === BUNNY (RIGHT, NESTLED HAPPILY IN FOX'S ARMS) === */}
        <g className="hug-bunny-slide">
          <circle cx="38" cy="39" r="8.5" fill="#fff9f0" stroke="#2f1a12" strokeWidth="2.5" />
          {/* Bunny body leaned warmly against Fox */}
          <path
            d="M-4 9 C-8 29 -4 47 11 49 L25 49 C38 47 40 29 34 9 Z"
            fill="#fff8ef"
            stroke="#2f1a12"
            strokeWidth="2.7"
            strokeLinejoin="round"
          />
          <ellipse cx="9" cy="47.5" rx="5.5" ry="3.5" fill="#f3d8cf" stroke="#2f1a12" strokeWidth="1.8" />
          <ellipse cx="25" cy="47.5" rx="5.5" ry="3.5" fill="#f3d8cf" stroke="#2f1a12" strokeWidth="1.8" />

          {/* Bunny red scarf */}
          <rect x="-3" y="5" width="38" height="10" rx="5" fill="#c9463f" stroke="#2f1a12" strokeWidth="2.2" />
          <g className="bunny-scarf-tail">
            <path d="M22 13 L32 13 L35 34 L25 34 Z" fill="#c9463f" stroke="#2f1a12" strokeWidth="2.2" strokeLinejoin="round" />
            <line x1="23.5" y1="22" x2="33.5" y2="22" stroke="#fff2d6" strokeWidth="2.2" />
            <line x1="24.2" y1="28" x2="34.2" y2="28" stroke="#f5d07a" strokeWidth="1.7" />
          </g>

          {/* Bunny head tilted affectionately left against Fox's cheek */}
          <g transform="translate(18 -13) rotate(-9)">
            <g className="bunny-ear-l">
              <ellipse cx="-8" cy="-46" rx="7.8" ry="22" transform="rotate(-14 -8 -46)" fill="#fff8ef" stroke="#2f1a12" strokeWidth="2.7" />
              <ellipse cx="-8" cy="-45" rx="3.6" ry="13.5" transform="rotate(-14 -8 -45)" fill="#f3b6b0" />
            </g>
            <g className="bunny-ear-r">
              <ellipse cx="11" cy="-45" rx="7.8" ry="22" transform="rotate(14 11 -45)" fill="#fff8ef" stroke="#2f1a12" strokeWidth="2.7" />
              <ellipse cx="11" cy="-44" rx="3.6" ry="13.5" transform="rotate(14 11 -44)" fill="#f3b6b0" />
            </g>

            <ellipse cx="0" cy="-10" rx="24.5" ry="21.5" fill="#fff8ef" stroke="#2f1a12" strokeWidth="2.7" />
            {/* Joyful happy closed eyes ^ ^ */}
            <path d="M-13 -11 Q-8.5 -17.5 -4 -11" fill="none" stroke="#26150e" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M3 -11 Q7.5 -17.5 12 -11" fill="none" stroke="#26150e" strokeWidth="2.4" strokeLinecap="round" />
            {/* Warm rosy cheeks */}
            <ellipse cx="-15" cy="-4" rx="4.8" ry="2.6" fill="#f58d8a" opacity="0.88" />
            <ellipse cx="14" cy="-4" rx="4.8" ry="2.6" fill="#f58d8a" opacity="0.82" />
            <ellipse cx="-1" cy="-6" rx="2.5" ry="1.8" fill="#d97b79" />
            <path d="M-4.5 -1 Q-1 3.2 2.5 -1" fill="none" stroke="#26150e" strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>

        {/* === FOREGROUND INTERTWINED HUGGING ARMS + TINY SPARKLING SILVER RING ON BUNNY'S PAW! === */}
        <g className="hug-arms">
          {/* Fox's warm orange arm wrapped lovingly around Bunny's back/waist */}
          <path
            d="M-20 18 C-4 27 14 27 25 20"
            fill="none"
            stroke="#e6823e"
            strokeWidth="10.5"
            strokeLinecap="round"
          />
          <path
            d="M-20 18 C-4 27 14 27 25 20"
            fill="none"
            stroke="#2f1a12"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <ellipse cx="26" cy="20" rx="5.2" ry="4" fill="#3a231b" />

          {/* Bunny's cute white paw resting gently on Fox's chest/shoulder wearing the sparkling ring! */}
          <path
            d="M12 18 C4 14 -6 14 -12 20"
            fill="none"
            stroke="#fff8ef"
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <path
            d="M12 18 C4 14 -6 14 -12 20"
            fill="none"
            stroke="#2f1a12"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="-13" cy="20" r="4.4" fill="#fff8ef" stroke="#2f1a12" strokeWidth="2" />
          {/* Tiny sparkling silver solitaire ring gleaming right on Bunny's paw! */}
          <circle cx="-13" cy="20" r="2.6" fill="none" stroke="#e8eff8" strokeWidth="1.2" />
          <g transform="translate(-13 17.5)">
            <g className="hug-ring-sparkle">
              <circle cx="0" cy="0" r="1.8" fill="#ffffff" />
              <path d="M0 -7 Q0.7 -0.7 7 0 Q0.7 0.7 0 7 Q-0.7 0.7 -7 0 Q-0.7 -0.7 0 -7 Z" fill="#fff8db" />
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

export function ProposalFinale({
  initialAccepted = false,
  entranceDelaySec = 0,
  audioPlaying,
  onToggleAudio,
  onClose,
  onAccepted,
  onDodgeSound,
  onAcceptSound,
  onUiTap,
}: ProposalFinaleProps) {
  const [phase, setPhase] = useState<'proposing' | 'accepted'>(
    initialAccepted ? 'accepted' : 'proposing',
  )
  const [dodgeCount, setDodgeCount] = useState(0)
  const [noPos, setNoPos] = useState<{ x: number; y: number; rot: number } | null>(null)
  const [celebrationNote, setCelebrationNote] = useState('')
  const [noteSent, setNoteSent] = useState(false)
  const [sendingNote, setSendingNote] = useState(false)

  const stageRef = useRef<SVGSVGElement | null>(null)
  const yesBtnRef = useRef<HTMLButtonElement | null>(null)
  const noBtnRef = useRef<HTMLButtonElement | null>(null)
  const lastDodgeTsRef = useRef(0)
  const acceptGuardUntilRef = useRef(0)

  // GSAP Choreography for both Act 1 (Kneeling + Ring Box Opening) & Act 2 (Joyful Embrace)
  useEffect(() => {
    const svg = stageRef.current
    if (!svg) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const ctx = gsap.context(() => {
      const cam = svg.querySelector('.proposal-camera')
      if (cam && !reducedMotion) {
        gsap.fromTo(
          cam,
          { scale: 1.05, y: 8, svgOrigin: '210 360' },
          { scale: 1, y: 0, duration: 1.4, ease: 'power2.out' },
        )
      }

      if (!reducedMotion) {
        svg.querySelectorAll('.twinkle-star').forEach((star, i) => {
          gsap.to(star, {
            opacity: 0.25 + (i % 3) * 0.16,
            duration: 1.9 + (i % 4) * 0.6,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: (i * 0.27) % 2.2,
          })
        })

        const aurora = svg.querySelector('.proposal-aurora')
        if (aurora) {
          gsap.to(aurora, { x: 24, y: -7, duration: 5.4, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
      }

      if (phase === 'proposing') {
        const foxEnter = svg.querySelector('.fox-propose-enter')
        const foxBreathe = svg.querySelector('.fox-kneel-breathe')
        const foxOffer = svg.querySelector('.fox-ring-offer')
        const foxTail = svg.querySelector('.fox-tail')
        const foxScarf = svg.querySelector('.fox-scarf-tail')
        const bunnyRoot = svg.querySelector('.bunny-propose-root')
        const bunnyScarf = svg.querySelector('.bunny-scarf-tail')
        const showcase = svg.querySelector('.ring-showcase')
        const lid = svg.querySelector('.tlee-lid-open')
        const ring = svg.querySelector('.rising-ring')
        const beam = svg.querySelector('.box-light-beam')
        const glint1 = svg.querySelector('.diamond-glint-1')
        const glint2 = svg.querySelector('.diamond-glint-2')

        if (reducedMotion) {
          if (showcase) gsap.set(showcase, { opacity: 1, scale: 1 })
          return
        }

        // Fox glides in from left and kneels gracefully (timed right as blinding flash subsides!)
        const d = entranceDelaySec
        if (foxEnter) {
          gsap.fromTo(
            foxEnter,
            { x: -120, y: -14, opacity: 0 },
            { x: 0, y: 0, opacity: 1, duration: 1.25, delay: d, ease: 'power3.out' },
          )
        }
        if (foxOffer) {
          gsap.fromTo(
            foxOffer,
            { rotation: 16, opacity: 0, transformOrigin: '0% 50%' },
            { rotation: 0, opacity: 1, duration: 0.85, delay: d + 0.72, ease: 'back.out(1.4)' },
          )
        }
        if (foxBreathe) {
          gsap.to(foxBreathe, {
            scaleY: 1.022,
            transformOrigin: '50% 100%',
            duration: 2.2,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          })
        }
        if (foxTail) {
          gsap.to(foxTail, { rotation: 8, transformOrigin: '85% 85%', duration: 1.9, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        if (foxScarf) {
          gsap.to(foxScarf, { rotation: -6, transformOrigin: '50% 0%', duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        if (bunnyRoot) {
          gsap.to(bunnyRoot, { scaleY: 1.024, transformOrigin: '50% 100%', duration: 2.0, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        if (bunnyScarf) {
          gsap.to(bunnyScarf, { rotation: 6, transformOrigin: '50% 0%', duration: 2.2, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }

        // TLEE Ring Box hero showcase reveals, lid lifts open, diamond ring floats & glints!
        if (showcase) {
          gsap.fromTo(
            showcase,
            { scale: 0.72, y: 26, opacity: 0, transformOrigin: '50% 50%' },
            { scale: 1, y: 0, opacity: 1, duration: 1.05, delay: d + 0.55, ease: 'power3.out' },
          )
        }
        if (lid) {
          gsap.fromTo(
            lid,
            { scaleY: 0.25, opacity: 0.5, transformOrigin: '50% 100%' },
            { scaleY: 1, opacity: 1, duration: 0.9, delay: d + 0.9, ease: 'back.out(1.3)' },
          )
        }
        if (beam) {
          gsap.fromTo(
            beam,
            { scaleY: 0.1, opacity: 0, transformOrigin: '50% 100%' },
            { scaleY: 1, opacity: 0.76, duration: 1.0, delay: d + 1.05, ease: 'power2.out' },
          )
        }
        if (ring) {
          gsap.fromTo(
            ring,
            { y: 24, scale: 0.65, opacity: 0, transformOrigin: '50% 50%' },
            { y: 0, scale: 1, opacity: 1, duration: 1.0, delay: d + 1.0, ease: 'back.out(1.45)' },
          )
          gsap.to(ring, { y: -5.5, duration: 2.3, delay: d + 2.0, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        if (glint1) {
          gsap.fromTo(
            glint1,
            { scale: 0.45, rotation: 0, opacity: 0.65, transformOrigin: '50% 50%' },
            { scale: 1.18, rotation: 45, opacity: 1, duration: 1.35, repeat: -1, yoyo: true, ease: 'sine.inOut' },
          )
        }
        if (glint2) {
          gsap.fromTo(
            glint2,
            { scale: 0.35, rotation: 15, opacity: 0.4, transformOrigin: '50% 50%' },
            { scale: 1.12, rotation: -30, opacity: 0.95, duration: 1.65, delay: 0.45, repeat: -1, yoyo: true, ease: 'sine.inOut' },
          )
        }

        // Cute blinking & sparkle cues on Bunny
        const wireBlink = (openSel: string, blinkSel: string, offset: number) => {
          const openEl = svg.querySelector(openSel)
          const blinkEl = svg.querySelector(blinkSel)
          if (!openEl || !blinkEl) return
          const tl = gsap.timeline({ repeat: -1, repeatDelay: 3.0 + offset, delay: 1.5 + offset })
          tl.set(openEl, { opacity: 0 })
            .set(blinkEl, { opacity: 1 })
            .to({}, { duration: 0.13 })
            .set(openEl, { opacity: 1 })
            .set(blinkEl, { opacity: 0 })
        }
        wireBlink('.fox-eye-open', '.fox-eye-blink', 0)
        wireBlink('.bunny-eye-open', '.bunny-eye-blink', 0.9)

        const flutter1 = svg.querySelector('.bunny-flutter')
        const flutter2 = svg.querySelector('.bunny-flutter-2')
        if (flutter1) {
          gsap.to(flutter1, { y: -6, scale: 1.2, opacity: 0.5, transformOrigin: '50% 50%', duration: 1.5, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
        if (flutter2) {
          gsap.to(flutter2, { y: -8, scale: 1.15, opacity: 0.45, transformOrigin: '50% 50%', duration: 1.8, delay: 0.4, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }
      } else {
        // ACT 2: Joyful Rush & Tight Loving Embrace!
        const foxSlide = svg.querySelector('.hug-fox-slide')
        const bunnySlide = svg.querySelector('.hug-bunny-slide')
        const arms = svg.querySelector('.hug-arms')
        const embrace = svg.querySelector('.hug-embrace-root')
        const tail = svg.querySelector('.hug-fox-tail')
        const hugAura = svg.querySelector('.hug-aura')
        const ringSparkle = svg.querySelector('.hug-ring-sparkle')

        if (reducedMotion) return

        if (foxSlide) {
          gsap.fromTo(foxSlide, { x: -58, opacity: 0 }, { x: 0, opacity: 1, duration: 0.72, ease: 'back.out(1.5)' })
        }
        if (bunnySlide) {
          gsap.fromTo(bunnySlide, { x: 58, opacity: 0 }, { x: 0, opacity: 1, duration: 0.72, ease: 'back.out(1.5)' })
        }
        if (arms) {
          gsap.fromTo(arms, { opacity: 0, scale: 0.85, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.55, delay: 0.38, ease: 'back.out(1.6)' })
        }
        if (embrace) {
          gsap.fromTo(
            embrace,
            { rotation: -2.2, scaleY: 0.98, transformOrigin: '50% 100%' },
            { rotation: 2.2, scaleY: 1.025, duration: 2.1, delay: 0.7, repeat: -1, yoyo: true, ease: 'sine.inOut' },
          )
        }
        if (tail) {
          gsap.fromTo(
            tail,
            { rotation: -10, transformOrigin: '85% 85%' },
            { rotation: 16, duration: 0.48, repeat: -1, yoyo: true, ease: 'sine.inOut' },
          )
        }
        if (hugAura) {
          gsap.fromTo(
            hugAura,
            { scale: 0.75, opacity: 0.55, transformOrigin: '50% 50%' },
            { scale: 1.12, opacity: 1, duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut' },
          )
        }
        if (ringSparkle) {
          gsap.to(ringSparkle, { scale: 1.3, rotation: 45, transformOrigin: '50% 50%', duration: 1.1, repeat: -1, yoyo: true, ease: 'sine.inOut' })
        }

        // Joyful floating hearts rising up toward the stars
        ;['.hug-heart-1', '.hug-heart-2', '.hug-heart-3', '.hug-heart-4', '.hug-heart-5'].forEach((sel, i) => {
          const el = svg.querySelector(sel)
          if (!el) return
          gsap.fromTo(
            el,
            { y: 18, scale: 0.35, opacity: 0, transformOrigin: '50% 50%' },
            {
              y: -34 - i * 8,
              scale: 1.05,
              keyframes: [
                { opacity: 0.95, duration: 0.55 },
                { opacity: 0.85, duration: 1.4 },
                { opacity: 0, duration: 0.85 },
              ],
              duration: 2.8 + i * 0.25,
              delay: 0.3 + i * 0.34,
              repeat: -1,
              repeatDelay: 0.35,
              ease: 'power1.out',
            },
          )
        })
      }
    }, svg)

    return () => ctx.revert()
  }, [entranceDelaySec, phase])

  /**
   * Unclickable runaway "Không" button: on EVERY tap/click attempt it leaps immediately
   * to a brand-new random safe position inside the viewport, well away from both its previous
   * spot AND the "Có" button!
   */
  const dodgeNoButton = useCallback(
    (e?: React.SyntheticEvent) => {
      if (e) {
        e.preventDefault()
        e.stopPropagation()
      }
      if (phase !== 'proposing') return

      const now = performance.now()
      // Always block accidental ghost-clicks on "Có" right after touching "Không"
      acceptGuardUntilRef.current = now + 480
      if (now - lastDodgeTsRef.current < 120) return
      lastDodgeTsRef.current = now

      onDodgeSound?.()

      const vw = window.innerWidth
      const vh = window.innerHeight
      const btnRect = noBtnRef.current?.getBoundingClientRect()
      const btnW = Math.max(btnRect?.width ?? 108, 96)
      const btnH = Math.max(btnRect?.height ?? 44, 42)
      const yesRect = yesBtnRef.current?.getBoundingClientRect()

      const padX = 18
      const minY = 76
      const maxX = Math.max(padX, vw - btnW - padX)
      const maxY = Math.max(minY, vh - btnH - 28)

      const prevX = noPos?.x ?? btnRect?.left ?? vw * 0.5
      const prevY = noPos?.y ?? btnRect?.top ?? vh * 0.78
      const minJumpDist = Math.min(145, Math.min(vw, vh) * 0.34)

      let bestX = padX + Math.random() * (maxX - padX)
      let bestY = minY + Math.random() * (maxY - minY)
      let bestScore = -1

      for (let i = 0; i < 24; i++) {
        const cx = padX + Math.random() * (maxX - padX)
        const cy = minY + Math.random() * (maxY - minY)

        // Never overlap the "Có" button (keep 24px buffer!)
        if (yesRect) {
          const overlapsYes =
            cx < yesRect.right + 24 &&
            cx + btnW > yesRect.left - 24 &&
            cy < yesRect.bottom + 24 &&
            cy + btnH > yesRect.top - 24
          if (overlapsYes) continue
        }

        const distFromPrev = Math.hypot(cx - prevX, cy - prevY)
        if (distFromPrev >= minJumpDist) {
          bestX = cx
          bestY = cy
          bestScore = distFromPrev
          break
        }
        if (distFromPrev > bestScore) {
          bestScore = distFromPrev
          bestX = cx
          bestY = cy
        }
      }

      const rot = (Math.random() - 0.5) * 18
      setNoPos({ x: Math.round(bestX), y: Math.round(bestY), rot })
      setDodgeCount((c) => c + 1)
    },
    [noPos, onDodgeSound, phase],
  )

  const handleAccept = useCallback(() => {
    if (phase === 'accepted') return
    // Ignore delayed synthetic mobile clicks triggered right after tapping the runaway "Không" button
    if (performance.now() < acceptGuardUntilRef.current) return
    onAcceptSound?.()
    setPhase('accepted')
    setNoPos(null)
    onAccepted(dodgeCount)

    // Immediately persist the proposal acceptance + dodge count to /api/responses & localStorage
    void submitQuizResponse({
      answers: [
        {
          questionId: 'proposal_answer',
          question: 'Lời tỏ tình chiếc nhẫn Giáng sinh: “Em đồng ý làm bạn gái anh nhé?”',
          answer: '💍 Có, em đồng ý!',
        },
      ],
      note:
        dodgeCount > 0
          ? `(Đã cố bấm nút Không ${dodgeCount} lần nhưng nút chạy mất tiêu 😜)`
          : '(Bà chã bấm Có ngay không do dự luôn! 💛)',
      dodgeCount,
    })
  }, [dodgeCount, onAcceptSound, onAccepted, phase])

  const handleSendCelebrationNote = useCallback(async () => {
    const clean = celebrationNote.trim()
    if (!clean || sendingNote) return
    onUiTap?.()
    setSendingNote(true)
    await submitQuizResponse({
      answers: [
        {
          questionId: 'proposal_answer',
          question: 'Lời nhắn đầu tiên sau khi đồng ý làm bạn gái anh',
          answer: '💍 Chính thức là của nhau (25/12)',
        },
      ],
      note: clean,
      dodgeCount,
    })
    setSendingNote(false)
    setNoteSent(true)
  }, [celebrationNote, dodgeCount, onUiTap, sendingNote])

  const teaseText =
    dodgeCount > 0 ? DODGE_TEASES[(dodgeCount - 1) % DODGE_TEASES.length] : null
  const yesScale = Math.min(1 + dodgeCount * 0.018, 1.08)

  return (
    <div className="fixed inset-0 z-50 h-dvh w-screen overflow-hidden bg-[#04050c]">
      {/* 1. Starlit Midnight-Gold -> Warm Rose-Gold Celebration Sky */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-1000 ease-out"
        style={{
          background:
            phase === 'accepted'
              ? 'radial-gradient(ellipse 96% 68% at 50% 34%, #572a3e 0%, #24162c 52%, #070610 100%)'
              : 'radial-gradient(ellipse 96% 68% at 50% 28%, #1d2e3d 0%, #11162a 52%, #05060e 100%)',
        }}
      />

      {/* 2. Unified Full-Screen Animated SVG Stage (Kneeling Fox + TLEE Box & Ring -> Hugging Couple) */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <svg
          ref={stageRef}
          viewBox="0 0 420 780"
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={
            phase === 'accepted'
              ? 'Chú Cáo và Thỏ nhỏ ôm nhau hạnh phúc sau khi đồng ý'
              : 'Chú Cáo quỳ xuống mở hộp nhẫn TLEE Jewelry tỏ tình với Thỏ nhỏ'
          }
        >
          <defs>
            <radialGradient id="p-diamond-aura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffdf2" stopOpacity="0.82" />
              <stop offset="32%" stopColor="#f8df9c" stopOpacity="0.34" />
              <stop offset="68%" stopColor="#6bc4a2" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#000" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="p-box-beam" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#fff9e2" stopOpacity="0.46" />
              <stop offset="55%" stopColor="#f5d07a" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="p-emerald-box" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#214d3b" />
              <stop offset="55%" stopColor="#143326" />
              <stop offset="100%" stopColor="#0b1f17" />
            </linearGradient>
            <linearGradient id="p-emerald-front" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#183d2e" />
              <stop offset="100%" stopColor="#0a1c14" />
            </linearGradient>
            <linearGradient id="p-silver-band" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="28%" stopColor="#dce4f0" />
              <stop offset="55%" stopColor="#9aa7ba" />
              <stop offset="82%" stopColor="#f2f6fc" />
              <stop offset="100%" stopColor="#b8c4d6" />
            </linearGradient>
            <radialGradient id="p-gem" cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#eef5ff" />
              <stop offset="82%" stopColor="#c4d4ea" />
              <stop offset="100%" stopColor="#95a7c2" />
            </radialGradient>
            <radialGradient id="p-gem-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="48%" stopColor="#fff2c8" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="p-hug-aura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffdfa3" stopOpacity="0.6" />
              <stop offset="42%" stopColor="#ff8ca8" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#000" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="p-aurora-1" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor="#278c6a" stopOpacity="0" />
              <stop offset="36%" stopColor="#35a87e" stopOpacity="0.22" />
              <stop offset="68%" stopColor="#f5d07a" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#f5d07a" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="p-aurora-rose" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor="#ff8da8" stopOpacity="0" />
              <stop offset="42%" stopColor="#ff9eb0" stopOpacity="0.26" />
              <stop offset="72%" stopColor="#ffd97d" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#ffd97d" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="p-ground" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={phase === 'accepted' ? '#2c1c2c' : '#1b2638'} />
              <stop offset="44%" stopColor={phase === 'accepted' ? '#160f1c' : '#101422'} />
              <stop offset="100%" stopColor="#05050a" />
            </linearGradient>
          </defs>

          <g className="proposal-camera">
            {/* Twinkling Christmas Stars */}
            <g>
              {SKY_STARS.map((s, idx) => (
                <circle
                  key={idx}
                  className="twinkle-star"
                  cx={s.x}
                  cy={s.y}
                  r={s.r}
                  fill="#fff2cf"
                  opacity={s.o}
                />
              ))}
            </g>

            {/* Drifting Northern Aurora Ribbon */}
            <g className="proposal-aurora">
              <path
                d="M-320 132 Q-40 72 210 124 T760 96 L760 212 Q420 164 210 202 T-320 226 Z"
                fill={phase === 'accepted' ? 'url(#p-aurora-rose)' : 'url(#p-aurora-1)'}
              />
            </g>

            {/* Distant Snow-Dusted Pine Forest */}
            <g fill={phase === 'accepted' ? '#1b1121' : '#0f1728'} opacity="0.72">
              {[
                { x: -190, y: 438, s: 1.15 },
                { x: -90, y: 432, s: 1.25 },
                { x: 18, y: 436, s: 0.92 },
                { x: 392, y: 432, s: 1.05 },
                { x: 488, y: 436, s: 1.22 },
                { x: 590, y: 438, s: 1.0 },
              ].map((t, i) => (
                <g key={i} transform={`translate(${t.x} ${t.y}) scale(${t.s})`}>
                  <polygon points="0,-116 -26,-52 26,-52" />
                  <polygon points="0,-84 -34,-18 34,-18" />
                  <polygon points="0,-50 -42,24 42,24" />
                </g>
              ))}
            </g>

            {/* Panoramic Snowy Hilltop Ground */}
            <path
              d={
                phase === 'accepted'
                  ? 'M-360 392 Q-40 352 210 362 T780 392 L780 940 L-360 940 Z'
                  : 'M-360 404 Q-40 366 210 376 T780 404 L780 940 L-360 940 Z'
              }
              fill="url(#p-ground)"
            />

            {phase === 'proposing' ? (
              <g key="act-propose">
                {/* Zoomed Hero Showcase of the Exact Forest-Emerald TLEE Box & Sparkling Silver Ring */}
                <TleeRingBoxShowcase />

                {/* Little Fox Kneeling on One Knee Offering the Ring Box -> Blushing Surprised Little Bunny */}
                <KneelingFoxRig x={132} y={348} scale={0.92} />
                <SurprisedBunnyRig x={292} y={344} scale={0.92} />
              </g>
            ) : (
              <g key="act-hug">
                {/* Radiant Star Crest above the Embracing Couple */}
                <g transform="translate(210 108) scale(0.84)">
                  <circle cx="0" cy="0" r="56" fill="url(#p-hug-aura)" opacity="0.72" />
                  <polygon
                    points="0,-20 5.5,-7 19.5,-5.8 8.8,3.6 12.2,17.5 0,10 -12.2,17.5 -8.8,3.6 -19.5,-5.8 -5.5,-7"
                    fill="#ffeca8"
                    stroke="#fffbf0"
                    strokeWidth="1.2"
                  />
                </g>

                {/* Little Fox & Little Bunny Embracing Tightly! */}
                <HuggingFoxBunnyRig />
              </g>
            )}
          </g>
        </svg>
      </div>

      {/* 3. Live 60fps Canvas Snowfall (proposing) -> Warm Floating Hearts & Embers (accepted!) */}
      <StoryAtmosphereCanvas mode={phase === 'accepted' ? 'cozy_hearts' : 'snow_stars'} />

      {/* 4. Top & Bottom Cinematic Gradient Scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-25 h-24 bg-gradient-to-b from-[#04050c]/80 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-25 h-[48%] bg-gradient-to-t from-[#04050b] via-[#05060f]/92 to-transparent"
      />

      {/* 5. Top Bar Controls (Music Toggle Left + Return to Tree Right) */}
      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top,0px)+0.95rem)] sm:px-6 sm:pt-6">
        <button
          type="button"
          onClick={onToggleAudio}
          aria-label={audioPlaying ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
          aria-pressed={audioPlaying}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#f5d07a]/28 bg-[#0b0a14]/65 text-[#f5d07a] backdrop-blur-md transition hover:border-[#f5d07a]/60 active:scale-95"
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

        <button
          type="button"
          onClick={() => {
            onUiTap?.()
            onClose()
          }}
          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#f5d07a]/26 bg-[#0b0a14]/65 px-3.5 text-xs font-medium text-[#f5e7c6]/85 backdrop-blur-md transition hover:border-[#f5d07a]/55 active:scale-95"
        >
          <span>Cây thông 3D</span>
          <span aria-hidden="true">✕</span>
        </button>
      </header>

      {/* 6. Lower-Third Interactive Proposal / Hug Celebration Dialogue Card */}
      <main className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[60dvh] w-full max-w-[440px] overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.95rem)] touch-pan-y sm:pb-7">
        {phase === 'proposing' ? (
          <div className="animate-card-reveal rounded-[24px] border border-[#f5d07a]/45 bg-[#0c0b16]/88 p-4 text-center shadow-[0_0_50px_rgba(245,208,122,0.18),0_20px_60px_rgba(0,0,0,0.82)] backdrop-blur-xl sm:p-5">
            <p className="font-story-serif text-[11px] font-semibold tracking-[0.22em] text-[#f5d07a]/90 uppercase">
              Ơ KHOAN CÒN 1 CHUYỆN • 25/12
            </p>
            <h1 className="font-story-serif gold-title-glow mt-1 text-[1.42rem] leading-[1.22] font-semibold sm:text-[1.78rem]">
              “Em đồng ý làm
              <br className="sm:hidden" /> bạn gái anh nhé?”
            </h1>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#f8ecd2]/88 sm:text-[13px]">
              Từ “anh kanggg bánh bao” tới “ông xã bot😛”, từ 43 tiếng nghe giọng nhau tới chiếc nhẫn nhỏ này — ngoài em ra không còn ai nữa mò ✨
            </p>

            {/* Cute dynamic teasing whisper whenever she tries clicking "Không" */}
            {teaseText && (
              <p
                key={dodgeCount}
                className="animate-card-reveal mt-2 inline-block rounded-full border border-[#f5d07a]/35 bg-[#f5d07a]/12 px-3 py-0.5 text-[11px] font-medium text-[#ffe8ad]"
              >
                {teaseText}
              </p>
            )}

            {/* Proposal Choice Buttons ("Có" stays anchored in place; "Không" leaves an inert spacer so lifting a thumb NEVER hits "Có"!) */}
            <div className="mt-3 flex items-center justify-center gap-2.5 sm:mt-4 sm:gap-3">
              <button
                ref={yesBtnRef}
                type="button"
                onClick={handleAccept}
                style={{ transform: `scale(${yesScale})` }}
                className="min-w-[164px] flex-1 cursor-pointer rounded-full border border-[#ffeab0]/90 bg-gradient-to-r from-[#d49d3e] via-[#f5d07a] to-[#d9a446] px-4 py-2.5 text-[13.5px] font-semibold tracking-wide text-[#171005] shadow-[0_0_32px_rgba(245,208,122,0.48)] transition-transform duration-300 hover:brightness-105 active:scale-95 sm:px-5 sm:py-3 sm:text-[14px]"
              >
                Có, em đồng ý! 💍
              </button>

              {!noPos ? (
                <button
                  ref={noBtnRef}
                  type="button"
                  onTouchStart={dodgeNoButton}
                  onPointerDown={dodgeNoButton}
                  onClick={dodgeNoButton}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') dodgeNoButton(e)
                  }}
                  className="min-w-[98px] cursor-pointer touch-none rounded-full border border-white/20 bg-[#171526]/90 px-4 py-2.5 text-[13px] font-medium text-[#f5e7c6]/82 transition hover:border-[#f5d07a]/40 select-none sm:min-w-[104px] sm:px-5 sm:py-3 sm:text-[13.5px]"
                >
                  Không
                </button>
              ) : (
                <div
                  aria-hidden="true"
                  className="pointer-events-none min-w-[98px] shrink-0 sm:min-w-[104px]"
                />
              )}
            </div>
          </div>
        ) : (
          <div className="animate-card-reveal rounded-[24px] border border-[#ffbbbd]/45 bg-[#120d1a]/88 p-4 text-center shadow-[0_0_55px_rgba(255,168,176,0.22),0_20px_60px_rgba(0,0,0,0.84)] backdrop-blur-xl sm:p-5">
            <p className="font-story-serif text-[11px] font-semibold tracking-[0.22em] text-[#ffd97d]/92 uppercase">
              25/12 • CHỐT ĐƠN NHA BÀ CHÃ 💍
            </p>
            <h1 className="font-story-serif gold-title-glow mt-1 text-[1.42rem] leading-[1.22] font-semibold sm:text-[1.78rem]">
              Thưn thưn cục cưng nhiều lắm ó! 💛
            </h1>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#faeede]/90 sm:text-[13px]">
              Từ Noel này “ông xã bot” hết làm cục đá rùi nhoa — hứa luôn nghe em kể chuyện, tối kèm giải đề và ở với bà chã tới khi nào em chán thì thui ;&gt;
            </p>

            <div className="mt-2 inline-block rounded-full border border-[#ffd97d]/35 bg-[#f5d07a]/12 px-3 py-0.5 text-[11px] text-[#ffe9b5]">
              {dodgeCount > 0
                ? `😜 Bắt quả tang bà chã cố bấm nút Không ${dodgeCount} lần nha =)))`
                : '🥰 Bấm Có liền không do dự luôn, giỏi quá ik chụt chụt ;>'}
            </div>

            {/* Optional quick 1-line love message right after accepting */}
            {!noteSent ? (
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={220}
                  value={celebrationNote}
                  onChange={(e) => setCelebrationNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void handleSendCelebrationNote()
                    }
                  }}
                  placeholder="Nhắn 1 câu cho bạn trai mới nò..."
                  className="flex-1 rounded-full border border-[#f5d07a]/28 bg-[#181426]/90 px-3.5 py-2 text-xs text-[#fff5dc] placeholder-[#f5e7c6]/45 outline-none focus:border-[#f5d07a]/75 select-text"
                />
                <button
                  type="button"
                  disabled={!celebrationNote.trim() || sendingNote}
                  onClick={() => void handleSendCelebrationNote()}
                  className="cursor-pointer rounded-full border border-[#f5d07a]/55 bg-[#f5d07a]/20 px-3.5 py-2 text-xs font-semibold text-[#fff0c6] transition hover:bg-[#f5d07a]/32 active:scale-95 disabled:opacity-40"
                >
                  {sendingNote ? '...' : 'Gửi 💌'}
                </button>
              </div>
            ) : (
              <p className="mt-2 text-xs font-medium text-[#b8f7d9]">
                💌 Anh nhận được rùi nha bà chã ✓
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                onUiTap?.()
                onClose()
              }}
              className="mt-3 w-full cursor-pointer rounded-full border border-[#ffeab0]/85 bg-gradient-to-r from-[#d49d3e] via-[#f5d07a] to-[#d9a446] px-5 py-2.5 text-[13px] font-semibold text-[#171005] shadow-[0_0_28px_rgba(245,208,122,0.38)] transition hover:brightness-105 active:scale-[0.98] sm:py-3 sm:text-[13.5px]"
            >
              Quay lại ngắm cây thông 3D 🎄
            </button>
          </div>
        )}
      </main>

      {/* 7. Runaway Fixed-Position "Không" Button (jumps freely anywhere on screen on every tap/click!) */}
      {phase === 'proposing' && noPos && (
        <button
          ref={noBtnRef}
          type="button"
          onTouchStart={dodgeNoButton}
          onPointerDown={dodgeNoButton}
          onClick={dodgeNoButton}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') dodgeNoButton(e)
          }}
          style={{
            left: `${noPos.x}px`,
            top: `${noPos.y}px`,
            transform: `rotate(${noPos.rot.toFixed(1)}deg)`,
            transition:
              'left 240ms cubic-bezier(0.34, 1.56, 0.64, 1), top 240ms cubic-bezier(0.34, 1.56, 0.64, 1), transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
          className="fixed z-70 min-w-[104px] cursor-pointer touch-none rounded-full border border-[#f5d07a]/40 bg-[#171526]/92 px-5 py-2.5 text-[13.5px] font-medium text-[#f5e7c6]/90 shadow-[0_10px_30px_rgba(0,0,0,0.68)] backdrop-blur-md select-none"
        >
          Không 😜
        </button>
      )}
    </div>
  )
}
