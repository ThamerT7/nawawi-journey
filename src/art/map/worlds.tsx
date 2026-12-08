import { memo, type ReactNode } from 'react'
import { BLOCK, HEAD, MAP_W, START, MAP_H, pathAngleAt, pathXAt, rng, worldTop, type Pt } from './geo'
import {
  ArchBridge, Beehive, BeachHut, Bridge, Bush, Cabin, Camp, CityWall, Cottage, Crab, Crystal, DomeHall, Fence, Fern, Flower, FlowerBed, Fountain, FruitTree, Greenhouse,
  Haystack, Hedge, House, LampPost, Lighthouse, Log, MillTower, Minaret, Mushroom, NightLamp, Observatory, Palm, Parasol, Peak, Pennants, Pergola, Pine, Reeds, Rock,
  RopeBridge, Sheep, Shell, SnowPatch, Stall, Starfish, StartGate, Stump, TONES, Topiary, Tree, Treehouse, Tuft, Tulip, Well,
} from './props'

/**
 * The seven worlds, painted once and never redrawn. Each is its own picture in local coordinates
 * (0 = the world's top edge, 800 = its bottom edge); whatever it draws below 800 is the seam that
 * blends it into the world underneath.
 */
type Box = [number, number, number, number]
const lx = (id: number, ly: number) => pathXAt(worldTop(id) + ly)
const ang = (id: number, ly: number) => pathAngleAt(worldTop(id) + ly)
/** A line that follows the road between two local heights: used for aprons, sand and clearings. */
function roadLine(id: number, from: number, to: number, step = 14) {
  let d = ''
  for (let y = from; y >= to; y -= step) d += `${d ? 'L' : 'M'}${lx(id, y).toFixed(1)} ${y}`
  return d
}
/** Scatters points off the road and off the listed boxes; the same on every visit. */
function scatter(id: number, seed: number, n: number, clear: number, boxes: Box[] = [], opt: { y0?: number; y1?: number; max?: number; ok?: (p: Pt) => boolean } = {}): Pt[] {
  const r = rng(seed * 7919 + id * 104729)
  const { y0 = 16, y1 = 786, max, ok } = opt
  const out: Pt[] = []
  for (let guard = 0; out.length < n && guard < n * 40; guard++) {
    const y = y0 + r() * (y1 - y0), x = 6 + r() * (MAP_W - 12)
    const d = Math.abs(x - lx(id, y))
    if (d < clear || (max && d > max)) continue
    const p = { x: Math.round(x), y: Math.round(y) }
    if (boxes.some((b) => x > b[0] && x < b[2] && y > b[1] && y < b[3]) || (ok && !ok(p))) continue
    out.push(p)
  }
  return out.sort((a, b) => a.y - b.y)
}
const bez = (a: Pt, c1: Pt, c2: Pt, b: Pt, t: number): Pt => { const u = 1 - t; return { x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x, y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y } }
const Ground = ({ id, a, b, to = 800 }: { id: number; a: string; b: string; to?: number }) => (
  <>
    <defs><linearGradient id={`mg${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
    <rect x="0" y="0" width={MAP_W} height={to} fill={`url(#mg${id})`} />
  </>
)
const Blob = ({ x, y, rx, ry, c, o = 0.5 }: { x: number; y: number; rx: number; ry: number; c: string; o?: number }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={c} opacity={o} />

// ───────────────────────── 1 · وادي البداية
export const RIVER_Y = 350
function Valley() {
  const id = 1
  const cx = lx(id, RIVER_Y), cy = RIVER_Y
  const A = [{ x: 410, y: 196 }, { x: cx + 150, y: 214 }, { x: cx + 72, y: 286 }, { x: cx, y: cy }], B = [{ x: cx, y: cy }, { x: cx - 72, y: 414 }, { x: 70, y: 438 }, { x: -20, y: 462 }]
  const river = `M410 196C${cx + 150} 214 ${cx + 72} 286 ${cx} ${cy}S70 438-20 462`
  const rpts = Array.from({ length: 30 }, (_, i) => (i < 15 ? bez(A[0], A[1], A[2], A[3], i / 14) : bez(B[0], B[1], B[2], B[3], (i - 15) / 14)))
  const dry = (p: Pt) => rpts.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 34)
  const keep: Box[] = [[292, 70, 390, 172], [300, 286, 390, 404], [6, 484, 124, 606], [150, 690, 240, 800], [0, 660, 170, 745]]
  const blooms = scatter(id, 3, 44, 34, keep, { ok: dry })
  const tufts = scatter(id, 5, 46, 30, keep, { ok: dry, y1: 850 })
  return (
    <>
      <Ground id={id} a="#c9ecaa" b="#9dd998" to={860} />
      <Blob x={84} y={560} rx={180} ry={118} c="#dbf3b9" /><Blob x={336} y={196} rx={150} ry={124} c="#dbf3b9" o={0.45} /><Blob x={320} y={720} rx={170} ry={96} c="#86cf8f" o={0.4} /><Blob x={50} y={130} rx={130} ry={96} c="#86cf8f" o={0.35} />
      <path d={roadLine(id, 860, -10)} fill="none" stroke="#e6f6c4" strokeOpacity=".5" strokeWidth="96" strokeLinecap="round" strokeLinejoin="round" />
      {/* river */}
      <path d={river} fill="none" stroke="#7cc98a" strokeWidth="52" strokeLinecap="round" opacity=".7" />
      <path d={river} fill="none" stroke="#e9f3c0" strokeWidth="45" strokeLinecap="round" />
      <path d={river} fill="none" stroke="#5fbfe3" strokeWidth="35" strokeLinecap="round" />
      <path d={river} fill="none" stroke="#8ed7ee" strokeWidth="21" strokeLinecap="round" />
      <path d={river} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="12 26" transform="translate(-3 -5)" />
      <path d={river} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="7 31" strokeDashoffset="14" transform="translate(4 6)" />
      {[[cx + 96, 258], [cx - 86, 404], [36, 430], [356, 196]].map(([x, y], i) => <Reeds key={i} x={x} y={y} s={0.9} f={i % 2 === 0} />)}
      {[[cx + 54, 318, 0.7], [cx - 124, 448, 0.8], [330, 240, 0.6]].map(([x, y, s], i) => <Rock key={i} x={x} y={y} s={s} c={TONES.stone} />)}
      <Bridge x={cx} y={cy} r={ang(id, cy)} len={66} />
      {/* farm */}
      <g transform="rotate(-4 62 546)">
        <rect x="14" y="504" width="100" height="84" rx="12" fill="#0c2f28" opacity=".1" transform="translate(3 4)" /><rect x="14" y="504" width="100" height="84" rx="12" fill="#efd978" />
        {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M22 ${517 + i * 12.5}q21-5 42 0t42 0`} stroke="#d9b74a" strokeWidth="3.2" strokeLinecap="round" fill="none" />)}
        {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M24 ${513 + i * 12.5}q21-5 42 0t40 0`} stroke="#fff3b8" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".8" />)}
        <Fence x={16} y={505} n={9} />
      </g>
      <Haystack x={132} y={594} /><Haystack x={150} y={602} s={0.75} />
      <Sheep x={34} y={482} /><Sheep x={96} y={490} f s={0.9} /><Sheep x={64} y={472} s={0.8} />
      {/* village */}
      <Tree x={372} y={308} c={TONES.leafWarm} s={0.9} />
      <Cottage x={346} y={338} /><Cottage x={322} y={398} roof="#5aa9cf" s={0.88} f /><Well x={372} y={392} s={0.8} />
      <Fence x={300} y={352} n={2} /><MillTower x={342} y={166} />
      <Tree x={296} y={150} s={0.8} /><Bush x={376} y={170} /><Bush x={308} y={176} s={0.8} c={TONES.leafWarm} />
      {/* groves */}
      {[[26, 76, 1.05, 0], [58, 122, 0.9, 1], [18, 150, 0.8, 0], [40, 262, 0.95, 1], [352, 604, 1.1, 0], [376, 668, 0.9, 1], [326, 706, 1, 0], [300, 772, 0.9, 2], [362, 786, 1.05, 1], [20, 380, 0.85, 1], [286, 44, 0.9, 0], [356, 40, 1, 1], [70, 800, 1, 0], [24, 838, 0.9, 1], [330, 846, 0.9, 0], [120, 846, 0.8, 2]].map(([x, y, s, k], i) => (k === 2 ? <FruitTree key={i} x={x} y={y} s={s} fruit="#ef5f4d" c={TONES.leaf} /> : <Tree key={i} x={x} y={y} s={s} c={k ? TONES.leafWarm : TONES.leaf} />))}
      {[[90, 96], [336, 632], [268, 812], [12, 300], [380, 520], [200, 836]].map(([x, y], i) => <Bush key={i} x={x} y={y} s={0.9} c={i % 2 ? TONES.leafWarm : TONES.leaf} />)}
      {tufts.map((p, i) => <Tuft key={i} x={p.x} y={p.y} col={i % 3 ? '#63b97c' : '#4aa56e'} s={0.9} />)}
      {blooms.map((p, i) => (i % 4 === 3 ? <Tulip key={i} x={p.x} y={p.y} col={['#f3c969', '#f9a8c0', '#b7a9e6'][i % 3]} /> : <Flower key={i} x={p.x} y={p.y} s={0.85} col={['#ef927e', '#fff8e9', '#f3c969', '#f9a8c0'][i % 4]} />))}
      <StartGate x={START.x} y={START.y - worldTop(id) + 6} s={0.82} />
    </>
  )
}

