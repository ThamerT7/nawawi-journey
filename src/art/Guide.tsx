import { cn } from '@/lib/util'
import { ReadAloud, textOf } from '@/ui/ReadAloud'

export type GuideMood = 'happy' | 'wave' | 'cheer' | 'think' | 'calm' | 'listen'

/** Crest panels, outer ones first so the middle one sits on top. Degrees from upright. */
const FAN = [-80, 80, -60, 60, -40, 40, -20, 20, 0]
/** How far the crest opens at rest and when it flares (1 = full fan), and how often. */
const CREST: Record<GuideMood, [number, number, string]> = { happy: [0.6, 1, '5.5s'], wave: [0.74, 1, '3.4s'], cheer: [0.95, 1.07, '0.9s'], think: [0.42, 0.62, '4.6s'], calm: [0.32, 0.42, '6.5s'], listen: [0.76, 1, '2.6s'] }
const WING = 'M-7.5 0C-10.5-12-6.5-26 0-35 6.5-26 10.5-12 7.5 0 3.5 3.5-3.5 3.5-7.5 0z'
const DARK = '#2b1d14', CREAM = '#fbf0d2', TEAL = '#4fd6d0', GOLD = 'url(#nb-gold)'

/** One banded wing, drawn pointing up from its shoulder at (0,0); `t` puts it in place. */
function Wing({ t, cls, lit }: { t: string; cls?: string; lit?: string }) {
  return (
    <g className={cls}>
      <g transform={t}>
        <g clipPath="url(#nb-wc)">
          <path d={WING} fill={DARK} />
          <path d="M-10-12q10-4 20 0M-9-20.5q9-3.5 18 0M-6-28q6-2.5 12 0" stroke={CREAM} strokeWidth="3.5" fill="none" />
          <path d="M-10-5.5q10-4 20 0" stroke="#e8902e" strokeWidth="3.6" fill="none" />
        </g>
        <ellipse cx="0" cy="-1" rx="8" ry="6.4" fill={GOLD} stroke="#a8752a" strokeWidth=".8" />
        <path d="M-3.5-1.5h7" stroke={TEAL} strokeWidth="1.9" strokeLinecap="round" className={lit} />
      </g>
    </g>
  )
}

/**
 * نبيه — the child's companion on the road: a small golden hoopoe with lights in his crest,
 * drawn after the family's own character sheet (sand and gold, teal eyes, an ear disc, a collar with a gem,
 * banded wings and tail). He breathes, blinks, tilts his head and flares his crest while he waits,
 * and with `fly` he spreads his wings and beats them (all of it stops when the family turns movement off).
 */
