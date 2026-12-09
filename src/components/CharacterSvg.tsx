import { useId } from 'react'
import { COLORS } from '../lib/types'
import type { CharacterId, ColorId, Mood } from '../lib/types'

/** Flat fallback art only exists for six base drawings; new characters map to the nearest one. */
type Art = 'cat' | 'bunny' | 'bear' | 'frog' | 'penguin' | 'duck'
const ART: Record<CharacterId, Art> = { cat: 'cat', dog: 'bunny', alien: 'frog', robot: 'bear', penguin: 'penguin', fox: 'duck' }

export interface Props {
  character: CharacterId
  color: ColorId
  level: number
  /** Continuous growth 1..5 (level + progress); the 3D character grows smoothly with it. */
  progress?: number
  mood?: Mood
  /** Re-triggers the level-up growth animation when changed. */
  growKey?: number
  className?: string
  /** Decorative previews hide themselves from assistive tech. */
  title?: string
  /** 0..1: how much of the character is filled with color (daily goal). Omit for fully colored. */
  fill?: number
}

const HEAD_SCALE = [1, 1.1, 1.2, 1.3, 1.4]
const CRANIUM_SCALE = [1, 1.06, 1.12, 1.18, 1.25]
const INK = '#3A2E48'

function mix(a: string, b: string, k: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [x, y] = [p(a), p(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')
}

function Sparkle({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className="anim-twinkle"
        style={{ animationDelay: `${delay}s` }}
        d="M0 -9 Q1.5 -1.5 9 0 Q1.5 1.5 0 9 Q-1.5 1.5 -9 0 Q-1.5 -1.5 0 -9Z"
        fill="#FFD66B"
        stroke="#F2B63C"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </g>
  )
}

const ORANGE = '#FFB84D'

function Face({ mood, level, character }: { mood: Mood; level: number; character: Art }) {
  const frog = character === 'frog'
  const ex = frog ? 52 : 22
  const ey = frog ? 172 : 209
  const lx = 160 - ex
  const rx = 160 + ex
  const showMouth = character !== 'penguin' && character !== 'duck'
  const glasses = level >= 4
  const stroke = { stroke: INK, strokeWidth: 3, strokeLinecap: 'round' as const, fill: 'none' }
  return (
    <g>
      {frog && (
        <g fill="#fff" stroke={INK} strokeOpacity="0.15" strokeWidth="1.5">
          <circle cx={lx} cy={ey} r="12" />
          <circle cx={rx} cy={ey} r="12" />
        </g>
      )}
      <ellipse cx="122" cy="225" rx="11" ry="7" fill="#FF8FB0" opacity="0.5" filter="url(#cheek)" />
      <ellipse cx="198" cy="225" rx="11" ry="7" fill="#FF8FB0" opacity="0.5" filter="url(#cheek)" />

      {(mood === 'idle' || mood === 'studying') && (
        <g className={mood === 'idle' ? 'anim-blink' : undefined}>
          {[lx, rx].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy={ey} r={mood === 'studying' ? 4.5 : 5.5} fill={INK} />
              <circle cx={cx + 1.8} cy={ey - 1.9} r="1.5" fill="#fff" />
              <circle cx={cx - 1.5} cy={ey + 2} r="0.8" fill="#fff" opacity="0.7" />
            </g>
          ))}
        </g>
      )}
      {mood === 'studying' && (
        <g {...stroke} strokeWidth="2.6">
          <path d={`M${lx - 8} ${ey - 11} L${lx + 7} ${ey - 9}`} />
          <path d={`M${rx + 8} ${ey - 11} L${rx - 7} ${ey - 9}`} />
        </g>
      )}
      {mood === 'paused' && (
        <g {...stroke}>
          <path d={`M${lx - 6} ${ey + 1} Q${lx} ${ey + 6} ${lx + 6} ${ey + 1}`} />
          <path d={`M${rx - 6} ${ey + 1} Q${rx} ${ey + 6} ${rx + 6} ${ey + 1}`} />
        </g>
      )}
      {mood === 'happy' && (
        <g {...stroke}>
          <path d={`M${lx - 6} ${ey + 3} Q${lx} ${ey - 6} ${lx + 6} ${ey + 3}`} />
          <path d={`M${rx - 6} ${ey + 3} Q${rx} ${ey - 6} ${rx + 6} ${ey + 3}`} />
        </g>
      )}

      {showMouth && (
        <g transform={frog ? 'translate(160 224) scale(1.7 1) translate(-160 -224)' : undefined}>
          {mood === 'idle' && <path d="M152 224 Q160 231 168 224" {...stroke} />}
          {mood === 'studying' && <path d="M154 227 L166 227" {...stroke} />}
          {mood === 'paused' && <path d="M150 224 Q160 235 170 224" {...stroke} />}
          {mood === 'happy' && <path d="M148 222 Q160 240 172 222 Z" fill="#FF8FA8" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />}
        </g>
      )}

      {glasses && (
        <g fill="rgba(255,255,255,0.25)" stroke="#7C5CBF" strokeWidth="2.6">
          <circle cx={lx} cy={ey} r={frog ? 13 : 14} />
          <circle cx={rx} cy={ey} r={frog ? 13 : 14} />
          {!frog && <path d="M152 208 Q160 203 168 208" fill="none" />}
        </g>
      )}
    </g>
  )
}