// ───────────────────────── 2 · غابة الاكتشاف
function Forest() {
  const id = 2
  const keep: Box[] = [[276, 100, 372, 226], [14, 420, 110, 500], [30, 520, 130, 570], [0, 660, 170, 745]]
  const pines = scatter(id, 2, 58, 60, keep)
  const edge = scatter(id, 9, 30, 150, [], { y0: 30 })
  const small = scatter(id, 4, 40, 34, keep)
  const gx = lx(id, 822)
  return (
    <>
      <Ground id={id} a="#55ab8a" b="#2f816a" />
      <Blob x={300} y={420} rx={170} ry={150} c="#256f5c" o={0.45} /><Blob x={60} y={220} rx={150} ry={130} c="#256f5c" o={0.4} /><Blob x={90} y={640} rx={150} ry={100} c="#63b896" o={0.25} />
      <path d={roadLine(id, 830, -10)} fill="none" stroke="#7cc7a0" strokeOpacity=".42" strokeWidth="124" strokeLinecap="round" strokeLinejoin="round" />
      <path d={roadLine(id, 830, -10)} fill="none" stroke="#9bd9b0" strokeOpacity=".3" strokeWidth="70" strokeLinecap="round" strokeLinejoin="round" />
      {/* light falling through the canopy */}
      {[[40, 0, 150], [170, 0, 96], [290, 0, 120]].map(([x, , w], i) => <path key={i} d={`M${x} -10h${w}l${200} 830h${-w * 1.9}z`} fill="#fff8d6" opacity={0.055} />)}
      {/* pond */}
      <ellipse cx="62" cy="466" rx="50" ry="31" fill="#1d6152" opacity=".5" /><ellipse cx="60" cy="462" rx="47" ry="28" fill="#4aaecf" /><ellipse cx="54" cy="457" rx="34" ry="17" fill="#79cbe2" opacity=".75" />
      {[[40, 468], [74, 452], [84, 472], [52, 446]].map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y} rx="7" ry="4.2" fill="#3a9a6c" /><path d={`M${x} ${y}l6-3`} stroke="#4aaecf" strokeWidth="1.4" />{i % 2 === 0 && <circle cx={x - 1} cy={y - 2} r="2.4" fill="#f9a8c0" />}</g>)}
      <Reeds x={18} y={474} /><Reeds x={104} y={482} f s={0.9} /><Rock x={98} y={446} s={0.6} c={TONES.stone} />
      <Treehouse x={324} y={220} /><Camp x={64} y={562} />
      {[[354, 466, 1.5, '#ef7e6b'], [374, 482, 1.1, '#f3c969'], [336, 484, 0.9, '#ef7e6b'], [30, 330, 1.3, '#f3c969'], [348, 716, 1.2, '#ef7e6b']].map(([x, y, s, c], i) => <Mushroom key={i} x={x as number} y={y as number} s={s as number} col={c as string} />)}
      <Log x={344} y={640} /><Log x={40} y={130} f /><Stump x={370} y={590} /><Stump x={124} y={600} s={0.9} /><Stump x={20} y={612} s={0.8} />
      {small.map((p, i) => (i % 5 === 0 ? <Mushroom key={i} x={p.x} y={p.y} s={0.6} col={i % 2 ? '#ef7e6b' : '#f3c969'} /> : i % 5 === 1 ? <Flower key={i} x={p.x} y={p.y} s={0.7} col="#fff8e9" /> : i % 5 === 2 ? <Bush key={i} x={p.x} y={p.y} s={0.7} c={TONES.leafDeep} /> : <Fern key={i} x={p.x} y={p.y} s={0.85} />))}
      {[...pines, ...edge].sort((a, b) => a.y - b.y).map((p, i) => (i % 6 === 5 ? <Tree key={i} x={p.x} y={p.y} s={1 + (i % 3) * 0.1} c={TONES.leafDeep} /> : <Pine key={i} x={p.x} y={p.y} s={0.92 + (i % 4) * 0.12} c={i % 3 ? TONES.pine : TONES.leafDeep} />))}
      {/* seam: the meadow runs into the tree line */}
      <path d="M-4 792q20 24 44 12t46 14 44-8 46 12 44-10 46 12 44-12 46 10 44-6v-34H-4z" fill="#2f816a" />
      <path d="M-4 806q24 22 48 10t48 14 48-8 48 10 48-8 48 10 48-10 48 8 8-2v-24H-4z" fill="#256f5c" opacity=".6" />
      {Array.from({ length: 13 }, (_, i) => ({ x: 14 + i * 31, y: 824 + ((i * 7) % 3) * 9 })).filter((p) => Math.abs(p.x - gx) > 44).map((p, i) => (i % 3 === 1 ? <Tree key={i} x={p.x} y={p.y} c={TONES.leafDeep} s={0.95} /> : <Pine key={i} x={p.x} y={p.y} s={1 + (i % 2) * 0.12} />))}
    </>
  )
}

