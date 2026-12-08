import type { ReactNode } from 'react'
import { cn } from '@/lib/util'

/**
 * Illustrated scenes for the fictional stories. Characters are invented, contemporary children
 * (زياد، ليان، تميم) and their family. No prophet or companion is ever depicted.
 */
type Mood = 'happy' | 'sad' | 'angry' | 'calm' | 'shy' | 'wow' | 'cry' | 'think'
interface KidProps { x: number; y: number; s?: number; skin?: string; hair?: string; style?: 'short' | 'bob' | 'tuft'; shirt?: string; mood?: Mood; arms?: 'down' | 'up' | 'out' | 'one' | 'fists'; flip?: boolean }

function Face({ mood }: { mood: Mood }) {
  const eye = (cx: number) => mood === 'calm'
    ? <path d={`M${cx - 4} -78q4 4 8 0`} stroke="#253b36" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    : mood === 'cry' ? <path d={`M${cx - 4} -80q4 -4 8 0`} stroke="#253b36" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    : <circle cx={cx} cy={-79} r={mood === 'wow' ? 3.6 : 3} fill="#253b36" />
  const mouth = { happy: 'M-6 -69q6 6 12 0', sad: 'M-6 -66q6 -5 12 0', angry: 'M-6 -66q6 -4 12 0', calm: 'M-4 -68q4 3 8 0', shy: 'M-4 -68q4 2 8 0', wow: 'M-3 -70a3 4 0 106 0a3 4 0 10-6 0', cry: 'M-6 -65q6 -6 12 0', think: 'M-4 -68h8' }[mood]
  return (
    <g>
      {eye(-8)}{eye(8)}
      {mood === 'angry' && (<><path d="M-13 -86l8 3" stroke="#253b36" strokeWidth="2.4" strokeLinecap="round" /><path d="M13 -86l-8 3" stroke="#253b36" strokeWidth="2.4" strokeLinecap="round" /></>)}
      {mood === 'cry' && (<><path d="M-9 -75q-2 6 0 9" stroke="#83c5e8" strokeWidth="2.6" strokeLinecap="round" fill="none" /><path d="M9 -75q2 6 0 9" stroke="#83c5e8" strokeWidth="2.6" strokeLinecap="round" fill="none" /></>)}
      <path d={mouth} stroke="#253b36" strokeWidth="2.2" strokeLinecap="round" fill={mood === 'wow' ? '#d9705b' : 'none'} />
      <circle cx={-14} cy={-72} r="3.4" fill={mood === 'angry' ? '#ef6f5a' : '#f7b3a3'} opacity={mood === 'angry' || mood === 'shy' ? 0.95 : 0.6} />
      <circle cx={14} cy={-72} r="3.4" fill={mood === 'angry' ? '#ef6f5a' : '#f7b3a3'} opacity={mood === 'angry' || mood === 'shy' ? 0.95 : 0.6} />
    </g>
  )
}
function Kid({ x, y, s = 1, skin = '#f1c9a5', hair = '#3b2a20', style = 'short', shirt = '#38947c', mood = 'happy', arms = 'down', flip }: KidProps) {
  const arm = { down: ['M-17 -52q-8 12 -6 24', 'M17 -52q8 12 6 24'], up: ['M-17 -52q-12 -10 -12 -26', 'M17 -52q12 -10 12 -26'], out: ['M-17 -50q-14 2 -22 -4', 'M17 -50q14 2 22 -4'], one: ['M-17 -52q-8 12 -6 24', 'M17 -52q10 -14 8 -34'], fists: ['M-17 -52q-10 8 -10 18', 'M17 -52q10 8 10 18'] }[arms]
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <rect x="-13" y="-24" width="10" height="24" rx="5" fill="#3d5a80" /><rect x="3" y="-24" width="10" height="24" rx="5" fill="#3d5a80" />
      <ellipse cx="-8" cy="0" rx="8" ry="4" fill="#253b36" /><ellipse cx="8" cy="0" rx="8" ry="4" fill="#253b36" />
      <path d={arm[0]} stroke={shirt} strokeWidth="9" strokeLinecap="round" fill="none" /><path d={arm[1]} stroke={shirt} strokeWidth="9" strokeLinecap="round" fill="none" />
      <rect x="-18" y="-60" width="36" height="40" rx="12" fill={shirt} />
      <circle cx="0" cy="-78" r="22" fill={skin} />
      {style === 'short' && <path d="M-22 -80c0-18 12-24 22-24s22 6 22 24c-6-8-14-12-22-12s-16 4-22 12z" fill={hair} />}
      {style === 'tuft' && <path d="M-22 -80c0-18 12-24 22-24s22 6 22 24c-6-8-14-12-22-12s-16 4-22 12zM-4 -102q4 -10 10 -4" fill={hair} stroke={hair} strokeWidth="3" strokeLinecap="round" />}
      {style === 'bob' && <path d="M-24 -62c-4-28 8-42 24-42s28 14 24 42c-2-14-6-22-10-26-8 4-20 4-28 0-4 4-8 12-10 26z" fill={hair} />}
      <Face mood={mood} />
    </g>
  )
}
function Adult({ x, y, s = 1, dress = '#b7a9e6', scarf = '#f3dfc0', mood = 'happy' as Mood }: { x: number; y: number; s?: number; dress?: string; scarf?: string; mood?: Mood }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-24 0c-2-30 4-52 24-52s26 22 24 52z" fill={dress} />
      <path d="M-20 -44q-12 16 -8 30M20 -44q12 16 8 30" stroke={dress} strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d="M-26 -74c0-20 12-32 26-32s26 12 26 32c0 14-6 30-26 30s-26-16-26-30z" fill={scarf} stroke="#174c40" strokeOpacity=".12" strokeWidth="2" />
      <ellipse cx="0" cy="-76" rx="16" ry="18" fill="#f1c9a5" />
      <g transform="translate(0 -12) scale(.82)"><Face mood={mood} /></g>
    </g>
  )
}