function Brain({ glowing, uid }: { glowing: boolean; uid: string }) {
  const puffs: [number, number, number][] = [
    [-19, 4, 15], [-8, -6, 17], [9, -6, 17], [20, 4, 15], [-9, 10, 15], [10, 10, 15], [0, 2, 17],
  ]
  return (
    <g transform="translate(160 134) scale(0.92)">
      <circle r="42" fill={`url(#glow-${uid})`} className={glowing ? 'anim-glow' : undefined} opacity={glowing ? undefined : 0.18} />
      <g fill="#FFB3CC" stroke="#F58FB2" strokeWidth="1.6">
        {puffs.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} />
        ))}
      </g>
      {/* cover inner outlines so it reads as one fluffy cloud */}
      <g fill="#FFB3CC">
        <circle cx="0" cy="3" r="16" />
        <circle cx="-9" cy="2" r="13" />
        <circle cx="9" cy="2" r="13" />
      </g>
      <ellipse cx="0" cy="16" rx="19" ry="6" fill="#F58FB2" opacity="0.4" />
      <g stroke="#F07DA4" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.85">
        <path d="M0 -14 Q-4 -4 1 3 Q5 9 0 16" />
        <path d="M-17 -2 Q-11 -5 -8 2" />
        <path d="M17 -2 Q11 -5 8 2" />
        <path d="M-14 12 Q-9 8 -5 12" />
        <path d="M14 12 Q9 8 5 12" />
      </g>
      <ellipse cx="-10" cy="-10" rx="6" ry="3" fill="#fff" opacity="0.55" transform="rotate(-25 -10 -10)" />
    </g>
  )
}

interface FigureProps {
  character: Art
  pal: { fill: string; deep: string }
  level: number
  mood: Mood
  uid: string
  pid: string
}