// ───────────────────────── 3 · جزيرة الأخلاق
function Island() {
  const id = 3
  const sand = roadLine(id, 694, -14)
  const onSand = (lo: number, hi: number) => (p: Pt) => { const d = Math.abs(p.x - lx(id, p.y)); return d > lo && d < hi }
  const beach = scatter(id, 2, 34, 0, [[0, 716, 390, 800]], { ok: onSand(34, 70), y0: 10, y1: 700 })
  const waves = scatter(id, 6, 44, 112, [[274, 150, 390, 280], [10, 480, 116, 560]])
  const pa = ang(id, 752), px = lx(id, 752)
  return (
    <>
      <Ground id={id} a="#52bfdf" b="#3aa5d1" />
      <Blob x={60} y={330} rx={130} ry={150} c="#2c93c2" o={0.35} /><Blob x={350} y={640} rx={120} ry={130} c="#2c93c2" o={0.35} /><Blob x={340} y={80} rx={110} ry={90} c="#2c93c2" o={0.25} />
      {waves.map((p, i) => <path key={i} d={`M${p.x - 12} ${p.y}q4-5 8 0t8 0 8 0`} stroke="#fff" strokeOpacity={0.3 + (i % 3) * 0.12} strokeWidth="2" strokeLinecap="round" fill="none" />)}
      {/* the island follows the road: lagoon, foam, wet sand, dry sand */}
      <path d={sand} fill="none" stroke="#7fd8e8" strokeOpacity=".55" strokeWidth="246" strokeLinecap="round" strokeLinejoin="round" />
      <path d={sand} fill="none" stroke="#a9ebf0" strokeOpacity=".6" strokeWidth="212" strokeLinecap="round" strokeLinejoin="round" />
      <path d={sand} fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="186" strokeLinecap="round" strokeLinejoin="round" />
      <path d={sand} fill="none" stroke="#e8cd8f" strokeWidth="176" strokeLinecap="round" strokeLinejoin="round" />
      <path d={sand} fill="none" stroke="#f7e1a8" strokeWidth="164" strokeLinecap="round" strokeLinejoin="round" />
      <path d={sand} fill="none" stroke="#fdf0c9" strokeOpacity=".8" strokeWidth="104" strokeLinecap="round" strokeLinejoin="round" />
      {scatter(id, 11, 60, 0, [], { ok: onSand(0, 74), y1: 700 }).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={i % 3 ? 1.1 : 1.6} fill="#d9b874" opacity=".6" />)}
      {/* lighthouse rock */}
      <ellipse cx="334" cy="250" rx="54" ry="24" fill="#a9ebf0" opacity=".6" /><ellipse cx="334" cy="250" rx="46" ry="19" fill="#fff" opacity=".8" /><ellipse cx="334" cy="249" rx="41" ry="16" fill="#f7e1a8" />
      <Rock x={300} y={258} s={0.8} c={TONES.stone} /><Rock x={366} y={260} s={0.7} c={TONES.stone} /><Lighthouse x={334} y={250} /><Palm x={362} y={246} s={0.7} />
      {/* islet */}
      <ellipse cx="60" cy="524" rx="56" ry="30" fill="#a9ebf0" opacity=".6" /><ellipse cx="60" cy="524" rx="48" ry="24" fill="#fff" opacity=".8" /><ellipse cx="60" cy="523" rx="43" ry="21" fill="#f7e1a8" /><ellipse cx="54" cy="519" rx="26" ry="11" fill="#fdf0c9" opacity=".8" />
      <Palm x={48} y={524} /><Palm x={76} y={530} s={0.8} f /><Starfish x={34} y={534} s={0.8} /><Rock x={92} y={520} s={0.5} c={TONES.stone} />
      {/* shore life */}
      <BeachHut x={354} y={574} /><BeachHut x={330} y={598} col="#f3c969" s={0.9} /><Parasol x={360} y={462} /><Parasol x={338} y={484} col="#5aa9cf" s={0.9} f />
      {[[30, 166, 1], [54, 262, 0.9], [214, 128, 1], [238, 226, 0.9], [200, 664, 0.95], [370, 520, 0.8], [176, 20, 0.9], [224, 322, 0.8]].map(([x, y, s], i) => <Palm key={i} x={x} y={y} s={s} f={i % 2 === 1} />)}
      {beach.map((p, i) => (i % 4 === 0 ? <Starfish key={i} x={p.x} y={p.y} s={0.75} col={i % 8 ? '#f59a7a' : '#f3c969'} r={i * 40} /> : i % 4 === 1 ? <Shell key={i} x={p.x} y={p.y} s={0.8} /> : i % 4 === 2 ? <Tuft key={i} x={p.x} y={p.y} col="#57b983" s={0.8} /> : i % 8 === 3 ? <Crab key={i} x={p.x} y={p.y} s={0.8} /> : <circle key={i} cx={p.x} cy={p.y} r="2.4" fill="#e9c98c" />))}
      <Bridge x={px} y={752} r={pa} len={104} />
      {/* seam: the forest opens onto the beach */}
      <path d="M-4 800q24-14 50-4t50-4 50 2 50-6 50 4 50-4 50 6 46-2v72H-4z" fill="#fff" opacity=".8" />
      <path d="M-4 808q24-14 50-4t50-4 50 2 50-6 50 4 50-4 50 6 46-2v64H-4z" fill="#f7e1a8" />
      <path d="M-4 840q30-10 60 0t60-2 60 4 60-4 60 2 60-4 34 2v26H-4z" fill="#e8cd8f" opacity=".7" />
      {[[30, 846], [96, 838], [250, 842], [316, 850], [366, 836]].map(([x, y], i) => <Palm key={i} x={x} y={y} s={0.9} f={i % 2 === 0} />)}{[[60, 832], [210, 828], [340, 826]].map(([x, y], i) => <Shell key={i} x={x} y={y} s={0.8} />)}<Starfish x={282} y={826} s={0.8} /><Bush x={150} y={856} c={TONES.leafDeep} /><Bush x={380} y={858} c={TONES.leafDeep} />
    </>
  )
}

