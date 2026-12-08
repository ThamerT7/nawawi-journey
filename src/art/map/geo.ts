/**
 * Geometry of the adventure map.
 * The map is one tall illustrated scroll: seven worlds stacked from the valley (bottom) to the summit (top).
 */
export const MAP_W = 390
export const STEP = 112
export const BLOCK = 800
/** Open sky above the summit, so the grand prize card can sit clear of the buttons at the top of the screen. */
export const HEAD = 180
export const TOP = 360 + HEAD
export const BOTTOM = 60
export const MAP_H = TOP + BLOCK * 7 + BOTTOM

export interface Pt { x: number; y: number }
/** Centre of station n (1…42). */
export function stationPos(n: number): Pt {
  const i = n - 1
  const w = Math.floor(i / 6)
  const j = i % 6
  return { x: MAP_W / 2 + 104 * Math.sin(i * 1.04 + 0.5), y: MAP_H - BOTTOM - w * BLOCK - 170 - j * STEP }
}
export const worldBottom = (w: number) => MAP_H - BOTTOM - (w - 1) * BLOCK
export const worldTop = (w: number) => worldBottom(w) - BLOCK
export const START: Pt = { x: MAP_W / 2, y: MAP_H - BOTTOM - 40 }
export const SUMMIT: Pt = { x: MAP_W / 2, y: 250 + HEAD }
export const PATH_POINTS: Pt[] = [START, ...Array.from({ length: 42 }, (_, i) => stationPos(i + 1)), SUMMIT]

/** Control points of the smooth curve between path points i and i+1 (Catmull-Rom as a cubic Bézier). */
function controls(i: number) {
  const p = PATH_POINTS
  const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)]
  return { p1, c1: { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }, c2: { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }, p2 }
}
const f1 = (n: number) => n.toFixed(1)
export function segmentPath(i: number): string {
  const { p1, c1, c2, p2 } = controls(i)
  return `M${f1(p1.x)} ${f1(p1.y)}C${f1(c1.x)} ${f1(c1.y)} ${f1(c2.x)} ${f1(c2.y)} ${f1(p2.x)} ${f1(p2.y)}`
}
/** One continuous road from path point `from` to path point `to`. */
export function roadPath(from: number, to: number): string {
  if (to <= from) return ''
  let d = `M${f1(PATH_POINTS[from].x)} ${f1(PATH_POINTS[from].y)}`
  for (let i = from; i < to; i++) { const { c1, c2, p2 } = controls(i); d += `C${f1(c1.x)} ${f1(c1.y)} ${f1(c2.x)} ${f1(c2.y)} ${f1(p2.x)} ${f1(p2.y)}` }
  return d
}
/** A point on the road, t in 0…1 along the segment that starts at path point i. */
export function roadPoint(i: number, t: number): Pt {
  const { p1, c1, c2, p2 } = controls(Math.min(PATH_POINTS.length - 2, Math.max(0, i)))
  const u = 1 - t
  return { x: u * u * u * p1.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p2.x, y: u * u * u * p1.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p2.y }
}
/** x of the road at a given y, for keeping scenery off it. */
export function pathXAt(y: number): number {
  for (let i = 0; i < PATH_POINTS.length - 1; i++) {
    const a = PATH_POINTS[i], b = PATH_POINTS[i + 1]
    if (y <= a.y && y >= b.y) {
      // a few bisection steps on the curve keep scenery clear of the real road, not of its chord
      let lo = 0, hi = 1
      for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (roadPoint(i, m).y > y) lo = m; else hi = m }
      return roadPoint(i, (lo + hi) / 2).x
    }
  }
  return MAP_W / 2
}
/** Direction of the road at a given y, in degrees from the x axis. */
export function pathAngleAt(y: number): number {
  const a = { x: pathXAt(y + 6), y: y + 6 }, b = { x: pathXAt(y - 6), y: y - 6 }
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
}
/** Point between two stations, pushed to the roomier side of the road: where a reward chest sits. */
export function chestPos(afterCount: number): Pt {
  const a = stationPos(Math.min(42, Math.max(1, afterCount)))
  const b = afterCount >= 42 ? SUMMIT : stationPos(afterCount + 1)
  // at a world boundary the chest stays close to the last station, leaving room for the next world's signpost
  const t = afterCount % 6 === 0 ? 0.26 : 0.5
  const mid = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
  const side = mid.x > MAP_W / 2 ? -1 : 1
  return { x: Math.min(MAP_W - 52, Math.max(52, mid.x + side * 112)), y: mid.y }
}
/** The world (1…7) a map y belongs to. */
export const worldAtY = (y: number) => Math.min(7, Math.max(1, Math.floor((MAP_H - BOTTOM - y) / BLOCK) + 1))

/** Small deterministic random source, so the scenery is the same on every visit. */
export function rng(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 } }
