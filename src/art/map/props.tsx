import type { ReactNode } from 'react'

/**
 * The map's illustration kit. Every prop is drawn from its foot (origin: bottom centre), lit from the
 * top left, with a soft contact shadow, so anything placed on the map sits in the same light.
 * Original artwork for this app. Scenery only: no people are ever drawn.
 */
export interface P { x: number; y: number; s?: number; c?: Tone; f?: boolean; r?: number }
/** [shade, body, light] */
export type Tone = readonly [string, string, string]

export const TONES = {
  leaf: ['#3a9a6c', '#57b983', '#8bd9a2'],
  leafWarm: ['#5aa85a', '#7cc96d', '#b0e394'],
  leafDeep: ['#1d6152', '#2b7d68', '#46a085'],
  leafNight: ['#0f3a32', '#18513f', '#2b7a65'],
  pine: ['#1d5f51', '#2a7b67', '#3f9b80'],
  pineBlue: ['#35607a', '#4a7d92', '#6ea3b3'],
  orange: ['#3d9160', '#59b377', '#8ed79b'],
  rock: ['#6b63a8', '#8880c4', '#aaa3dc'],
  rockWarm: ['#b98a66', '#d9aa84', '#f0cba8'],
  rockNight: ['#143f37', '#1f5a4d', '#2f7d6a'],
  stone: ['#a9a08c', '#c9c1ad', '#e6dfcc'],
  wall: ['#e9c7a4', '#f9e3c8', '#fff3e0'],
  wallRose: ['#e3ad92', '#f4cdb4', '#fde2cf'],
  wallSand: ['#dcb98a', '#f0d6a8', '#fbe9c6'],
} as const satisfies Record<string, Tone>

export function At({ x, y, s = 1, f, r, children }: P & { children: ReactNode }) {
  return <g transform={`translate(${x} ${y})${r ? ` rotate(${r})` : ''} scale(${f ? -s : s} ${s})`}>{children}</g>
}
/** Soft contact shadow, cast to the right of the light. */
export const Sh = ({ rx, ry = rx * 0.3, o = 0.17, cx = rx * 0.22, cy = 1 }: { rx: number; ry?: number; o?: number; cx?: number; cy?: number }) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#0c2f28" opacity={o} />