// ───────────────────────── 4 · جبال المثابرة
export const CHASM_Y = 126
function Mountains() {
  const id = 4
  const bx = lx(id, CHASM_Y)
  const keep: Box[] = [[244, 110, 390, 270], [0, 470, 132, 606], [300, 386, 380, 440], [0, 100, 250, 150], [0, 660, 170, 745]]
  const pines = scatter(id, 3, 26, 58, keep)
  const bits = scatter(id, 8, 46, 34, keep)
  return (
    <>
      <Ground id={id} a="#dcd6f5" b="#b5aee2" />
      <Blob x={300} y={520} rx={180} ry={130} c="#a29bd6" o={0.4} /><Blob x={70} y={300} rx={150} ry={120} c="#a29bd6" o={0.35} /><Blob x={90} y={700} rx={160} ry={90} c="#ece8fb" o={0.5} /><Blob x={330} y={60} rx={140} ry={80} c="#ece8fb" o={0.5} />
      <path d={roadLine(id, 800, -10)} fill="none" stroke="#f4f1ff" strokeOpacity=".5" strokeWidth="104" strokeLinecap="round" strokeLinejoin="round" />
      {/* the chasm */}
      <path d={`M-6 ${CHASM_Y - 13}l34 5 30-7 36 6 34-5 38 6 36-3 34 6-30 5-38 5-36-5-34 7-36-6-30 8-38-4z`} fill="#4a4288" /><path d={`M-6 ${CHASM_Y - 6}l34 4 30-5 36 5 34-4 38 5 36-2 14 3-20 3-34 3-36-4-34 5-36-5-30 6-32-3z`} fill="#2f2a63" />
      <path d={`M-6 ${CHASM_Y - 13}l34 5 30-7 36 6 34-5 38 6 36-3 34 6`} fill="none" stroke="#f4f1ff" strokeWidth="2.4" strokeLinejoin="round" opacity=".8" />
      <RopeBridge x={bx} y={CHASM_Y} r={ang(id, CHASM_Y)} len={62} />
      {/* ranges */}
      <Peak x={372} y={214} w={54} h={104} c={['#8f88cc', '#a8a1dc', '#c4bfec']} /><Peak x={322} y={264} w={74} h={146} />
      <Peak x={18} y={552} w={46} h={92} c={['#8f88cc', '#a8a1dc', '#c4bfec']} /><Peak x={64} y={602} w={66} h={128} />
      <Peak x={372} y={770} w={50} h={96} c={['#8f88cc', '#a8a1dc', '#c4bfec']} /><Peak x={22} y={68} w={44} h={82} c={['#8f88cc', '#a8a1dc', '#c4bfec']} />
      <Cabin x={340} y={434} /><Pine x={372} y={440} snow c={TONES.pineBlue} /><Pine x={304} y={446} snow s={0.8} c={TONES.pineBlue} />
      <Pennants x={lx(id, 352) - 42} y={356} w={84} />
      {bits.map((p, i) => (i % 3 === 0 ? <Rock key={i} x={p.x} y={p.y} s={0.6 + (i % 4) * 0.12} /> : i % 3 === 1 ? <SnowPatch key={i} x={p.x} y={p.y} s={0.55 + (i % 3) * 0.15} /> : <Tuft key={i} x={p.x} y={p.y} col="#8880c4" s={0.8} />))}
      {pines.map((p, i) => <Pine key={i} x={p.x} y={p.y} snow={i % 3 !== 2} s={0.85 + (i % 3) * 0.12} c={TONES.pineBlue} />)}
      {/* seam: cliffs rise out of the sea */}
      <path d="M-4 784h398v30l-22 10-20-8-26 14-30-10-24 12-28-14-30 12-26-8-30 14-28-12-26 10-30-12-26 12-28-8z" fill="#8880c4" />
      <path d="M-4 800l28 8 26-12 30 12 26-10 28 12 30-14 26 8 30-12 28 14 24-12 30 10 26-14 20 8 22-10v14l-22 10-20-8-26 14-30-10-24 12-28-14-30 12-26-8-30 14-28-12-26 10-30-12-26 12-28-8z" fill="#6b63a8" />
      <path d="M-4 826l28 8 26-12 30 12 26-10 28 12 30-14 26 8 30-12 28 14 24-12 30 10 26-14 20 8 22-10" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 6)" />
      <path d="M-4 784q40-8 80 0t80-2 80 2 80-2 78 2" fill="none" stroke="#f4f1ff" strokeWidth="5" strokeLinecap="round" opacity=".9" />
      {[[40, 790], [300, 792], [370, 788]].map(([x, y], i) => <Rock key={i} x={x} y={y} s={0.8} />)}
    </>
  )
}