const Room = ({ wall = '#fdf0cc', floor = '#e9d5a8', children, win = true }: { wall?: string; floor?: string; children: ReactNode; win?: boolean }) => (
  <>
    <rect width="320" height="200" fill={wall} />
    {win && (<g><rect x="222" y="26" width="70" height="56" rx="8" fill="#bfe6f5" stroke="#fff8e9" strokeWidth="6" /><path d="M257 26v56M222 54h70" stroke="#fff8e9" strokeWidth="4" /><circle cx="274" cy="42" r="7" fill="#f3c969" /></g>)}
    <rect y="150" width="320" height="50" fill={floor} />
    <ellipse cx="160" cy="176" rx="120" ry="16" fill="#ef927e" opacity=".25" />
    {children}
  </>
)
const Classroom = ({ children }: { children: ReactNode }) => (
  <>
    <rect width="320" height="200" fill="#d8eefa" />
    <rect x="70" y="22" width="180" height="70" rx="8" fill="#2b7a65" stroke="#c98a4b" strokeWidth="6" />
    <path d="M92 46h60M92 60h90M92 74h44" stroke="#fff8e9" strokeWidth="4" strokeLinecap="round" opacity=".8" />
    <rect y="150" width="320" height="50" fill="#f6ead0" />
    {children}
  </>
)
const Garden = ({ children }: { children: ReactNode }) => (
  <>
    <rect width="320" height="200" fill="#bfe6f5" />
    <circle cx="270" cy="40" r="20" fill="#f3c969" />
    <path d="M0 150q80-40 160-10t160-14v74H0z" fill="#8fcfa9" /><path d="M0 170q90-24 170-6t150-10v46H0z" fill="#5fb58d" />
    {children}
  </>
)
const Blocks = ({ x, y, n = 5, fallen }: { x: number; y: number; n?: number; fallen?: boolean }) => {
  const cols = ['#ef927e', '#f3c969', '#83c5e8', '#b7a9e6', '#38947c', '#ef927e', '#f3c969']
  return (
    <g>
      {Array.from({ length: n }, (_, i) => fallen
        ? <rect key={i} x={x - 50 + ((i * 37) % 100)} y={y - 16 - ((i * 13) % 12)} width="20" height="20" rx="4" fill={cols[i]} transform={`rotate(${(i * 47) % 70 - 35} ${x - 40 + ((i * 37) % 100)} ${y - 8})`} />
        : <rect key={i} x={x - 11 + (i % 2) * 2} y={y - 22 * (i + 1)} width="22" height="22" rx="4" fill={cols[i]} stroke="#fff" strokeOpacity=".4" />)}
    </g>
  )
}
const Plant = ({ x, y }: { x: number; y: number }) => (<g><path d={`M${x} ${y}v-22`} stroke="#2b7a65" strokeWidth="4" strokeLinecap="round" /><ellipse cx={x - 8} cy={y - 18} rx="9" ry="5" fill="#38947c" transform={`rotate(-30 ${x - 8} ${y - 18})`} /><ellipse cx={x + 8} cy={y - 24} rx="9" ry="5" fill="#38947c" transform={`rotate(30 ${x + 8} ${y - 24})`} /><circle cx={x} cy={y - 30} r="6" fill="#ef927e" /></g>)
const Can = ({ x, y }: { x: number; y: number }) => (<g><rect x={x} y={y} width="22" height="18" rx="4" fill="#83c5e8" /><path d={`M${x + 22} ${y + 6}l12-6`} stroke="#83c5e8" strokeWidth="5" strokeLinecap="round" /><path d={`M${x + 36} ${y + 4}q4 8 2 16M${x + 40} ${y + 2}q6 8 6 18`} stroke="#62b6dd" strokeWidth="2" strokeLinecap="round" fill="none" strokeDasharray="3 4" /></g>)
const Heart = ({ x, y, s = 1, c = '#ef927e' }: { x: number; y: number; s?: number; c?: string }) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 6C-10-4-6-12 0-6c6-6 10 2 0 12z" fill={c} />
const Box = ({ x, y }: { x: number; y: number }) => (<g><rect x={x - 34} y={y - 44} width="68" height="44" rx="8" fill="#c98a4b" /><rect x={x - 38} y={y - 52} width="76" height="14" rx="6" fill="#9c6630" /><Heart x={x} y={y - 24} s={1.6} c="#fff8e9" /></g>)
const Teddy = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (<g transform={`translate(${x} ${y}) scale(${s})`}><circle cx="-8" cy="-26" r="5" fill="#a9785a" /><circle cx="8" cy="-26" r="5" fill="#a9785a" /><circle cx="0" cy="-18" r="11" fill="#c39a7a" /><ellipse cx="0" cy="-2" rx="11" ry="12" fill="#c39a7a" /><circle cx="-4" cy="-20" r="1.6" fill="#253b36" /><circle cx="4" cy="-20" r="1.6" fill="#253b36" /><ellipse cx="0" cy="-15" rx="3" ry="2" fill="#253b36" /></g>)
const Steam = ({ x, y }: { x: number; y: number }) => (<g className="animate-float">{[-22, 0, 22].map((d) => <path key={d} d={`M${x + d} ${y}q-6 -8 0 -14t0 -14`} stroke="#ef6f5a" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity=".8" />)}</g>)
const Breath = ({ x, y }: { x: number; y: number }) => (<g className="animate-float">{[0, 1, 2].map((i) => <circle key={i} cx={x + i * 16} cy={y - i * 8} r={5 + i * 3} fill="#83c5e8" opacity={0.5 - i * 0.12} />)}</g>)
const Desk = ({ x, y }: { x: number; y: number }) => (<g><rect x={x - 34} y={y - 30} width="68" height="8" rx="3" fill="#c98a4b" /><path d={`M${x - 28} ${y - 22}v22M${x + 28} ${y - 22}v22`} stroke="#9c6630" strokeWidth="5" strokeLinecap="round" /></g>)