// ───────────────────────── plants
export const Tree = ({ c = TONES.leaf, ...p }: P) => (
  <At {...p}>
    <Sh rx={19} />
    <path d="M-3.5 1L-2.5-22h6L5 1z" fill="#8f5c2c" /><path d="M1-22h2.5L5 1H1.5z" fill="#6c421c" />
    <path d="M0-16l-7-7M1-14l7-8" stroke="#8f5c2c" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M-20-32a13 13 0 018-21 15 15 0 0127 2 12 12 0 016 21 13 13 0 01-20 8 14 14 0 01-21-10z" fill={c[0]} />
    <path d="M-21-35a12 12 0 018-19 15 15 0 0126 1 11 11 0 01-3 17 14 14 0 01-19 6 12 12 0 01-12-5z" fill={c[1]} />
    <path d="M-15-42a9 9 0 017-10 12 12 0 0114-3 12 9 0 00-9 7 9 9 0 00-12 6z" fill={c[2]} />
    <circle cx="6" cy="-33" r="2.4" fill={c[2]} opacity=".7" /><circle cx="-8" cy="-29" r="1.8" fill={c[2]} opacity=".6" />
  </At>
)
export const FruitTree = ({ c = TONES.orange, fruit = '#f59a4a', ...p }: P & { fruit?: string }) => (
  <At {...p}>
    <Tree x={0} y={0} c={c} />
    {[[-10, -38], [4, -46], [11, -32], [-3, -28], [-14, -27], [14, -42]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="3.4" fill={fruit} /><circle cx={x - 1} cy={y - 1} r="1.1" fill="#fff" opacity=".55" /></g>)}
  </At>
)
export const Pine = ({ c = TONES.pine, snow, ...p }: P & { snow?: boolean }) => (
  <At {...p}>
    <Sh rx={16} />
    <rect x="-3" y="-10" width="6" height="11" rx="1.5" fill="#7a4d24" /><rect x="0" y="-10" width="3" height="11" fill="#5c3817" />
    {[[21, -8, 22], [17, -27, 19], [12, -45, 16]].map(([w, y, h], i) => (
      <g key={i}>
        <path d={`M0 ${y - h}L${w} ${y}Q0 ${y + 7} ${-w} ${y}z`} fill={c[1]} />
        <path d={`M0 ${y - h}L${w} ${y}Q${w / 2} ${y + 5} 0 ${y + 3.5}z`} fill={c[0]} />
        <path d={`M0 ${y - h}L${-w} ${y}l${w * 0.5} -1.5z`} fill={c[2]} opacity=".6" />
        {snow && <path d={`M0 ${y - h}L${-w * 0.45} ${y - h * 0.5}q${w * 0.15} 4 ${w * 0.3} 0q${w * 0.15} 4 ${w * 0.3} 0q${w * 0.15} 4 ${w * 0.3} 0z`} fill="#fbfaff" />}
      </g>
    ))}
  </At>
)
export const Palm = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={15} />
    <path d="M-3 1q-9-26 3-52" stroke="#a9773f" strokeWidth="7" strokeLinecap="round" fill="none" />
    <path d="M-1 1q-8-26 3-51" stroke="#c9975a" strokeWidth="3" strokeLinecap="round" fill="none" />
    <path d="M-3 1q-9-26 3-52" stroke="#7d5327" strokeWidth="7" strokeDasharray="1.2 6.5" fill="none" opacity=".55" />
    <g transform="translate(0 -52)">
      {[[-150, 30, 0], [-30, 30, 0], [-178, 26, 1], [-2, 26, 1], [-118, 25, 2], [-62, 25, 2], [-90, 20, 2]].map(([a, l, k], i) => (
        <path key={i} transform={`rotate(${a})`} d={`M0 0q${l * 0.5} ${-l * 0.42} ${l} ${l * 0.12}q${-l * 0.5} ${-l * 0.12} ${-l} 0z`} fill={['#2f8b62', '#44a877', '#6bc98f'][k]} />
      ))}
      <circle cx="-2" cy="2" r="3.2" fill="#8a5a2b" /><circle cx="3.5" cy="2.5" r="2.8" fill="#6c421c" />
    </g>
  </At>
)
export const Bush = ({ c = TONES.leaf, ...p }: P) => (
  <At {...p}>
    <Sh rx={14} ry={3.5} />
    <path d="M-14 0a8 8 0 013-13 10 10 0 0117-2 8 8 0 018 15z" fill={c[0]} />
    <path d="M-14-2a8 8 0 014-11 10 10 0 0116-1 7 7 0 012 9 12 12 0 01-22 3z" fill={c[1]} />
    <path d="M-9-10a7 7 0 0111-4 9 7 0 00-11 4z" fill={c[2]} />
  </At>
)
export const Tuft = ({ col = '#3f9e73', ...p }: P & { col?: string }) => <At {...p}><path d="M-5 0q-1-6-4-8M0 0v-10M5 0q1-6 4-8" stroke={col} strokeWidth="1.9" strokeLinecap="round" fill="none" /></At>
export const Flower = ({ col = '#ef927e', ...p }: P & { col?: string }) => (
  <At {...p}>
    <path d="M0 0q-1-5 0-10" stroke="#2f8b62" strokeWidth="2" strokeLinecap="round" fill="none" /><path d="M0-4q4-3 6-1-3 3-6 1z" fill="#44a877" />
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-4.6" rx="3" ry="4.2" fill={col} transform={`translate(0 -12) rotate(${a})`} />)}
    <circle cx="0" cy="-12" r="2.8" fill="#fff3c4" /><circle cx="-.8" cy="-12.8" r="1" fill="#fff" />
  </At>
)
export const Tulip = ({ col = '#f3c969', ...p }: P & { col?: string }) => (
  <At {...p}>
    <path d="M0 0v-9" stroke="#2f8b62" strokeWidth="2" strokeLinecap="round" /><path d="M0-3q-5-4-6-8 5 1 6 6z" fill="#44a877" />
    <path d="M-4-9q0-7 4-9 4 2 4 9a4 4 0 01-8 0z" fill={col} /><path d="M0-18q2 3 1.5 9" stroke="#fff" strokeOpacity=".45" strokeWidth="1.3" fill="none" />
  </At>
)
export const Rock = ({ c = TONES.rock, ...p }: P) => (
  <At {...p}>
    <Sh rx={15} ry={4} />
    <path d="M-15 0l-2-9 8-9 12-2 10 8 3 12z" fill={c[0]} />
    <path d="M-17-9l8-9 12-2 4 8-9 6z" fill={c[2]} /><path d="M-17-9l15 3-2 6h-11z" fill={c[1]} />
  </At>
)
export const Mushroom = ({ col = '#ef7e6b', ...p }: P & { col?: string }) => (
  <At {...p}>
    <Sh rx={10} ry={3} />
    <path d="M-4 0q1-8-1-12h10q-2 4-1 12z" fill="#fff3dc" /><path d="M1-12h4q-2 4-1 12H1z" fill="#ead7b4" />
    <path d="M-13-11a13 11 0 0126 0q-13 4-26 0z" fill={col} /><path d="M-13-11a13 11 0 0113-11 13 9 0 00-9 9z" fill="#fff" opacity=".28" />
    <circle cx="-5" cy="-16" r="2.2" fill="#fff8e9" /><circle cx="4" cy="-18" r="1.7" fill="#fff8e9" /><circle cx="7" cy="-13.5" r="1.4" fill="#fff8e9" />
  </At>
)
export const Log = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={17} ry={4} />
    <rect x="-16" y="-10" width="30" height="10" rx="5" fill="#8f5c2c" /><rect x="-16" y="-5" width="30" height="5" rx="2.5" fill="#6c421c" />
    <ellipse cx="14" cy="-5" rx="3.5" ry="5" fill="#d9aa72" /><ellipse cx="14" cy="-5" rx="1.6" ry="2.6" fill="none" stroke="#a9773f" strokeWidth="1" />
    <path d="M-6-10q2-5 6-5" stroke="#44a877" strokeWidth="2" strokeLinecap="round" fill="none" />
  </At>
)
export const Reeds = ({ ...p }: P) => <At {...p}><path d="M-4 0q-2-9 0-14M1 0q1-10 0-18M5 0q2-8 5-11" stroke="#3a9a6c" strokeWidth="2" strokeLinecap="round" fill="none" /><ellipse cx="1" cy="-19" rx="1.8" ry="4" fill="#8f5c2c" /><ellipse cx="-4" cy="-15" rx="1.6" ry="3.4" fill="#8f5c2c" /></At>