// ───────────────────────── 5 · مدينة الحكمة
function City() {
  const id = 5
  const gx = lx(id, 806)
  const keep: Box[] = [[270, 130, 390, 262], [6, 440, 130, 610], [300, 420, 390, 560], [296, 610, 390, 700], [0, 20, 60, 140], [0, 660, 170, 745]]
  const tiles = scatter(id, 2, 90, 26, keep)
  const lamps = [690, 574, 462, 350, 238, 126].map((y, i) => ({ x: lx(id, y) + (i % 2 ? 44 : -44), y }))
  return (
    <>
      <Ground id={id} a="#fbe4c9" b="#f2c5a3" />
      <Blob x={310} y={330} rx={170} ry={150} c="#eab592" o={0.4} /><Blob x={70} y={560} rx={150} ry={130} c="#eab592" o={0.35} /><Blob x={80} y={170} rx={150} ry={110} c="#fef0db" o={0.5} />
      <path d={roadLine(id, 800, -10)} fill="none" stroke="#e9b996" strokeOpacity=".5" strokeWidth="106" strokeLinecap="round" strokeLinejoin="round" />
      <path d={roadLine(id, 800, -10)} fill="none" stroke="#fdeeda" strokeOpacity=".75" strokeWidth="94" strokeLinecap="round" strokeLinejoin="round" />
      {tiles.map((p, i) => <rect key={i} x={p.x} y={p.y} width={i % 3 ? 10 : 7} height="5" rx="1.5" fill={i % 2 ? '#e3a987' : '#fff3e0'} opacity=".55" />)}
      {/* the house of wisdom */}
      <Minaret x={374} y={246} /><DomeHall x={324} y={252} /><Palm x={276} y={262} s={0.75} /><LampPost x={372} y={270} s={0.8} />
      {/* quarter of the lower left */}
      <House s={1.22} x={32} y={482} h={54} w={36} c={TONES.wallRose} /><House s={1.22} x={84} y={500} h={40} w={30} awning="#3f9c8a" /><House s={1.22} x={40} y={566} h={58} w={38} awning="#ef7e6b" /><House s={1.22} x={96} y={598} h={44} w={32} c={TONES.wallSand} />
      <Stall x={122} y={524} col="#f3c969" />
      {/* right side */}
      <House s={1.22} x={352} y={476} h={52} w={34} c={TONES.wallSand} awning="#5aa9cf" /><House s={1.22} x={368} y={548} h={62} w={34} c={TONES.wallRose} /><Stall x={326} y={566} />
      <ellipse cx="338" cy="662" rx="46" ry="26" fill="#e9b996" opacity=".6" /><ellipse cx="338" cy="660" rx="42" ry="23" fill="#fdeeda" /><Fountain x={338} y={668} /><Palm x={376} y={640} s={0.8} /><Palm x={300} y={716} s={0.85} f />
      {/* upper left */}
      <House s={1.22} x={30} y={64} h={50} w={36} awning="#ef7e6b" /><House s={1.22} x={26} y={136} h={60} w={38} c={TONES.wallRose} /><House s={1.22} x={34} y={292} h={48} w={34} c={TONES.wallSand} awning="#3f9c8a" /><Palm x={60} y={330} s={0.8} />
      <House s={1.22} x={366} y={72} h={56} w={36} c={TONES.wallSand} /><House s={1.22} x={300} y={54} h={40} w={30} awning="#f3c969" /><House s={1.22} x={364} y={770} h={48} w={36} awning="#ef7e6b" /><House s={1.22} x={30} y={790} h={44} w={34} c={TONES.wallRose} />
      {lamps.map((p, i) => <LampPost key={i} x={p.x} y={p.y} />)}
      {[[150, 610], [250, 760], [200, 120], [330, 380], [20, 400]].map(([x, y], i) => <Bush key={i} x={x} y={y} s={0.8} c={TONES.leaf} />)}
      {/* seam: the city wall and its gate */}
      <path d="M-4 800h398v40q-200 26-398 0z" fill="#e3a987" opacity=".55" />
      <CityWall y={812} gx={gx} />
      {[[40, 846], [110, 852], [300, 850], [360, 846]].filter(([x]) => Math.abs(x - lx(id, 846)) > 50).map(([x, y], i) => <Palm key={i} x={x} y={y} s={0.85} f={i % 2 === 0} />)}
    </>
  )
}