export function Guide({ mood = 'happy', size = 120, className, float, alive = true, fly }: { mood?: GuideMood; size?: number; className?: string; float?: boolean; alive?: boolean; fly?: boolean }) {
  const a = (c: string) => (alive ? c : undefined)
  const fur = 'url(#nb-fur)', lit = a('nb-glow')
  const [o1, o2, ft] = fly ? [0.24, 0.36, '1.2s'] : CREST[mood]
  const right = fly ? 'spread' : mood === 'wave' ? 'wave' : mood === 'cheer' ? 'up' : mood === 'think' ? 'chin' : 'fold'
  const left = fly ? 'spread' : mood === 'cheer' ? 'up' : 'fold'
  const wing = (k: string) =>
    k === 'spread' ? <Wing lit={lit} cls={a('nb-flap')} t="translate(79 93) rotate(76) scale(1.32)" />
    : k === 'wave' ? <Wing lit={lit} cls={a('nb-wave')} t="translate(82 97) rotate(42)" />
    : k === 'up' ? <Wing lit={lit} cls={a('nb-cheer')} t="translate(82 96) rotate(33)" />
    : k === 'chin' ? <Wing lit={lit} t="translate(81 101) rotate(-50) scale(.86)" />
    : <Wing lit={lit} t="translate(84 91) rotate(176) scale(.96)" />
  const open = mood === 'happy' || mood === 'wave' || mood === 'cheer'
  const up = mood === 'cheer' ? -2.5 : 0
  const eye = (cx: number) => (
    <>
      <ellipse cx={cx} cy="56" rx="7.6" ry="8.2" fill={DARK} />
      <circle cx={cx} cy="56.3" r="6.1" fill="url(#nb-iris)" />
      <circle cx={cx} cy="56.3" r="3.5" fill="#10201f" />
      <circle cx={cx + (mood === 'think' ? 2.6 : 2.1)} cy={mood === 'think' ? 52.6 : 53.4} r={mood === 'cheer' ? 2.5 : 2.1} fill="#fff" />
      <circle cx={cx - 2.4} cy="59" r="1.1" fill="#fff" opacity=".8" />
    </>
  )
  return (
    <svg viewBox="0 0 120 132" width={size} height={size * 1.1} className={cn('nb overflow-visible', float && 'animate-float', className)} style={{ '--o1': o1, '--o2': o2, '--ft': ft } as React.CSSProperties} role="img" aria-label="نبيه الهدهد، رفيق الطريق">
      <defs>
        <linearGradient id="nb-fur" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor="#f7e2b0" /><stop offset="1" stopColor="#dfb169" /></linearGradient>
        <linearGradient id="nb-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3cf73" /><stop offset=".55" stopColor="#d9a441" /><stop offset="1" stopColor="#b17f2a" /></linearGradient>
        <linearGradient id="nb-crest" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#e07f22" /><stop offset=".7" stopColor="#f6a93b" /><stop offset="1" stopColor="#ffc35c" /></linearGradient>
        <linearGradient id="nb-beak" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a463a" /><stop offset="1" stopColor="#1f1611" /></linearGradient>
        <radialGradient id="nb-iris" cx=".5" cy=".72" r=".7"><stop offset="0" stopColor="#b5fff3" /><stop offset=".5" stopColor="#4fd6d0" /><stop offset="1" stopColor="#157f88" /></radialGradient>
        <clipPath id="nb-wc"><path d={WING} /></clipPath>
      </defs>
      {/* tail: dark with cream bands */}
      <g className={a('nb-tail')}>
        <g transform="translate(79 113) rotate(30)"><rect y="-6.5" width="33" height="13" rx="4.5" fill={DARK} /><rect y="-6.5" width="7" height="13" rx="3" fill="#e8902e" /><rect x="11" y="-6.5" width="5.5" height="13" fill={CREAM} /><rect x="21" y="-6.5" width="5.5" height="13" fill={CREAM} /></g>
      </g>
      {/* feet, tucked away in flight */}
      {!fly && <path d="M50 124v5.5m0 0l-4.5 2m4.5-2l4.5 2m-4.5-2v2.5M70 124v5.5m0 0l-4.5 2m4.5-2l4.5 2m-4.5-2v2.5" stroke="#9b6b2c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />}
      {/* body */}
      <g className={a('nb-body')}>
        <path d="M60 78c17 0 27 12 27 27 0 13-12 22-27 22s-27-9-27-22c0-15 10-27 27-27z" fill={fur} />
        <path d="M60 90c10 0 15.5 8 15.5 18s-6.5 16-15.5 16-15.5-6-15.5-16 5.5-18 15.5-18z" fill={CREAM} />
        <path d="M53.5 104q2.5 2.4 5 0M61.5 104q2.5 2.4 5 0M57.5 111.5q2.5 2.4 5 0M53.5 118q2.5 2 5 0M61.5 118q2.5 2 5 0" stroke="#e3c07a" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        <path d="M37 100c1.5-8 6-14 12-17" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* wings: the left one is the right one mirrored */}
      <g transform="translate(120 0) scale(-1 1)">{wing(left)}</g>
      {wing(right)}
      {/* collar with its gem */}
      <path d="M42 77c12 6.5 24 6.5 36 0l2.5 6.5c-14 7.5-27 7.5-41 0z" fill={GOLD} />
      <path d="M41.5 81c12.5 6.5 24.5 6.5 37 0" fill="none" stroke="#fff3c4" strokeWidth="1" opacity=".8" />
      <path d="M48 81.8v2.6M53.5 83.3v2.6M66.5 83.3v2.6M72 81.8v2.6" stroke="#a8752a" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="60" cy="86.5" r="5.4" fill={GOLD} stroke="#a8752a" strokeWidth=".9" /><circle cx="60" cy="86.5" r="3.4" fill="url(#nb-iris)" className={lit} /><circle cx="61.1" cy="85.3" r="1" fill="#fff" opacity=".9" />
      {/* head: crest, face and beak tilt together */}
      <g className={a(mood === 'listen' ? 'nb-head nb-head-fast' : fly ? '' : 'nb-head')}>
        {FAN.map((r, i) => (
          <g key={r} className={cn('nb-fan', a('nb-fan-on'))} style={{ '--r': `${r}deg`, rotate: `calc(var(--r) * ${((o1 + o2 * 2) / 3).toFixed(2)})` } as React.CSSProperties}>
            <path d="M60 34c-2.5-7-6.2-19-6.2-30 0-6.5 2.6-10 6.2-10s6.2 3.5 6.2 10c0 11-3.7 23-6.2 30z" fill="url(#nb-crest)" stroke="#b9621a" strokeWidth=".9" strokeLinejoin="round" />
            <path d="M53.8 4c0-6.5 2.6-10 6.2-10s6.2 3.5 6.2 10c-4.1-1.6-8.3-1.6-12.4 0z" fill={DARK} />
            <path d="M53.8 4c4.1-1.6 8.3-1.6 12.4 0l-.2 3.6c-4-1.5-8-1.5-12 0z" fill={CREAM} />
            {i % 2 === 0 ? <rect x="58.7" y="11.5" width="2.6" height="9.5" rx="1.3" fill={TEAL} className={lit} style={{ animationDelay: `${i * 0.22}s` }} /> : <path d="M60 12v14" stroke="#c96f1c" strokeWidth="1.2" strokeLinecap="round" opacity=".7" />}
          </g>
        ))}
        {/* ear disc on the far side */}
        <circle cx="84.5" cy="60.5" r="5.8" fill={GOLD} stroke="#a8752a" strokeWidth=".9" /><circle cx="84.5" cy="60.5" r="3.5" fill="url(#nb-iris)" className={lit} />
        <circle cx="60" cy="54" r="27" fill={fur} />
        <path d="M35 47c3-13 13-20 25-20s22 7 25 20c-7-6.5-15-9.5-25-9.5s-18 3-25 9.5z" fill="#d9a95a" opacity=".6" />
        <ellipse cx="47" cy="38" rx="12" ry="4.8" fill="#fff" opacity=".28" transform="rotate(-20 47 38)" />
        <path d="M60 81c-11 0-20-5.5-24-13.5 6 3.2 14 5 24 5s18-1.8 24-5C80 75.5 71 81 60 81z" fill={CREAM} />
        {/* brows and eyes */}
        {mood !== 'calm' && <path d={`M39.5 ${45.5 + up}q6.5-4 13.5-1.5M${mood === 'think' ? `66.5 41.5q7-3.5 13.5 .5` : `67 ${44 + up}q7-2.5 13.5 1.5`}`} stroke="#a8752a" strokeWidth="2.3" strokeLinecap="round" fill="none" />}
        {mood === 'calm' ? (
          <><path d="M41 57q6.5 5 13 0" stroke={DARK} strokeWidth="2.8" strokeLinecap="round" fill="none" /><path d="M66 57q6.5 5 13 0" stroke={DARK} strokeWidth="2.8" strokeLinecap="round" fill="none" /></>
        ) : (
          <g className={a('nb-blink')}>{eye(47.5)}{eye(72.5)}</g>
        )}
        <ellipse cx="37.5" cy="67.5" rx="4.2" ry="2.8" fill="#f59a6a" opacity=".5" /><ellipse cx="81" cy="69" rx="4.2" ry="2.8" fill="#f59a6a" opacity=".5" />
        {/* beak: stout and curved; open when he is glad */}
        {open ? (
          <><path d="M58 71.5c-4.5 1.5-8.8 5-11.3 9.8 5 .6 10-1.2 13.2-5 1.7-2.2 1.4-4.2-1.9-4.8z" fill="#2b1d14" /><path d="M56.5 74c-2.8 1.3-5.2 3.4-6.9 5.8 3.3 0 6.2-1.3 8.5-3.9z" fill="#f2946b" /></>
        ) : (
          <path d="M58 72.5c-4.5 1.2-8.5 3.4-11.5 6.6" stroke="#2b1d14" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        )}
        <path d="M66 59.5c-8-1.5-17 3.5-21 10.5-2 3.5-3.5 7-3.5 10.5 4.5-4 9.5-6.5 16-8 5-1.5 8-6 8.5-13z" fill="url(#nb-beak)" />
        <path d="M62.5 61.5c-6 .5-12 4.5-15.5 10" stroke="#8d7868" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity=".8" />
        <ellipse cx="58.5" cy="64.3" rx="1.1" ry=".7" fill="#0f0a07" opacity=".7" />
      </g>
    </svg>
  )
}

/** Speech bubble that sits beside the guide. */
export function GuideSays({ children, mood = 'happy', size = 92, className, speakable = true, say }: { children: React.ReactNode; mood?: GuideMood; size?: number; className?: string; speakable?: boolean; /** spoken form, when the bubble shows a name or a count that has no recording */ say?: string | (string | false | null | undefined)[] }) {
  return (
    <div className={cn('flex items-end gap-2', className)}>
      <Guide mood={mood} size={size} className="shrink-0" />
      <div className="relative mb-6 flex-1 rounded-3xl rounded-br-md bg-paper px-4 py-3 text-[0.95rem] font-medium leading-relaxed text-forest shadow-card">
        {children}
        {speakable && <ReadAloud variant="icon" tone="sun" text={say ?? textOf(children)} label="اقرأ لي كلام نبيه" className="absolute -bottom-6 end-3 size-9 shadow-card" />}
      </div>
    </div>
  )
}