// ───────────────────────── valley
export const Cottage = ({ roof = '#ef7e6b', c = TONES.wall, ...p }: P & { roof?: string }) => (
  <At {...p}>
    <Sh rx={24} ry={5} />
    <rect x="9" y="-50" width="7" height="14" fill="#c98a6b" /><rect x="8" y="-52" width="9" height="3.5" rx="1" fill="#a9684b" />
    <rect x="-19" y="-27" width="38" height="27" rx="2" fill={c[1]} /><rect x="6" y="-27" width="13" height="27" fill={c[0]} />
    <path d="M-25-25L0-48l25 23z" fill={roof} /><path d="M0-48l25 23H8z" fill="#000" opacity=".14" /><path d="M-25-25L0-48l3 3-22 20z" fill="#fff" opacity=".22" />
    <path d="M-6 0v-12a6 6 0 0112 0v12z" fill="#9a6335" /><circle cx="3" cy="-7" r="1" fill="#f3c969" />
    <rect x="-16" y="-20" width="8" height="8" rx="1.5" fill="#ffe7a0" /><path d="M-12-20v8M-16-16h8" stroke="#c9975a" strokeWidth="1" />
    <circle cx="0" cy="-34" r="3.4" fill="#ffe7a0" stroke="#c9975a" strokeWidth="1" />
  </At>
)
export const MillTower = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={22} ry={5} />
    <path d="M-15 0l5-58h20l5 58z" fill="#fff3e0" /><path d="M2-58h8l5 58H5z" fill="#e9c7a4" />
    <path d="M-13-58q13-17 26 0z" fill="#ef7e6b" /><path d="M0-67q8 2 13 9H4z" fill="#000" opacity=".14" />
    <path d="M-5 0v-11a5 5 0 0110 0v11z" fill="#9a6335" /><rect x="-4" y="-34" width="8" height="9" rx="4" fill="#7fb7d6" /><circle cx="0" cy="-50" r="3.2" fill="#8f5c2c" />
  </At>
)
export const Haystack = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={13} ry={3.5} />
    <path d="M-12 0q-2-18 12-20 14 2 12 20z" fill="#f0c860" /><path d="M2-20q12 3 10 20H4z" fill="#d9a63a" opacity=".6" />
    <path d="M-7-4q2-8 5-12M0-3v-13M6-4q0-7-2-11" stroke="#c9962d" strokeWidth="1.2" strokeLinecap="round" fill="none" />
  </At>
)
export const Fence = ({ n = 4, ...p }: P & { n?: number }) => (
  <At {...p}>
    {Array.from({ length: n }, (_, i) => <rect key={i} x={i * 11} y="-12" width="3.4" height="13" rx="1.2" fill="#c99a62" />)}
    <rect x="-2" y="-9.5" width={n * 11 - 4} height="2.4" rx="1" fill="#e0b47c" /><rect x="-2" y="-4.5" width={n * 11 - 4} height="2.4" rx="1" fill="#b98548" />
  </At>
)
export const Well = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={14} ry={4} />
    <rect x="-11" y="-12" width="22" height="12" rx="3" fill="#c9c1ad" /><rect x="2" y="-12" width="9" height="12" rx="3" fill="#a9a08c" />
    <ellipse cx="0" cy="-12" rx="11" ry="3.6" fill="#5aa9cf" stroke="#e6dfcc" strokeWidth="2.4" />
    <path d="M-10-12v-16M10-12v-16" stroke="#8f5c2c" strokeWidth="2.6" /><path d="M-15-26L0-36l15 10z" fill="#ef7e6b" /><path d="M0-36l15 10H6z" fill="#000" opacity=".14" />
  </At>
)
export const Sheep = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={10} ry={2.6} />
    <path d="M-5 0v-5M4 0v-5" stroke="#4a4038" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M-10-8a5 5 0 014-7 6 6 0 0110-1 5 5 0 016 7 5 5 0 01-5 6h-10a5 5 0 01-5-5z" fill="#fffdf7" /><path d="M-6-3h10a5 5 0 005-5q-2 4-8 4h-12a5 5 0 005 1z" fill="#e3ddd0" />
    <ellipse cx="-11" cy="-11" rx="4" ry="4.6" fill="#4a4038" /><circle cx="-12.4" cy="-12" r=".9" fill="#fff" />
  </At>
)
/** Timber bridge: drawn lying along +x, turn it with `r` to follow the road. */
export const Bridge = ({ len = 62, ...p }: P & { len?: number }) => (
  <At {...p}>
    <rect x={-len / 2} y="-24" width={len} height="48" rx="5" fill="#0c2f28" opacity=".16" transform="translate(3 4)" />
    <rect x={-len / 2} y="-23" width={len} height="46" rx="4" fill="#c99a62" />
    {Array.from({ length: Math.floor(len / 8) }, (_, i) => <path key={i} d={`M${-len / 2 + 6 + i * 8}-23v46`} stroke="#a9773f" strokeWidth="1.2" />)}
    <rect x={-len / 2 - 2} y="-26" width={len + 4} height="5" rx="2.5" fill="#8f5c2c" /><rect x={-len / 2 - 2} y="21" width={len + 4} height="5" rx="2.5" fill="#6c421c" />
    {[-1, 0, 1].map((k) => <g key={k}><circle cx={(k * len) / 2.3} cy="-23.5" r="3.4" fill="#e0b47c" /><circle cx={(k * len) / 2.3} cy="23.5" r="3.4" fill="#b98548" /></g>)}
  </At>
)
/** Gate of bunting that marks where the road begins. */
export const StartGate = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={40} ry={5} o={0.12} />
    <rect x="-39" y="-60" width="7" height="61" rx="3" fill="#b98548" /><rect x="32" y="-60" width="7" height="61" rx="3" fill="#8f5c2c" />
    <path d="M-36-56q36 16 72 0" stroke="#8f5c2c" strokeWidth="2" fill="none" />
    {[-28, -17, -6, 6, 17, 28].map((x, i) => <path key={x} d={`M${x - 5} ${-54 + (1 - Math.abs(x) / 36) * 7}h10l-5 11z`} fill={['#ef7e6b', '#f3c969', '#7fcdea', '#b7a9e6', '#57b983', '#ef7e6b'][i]} />)}
    <circle cx="-35.5" cy="-62" r="5" fill="#f3c969" /><circle cx="35.5" cy="-62" r="5" fill="#f3c969" /><circle cx="-37" cy="-63.5" r="1.6" fill="#fff" opacity=".7" /><circle cx="34" cy="-63.5" r="1.6" fill="#fff" opacity=".7" />
  </At>
)