const Z = { skin: '#e8b98f', hair: '#2f221b', style: 'short' as const, shirt: '#38947c' } // زياد
const L = { skin: '#f1c9a5', hair: '#4a2f24', style: 'bob' as const, shirt: '#ef927e' } // ليان
const T = { skin: '#eec39c', hair: '#3b2a20', style: 'tuft' as const, shirt: '#f3c969' } // تميم

const SCENES: Record<string, () => ReactNode> = {
  'tower-build': () => (<Room><Blocks x={190} y={172} n={6} /><Kid {...Z} x={110} y={176} mood="happy" arms="one" /><rect x="150" y="150" width="20" height="20" rx="4" fill="#83c5e8" transform="rotate(12 160 160)" /></Room>),
  'tower-fall': () => (<Room><Blocks x={170} y={176} n={6} fallen /><Kid {...Z} x={76} y={176} mood="wow" arms="up" /><Kid {...T} x={250} y={178} s={0.78} mood="wow" arms="out" /><circle cx="214" cy="166" r="11" fill="#ef927e" stroke="#fff8e9" strokeWidth="3" /></Room>),
  anger: () => (<Room wall="#fde3dc"><Blocks x={220} y={178} n={4} fallen /><Kid {...Z} x={130} y={178} s={1.15} mood="angry" arms="fists" /><Steam x={130} y={52} /></Room>),
  'calm-breath': () => (<Room wall="#dff1ea"><Kid {...Z} x={120} y={178} s={1.1} mood="calm" arms="down" /><Breath x={160} y={92} /><Kid {...T} x={236} y={178} s={0.78} mood="shy" /></Room>),
  shout: () => (<Room wall="#fde3dc"><Kid {...Z} x={110} y={178} mood="angry" arms="out" /><path d="M150 84l22-10M152 98h26M150 112l22 10" stroke="#ef6f5a" strokeWidth="5" strokeLinecap="round" /><Kid {...T} x={236} y={178} s={0.78} mood="cry" /></Room>),
  'rebuild-together': () => (<Room wall="#dff1ea"><Blocks x={162} y={174} n={7} /><Kid {...Z} x={96} y={178} mood="happy" arms="one" /><Kid {...T} x={232} y={178} s={0.8} mood="happy" arms="one" flip /></Room>),
  'tell-mom': () => (<Room wall="#ebe6fa"><Adult x={200} y={180} s={1.25} /><Kid {...Z} x={112} y={178} mood="sad" arms="down" /><Heart x={156} y={70} s={2} /></Room>),
  'donation-box': () => (<Classroom><Box x={160} y={176} /><Teddy x={160} y={126} /><Kid {...L} x={72} y={178} mood="happy" /><Kid {...Z} x={250} y={178} mood="happy" arms="one" flip /></Classroom>),
  'layan-think': () => (<Room wall="#ebe6fa"><Kid {...L} x={130} y={178} s={1.15} mood="think" arms="one" /><Teddy x={212} y={172} s={1.4} /><g className="animate-float"><circle cx="176" cy="62" r="5" fill="#fff8e9" /><circle cx="190" cy="46" r="8" fill="#fff8e9" /><ellipse cx="226" cy="34" rx="34" ry="22" fill="#fff8e9" /><text x="226" y="43" textAnchor="middle" fontSize="26" fontWeight="800" fill="#8f7fd0" fontFamily="'Baloo Bhaijaan 2 Variable'">؟</text></g></Room>),
  praise: () => (<Classroom><rect x="96" y="30" width="128" height="54" rx="6" fill="#fff8e9" /><path d="M160 40l4 9 10 1-7.5 6.5 2.3 9.5-8.8-5.3-8.8 5.3 2.3-9.5L146 50l10-1z" fill="#f3c969" /><Adult x={64} y={182} s={1.15} dress="#83c5e8" /><Kid {...L} x={200} y={178} mood="shy" /></Classroom>),
  'give-heart': () => (<Classroom><Box x={190} y={176} /><Kid {...L} x={100} y={178} s={1.1} mood="calm" arms="one" /><Teddy x={150} y={118} /><Heart x={104} y={52} s={2.2} /><Heart x={130} y={36} s={1.3} c="#f3c969" /></Classroom>),
  'two-watering': () => (<Garden><Plant x={70} y={168} /><Plant x={250} y={166} /><Kid {...Z} x={120} y={184} mood="think" arms="one" /><Can x={132} y={126} /><Kid {...L} x={206} y={184} mood="happy" arms="one" flip /><Heart x={206} y={62} s={1.6} /></Garden>),
  classroom: () => (<Classroom><Adult x={44} y={182} s={1.1} dress="#83c5e8" /><Desk x={150} y={186} /><Desk x={240} y={186} /><Kid {...Z} x={150} y={172} s={0.9} mood="think" /><Kid {...L} x={240} y={172} s={0.9} mood="happy" /></Classroom>),
  'raise-hand': () => (<Classroom><Adult x={44} y={182} s={1.1} dress="#83c5e8" /><Desk x={150} y={186} /><Desk x={240} y={186} /><Kid {...Z} x={150} y={172} s={0.9} mood="wow" /><Kid {...L} x={240} y={172} s={0.9} mood="happy" arms="one" /></Classroom>),
  'silent-shy': () => (<Classroom><Desk x={160} y={186} /><Kid {...Z} x={160} y={172} s={1.05} mood="shy" /><g className="animate-float"><ellipse cx="226" cy="64" rx="30" ry="20" fill="#fff8e9" /><text x="226" y="73" textAnchor="middle" fontSize="24" fontWeight="800" fill="#ef927e" fontFamily="'Baloo Bhaijaan 2 Variable'">؟</text><circle cx="194" cy="92" r="5" fill="#fff8e9" /></g></Classroom>),
  placeholder: () => (<><rect width="320" height="200" fill="#f6ead0" /><path d="M40 160q60-50 120-10t120-20" fill="none" stroke="#e3d9bd" strokeWidth="14" strokeLinecap="round" strokeDasharray="2 26" /><circle cx="160" cy="92" r="34" fill="#fff8e9" /><path d="M160 74v22l12 8" stroke="#b9a88a" strokeWidth="6" strokeLinecap="round" fill="none" /></>),
}

export function StoryArt({ art, className, label }: { art: string; className?: string; label?: string }) {
  const draw = SCENES[art] ?? SCENES.placeholder
  return (
    <svg viewBox="0 0 320 200" className={cn('block w-full rounded-3xl', className)} role="img" aria-label={label ?? 'مشهد من القصة'} preserveAspectRatio="xMidYMid slice">
      {draw()}
    </svg>
  )
}