// ───────────────────────── 6 · حدائق الإحسان
function Gardens() {
  const id = 6
  const gx = lx(id, 818)
  const keep: Box[] = [[252, 170, 390, 292], [6, 470, 126, 566], [306, 356, 386, 404], [0, 660, 170, 745]]
  const blooms = scatter(id, 3, 60, 32, keep)
  const topiary = [690, 574, 462, 350, 238, 126, 30].flatMap((y) => [-46, 46].map((d) => ({ x: lx(id, y) + d, y })))
  return (
    <>
      <Ground id={id} a="#d6f2b6" b="#a6de95" />
      <Blob x={70} y={300} rx={160} ry={140} c="#8fd287" o={0.4} /><Blob x={320} y={600} rx={170} ry={140} c="#8fd287" o={0.4} /><Blob x={320} y={110} rx={150} ry={90} c="#e6f8c8" o={0.55} /><Blob x={70} y={640} rx={130} ry={80} c="#e6f8c8" o={0.5} />
      <path d={roadLine(id, 800, -10)} fill="none" stroke="#8fd287" strokeOpacity=".5" strokeWidth="104" strokeLinecap="round" strokeLinejoin="round" />
      <path d={roadLine(id, 800, -10)} fill="none" stroke="#f6f3d6" strokeOpacity=".7" strokeWidth="90" strokeLinecap="round" strokeLinejoin="round" />
      {/* lotus pond */}
      <ellipse cx="66" cy="524" rx="58" ry="38" fill="#e6dfcc" /><ellipse cx="66" cy="522" rx="52" ry="33" fill="#4fb3d6" /><ellipse cx="58" cy="516" rx="36" ry="19" fill="#86d3ea" opacity=".75" />
      {[[40, 530], [86, 512], [96, 536], [52, 506], [70, 542]].map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y} rx="7.5" ry="4.4" fill="#3a9a5c" /><path d={`M${x} ${y}l6.5-3`} stroke="#4fb3d6" strokeWidth="1.4" />{i % 2 === 0 && <g><path d={`M${x - 4} ${y - 2}q4-7 8 0q-4 3-8 0z`} fill="#f9a8c0" /><circle cx={x} cy={y - 2.5} r="1.3" fill="#f3c969" /></g>}</g>)}
      <ArchBridge x={66} y={500} s={0.9} /><Reeds x={14} y={534} /><Reeds x={118} y={540} f />
      {/* fountain court */}
      <ellipse cx="322" cy="236" rx="66" ry="44" fill="#cbe9a6" /><ellipse cx="322" cy="234" rx="62" ry="41" fill="#f6f0d4" /><ellipse cx="322" cy="234" rx="62" ry="41" fill="none" stroke="#e3d9b6" strokeWidth="3" strokeDasharray="7 6" />
      <FlowerBed x={372} y={212} r={14} /><FlowerBed x={372} y={258} r={14} cols={['#f9a8c0', '#fff8e9', '#f3c969']} /><FlowerBed x={274} y={212} r={14} cols={['#b7a9e6', '#f3c969', '#ef7e6b']} /><FlowerBed x={274} y={258} r={14} cols={['#f3c969', '#ef7e6b', '#fff8e9']} />
      <Fountain x={322} y={246} s={1.25} />
      <Greenhouse x={346} y={400} s={0.9} /><Pergola x={338} y={690} s={0.9} />
      <FlowerBed x={336} y={596} r={24} /><FlowerBed x={46} y={390} r={20} cols={['#b7a9e6', '#f9a8c0', '#fff8e9']} /><FlowerBed x={350} y={770} r={18} cols={['#f3c969', '#ef7e6b', '#b7a9e6']} /><FlowerBed x={44} y={196} r={18} cols={['#f9a8c0', '#f3c969', '#fff8e9']} />
      <Hedge x={340} y={520} w={76} /><Hedge x={356} y={500} w={46} /><Hedge x={44} y={610} w={70} /><Hedge x={330} y={64} w={86} /><Hedge x={356} y={44} w={50} />
      <Beehive x={28} y={302} /><Beehive x={52} y={314} s={0.9} />
      {[[26, 70, 1], [58, 116, 0.9], [20, 148, 0.85], [370, 130, 0.9], [300, 138, 0.8], [370, 452, 0.9], [24, 250, 0.9], [26, 780, 1], [86, 800, 0.85], [280, 786, 0.9], [376, 640, 0.85]].map(([x, y, s], i) => <FruitTree key={i} x={x} y={y} s={s} fruit={i % 3 ? '#f59a4a' : '#ef5f4d'} />)}
      {topiary.filter((p) => p.x > 16 && p.x < 374).map((p, i) => <Topiary key={i} x={p.x} y={p.y} s={0.85} />)}
      {blooms.map((p, i) => (i % 3 === 0 ? <Tulip key={i} x={p.x} y={p.y} col={['#ef7e6b', '#f9a8c0', '#b7a9e6', '#f3c969'][i % 4]} /> : i % 3 === 1 ? <Flower key={i} x={p.x} y={p.y} s={0.9} col={['#b7a9e6', '#fff8e9', '#f9a8c0', '#ef927e'][i % 4]} /> : <Tuft key={i} x={p.x} y={p.y} col="#5cba74" s={0.9} />))}
      {/* seam: a hedge and a rose arch at the garden's edge */}
      <path d="M-4 800h398v34q-200 22-398 0z" fill="#a6de95" /><path d="M-4 826q200 22 398 0v10q-200 22-398 0z" fill="#8fd287" opacity=".7" />
      {Array.from({ length: 9 }, (_, i) => 22 + i * 44).filter((x) => Math.abs(x - gx) > 48).map((x) => <Hedge key={x} x={x} y={832} w={46} />)}
      {Array.from({ length: 9 }, (_, i) => 22 + i * 44).filter((x) => Math.abs(x - gx) > 48).map((x, i) => <Tulip key={x} x={x - 8 + (i % 3) * 8} y={846} col={['#ef7e6b', '#f3c969', '#f9a8c0'][i % 3]} />)}
      <Pergola x={gx} y={842} s={1.12} />
    </>
  )
}