// ───────────────────────── forest
export const Treehouse = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={30} ry={7} />
    <path d="M-7 1l2-46h10l3 46z" fill="#8f5c2c" /><path d="M2-45h3l3 46H3z" fill="#6c421c" />
    <path d="M-5-30l-22-16M5-32l22-14" stroke="#8f5c2c" strokeWidth="5" strokeLinecap="round" />
    <path d="M-40-74a17 17 0 0111-28 22 22 0 0138-6 18 18 0 0124 22 16 16 0 01-7 28 20 20 0 01-30 6 20 20 0 01-36-22z" fill={TONES.leafDeep[0]} />
    <path d="M-40-78a16 16 0 0112-25 22 22 0 0137-4 17 17 0 0120 17 18 18 0 01-18 17 20 20 0 01-30 5 18 18 0 01-21-10z" fill={TONES.leafDeep[1]} />
    <path d="M-30-92a13 13 0 0112-12 18 18 0 0122-6 20 14 0 00-17 9 13 11 0 00-17 9z" fill={TONES.leafDeep[2]} />
    <rect x="-24" y="-52" width="48" height="5" rx="2" fill="#c99a62" /><rect x="-24" y="-49" width="48" height="2.5" fill="#8f5c2c" />
    <rect x="-16" y="-76" width="32" height="24" rx="2" fill="#e0b47c" /><rect x="6" y="-76" width="10" height="24" fill="#c99a62" />
    <path d="M-21-75L0-92l21 17z" fill="#ef7e6b" /><path d="M0-92l21 17H7z" fill="#000" opacity=".15" />
    <rect x="-11" y="-70" width="9" height="9" rx="1.5" fill="#ffe7a0" /><path d="M1-52v-13a4.5 4.5 0 019 0v13z" fill="#8f5c2c" />
    <path d="M-20-47L-16 0M-12-47L-8 0" stroke="#c99a62" strokeWidth="2" />{[-38, -28, -18, -8].map((y) => <path key={y} d={`M${-19 + (y + 47) * -0.085} ${y}h8`} stroke="#c99a62" strokeWidth="2" transform={`translate(${(y + 47) * 0.17} 0)`} />)}
  </At>
)
export const Camp = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={24} ry={5} />
    <path d="M-24 0L-4-32 16 0z" fill="#f3c969" /><path d="M-4-32L16 0H4z" fill="#d9a63a" /><path d="M-9 0l5-15 5 15z" fill="#174c40" opacity=".75" /><path d="M-4-32v-8l8 3z" fill="#ef7e6b" />
    <g transform="translate(27 0)"><ellipse cx="0" cy="0" rx="10" ry="3" fill="#0c2f28" opacity=".25" /><path d="M-8-1l14-4M-6-5l14 4" stroke="#6c421c" strokeWidth="3.4" strokeLinecap="round" />{[-9, -4, 4, 9].map((x) => <circle key={x} cx={x} cy={x % 2 ? 2 : 3} r="2" fill="#c9c1ad" />)}</g>
  </At>
)
export const Stump = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={10} ry={3} />
    <path d="M-8 0q1-4 0-9h16q-1 5 0 9z" fill="#8f5c2c" /><path d="M2-9h6q-1 5 0 9H2z" fill="#6c421c" /><ellipse cx="0" cy="-9" rx="8" ry="3" fill="#e0b47c" /><ellipse cx="0" cy="-9" rx="4" ry="1.4" fill="none" stroke="#b98548" strokeWidth=".9" />
  </At>
)
export const Fern = ({ ...p }: P) => <At {...p}>{[-58, -28, 0, 28, 58].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0q-3-9 0-17 3 8 0 17z" fill={a % 2 ? '#3f9b80' : '#57b983'} />)}</At>

// ───────────────────────── island
export const Lighthouse = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={22} ry={6} />
    <path d="M-20 0q2-9 20-9t20 9z" fill="#b9a98a" /><path d="M2-9q16 1 18 9H4z" fill="#998a6c" />
    <path d="M-12-6l4-56h16l4 56z" fill="#fffdf7" /><path d="M3-62h5l4 56H5z" fill="#e3ddd0" />
    <path d="M-10.7-24l1.2-16h19l1.2 16z" fill="#ef7e6b" /><path d="M4-40h5.5l1.2 16H5z" fill="#d9614d" />
    <rect x="-11" y="-66" width="22" height="5" rx="1.5" fill="#35607a" /><rect x="-7" y="-78" width="14" height="12" rx="1.5" fill="#ffe7a0" /><path d="M-2.3-78v12M2.3-78v12" stroke="#35607a" strokeWidth="1.2" />
    <path d="M-10-78q10-13 20 0z" fill="#ef7e6b" /><circle cx="0" cy="-86" r="2" fill="#f3c969" />
    <path d="M-3-6v-8a3 3 0 016 0v8z" fill="#35607a" /><rect x="-2.5" y="-52" width="5" height="6" rx="2.5" fill="#7fb7d6" />
  </At>
)
export const BeachHut = ({ col = '#7fcdea', ...p }: P & { col?: string }) => (
  <At {...p}>
    <Sh rx={17} ry={4} />
    <path d="M-12-3v6M12-3v6" stroke="#8f5c2c" strokeWidth="2.6" /><rect x="-14" y="-27" width="28" height="25" rx="1.5" fill="#fffdf7" /><rect x="5" y="-27" width="9" height="25" fill="#e3ddd0" />
    {[-10.5, -3.5].map((x) => <rect key={x} x={x} y="-27" width="3.5" height="25" fill={col} />)}
    <path d="M-18-25L0-41l18 16z" fill="#ef7e6b" /><path d="M0-41l18 16H6z" fill="#000" opacity=".15" /><path d="M-4-2v-11a4 4 0 018 0v11z" fill="#8f5c2c" />
  </At>
)
export const Parasol = ({ col = '#ef7e6b', ...p }: P & { col?: string }) => (
  <At {...p}>
    <Sh rx={15} ry={3.6} o={0.14} />
    <rect x="-13" y="-4" width="20" height="5" rx="2.5" fill="#7fcdea" transform="rotate(-8)" /><path d="M2 0l3-27" stroke="#8f5c2c" strokeWidth="2" strokeLinecap="round" />
    <path d="M-14-24q19-17 38 3z" fill={col} /><path d="M-4.5-30.5q6-3 12 1l-4 8zM14.5-27.5q6 3 9.5 6.5z" fill="#fff8e9" /><path d="M-14-24q9-9 19-9.5l-2 11z" fill="#fff" opacity=".18" />
  </At>
)
export const Starfish = ({ col = '#f59a7a', ...p }: P & { col?: string }) => <At {...p}><path d="M0-9l2.4 5.6 6.2.5-4.7 4 1.5 6L0 4 -5.4 7.1l1.5-6-4.7-4 6.2-.5z" fill={col} stroke="#d9705b" strokeWidth=".8" strokeLinejoin="round" /><circle cx="0" cy="-.5" r="1" fill="#fff" opacity=".6" /></At>
export const Shell = ({ ...p }: P) => <At {...p}><path d="M-8 0a8 8 0 0116 0q-8 3-16 0z" fill="#f9c3b6" /><path d="M0 1v-9M-4 0l1.5-7M4 0l-1.5-7" stroke="#fff8e9" strokeWidth="1.2" /><path d="M-8 0q8 3 16 0" stroke="#e59a88" strokeWidth="1.2" fill="none" /></At>
export const Crab = ({ ...p }: P) => <At {...p}><path d="M-7-2l-4-3M7-2l4-3M-7 0l-4 1M7 0l4 1" stroke="#d9614d" strokeWidth="1.6" strokeLinecap="round" /><ellipse cx="0" cy="-3" rx="7" ry="5" fill="#ef7e6b" /><circle cx="-9.5" cy="-8" r="2.6" fill="#ef7e6b" /><circle cx="9.5" cy="-8" r="2.6" fill="#ef7e6b" /><circle cx="-2.5" cy="-6.5" r="1.2" fill="#253b36" /><circle cx="2.5" cy="-6.5" r="1.2" fill="#253b36" /></At>
export const Pier = ({ len = 70, ...p }: P & { len?: number }) => (
  <At {...p}>
    <rect x={-len / 2} y="-9" width={len} height="18" rx="2" fill="#0c2f28" opacity=".16" transform="translate(3 4)" /><rect x={-len / 2} y="-9" width={len} height="18" rx="2" fill="#c99a62" />
    {Array.from({ length: Math.floor(len / 7) }, (_, i) => <path key={i} d={`M${-len / 2 + 5 + i * 7}-9v18`} stroke="#a9773f" strokeWidth="1" />)}
    {[-1, 1].map((k) => <g key={k}><circle cx={(k * len) / 2.2} cy="-9" r="3" fill="#8f5c2c" /><circle cx={(k * len) / 2.2} cy="9" r="3" fill="#6c421c" /></g>)}
  </At>
)