function Figure({ character, pal: c, level, mood, uid, pid }: FigureProps) {
  const lv = Math.min(5, Math.max(1, level))
  const hs = HEAD_SCALE[lv - 1]
  const cs = CRANIUM_SCALE[lv - 1]
  const ear = c.deep
  const bodyFill = `url(#body-${pid})`
  return (
    <g className={mood === 'idle' ? 'anim-breathe' : undefined}>
      <defs>
        <radialGradient id={`body-${pid}`} cx="36%" cy="28%" r="85%">
          <stop offset="0%" stopColor={mix(c.fill, '#ffffff', 0.3)} />
          <stop offset="60%" stopColor={c.fill} />
          <stop offset="100%" stopColor={mix(c.fill, c.deep, 0.5)} />
        </radialGradient>
        {/* soft clay look: inner shadow bottom-right, inner light top-left */}
        <filter id={`clay-${pid}`} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="8" result="b" />
          <feOffset in="b" dx="-5" dy="-8" result="sh" />
          <feComposite in="SourceAlpha" in2="sh" operator="arithmetic" k2="1" k3="-1" result="shMask" />
          <feFlood floodColor={mix(c.deep, '#2E2438', 0.15)} floodOpacity="0.55" />
          <feComposite in2="shMask" operator="in" result="shadow" />
          <feOffset in="b" dx="5" dy="8" result="hi" />
          <feComposite in="SourceAlpha" in2="hi" operator="arithmetic" k2="1" k3="-1" result="hiMask" />
          <feFlood floodColor="#ffffff" floodOpacity="0.6" />
          <feComposite in2="hiMask" operator="in" result="light" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="shadow" />
            <feMergeNode in="light" />
          </feMerge>
        </filter>
        <filter id={`blur-${pid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
        <g filter={`url(#clay-${pid})`}>
        {/* tails */}
        {character === 'cat' && (
          <path d="M200 304 Q246 304 240 262" stroke={bodyFill} strokeWidth="14" strokeLinecap="round" fill="none" />
        )}
        {character === 'bunny' && <circle cx="206" cy="308" r="13" fill="#fff" />}
        {character === 'bear' && <circle cx="203" cy="306" r="9" fill={c.deep} />}
        {character === 'duck' && <path d="M200 300 Q232 292 238 280 Q226 308 204 314Z" fill={bodyFill} />}

        {/* tiny body, arms, feet */}
        <ellipse cx="160" cy="292" rx="44" ry="28" fill={bodyFill} />
        {character === 'penguin' && <ellipse cx="160" cy="296" rx="28" ry="22" fill="#fff" opacity="0.9" />}
        {character === 'penguin' || character === 'duck' ? (
          <>
            <ellipse cx="112" cy="288" rx="9" ry="16" fill={c.deep} transform="rotate(25 112 288)" />
            <ellipse cx="208" cy="288" rx="9" ry="16" fill={c.deep} transform="rotate(-25 208 288)" />
          </>
        ) : (
          <>
            <ellipse cx="116" cy="290" rx="11" ry="9" fill={bodyFill} transform="rotate(25 116 290)" />
            <ellipse cx="204" cy="290" rx="11" ry="9" fill={bodyFill} transform="rotate(-25 204 290)" />
          </>
        )}
        </g>
        {character === 'frog' && <ellipse cx="160" cy="298" rx="30" ry="20" fill="#fff" opacity="0.4" />}
        {character === 'penguin' || character === 'duck' ? (
          <>
            <path d="M120 318 Q138 310 156 318 Q146 326 136 324 Q126 326 120 318Z" fill={ORANGE} />
            <path d="M164 318 Q182 310 200 318 Q194 326 184 324 Q174 326 164 318Z" fill={ORANGE} />
          </>
        ) : (
          <>
            <ellipse cx="138" cy="319" rx="15" ry="8" fill={c.deep} />
            <ellipse cx="182" cy="319" rx="15" ry="8" fill={c.deep} />
          </>
        )}

        {/* head group: scales up with level, anchored at the neck */}
        <g style={{ transform: `scale(${hs})`, transformOrigin: '160px 262px', transition: 'transform 1.2s ease-out' }}>
          <g filter={`url(#clay-${pid})`}>
          {/* ears and other parts behind the head */}
          {character === 'cat' && (
            <g>
              <path d="M110 180 Q96 140 104 128 Q112 122 146 152 Z" fill={bodyFill} stroke={bodyFill} strokeWidth="8" strokeLinejoin="round" />
              <path d="M210 180 Q224 140 216 128 Q208 122 174 152 Z" fill={bodyFill} stroke={bodyFill} strokeWidth="8" strokeLinejoin="round" />
              <path d="M113 160 Q108 140 111 136 Q116 134 131 150 Z" fill="#FFB3CC" />
              <path d="M207 160 Q212 140 209 136 Q204 134 189 150 Z" fill="#FFB3CC" />
            </g>
          )}
          {character === 'bunny' && (
            <g>
              <ellipse cx="98" cy="212" rx="17" ry="40" fill={bodyFill} transform="rotate(14 98 212)" />
              <ellipse cx="222" cy="212" rx="17" ry="40" fill={bodyFill} transform="rotate(-14 222 212)" />
              <ellipse cx="99" cy="216" rx="8" ry="28" fill="#FFB3CC" transform="rotate(14 99 216)" />
              <ellipse cx="221" cy="216" rx="8" ry="28" fill="#FFB3CC" transform="rotate(-14 221 216)" />
            </g>
          )}
          {character === 'bear' && (
            <g>
              <circle cx="108" cy="166" r="20" fill={bodyFill} />
              <circle cx="212" cy="166" r="20" fill={bodyFill} />
              <circle cx="108" cy="168" r="10" fill={c.deep} />
              <circle cx="212" cy="168" r="10" fill={c.deep} />
            </g>
          )}
          {character === 'frog' && (
            <g fill={bodyFill}>
              <circle cx="108" cy="172" r="19" />
              <circle cx="212" cy="172" r="19" />
            </g>
          )}

          {/* head shape */}
          {character === 'frog' ? (
            <ellipse cx="160" cy="212" rx="70" ry="51" fill={bodyFill} />
          ) : character === 'penguin' ? (
            <path d="M160 147 C204 147 222 178 220 212 C218 246 196 263 160 263 C124 263 102 246 100 212 C98 178 116 147 160 147Z" fill={bodyFill} />
          ) : character === 'duck' ? (
            <ellipse cx="160" cy="208" rx="60" ry="55" fill={bodyFill} />
          ) : (
            <ellipse cx="160" cy="206" rx={character === 'bear' ? 60 : 62} ry="57" fill={bodyFill} />
          )}
          </g>
          <ellipse cx="132" cy="178" rx="20" ry="10" fill="#fff" opacity="0.5" transform="rotate(-30 132 178)" filter={`url(#blur-${pid})`} />

          {character === 'penguin' && (
            <path d="M160 206 C128 190 104 206 108 232 C112 256 140 262 160 262 C180 262 208 256 212 232 C216 206 192 190 160 206Z" fill="#fff" opacity="0.92" />
          )}
          {character === 'bear' && <ellipse cx="160" cy="229" rx="25" ry="15" fill="#fff" opacity="0.6" />}
          {character === 'bunny' && <ellipse cx="160" cy="228" rx="22" ry="13" fill="#fff" opacity="0.55" />}

          <Face mood={mood} level={lv} character={character} />

          {character === 'cat' && (
            <g stroke={ear} strokeWidth="2.4" strokeLinecap="round" opacity="0.9">
              <path d="M104 218 L88 214" /><path d="M104 226 L88 230" />
              <path d="M216 218 L232 214" /><path d="M216 226 L232 230" />
            </g>
          )}
          {character === 'cat' && <path d="M156 217 L164 217 L160 222Z" fill="#FF8FA8" stroke="#FF8FA8" strokeWidth="2" strokeLinejoin="round" />}
          {character === 'bunny' && (
            <g>
              <path d="M155 217 L165 217 L160 223Z" fill="#FF8FA8" stroke="#FF8FA8" strokeWidth="2" strokeLinejoin="round" />
              <rect x="154" y="230" width="6" height="9" rx="2" fill="#fff" stroke={INK} strokeOpacity="0.35" />
              <rect x="161" y="230" width="6" height="9" rx="2" fill="#fff" stroke={INK} strokeOpacity="0.35" />
            </g>
          )}
          {character === 'bear' && <ellipse cx="160" cy="219" rx="6" ry="4" fill={INK} />}
          {character === 'frog' && (
            <g fill={INK} opacity="0.6"><circle cx="154" cy="216" r="1.8" /><circle cx="166" cy="216" r="1.8" /></g>
          )}
          {character === 'penguin' && <path d="M150 219 Q160 214 170 219 Q166 231 160 232 Q154 231 150 219Z" fill={ORANGE} stroke="#E89A2E" strokeWidth="1.5" strokeLinejoin="round" />}
          {character === 'duck' && (
            <g>
              <path d="M140 222 Q160 212 180 222 Q182 236 160 238 Q138 236 140 222Z" fill={ORANGE} stroke="#E89A2E" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M148 228 Q160 232 172 228" stroke="#E89A2E" strokeWidth="2" strokeLinecap="round" fill="none" />
            </g>
          )}

          {/* cranium: translucent dome + brain, grows a little extra with level */}
          <g style={{ transform: `scale(${cs})`, transformOrigin: '160px 156px', transition: 'transform 1.2s ease-out' }}>
            <path d="M115 158 A45 52 0 0 1 205 158 Q160 168 115 158Z" fill={`url(#dome-${uid})`} stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
            <Brain glowing={mood === 'studying'} uid={uid} />
            <path d="M126 130 Q130 112 148 108" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.9" />
          </g>

          {lv >= 2 && <Sparkle x={222} y={120} s={lv >= 5 ? 1.1 : 0.8} />}
          {lv >= 5 && <Sparkle x={98} y={110} s={0.8} delay={1.1} />}
        </g>
      </g>
  )
}

const GRAY = { fill: '#E7E4EC', deep: '#D5D1DD' }

export default function CharacterSvg({ character, color, level, progress: _progress, mood = 'idle', growKey = 0, className = '', title, fill }: Props) {
  const uid = useId().replace(/:/g, '')
  const clipId = `clip-${uid}`
  const c = COLORS.find((x) => x.id === color) ?? COLORS[0]
  const lv = Math.min(5, Math.max(1, level))
  const motion = mood === 'happy' ? 'anim-bounce' : ''
  const fillTop = 263 - 152 * HEAD_SCALE[lv - 1] * CRANIUM_SCALE[lv - 1] ** 0.5 - 10
  const partial = fill !== undefined && fill < 1
  const f = Math.min(1, Math.max(0, fill ?? 1))
  return (
    <svg
      key={growKey}
      viewBox="0 0 320 340"
      className={`${motion} ${growKey ? 'anim-grow' : ''} ${className}`}
      role={title ? 'img' : 'presentation'}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <radialGradient id={`glow-${uid}`}>
          <stop offset="0%" stopColor="#FFE3EE" stopOpacity="1" />
          <stop offset="100%" stopColor="#FFB3CC" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`dome-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#CFE8FF" stopOpacity="0.3" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="320" height="340" style={{ transform: `translateY(${fillTop + (1 - f) * (325 - fillTop)}px)`, transition: 'transform 1s ease-out' }} />
        </clipPath>
      </defs>

      <filter id="cheek" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5" /></filter>
      <ellipse cx="160" cy="329" rx="70" ry="8" fill="#2E2438" opacity="0.12" />
      {partial && <Figure character={ART[character]} pal={GRAY} level={lv} mood={mood} uid={uid} pid={`${uid}g`} />}
      <g clipPath={partial ? `url(#${clipId})` : undefined}>
        <Figure character={ART[character]} pal={c} level={lv} mood={mood} uid={uid} pid={`${uid}c`} />
      </g>
    </svg>
  )
}