// ───────────────────────── 7 · قمة الرحلة
function Heights() {
  const id = 7
  const keep: Box[] = [[244, 150, 390, 310], [0, 486, 126, 616], [296, 560, 380, 620], [0, 660, 170, 745]]
  const pines = scatter(id, 3, 26, 60, keep, { y0: 120 })
  const bits = scatter(id, 8, 34, 36, keep)
  const stars = scatter(id, 12, 80, 26, [], { y0: 0, y1: 640 })
  const lamps = [690, 574, 462, 350, 238, 126, 24].map((y, i) => ({ x: lx(id, y) + (i % 2 ? 42 : -42), y }))
  return (
    <>
      <Ground id={id} a="#123a34" b="#2f7767" />
      <defs><linearGradient id="mg7s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f7767" /><stop offset=".35" stopColor="#3c8a73" stopOpacity=".9" /><stop offset="1" stopColor="#7fbf8f" stopOpacity="0" /></linearGradient></defs>
      <rect x="0" y="798" width={MAP_W} height="64" fill="url(#mg7s)" />
      <Blob x={300} y={470} rx={180} ry={150} c="#0c2f28" o={0.3} /><Blob x={70} y={250} rx={150} ry={130} c="#0c2f28" o={0.28} /><Blob x={90} y={660} rx={170} ry={100} c="#3c8a73" o={0.3} />
      <path d={roadLine(id, 820, -20)} fill="none" stroke="#d9f0e6" strokeOpacity=".09" strokeWidth="118" strokeLinecap="round" strokeLinejoin="round" />
      <path d={roadLine(id, 820, -20)} fill="none" stroke="#ffe7a0" strokeOpacity=".08" strokeWidth="64" strokeLinecap="round" strokeLinejoin="round" />
      {stars.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={i % 5 === 0 ? 1.7 : 1} fill={i % 4 ? '#d9f0e6' : '#ffe7a0'} opacity={0.25 + (1 - p.y / 640) * 0.55} />)}
      <Peak x={374} y={250} w={52} h={104} c={TONES.rockNight} /><Peak x={322} y={304} w={76} h={150} c={['#1a4f44', '#27695a', '#3c8a73']} />
      <Peak x={18} y={566} w={46} h={90} c={TONES.rockNight} /><Peak x={62} y={612} w={64} h={122} c={['#1a4f44', '#27695a', '#3c8a73']} />
      <Observatory x={338} y={614} />
      {[[344, 462, 1, '#8fe3d0'], [56, 436, 0.9, '#ffe7a0'], [366, 706, 0.8, '#b7a9e6'], [36, 252, 1, '#8fe3d0'], [300, 96, 0.8, '#ffe7a0'], [28, 120, 0.7, '#b7a9e6'], [280, 760, 0.7, '#8fe3d0']].map(([x, y, s, c], i) => <Crystal key={i} x={x as number} y={y as number} s={s as number} col={c as string} />)}
      {bits.map((p, i) => (i % 2 ? <Rock key={i} x={p.x} y={p.y} s={0.6 + (i % 3) * 0.14} c={TONES.rockNight} /> : <Tuft key={i} x={p.x} y={p.y} col="#3c8a73" s={0.85} />))}
      {pines.map((p, i) => <Pine key={i} x={p.x} y={p.y} s={0.85 + (i % 3) * 0.14} c={TONES.leafNight} snow={p.y < 300} />)}
      {lamps.map((p, i) => <NightLamp key={i} x={p.x} y={p.y} />)}
      {[[24, 836], [80, 848], [330, 842], [374, 852], [200, 856]].filter(([x]) => Math.abs(x - lx(id, 840)) > 46).map(([x, y], i) => <Pine key={i} x={x} y={y} c={TONES.leafNight} s={1.05} />)}
    </>
  )
}