// ───────────────────────── mountains
export const Peak = ({ c = TONES.rock, w = 70, h = 96, ...p }: P & { w?: number; h?: number }) => (
  <At {...p}>
    <ellipse cx={w * 0.12} cy="0" rx={w * 0.98} ry={w * 0.14} fill="#0c2f28" opacity=".14" />
    <path d={`M${-w} 0L${-w * 0.1} ${-h}q${w * 0.1} ${-h * 0.07} ${w * 0.2} 0L${w} 0z`} fill={c[1]} />
    <path d={`M0 ${-h * 1.03}q${w * 0.06} 0 ${w * 0.1} ${h * 0.03}L${w} 0H${w * 0.22}L${-w * 0.02} ${-h * 0.5}z`} fill={c[0]} />
    <path d={`M${-w * 0.42} ${-h * 0.66}L${-w * 0.1} ${-h}q${w * 0.1} ${-h * 0.07} ${w * 0.2} 0l${w * 0.3} ${h * 0.32}-${w * 0.2}-${h * 0.07}-${w * 0.14} ${h * 0.14}-${w * 0.16}-${h * 0.13}-${w * 0.16} ${h * 0.12}z`} fill="#fbfaff" />
    <path d={`M0 ${-h * 1.03}q${w * 0.06} 0 ${w * 0.1} ${h * 0.03}l${w * 0.3} ${h * 0.32}-${w * 0.2}-${h * 0.07}-${w * 0.14} ${h * 0.14}z`} fill="#d5d0f2" />
    <path d={`M${-w * 0.6} ${-h * 0.2}l${w * 0.2}-${h * 0.2} ${w * 0.1} ${h * 0.1}M${-w * 0.3} ${-h * 0.08}l${w * 0.12}-${h * 0.14}`} stroke={c[2]} strokeWidth="2" strokeLinecap="round" fill="none" opacity=".7" />
  </At>
)
export const Cabin = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={22} ry={5} />
    <rect x="-17" y="-22" width="34" height="22" rx="2" fill="#b98548" /><rect x="6" y="-22" width="11" height="22" fill="#8f5c2c" />
    {[-16, -10, -4].map((y) => <path key={y} d={`M-17 ${y}h34`} stroke="#6c421c" strokeWidth="1" opacity=".5" />)}
    <path d="M-23-20L0-40l23 20z" fill="#6c5fb0" /><path d="M-23-20L0-40l23 20-3 2L0-35l-20 17z" fill="#fbfaff" /><path d="M0-40l23 20-3 2L0-35z" fill="#d5d0f2" />
    <rect x="-12" y="-16" width="9" height="9" rx="1.5" fill="#ffd77a" /><path d="M2 0v-12h9v12z" fill="#6c421c" /><rect x="9" y="-46" width="6" height="12" fill="#8f5c2c" /><rect x="8" y="-48" width="8" height="3" rx="1" fill="#fbfaff" />
  </At>
)
export const Pennants = ({ w = 80, ...p }: P & { w?: number }) => (
  <At {...p}>
    <path d={`M0 0v-26M${w} 0v-26`} stroke="#6c421c" strokeWidth="2.6" strokeLinecap="round" /><path d={`M0-25q${w / 2} 12 ${w} 0`} stroke="#fff8e9" strokeWidth="1.3" fill="none" />
    {Array.from({ length: 6 }, (_, i) => { const t = (i + 0.5) / 6; const x = t * w; const y = -25 + 4 * t * (1 - t) * 6; return <path key={i} d={`M${x - 4} ${y}h8l-4 9z`} fill={['#ef7e6b', '#f3c969', '#7fcdea', '#fff8e9', '#57b983', '#f3c969'][i]} /> })}
  </At>
)
export const SnowPatch = ({ ...p }: P) => <At {...p}><path d="M-22 0q-2-8 8-9 3-7 13-5 9-4 14 4 10 1 8 10z" fill="#fbfaff" /><path d="M-22 0q20 4 43 0-3 4-20 4t-23-4z" fill="#d5d0f2" /></At>
/** Rope bridge across a chasm: drawn lying along +x. */
export const RopeBridge = ({ len = 66, ...p }: P & { len?: number }) => (
  <At {...p}>
    <rect x={-len / 2} y="-19" width={len} height="38" rx="3" fill="#0c2f28" opacity=".2" transform="translate(3 5)" />
    {Array.from({ length: Math.floor(len / 6.5) }, (_, i) => <rect key={i} x={-len / 2 + 2 + i * 6.5} y="-18" width="4.6" height="36" rx="1.2" fill={i % 2 ? '#c99a62' : '#d9aa72'} />)}
    <path d={`M${-len / 2 - 3}-20q${len / 2 + 3} 5 ${len + 6} 0M${-len / 2 - 3} 20q${len / 2 + 3}-5 ${len + 6} 0`} stroke="#6c421c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    {[-1, 1].map((k) => <g key={k}><circle cx={(k * (len + 6)) / 2} cy="-20" r="3.6" fill="#8f5c2c" /><circle cx={(k * (len + 6)) / 2} cy="20" r="3.6" fill="#6c421c" /></g>)}
  </At>
)

