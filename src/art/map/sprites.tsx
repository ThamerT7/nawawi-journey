import { type CSSProperties, type ReactNode, memo } from 'react'
import { cn } from '@/lib/util'
import { HEAD, MAP_W, pathXAt, worldTop } from './geo'
import { CHASM_Y, RIVER_Y } from './worlds'

/**
 * The living details of the map: clouds, birds, water, lights. Each one is its own small element
 * moved only by transform and opacity, so the painted worlds underneath are never redrawn.
 * A world's details exist only while that world is near the screen.
 */
type V = Record<string, string | number>
function Spr({ x, y, w, cls, v, children }: { x: number; y: number; w: number; cls?: string; v?: V; children?: ReactNode }) {
  return <div className={cn('mp', cls)} style={{ '--x': x, '--y': y, '--w': w, ...v } as CSSProperties}>{children}</div>
}
const dl = (s: number): V => ({ '--dl': `${-s}s` })

// ───────────────────────── pieces
const Cloud = ({ x, y, w = 92, r = 20, t = 46, d = 0, o = 0.9 }: { x: number; y: number; w?: number; r?: number; t?: number; d?: number; o?: number }) => (
  <Spr x={x} y={y} w={w} cls="mp-par">
    <div className="mp-drift" style={{ '--r': r, '--t': `${t}s`, ...dl(d), opacity: o } as CSSProperties}>
      <svg viewBox="0 0 120 62"><ellipse cx="60" cy="44" rx="54" ry="15" fill="#dfeef7" /><g fill="#fff"><ellipse cx="58" cy="38" rx="50" ry="15" /><circle cx="36" cy="30" r="17" /><circle cx="64" cy="23" r="23" /><circle cx="90" cy="33" r="14" /></g><ellipse cx="52" cy="18" rx="16" ry="7" fill="#fff" opacity=".9" /></svg>
    </div>
  </Spr>
)
const CloudShadow = ({ x, y, w = 92, r = 20, t = 46, d = 0 }: { x: number; y: number; w?: number; r?: number; t?: number; d?: number }) => (
  <Spr x={x + 10} y={y + 58} w={w}><div className="mp-drift" style={{ '--r': r, '--t': `${t}s`, ...dl(d) } as CSSProperties}><div className="aspect-[2/1] rounded-[50%] bg-[radial-gradient(closest-side,rgb(12_47_40/.2),rgb(12_47_40/0))]" /></div></Spr>
)
const Birds = ({ y, t = 34, d = 0, col = '#2a3b3a', n = 3 }: { y: number; t?: number; d?: number; col?: string; n?: number }) => (
  <Spr x={0} y={y} w={46} cls="mp-par" v={{ '--k': -0.16 }}>
    <div className="mp-fly" style={{ '--t': `${t}s`, ...dl(d) } as CSSProperties}>
      <svg viewBox="0 0 46 30">{[[10, 20], [26, 8], [36, 22]].slice(0, n).map(([bx, by], i) => <path key={i} className="mp-wing" style={{ animationDelay: `${-i * 0.13}s`, transformOrigin: `${bx}px ${by}px` }} d={`M${bx - 7} ${by - 3}q4-3 7 3 3-6 7-3`} fill="none" stroke={col} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />)}</svg>
    </div>
  </Spr>
)
const Butterfly = ({ x, y, col = '#f9a8c0', d = 0, t = 13 }: { x: number; y: number; col?: string; d?: number; t?: number }) => (
  <Spr x={x} y={y} w={15}>
    <div className="mp-wander" style={{ '--t': `${t}s`, ...dl(d) } as CSSProperties}>
      <svg viewBox="0 0 20 16"><g className="mp-flap" style={{ transformOrigin: '10px 8px' }}><path d="M10 8C6 0 0 1 1 6c1 4 6 3 9 2zM10 8c4-8 10-7 9-2-1 4-6 3-9 2z" fill={col} /><path d="M10 8c-3 5-7 6-7 3 0-2 4-3 7-3zM10 8c3 5 7 6 7 3 0-2-4-3-7-3z" fill={col} opacity=".7" /><circle cx="5" cy="5" r="1.3" fill="#fff" opacity=".8" /><circle cx="15" cy="5" r="1.3" fill="#fff" opacity=".8" /></g><path d="M10 4v8" stroke="#2a3b3a" strokeWidth="1.4" strokeLinecap="round" /></svg>
    </div>
  </Spr>
)
const Sparkle = ({ x, y, w = 10, col = '#fff', d = 0, t = 2.6 }: { x: number; y: number; w?: number; col?: string; d?: number; t?: number }) => (
  <Spr x={x} y={y} w={w}><svg viewBox="0 0 20 20" className="mp-twinkle" style={{ '--t': `${t}s`, ...dl(d) } as CSSProperties}><path d="M10 0q1.2 7.6 10 10-8.8 2.4-10 10-1.2-7.6-10-10 8.8-2.4 10-10z" fill={col} /></svg></Spr>
)
const Glow = ({ x, y, w = 34, col = '255 215 122', d = 0, t = 3.2 }: { x: number; y: number; w?: number; col?: string; d?: number; t?: number }) => (
  <Spr x={x} y={y} w={w}><div className="mp-pulse aspect-square rounded-full" style={{ background: `radial-gradient(closest-side, rgb(${col} / .85), rgb(${col} / 0))`, '--t': `${t}s`, ...dl(d) } as CSSProperties} /></Spr>
)
const Firefly = ({ x, y, d = 0, col = '255 231 160' }: { x: number; y: number; d?: number; col?: string }) => (
  <Spr x={x} y={y} w={11}><div className="mp-wander" style={{ '--t': '11s', ...dl(d) } as CSSProperties}><div className="mp-twinkle aspect-square rounded-full" style={{ background: `radial-gradient(closest-side, #fff 18%, rgb(${col} / .9) 34%, rgb(${col} / 0))`, '--t': '2.4s', ...dl(d * 1.7) } as CSSProperties} /></div></Spr>
)
const Smoke = ({ x, y }: { x: number; y: number }) => (
  <Spr x={x} y={y} w={12}>{[0, 1.3, 2.6].map((d) => <div key={d} className="mp-puff absolute inset-x-0 top-0 aspect-square rounded-full bg-white/80" style={dl(d) as CSSProperties} />)}</Spr>
)
const Ripple = ({ x, y, w = 40, d = 0 }: { x: number; y: number; w?: number; d?: number }) => (
  <Spr x={x} y={y} w={w}>{[0, 1.6].map((k) => <div key={k} className="mp-ripple absolute inset-x-0 top-0 aspect-[2/1] rounded-[50%] border-2 border-white/80" style={dl(d + k) as CSSProperties} />)}</Spr>
)
const Fall = ({ x, y, w = 5, dy = 150, dx = 14, t = 7, d = 0, leaf }: { x: number; y: number; w?: number; dy?: number; dx?: number; t?: number; d?: number; leaf?: string }) => (
  <Spr x={x} y={y} w={w}><div className={cn('mp-fall aspect-square', leaf ? 'rounded-[60%_0_60%_0]' : 'rounded-full')} style={{ background: leaf ?? '#fff', '--dy': dy, '--dx': dx, '--t': `${t}s`, ...dl(d) } as CSSProperties} /></Spr>
)
const Boat = ({ x, y, sail = '#fffdf7', f, d = 0 }: { x: number; y: number; sail?: string; f?: boolean; d?: number }) => (
  <Spr x={x} y={y} w={46}>
    <div className="mp-sail" style={{ '--t': '26s', '--r': 16, ...dl(d) } as CSSProperties}>
      <svg viewBox="0 0 46 50" style={f ? { transform: 'scaleX(-1)' } : undefined}>
        <ellipse cx="23" cy="43" rx="22" ry="5" fill="#fff" opacity=".45" /><ellipse cx="26" cy="45" rx="20" ry="4" fill="#0c2f28" opacity=".12" />
        <g className="mp-bob" style={{ transformOrigin: '23px 42px' }}><path d="M6 34h34l-6 9H12z" fill="#b98548" /><path d="M6 34h34l-1.5 2.5H7.5z" fill="#e0b47c" /><path d="M23 34V6" stroke="#6c421c" strokeWidth="2" strokeLinecap="round" /><path d="M25 8l14 22H25z" fill={sail} /><path d="M21 12L10 30h11z" fill="#ef7e6b" /><path d="M23 6l7 2.5-7 2.5z" fill="#f3c969" /></g>
      </svg>
    </div>
  </Spr>
)
const Dolphin = ({ x, y, d = 0 }: { x: number; y: number; d?: number }) => (
  <Spr x={x} y={y} w={34}>
    <div className="mp-ripple absolute inset-x-0 top-[60%] aspect-[2/1] rounded-[50%] border-2 border-white/80" style={{ '--t': '7s', ...dl(d + 2.6) } as CSSProperties} />
    <svg viewBox="0 0 40 26" className="mp-jump" style={dl(d) as CSSProperties}><path d="M2 16c8-12 22-14 34-4-3 0-5 1-6 3 3 1 5 3 6 6-5-3-10-3-15-1-6 2-12 1-19-4z" fill="#5f8fb8" /><path d="M2 16c7 5 13 6 19 4 5-2 10-2 15 1-5-5-12-6-18-4-6 1-11 1-16-1z" fill="#dff1fa" /><path d="M17 5l5-5 2 6z" fill="#4a779c" /><circle cx="29" cy="11" r="1.2" fill="#17323f" /></svg>
  </Spr>
)
const Beam = ({ x, y }: { x: number; y: number }) => (
  <Spr x={x} y={y} w={230}><div className="mp-spin aspect-square rounded-full" style={{ '--t': '9s', background: 'conic-gradient(from 0deg, rgb(255 244 200 / .55) 0deg, rgb(255 244 200 / 0) 34deg, rgb(255 244 200 / 0) 180deg, rgb(255 244 200 / .4) 180deg, rgb(255 244 200 / 0) 208deg, rgb(255 244 200 / 0) 360deg)', WebkitMask: 'radial-gradient(closest-side, #000 8%, rgb(0 0 0 / .5) 55%, transparent)', mask: 'radial-gradient(closest-side, #000 8%, rgb(0 0 0 / .5) 55%, transparent)' } as CSSProperties} /></Spr>
)
const Blades = ({ x, y }: { x: number; y: number }) => (
  <Spr x={x} y={y} w={84}>
    <svg viewBox="-42 -42 84 84" className="mp-spin" style={{ '--t': '11s' } as CSSProperties}>
      {[0, 90, 180, 270].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0 0L0-38" stroke="#8f5c2c" strokeWidth="2.6" strokeLinecap="round" /><path d="M1.5-10h11v-27h-11z" fill="#fffdf7" stroke="#c9975a" strokeWidth="1.2" strokeLinejoin="round" /><path d="M1.5-19h11M1.5-28h11M7-10v-27" stroke="#c9975a" strokeWidth="1" /></g>)}
      <circle r="4.5" fill="#8f5c2c" /><circle r="2" fill="#e0b47c" />
    </svg>
  </Spr>
)
const Flame = ({ x, y }: { x: number; y: number }) => (
  <>
    <Glow x={x} y={y - 2} w={64} col="255 170 80" t={1.3} />
    <Spr x={x} y={y - 8} w={16}><svg viewBox="0 0 20 28" className="mp-flicker" style={{ transformOrigin: '10px 28px' }}><path d="M10 0c5 7 9 10 9 17a9 9 0 01-18 0c0-5 3-7 4-11 2 3 3 3 5-6z" fill="#f59a4a" /><path d="M10 10c3 4 5 6 5 10a5 5 0 01-10 0c0-3 2-4 2-7 1 2 2 2 3-3z" fill="#ffe08a" /></svg></Spr>
  </>
)
const Eagle = ({ x, y }: { x: number; y: number }) => (
  <Spr x={x} y={y} w={40} cls="mp-par" v={{ '--k': -0.14 }}>
    <div className="mp-orbit-x"><div className="mp-orbit-y"><svg viewBox="0 0 44 20"><ellipse cx="22" cy="16" rx="12" ry="3" fill="#0c2f28" opacity=".12" transform="translate(6 12)" /><path className="mp-wing" style={{ transformOrigin: '22px 10px', animationDuration: '1.1s' }} d="M0 8q8-7 16-1l6 3 6-3q8-6 16 1-9-1-14 4l-8 4-8-4q-5-5-14-4z" fill="#5b4a3f" /><path d="M19 9q3-3 6 0l-3 9z" fill="#3f332b" /><circle cx="22" cy="7.5" r="2.6" fill="#fffdf7" /></svg></div></div>
  </Spr>
)
const Aurora = ({ y, col, d, w = 430, x = MAP_W / 2 }: { y: number; col: string; d: number; w?: number; x?: number }) => (
  <Spr x={x} y={y} w={w}><svg viewBox="0 0 430 90" className="mp-aurora" style={{ ...dl(d), filter: 'blur(5px)' } as CSSProperties}><defs><linearGradient id={`au${d}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={col} stopOpacity="0" /><stop offset=".45" stopColor={col} stopOpacity=".8" /><stop offset="1" stopColor={col} stopOpacity="0" /></linearGradient></defs><path d="M0 50q54-44 108-10t108-14 108 12 106-22v50q-54 34-108 4t-108 18-108-8-106 20z" fill={`url(#au${d})`} /></svg></Spr>
)
const Shoot = ({ x, y, d = 0, t = 9 }: { x: number; y: number; d?: number; t?: number }) => (
  <Spr x={x} y={y} w={70}><div className="mp-shoot h-[2.5px] rounded-full bg-gradient-to-l from-white via-[#ffe7a0] to-transparent" style={{ '--t': `${t}s`, ...dl(d) } as CSSProperties} /></Spr>
)
const Rise = ({ x, y, d = 0, t = 9 }: { x: number; y: number; d?: number; t?: number }) => (
  <Spr x={x} y={y} w={12}><div className="mp-rise aspect-square rounded-full bg-[radial-gradient(closest-side,#fff_15%,rgb(255_215_122/.9)_36%,rgb(255_215_122/0))]" style={{ '--t': `${t}s`, ...dl(d) } as CSSProperties} /></Spr>
)
const Rays = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <Spr x={x} y={y} w={w}><div className="mp-spin aspect-square rounded-full" style={{ '--t': '60s', background: 'repeating-conic-gradient(rgb(255 231 160 / .34) 0 7deg, rgb(255 231 160 / 0) 7deg 24deg)', WebkitMask: 'radial-gradient(closest-side, #000 20%, transparent 86%)', mask: 'radial-gradient(closest-side, #000 20%, transparent 86%)' } as CSSProperties} /></Spr>
)

// ───────────────────────── the seven worlds
const g = (id: number, ly: number) => worldTop(id) + ly
const rx = (id: number, ly: number) => pathXAt(g(id, ly))

function ground(id: number): ReactNode {
  switch (id) {
    case 1: { const c = rx(1, RIVER_Y); return (<>
      <Blades x={342} y={g(1, 116)} /><Smoke x={358} y={g(1, 282)} /><Smoke x={311} y={g(1, 348)} />
      {[[c + 104, 256], [c + 46, 306], [c - 54, 386], [c - 120, 428], [370, 204], [26, 446]].map(([x, y], i) => <Sparkle key={i} x={x} y={g(1, y)} d={i * 0.7} w={9} />)}
      <Butterfly x={300} y={g(1, 560)} /><Butterfly x={84} y={g(1, 628)} col="#f3c969" d={4} /><Butterfly x={60} y={g(1, 300)} col="#b7a9e6" d={7} /><Butterfly x={270} y={g(1, 96)} col="#fff8e9" d={2} />
      <CloudShadow x={352} y={g(1, 214)} /><CloudShadow x={36} y={g(1, 548)} t={58} d={20} />
    </>) }
    case 2: return (<>
      <Flame x={91} y={g(2, 556)} /><Ripple x={60} y={g(2, 462)} w={44} />
      {[[40, 90], [330, 60], [250, 180], [60, 250], [350, 330], [120, 380], [300, 560], [40, 660], [200, 740], [350, 760], [150, 120], [220, 470]].map(([x, y], i) => <Firefly key={i} x={x} y={g(2, y)} d={i * 1.1} />)}
      <Butterfly x={130} y={g(2, 690)} col="#f3c969" d={3} />
    </>)
    case 3: return (<>
      <Beam x={334} y={g(3, 178)} /><Glow x={334} y={g(3, 178)} w={30} col="255 240 190" />
      <Boat x={64} y={g(3, 372)} /><Boat x={344} y={g(3, 706)} sail="#f3c969" f d={9} /><Boat x={330} y={g(3, 96)} f d={15} /><Dolphin x={46} y={g(3, 444)} /><Dolphin x={356} y={g(3, 366)} d={3.5} />
      {[[30, 250], [120, 610], [360, 420], [300, 320], [20, 700], [370, 150], [120, 420], [356, 770]].map(([x, y], i) => <Sparkle key={i} x={x} y={g(3, y)} d={i * 0.6} w={9} />)}
      <Ripple x={60} y={g(3, 548)} w={110} /><Ripple x={334} y={g(3, 270)} w={106} d={0.8} />
      <CloudShadow x={30} y={g(3, 600)} t={52} d={12} />
    </>)
    case 4: return (<>
      <Smoke x={352} y={g(4, 384)} />
      {[[60, 700], [330, 60], [90, 300], [300, 520], [40, 420], [230, 700], [330, 700]].map(([x, y], i) => <Sparkle key={i} x={x} y={g(4, y)} d={i * 0.8} w={8} t={3.4} />)}
      <Glow x={331} y={g(4, 422)} w={26} t={4} /><CloudShadow x={34} y={g(4, 540)} t={50} /><CloudShadow x={354} y={g(4, 300)} t={64} d={30} />
    </>)
    case 5: return (<>
      {[690, 574, 462, 350, 238, 126].map((y, i) => <Glow key={y} x={rx(5, y) + (i % 2 ? 44 : -44)} y={g(5, y - 35)} d={i * 0.5} />)}
      <Glow x={372} y={g(5, 242)} w={30} /><Sparkle x={324} y={g(5, 151)} col="#fff3c4" w={12} /><Sparkle x={374} y={g(5, 140)} col="#fff3c4" w={9} d={1.2} />
      <Ripple x={338} y={g(5, 659)} w={40} /><Sparkle x={338} y={g(5, 634)} w={8} d={0.5} /><Sparkle x={330} y={g(5, 642)} w={6} d={1.1} /><Sparkle x={347} y={g(5, 640)} w={6} d={1.7} />
      {[[24, 448], [47, 530], [362, 446], [372, 506], [22, 34], [34, 96], [372, 40], [40, 262]].map(([x, y], i) => <Glow key={i} x={x} y={g(5, y)} w={16} d={i * 0.9} t={4.4} />)}
    </>)
    case 6: return (<>
      <Ripple x={322} y={g(6, 235)} w={50} /><Sparkle x={322} y={g(6, 198)} w={9} /><Sparkle x={311} y={g(6, 208)} w={7} d={0.6} /><Sparkle x={334} y={g(6, 206)} w={7} d={1.2} /><Ripple x={66} y={g(6, 522)} w={60} d={0.9} />
      {[[300, 600, '#f9a8c0'], [60, 380, '#f3c969'], [340, 760, '#b7a9e6'], [50, 190, '#fff8e9'], [250, 130, '#f9a8c0'], [120, 640, '#b7a9e6']].map(([x, y, c], i) => <Butterfly key={i} x={x as number} y={g(6, y as number)} col={c as string} d={i * 2.3} t={11 + i} />)}
      {[0, 1, 2].map((i) => <Spr key={i} x={40 + i * 9} y={g(6, 286 - i * 7)} w={6}><div className="mp-wander" style={{ '--t': `${5 + i}s`, ...dl(i * 1.4) } as CSSProperties}><div className="aspect-[3/2] rounded-full bg-[linear-gradient(90deg,#f3c969_0_34%,#2a3b3a_34%_50%,#f3c969_50%_70%,#2a3b3a_70%)]" /></div></Spr>)}
      <CloudShadow x={354} y={g(6, 150)} t={54} d={8} />
    </>)
    case 7: return (<>
      <Rays x={MAP_W / 2} y={128 + HEAD} w={420} />
      <Aurora y={84} col="#6fe3b4" d={0} /><Aurora y={132 + HEAD * 0.5} col="#7fd0f0" d={5} w={400} /><Aurora y={196 + HEAD} col="#b7a9e6" d={9} w={380} />
      {[690, 574, 462, 350, 238, 126, 24].map((y, i) => <Glow key={y} x={rx(7, y) + (i % 2 ? 42 : -42)} y={g(7, y - 20)} w={40} d={i * 0.6} />)}
      {[[344, 440], [56, 416], [366, 688], [36, 232], [300, 78], [28, 104]].map(([x, y], i) => <Sparkle key={i} x={x} y={g(7, y)} d={i * 0.7} w={11} col={i % 2 ? '#ffe7a0' : '#c8fff0'} />)}
      {[[40, 60], [350, 120], [120, 30], [300, 30], [20, 200], [370, 250], [80, 300], [330, 330], [20, 110], [240, 16]].map(([x, y], i) => <Sparkle key={`s${i}`} x={x} y={y * (1 + HEAD / 330)} d={i * 0.45} w={i % 3 ? 7 : 11} col={i % 4 ? '#e9f7f1' : '#ffe7a0'} t={2 + (i % 3)} />)}
      {[[60, 560], [320, 420], [200, 700], [100, 220], [280, 180], [350, 760], [30, 380], [240, 520]].map(([x, y], i) => <Rise key={`r${i}`} x={x} y={g(7, y)} d={i * 1.3} t={8 + (i % 3) * 2} />)}
      <Glow x={46} y={74 + HEAD} w={110} col="255 243 196" t={6} />
    </>)
    default: return null
  }
}
function sky(id: number): ReactNode {
  switch (id) {
    case 1: return (<><Cloud x={352} y={g(1, 214)} /><Cloud x={36} y={g(1, 548)} t={58} d={20} /><Birds y={g(1, 440)} /></>)
    case 2: return (<>{[[60, 160, '#e9a23b'], [300, 300, '#ef7e6b'], [140, 480, '#f3c969'], [340, 620, '#e9a23b'], [220, 60, '#ef7e6b']].map(([x, y, c], i) => <Fall key={i} x={x as number} y={g(2, y as number)} w={7} leaf={c as string} d={i * 1.9} t={9} dy={130} dx={30} />)}<Birds y={g(2, 380)} t={40} d={14} col="#0c2f28" n={2} /></>)
    case 3: return (<><Cloud x={30} y={g(3, 600)} t={52} d={12} /><Birds y={g(3, 300)} t={30} d={6} col="#fffdf7" /><Birds y={g(3, 640)} t={38} d={22} col="#fffdf7" n={2} /></>)
    case 4: return (<>
      <Cloud x={34} y={g(4, 540)} t={50} /><Cloud x={354} y={g(4, 300)} t={64} d={30} /><Cloud x={360} y={g(4, 20)} t={70} d={10} o={0.8} /><Eagle x={196} y={g(4, 560)} />
      {Array.from({ length: 16 }, (_, i) => <Fall key={i} x={14 + ((i * 53) % 362)} y={g(4, 20 + ((i * 97) % 520))} w={i % 3 ? 4 : 6} d={i * 0.7} t={7 + (i % 4)} dy={170} dx={i % 2 ? 18 : -12} />)}
      {Array.from({ length: 6 }, (_, i) => <Fall key={`b${i}`} x={30 + i * 62} y={g(4, CHASM_Y - 90 + (i % 3) * 20)} w={5} d={i * 1.1 + 0.4} t={8} dy={150} />)}
    </>)
    case 5: return (<><Birds y={g(5, 400)} t={28} d={3} col="#8f5c2c" /><Birds y={g(5, 160)} t={36} d={20} col="#8f5c2c" n={2} /></>)
    case 6: return (<><Cloud x={354} y={g(6, 150)} t={54} d={8} /><Birds y={g(6, 600)} t={32} d={10} /></>)
    case 7: return (<><Shoot x={330} y={g(7, 180)} /><Shoot x={300} y={60} d={4} t={11} /><Shoot x={380} y={g(7, 520)} d={6.5} t={13} /><Cloud x={40} y={g(7, 560)} o={0.2} t={60} /><Cloud x={350} y={g(7, 240)} o={0.16} t={76} d={20} /></>)
    default: return null
  }
}

/** One layer of living details for the worlds that are on or near the screen. */
export const MapSprites = memo(function MapSprites({ layer, live }: { layer: 'ground' | 'sky'; live: number[] }) {
  return <>{live.map((id) => <div key={id} className="contents">{layer === 'ground' ? ground(id) : sky(id)}</div>)}</>
})