const ART: Record<number, () => ReactNode> = { 1: Valley, 2: Forest, 3: Island, 4: Mountains, 5: City, 6: Gardens, 7: Heights }
/** Local frame of a world picture: it reaches 40 above its top edge and 60 below its bottom edge. */
export const ART_TOP = 40, ART_H = BLOCK + 100
export const WorldArt = memo(function WorldArt({ id }: { id: number }) {
  const Art = ART[id]
  return <svg viewBox={`0 ${-ART_TOP} ${MAP_W} ${ART_H}`} className="block h-full w-full" preserveAspectRatio="none" aria-hidden><Art /></svg>
})

/** Night sky, the last peak and the place where the grand prize waits. Local frame: the top of the map; the land is drawn `HEAD` units down. */
const PEAK_H = 470
export const SUMMIT_H = PEAK_H + HEAD
export const SummitArt = memo(function SummitArt() {
  const stars = Array.from({ length: 70 }, (_, k) => ({ x: 8 + ((k * 61) % 374), y: 8 + ((k * 89) % (330 + HEAD)), r: k % 7 === 0 ? 1.9 : k % 3 ? 0.9 : 1.3 }))
  return (
    <svg viewBox={`0 0 ${MAP_W} ${SUMMIT_H}`} className="block h-full w-full" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="msky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#061a1c" /><stop offset=".66" stopColor="#0e3230" /><stop offset=".84" stopColor="#123a34" /><stop offset="1" stopColor="#123a34" stopOpacity="0" /></linearGradient>
        <radialGradient id="mhalo"><stop offset="0" stopColor="#ffe7a0" stopOpacity=".75" /><stop offset=".5" stopColor="#f3c969" stopOpacity=".22" /><stop offset="1" stopColor="#f3c969" stopOpacity="0" /></radialGradient>
        <linearGradient id="mpeak" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3c8a73" /><stop offset="1" stopColor="#1a4f44" /></linearGradient>
        <linearGradient id="mfadeg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={SUMMIT_H}><stop offset=".84" stopColor="#fff" /><stop offset=".99" stopColor="#000" /></linearGradient>
        <mask id="mfade" maskUnits="userSpaceOnUse" x="-40" y="0" width="470" height={SUMMIT_H}><rect x="-40" width="470" height={SUMMIT_H} fill="url(#mfadeg)" /></mask>
      </defs>
      <rect width={MAP_W} height={SUMMIT_H} fill="url(#msky)" />
      {stars.map((s, k) => <circle key={k} cx={s.x} cy={s.y} r={s.r} fill={k % 4 ? '#e9f7f1' : '#ffe7a0'} opacity={0.5 + (k % 5) * 0.1} />)}
      {/* a constellation of forty-two small lights is not drawn: the stations themselves are the stars */}
      <g transform={`translate(46 ${74 + HEAD})`}><circle r="34" fill="#ffe7a0" opacity=".08" /><circle r="24" fill="#ffe7a0" opacity=".1" /><path d="M6-19a20 20 0 100 38A16 16 0 016-19z" fill="#fff3c4" /><circle cx="-6" cy="-4" r="2.4" fill="#f3d98a" opacity=".6" /><circle cx="-2" cy="8" r="1.6" fill="#f3d98a" opacity=".6" /></g>
      <circle cx={MAP_W / 2} cy={150 + HEAD} r="190" fill="url(#mhalo)" />
      <g mask="url(#mfade)"><g transform={`translate(0 ${HEAD})`}>
      {/* far ridges */}
      <path d="M-10 420l60-96 34 40 46-74 40 60 30-30 44 50 42-76 44 66 36-44 34 104z" fill="#0e3230" opacity=".9" />
      {/* the last peak */}
      <path d={`M-30 ${PEAK_H}L150 262q45-44 90 0L420 ${PEAK_H}z`} fill="url(#mpeak)" />
      <path d={`M195 236q26 0 45 26L420 ${PEAK_H}H250L205 330z`} fill="#0c2f28" opacity=".35" />
      <path d="M112 300l38-38q45-44 90 0l40 42-30-12-22 22-24-20-22 24-26-22-20 14z" fill="#f1fbf6" /><path d="M195 236q26 0 45 26l40 42-30-12-22 22-24-20z" fill="#c5e6da" />
      <path d="M70 380l30-34 22 20M286 372l24-26 30 36" stroke="#57a58c" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity=".7" />
      <ellipse cx={MAP_W / 2} cy="252" rx="44" ry="10" fill="#ffe7a0" opacity=".45" />
      </g></g>
    </svg>
  )
})

/** Where each picture sits on the map, as fractions of its height. */
export const artFrame = (id: number) => ({ top: `${((worldTop(id) - ART_TOP) / MAP_H) * 100}%`, height: `${(ART_H / MAP_H) * 100}%` })

/** A postcard cut from the world's own picture, for headers outside the map. */
const POSTCARD_Y: Record<number, number> = { 1: 96, 2: 70, 3: 118, 4: 104, 5: 104, 6: 150, 7: 150 }
export function WorldPostcard({ id, className }: { id: number; className?: string }) {
  const Art = ART[id]
  return <svg viewBox={`0 ${POSTCARD_Y[id]} ${MAP_W} 190`} className={className} preserveAspectRatio="xMidYMid slice" aria-hidden><Art /></svg>
}