// ───────────────────────── city
const Arch = ({ x, y, w = 7, h = 11, fill = '#ffd77a' }: { x: number; y: number; w?: number; h?: number; fill?: string }) => <path d={`M${x} ${y}v${-(h - w / 2)}a${w / 2} ${w / 2} 0 01${w} 0v${h - w / 2}z`} fill={fill} />
export const House = ({ c = TONES.wall, h = 46, w = 34, awning, ...p }: P & { h?: number; w?: number; awning?: string }) => (
  <At {...p}>
    <Sh rx={w * 0.66} ry={5} />
    <rect x={-w / 2} y={-h} width={w} height={h} rx="2" fill={c[1]} /><rect x={w / 2 - w * 0.3} y={-h} width={w * 0.3} height={h} fill={c[0]} />
    <rect x={-w / 2 - 2} y={-h - 4} width={w + 4} height="6" rx="2" fill={c[2]} /><rect x={w / 2 - w * 0.3} y={-h - 4} width={w * 0.3 + 2} height="6" rx="2" fill={c[0]} />
    {Array.from({ length: Math.floor(w / 9) }, (_, i) => <rect key={i} x={-w / 2 + 1 + i * 9} y={-h - 8} width="5" height="5" rx="1" fill={c[2]} />)}
    {Array.from({ length: Math.max(1, Math.floor((h - 22) / 15)) }, (_, r) => [-1, 1].map((k) => <Arch key={`${r}${k}`} x={k * w * 0.2 - 3.5 - w * 0.06} y={-h + 20 + r * 15} fill={(r + k) % 3 ? '#ffd77a' : '#7fb7d6'} />))}
    <path d={`M${-w * 0.06 - 5} 0v-11a5 5 0 0110 0v11z`} fill="#8f5c2c" /><circle cx={-w * 0.06 + 2.4} cy="-6" r=".9" fill="#f3c969" />
    {awning && <g><path d={`M${-w / 2 - 3} ${-17}h${w * 0.7}l3 7h${-w * 0.7 - 6}z`} fill={awning} />{[0, 1, 2].map((i) => <path key={i} d={`M${-w / 2 + 1 + i * 8}-17h4l1.5 7h-4z`} fill="#fff8e9" opacity=".85" />)}</g>}
  </At>
)
export const DomeHall = ({ dome = '#3f9c8a', ...p }: P & { dome?: string }) => (
  <At {...p}>
    <Sh rx={44} ry={7} />
    <rect x="-38" y="-40" width="76" height="40" rx="2" fill="#f9e3c8" /><rect x="16" y="-40" width="22" height="40" fill="#e9c7a4" />
    <rect x="-41" y="-45" width="82" height="7" rx="2" fill="#fff3e0" /><rect x="16" y="-45" width="25" height="7" rx="2" fill="#e9c7a4" />
    {[-36, -26, -16, 20, 30].map((x) => <rect key={x} x={x} y="-50" width="6" height="6" rx="1.2" fill="#fff3e0" />)}
    <rect x="-17" y="-56" width="34" height="13" rx="1.5" fill="#f9e3c8" /><rect x="6" y="-56" width="11" height="13" fill="#e9c7a4" />
    <path d="M-17-55q-2-22 17-33 19 11 17 33z" fill={dome} /><path d="M0-88q19 11 17 33H5q4-18-5-33z" fill="#000" opacity=".16" /><path d="M-11-60q-1-14 8-22-5 10-4 22z" fill="#fff" opacity=".3" />
    <path d="M0-88v-9" stroke="#d9a63a" strokeWidth="1.8" /><path d="M0-106a5 5 0 103.6 8.5A4 4 0 010-106z" fill="#f3c969" />
    <path d="M-8 0v-19a8 8 0 0116 0v19z" fill="#8f5c2c" /><path d="M0 0v-27" stroke="#6c421c" strokeWidth="1" />
    {[-30, -20, 16, 26].map((x) => <Arch key={x} x={x} y={-12} w={7} h={15} fill={x === 16 ? '#7fb7d6' : '#ffd77a'} />)}
    <rect x="-12" y="-37" width="24" height="6" rx="3" fill="#174c40" /><path d="M-7-34h5M-.5-34h3M4.5-34h3" stroke="#f3c969" strokeWidth="1.4" strokeLinecap="round" />
  </At>
)
export const Minaret = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={13} ry={4} />
    <rect x="-7" y="-70" width="14" height="70" rx="1.5" fill="#f9e3c8" /><rect x="2" y="-70" width="5" height="70" fill="#e9c7a4" />
    <rect x="-10" y="-52" width="20" height="5" rx="1.5" fill="#fff3e0" /><rect x="-10" y="-74" width="20" height="5" rx="1.5" fill="#fff3e0" />
    <rect x="-5" y="-86" width="10" height="13" rx="1" fill="#f9e3c8" /><path d="M-6-85q-1-9 6-14 7 5 6 14z" fill="#3f9c8a" /><path d="M0-99v-6" stroke="#d9a63a" strokeWidth="1.5" /><circle cx="0" cy="-106" r="1.9" fill="#f3c969" />
    <Arch x={-2.5} y={-58} w={5} h={8} fill="#7fb7d6" /><Arch x={-2.5} y={-30} w={5} h={8} /><Arch x={-2.5} y={-78} w={5} h={7} fill="#174c40" />
  </At>
)
export const LampPost = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={6} ry={2} />
    <path d="M0 0v-30" stroke="#174c40" strokeWidth="2.6" strokeLinecap="round" /><path d="M-4 0h8" stroke="#174c40" strokeWidth="3" strokeLinecap="round" />
    <circle cx="0" cy="-35" r="11" fill="#ffd77a" opacity=".28" /><path d="M-4-30l1-9h6l1 9z" fill="#ffd77a" stroke="#174c40" strokeWidth="1.4" strokeLinejoin="round" /><path d="M-4-39l4-4 4 4z" fill="#174c40" />
  </At>
)
export const Stall = ({ col = '#ef7e6b', ...p }: P & { col?: string }) => (
  <At {...p}>
    <Sh rx={18} ry={4} />
    <path d="M-13 0v-22M13 0v-22" stroke="#8f5c2c" strokeWidth="2.4" /><rect x="-15" y="-10" width="30" height="10" rx="1.5" fill="#c99a62" /><rect x="-15" y="-5" width="30" height="5" fill="#a9773f" />
    {[-9, -3, 3, 9].map((x, i) => <circle key={x} cx={x} cy="-12" r="2.8" fill={['#f59a4a', '#ef7e6b', '#8bd9a2', '#f3c969'][i]} />)}
    <path d="M-18-21h36l-3-9h-30z" fill={col} />{[-12, -2, 8].map((x) => <path key={x} d={`M${x}-21h5l-.8-9h-4.2z`} fill="#fff8e9" opacity=".9" />)}
    <path d="M-18-21q3 4 6 0t6 0 6 0 6 0 6 0 6 0" fill={col} />
  </At>
)
export const Fountain = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={26} ry={7} />
    <ellipse cx="0" cy="-6" rx="24" ry="9" fill="#c9c1ad" /><ellipse cx="0" cy="-9" rx="24" ry="9" fill="#e6dfcc" /><ellipse cx="0" cy="-9" rx="19" ry="6.5" fill="#6fc3e3" /><ellipse cx="-5" cy="-10.5" rx="9" ry="2.4" fill="#b5e6f5" opacity=".8" />
    <rect x="-2.5" y="-27" width="5" height="18" rx="2" fill="#e6dfcc" /><ellipse cx="0" cy="-27" rx="10" ry="3.5" fill="#e6dfcc" /><ellipse cx="0" cy="-28" rx="7.5" ry="2.2" fill="#6fc3e3" /><rect x="-1.5" y="-37" width="3" height="9" rx="1.5" fill="#e6dfcc" />
    <path d="M0-37q-9-7-10 8M0-37q9-7 10 8" stroke="#d8f3fb" strokeWidth="1.8" strokeLinecap="round" fill="none" />
  </At>
)
/** City wall with a gate, drawn across the whole width; gx is where the road passes. */
export const CityWall = ({ y, gx, c = TONES.wallSand }: { y: number; gx: number; c?: Tone }) => (
  <g>
    <rect x="-4" y={y - 2} width="398" height="12" fill="#0c2f28" opacity=".14" />
    <rect x="-4" y={y - 26} width="398" height="30" fill={c[1]} /><rect x="-4" y={y - 6} width="398" height="10" fill={c[0]} />
    {Array.from({ length: 28 }, (_, i) => <rect key={i} x={i * 14.4 - 6} y={y - 33} width="8.5" height="8" rx="1.2" fill={c[2]} />)}
    {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${i * 30 + 4} ${y - 14}h9M${i * 30 + 18} ${y - 8}h9`} stroke={c[0]} strokeWidth="1.3" strokeLinecap="round" />)}
    {[gx - 36, gx + 36].map((x) => (
      <g key={x}>
        <rect x={x - 13} y={y - 58} width="26" height="62" rx="2" fill={c[1]} /><rect x={x + 4} y={y - 58} width="9" height="62" fill={c[0]} />
        <rect x={x - 16} y={y - 63} width="32" height="7" rx="2" fill={c[2]} />{[-13, -4, 5].map((k) => <rect key={k} x={x + k} y={y - 69} width="7" height="7" rx="1.2" fill={c[2]} />)}
        <Arch x={x - 3} y={y - 34} w={6} h={10} fill="#ffd77a" />
        <path d={`M${x} ${y - 69}v-10l9 3.5-9 3.5`} fill="#ef7e6b" stroke="#8f5c2c" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    ))}
    <path d={`M${gx - 23} ${y + 4}v-28a23 23 0 0146 0v28z`} fill="#6c421c" opacity=".35" />
    <path d={`M${gx - 27} ${y + 4}v-30a27 27 0 0154 0v30h-6v-30a21 21 0 00-42 0v30z`} fill={c[2]} />
    <path d={`M${gx - 27} ${y - 26}a27 27 0 0154 0`} fill="none" stroke="#3f9c8a" strokeWidth="3.5" strokeDasharray="5 4" />
  </g>
)

// ───────────────────────── gardens
export const Hedge = ({ w = 40, ...p }: P & { w?: number }) => (
  <At {...p}>
    <rect x={-w / 2} y="-13" width={w} height="14" rx="6" fill="#0c2f28" opacity=".14" transform="translate(3 3)" />
    <rect x={-w / 2} y="-14" width={w} height="14" rx="6" fill="#3a9a5c" /><rect x={-w / 2} y="-14" width={w} height="8" rx="5" fill="#5cba74" /><rect x={-w / 2 + 4} y="-12.5" width={w * 0.5} height="3" rx="1.5" fill="#93dc9c" opacity=".8" />
  </At>
)
export const Topiary = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={10} ry={3} />
    <path d="M-6 0l1.5-7h9L6 0z" fill="#d98a5e" /><path d="M1-7h3.5L6 0H1.5z" fill="#b96a44" /><rect x="-1.2" y="-14" width="2.4" height="8" fill="#8f5c2c" />
    <circle cx="0" cy="-20" r="9" fill="#3a9a5c" /><circle cx="-1.5" cy="-21.5" r="7.5" fill="#5cba74" /><circle cx="0" cy="-34" r="6" fill="#3a9a5c" /><circle cx="-1" cy="-35" r="5" fill="#5cba74" /><circle cx="-3.5" cy="-37" r="1.8" fill="#93dc9c" /><circle cx="-5" cy="-24" r="2.4" fill="#93dc9c" />
  </At>
)
/** Round flower bed with rings of colour. */
export const FlowerBed = ({ r = 22, cols = ['#ef7e6b', '#f3c969', '#b7a9e6'], ...p }: P & { r?: number; cols?: string[] }) => (
  <At {...p}>
    <ellipse cx="3" cy="3" rx={r + 3} ry={(r + 3) * 0.62} fill="#0c2f28" opacity=".13" />
    <ellipse cx="0" cy="0" rx={r + 3} ry={(r + 3) * 0.62} fill="#e6dfcc" /><ellipse cx="0" cy="-1.5" rx={r} ry={r * 0.6} fill="#4f9d5e" />
    {cols.map((col, k) => { const rr = r * (0.84 - k * 0.3); const n = Math.max(1, Math.round(rr / 2.3)); return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + k; return <circle key={`${k}${i}`} cx={Math.cos(a) * rr} cy={-1.5 + Math.sin(a) * rr * 0.6} r={k === 2 ? 2.6 : 2.9} fill={col} /> }) })}
    <circle cx="0" cy="-1.5" r="2.8" fill="#fff8e9" />
  </At>
)
export const Pergola = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={30} ry={5} />
    {[-24, 24].map((x) => <g key={x}><rect x={x - 3} y="-44" width="6" height="45" rx="2" fill="#fffdf7" /><rect x={x} y="-44" width="3" height="45" fill="#e3ddd0" /></g>)}
    <path d="M-30-42a30 26 0 0160 0h-6a24 20 0 00-48 0z" fill="#fffdf7" /><path d="M0-68a30 26 0 0130 26h-6a24 20 0 00-24-20z" fill="#e3ddd0" />
    {[[-27, -50, '#ef7e6b'], [-18, -62, '#f9a8c0'], [-4, -68, '#ef7e6b'], [10, -66, '#f9a8c0'], [22, -57, '#ef7e6b'], [28, -44, '#f9a8c0'], [-26, -30, '#f9a8c0'], [25, -26, '#ef7e6b']].map(([x, y, c], i) => <g key={i}><circle cx={x as number} cy={y as number} r="4.6" fill="#3a9a5c" /><circle cx={(x as number) - 1} cy={(y as number) - 1} r="2.9" fill={c as string} /></g>)}
  </At>
)
export const Beehive = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={10} ry={3} />
    <path d="M-7 0v-4M7 0v-4" stroke="#8f5c2c" strokeWidth="2" /><rect x="-10" y="-6" width="20" height="3" rx="1.5" fill="#b98548" />
    <path d="M-9-6q-2-16 9-19 11 3 9 19z" fill="#f3c969" /><path d="M2-25q9 3 7 19H3z" fill="#d9a63a" opacity=".7" /><path d="M-9-11h18M-8.5-16h17M-6-21h12" stroke="#c9962d" strokeWidth="1.2" /><ellipse cx="0" cy="-9" rx="2.2" ry="2.8" fill="#6c421c" />
  </At>
)
export const Greenhouse = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={30} ry={6} />
    <rect x="-26" y="-26" width="52" height="26" rx="2" fill="#c8f0ea" /><path d="M-26-26q26-30 52 0z" fill="#dff8f2" /><rect x="8" y="-26" width="18" height="26" fill="#a5dcd6" opacity=".8" />
    <path d="M-26-26h52M-13-26v26M0-41v41M13-26v26M-26-13h52M-26-26q26-30 52 0M-13-26q4-11 13-15M13-26q-4-11-13-15" stroke="#fffdf7" strokeWidth="2" fill="none" />
    <path d="M-20-3q2-8 0-13M-7-3q-2-9 2-15M6-3q3-7 0-12" stroke="#3a9a5c" strokeWidth="2.2" strokeLinecap="round" fill="none" /><circle cx="-20" cy="-17" r="2.6" fill="#ef7e6b" /><circle cx="-4.5" cy="-19" r="2.6" fill="#f3c969" /><circle cx="6" cy="-16" r="2.6" fill="#f9a8c0" />
  </At>
)
export const ArchBridge = ({ ...p }: P) => (
  <At {...p}>
    <path d="M-26 4q26-26 52 0l-4 5q-22-20-44 0z" fill="#0c2f28" opacity=".15" transform="translate(2 3)" />
    <path d="M-26 0q26-24 52 0v8q-26-22-52 0z" fill="#fffdf7" /><path d="M-26 0q26-24 52 0" stroke="#e59a88" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M-26 8q26-22 52 0" stroke="#e3ddd0" strokeWidth="2" fill="none" />
  </At>
)

// ───────────────────────── summit
export const Crystal = ({ col = '#8fe3d0', ...p }: P & { col?: string }) => (
  <At {...p}>
    <ellipse cx="0" cy="0" rx="16" ry="5" fill={col} opacity=".22" />
    <path d="M-3 0l-4-18 5-10 6 9-2 19z" fill={col} /><path d="M-2-28l6 9-2 19H0z" fill="#000" opacity=".2" /><path d="M-7-18l5-10 .5 12z" fill="#fff" opacity=".5" />
    <path d="M5 0l1-11 4-5 3 6-3 10z" fill={col} opacity=".85" /><path d="M-11 0l-2-8 3-5 3 5v8z" fill={col} opacity=".8" />
  </At>
)
export const Observatory = ({ ...p }: P) => (
  <At {...p}>
    <Sh rx={24} ry={5} o={0.3} />
    <rect x="-18" y="-24" width="36" height="24" rx="2" fill="#2f7d6a" /><rect x="6" y="-24" width="12" height="24" fill="#1f5a4d" />
    <path d="M-20-23a20 20 0 0140 0z" fill="#d9f0e6" /><path d="M0-43a20 20 0 0120 20H8a16 22 0 00-8-20z" fill="#9fcfc0" /><path d="M-3-42l10-3 2 22H-1z" fill="#123a33" />
    <path d="M2-34l16-15" stroke="#f3c969" strokeWidth="4" strokeLinecap="round" /><circle cx="19" cy="-50" r="3" fill="#ffe7a0" />
    <path d="M-5 0v-10a5 5 0 0110 0v10z" fill="#123a33" /><rect x="-13" y="-17" width="6" height="6" rx="1" fill="#ffd77a" />
  </At>
)
export const NightLamp = ({ ...p }: P) => (
  <At {...p}>
    <circle cx="0" cy="-20" r="15" fill="#ffd77a" opacity=".2" /><path d="M0 0v-14" stroke="#d9f0e6" strokeWidth="2" strokeLinecap="round" />
    <path d="M-4-14l1-9h6l1 9z" fill="#ffe7a0" stroke="#d9a63a" strokeWidth="1.2" strokeLinejoin="round" /><path d="M-4-23l4-4 4 4z" fill="#d9a63a" />
  </At>
)
