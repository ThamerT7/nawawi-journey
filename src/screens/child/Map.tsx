import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, Clock3, Lock, Navigation, PenLine, Play, Star } from 'lucide-react'
import { HADITHS, WORLDS, hadith, type Hadith } from '@/content'
import type { HadithStatus, RewardMilestone } from '@/domain/types'
import { useActiveChild, useAgreement, useMilestones, useNow, useProgressMap } from '@/store'
import { STATUS_META, counts, get, nextHadith, statusOf, stepsDone, STEPS } from '@/engines/progress'
import { grandPrize, milestoneProgress, nextMilestone, sortMilestones, REWARD_STATE_LABEL } from '@/engines/rewards'
import { dueHadiths } from '@/engines/srs'
import { buildDailySession } from '@/engines/daily'
import { R } from '@/routes'
import { ar, cn, hadithCount } from '@/lib/util'
import { useStill } from '@/lib/motion'
import { Avatar } from '@/art/Avatar'
import { Chest } from '@/art/Chest'
import { Guide } from '@/art/Guide'
import { WorldEmblem } from '@/art/map/emblems'
import { MAP_H, MAP_W, PATH_POINTS, SUMMIT, chestPos, roadPath, roadPoint, segmentPath, stationPos, worldAtY, worldBottom, worldTop } from '@/art/map/geo'
import { MapSprites } from '@/art/map/sprites'
import { SUMMIT_H, SummitArt, WorldArt, artFrame } from '@/art/map/worlds'
import { StatusIcon } from '@/ui/hadith'
import { HadithIcon } from '@/ui/HadithIcon'
import { Button, Sheet } from '@/ui/kit'
import { RewardImage } from '@/ui/MilestoneForm'
import { ChildSwitcher } from './Layout'

const pos = (x: number, y: number) => ({ left: `${(x / MAP_W) * 100}%`, top: `${(y / MAP_H) * 100}%` })
const pct = (v: number, of: number) => `${(v / of) * 100}%`

/** How a station's medallion is painted in each state: [light, face, low, wall, ink]. */
const SKIN: Record<HadithStatus, [string, string, string, string, string]> = {
  'not-started': ['#ffffff', '#fbf3df', '#eadfc2', '#c2b28c', '#5d736d'],
  learning: ['#f4fbff', '#cfeafa', '#a9d6f0', '#5a9fc8', '#174c40'],
  memorizing: ['#fffbe8', '#fde9a6', '#f6d470', '#cf9a2c', '#174c40'],
  memorized: ['#f3fcf7', '#c8ecdc', '#a2dcc6', '#2f8a72', '#174c40'],
  understood: ['#eafaf2', '#b5e5d2', '#8fd3bb', '#2f8a72', '#174c40'],
  'needs-review': ['#fff5f1', '#fdd3c8', '#f7b3a3', '#d9705b', '#174c40'],
  complete: ['#7fd4b8', '#3fa385', '#2b8068', '#16493d', '#ffffff'],
  'parent-verified': ['#fff6cf', '#f9d870', '#eebd3e', '#b17f1f', '#174c40'],
}

function Station({ h, status, isNext, steps, delay, avatar, onOpen }: { h: Hadith; status: HadithStatus; isNext: boolean; steps: number; delay: number; avatar: React.ReactNode; onOpen: () => void }) {
  const p = stationPos(h.number)
  const m = STATUS_META[status]
  const [hi, face, lo, wall, ink] = SKIN[status]
  const labelLeft = p.x > MAP_W / 2
  const dark = h.number > 36
  const done = status === 'complete' || status === 'parent-verified'
  return (
    <div className="absolute z-10" style={pos(p.x, p.y)}>
      <button
        onClick={onOpen}
        aria-label={`الحديث ${ar(h.number)}: ${h.title}. ${m.label}${isNext ? '. المحطة التالية' : ''}`}
        className={cn('st', isNext && 'st-next')}
        style={{ '--hi': hi, '--face': face, '--lo': lo, '--wall': wall, '--ink': ink, '--d': `${delay}ms` } as CSSProperties}
      >
        {isNext && (<><span className="st-rays" /><span className="st-halo" /><span className="st-ring" /></>)}
        <span className="st-shadow" />
        <span className="st-wall" />
        <span className="st-face">
          {status === 'not-started' ? (
            <span className="font-display text-[1.55rem] font-extrabold leading-none">{ar(h.number)}</span>
          ) : (
            <span className="grid place-items-center">
              <HadithIcon name={h.icon} size={isNext ? 30 : 24} />
              <span className="font-display text-[0.7rem] font-extrabold leading-none">{ar(h.number)}</span>
            </span>
          )}
          <span className="st-gloss" />
        </span>
        {done && <span className="st-star"><Star size={15} fill="currentColor" strokeWidth={1.5} /></span>}
        {status !== 'not-started' && !done && (
          <span className={cn('absolute -bottom-1.5 -left-1.5 grid size-6 place-items-center rounded-full border-2 border-paper shadow-sm', status === 'needs-review' ? 'bg-coral text-white' : 'bg-paper text-forest')}>
            <StatusIcon status={status} size={12} />
          </span>
        )}
        {steps > 0 && steps < STEPS.length && (
          <svg className="pointer-events-none absolute -inset-2 -rotate-90" viewBox="0 0 40 40" aria-hidden>
            <circle cx="20" cy="20" r="18.6" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.6" />
            <circle cx="20" cy="20" r="18.6" fill="none" stroke="#38947c" strokeWidth="2.6" strokeLinecap="round" strokeDasharray={`${(steps / STEPS.length) * 116.9} 116.9`} />
          </svg>
        )}
        {isNext && <span className="st-pin">{avatar}</span>}
      </button>
      <span className={cn('st-label', labelLeft ? 'right-11' : 'left-11', isNext && (labelLeft ? 'right-[3.4rem]' : 'left-[3.4rem]'), dark && 'st-label-dark')}>{h.title}</span>
    </div>
  )
}

function ChestMarker({ m, state, remaining, onOpen }: { m: RewardMilestone; state: ReturnType<typeof milestoneProgress>['state']; remaining: number; onOpen: () => void }) {
  const p = chestPos(m.requiredCount)
  const lively = state === 'ready' || state === 'near'
  return (
    <button onClick={onOpen} className="absolute z-10 grid -translate-x-1/2 -translate-y-1/2 place-items-center transition active:scale-95" style={pos(p.x, p.y)} aria-label={`مكافأة: ${m.rewardName || m.title}. ${REWARD_STATE_LABEL[state]}`}>
      {lively && <span className="absolute left-1/2 top-[38%] size-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_231_160/.75),transparent)] animate-twinkle" />}
      <Chest state={state} size={66} className={cn('relative drop-shadow-[0_6px_6px_rgb(12_47_40/.28)]', lively && 'animate-float')} />
      <span className="relative -mt-1 max-w-[7.5rem] rounded-2xl border border-white/15 bg-forest/95 px-2.5 py-1 text-center text-[0.68rem] font-semibold leading-tight text-cream shadow-soft">
        <span className="block truncate text-sun">{m.rewardName || m.title}</span>
        {state === 'locked' || state === 'near' ? `بقي ${hadithCount(remaining)}` : REWARD_STATE_LABEL[state]}
      </span>
    </button>
  )
}

export function MapScreen() {
  const child = useActiveChild()!
  return <MapView key={child.id} />
}

function MapView() {
  const nav = useNavigate()
  const child = useActiveChild()!
  const map = useProgressMap()
  const milestones = useMilestones()
  const agreement = useAgreement()
  const now = useNow()
  const still = useStill()
  const scroller = useRef<HTMLDivElement>(null)
  const sky = useRef<HTMLDivElement>(null)
  const [switcher, setSwitcher] = useState(false)
  const [peek, setPeek] = useState<number | null>(null)

  const next = nextHadith(map, child.plan)
  const k = counts(map, child.plan, now)
  const statuses = useMemo(() => HADITHS.map((h) => statusOf(get(map, h.number), child.plan, h, now)), [map, child.plan, now])
  /** how far the golden road reaches: the furthest station the child has started, or the next one */
  const reach = Math.max(next, ...HADITHS.filter((h) => get(map, h.number).startedAt).map((h) => h.number))
  const sorted = sortMilestones(milestones)
  const upcoming = nextMilestone(milestones)
  const grand = grandPrize(milestones)
  const due = dueHadiths(map, now)
  const daily = buildDailySession(child, map, now)
  const celebrate = sorted.find((m) => m.earnedAt && !m.celebratedAt)
  const unsigned = agreement && (!agreement.childSignedAt || !agreement.parentSignedAt)

  // If the child has moved on since the map was last open, the guide walks there and the road lights up behind him.
  const seenKey = `nj:at:${child.id}`
  const [walk, setWalk] = useState<{ from: number; to: number } | null>(() => {
    const prev = Number(sessionStorage.getItem(seenKey) || 0)
    return !still && prev >= 1 && prev < next && next - prev <= 3 ? { from: prev, to: next } : null
  })
  useEffect(() => { sessionStorage.setItem(seenKey, String(next)) }, [seenKey, next])
  const walkMs = walk ? Math.min(3600, 1300 * (walk.to - walk.from)) : 0
  useEffect(() => { if (!walk) return; const t = window.setTimeout(() => setWalk(null), walkMs + 250); return () => window.clearTimeout(t) }, [walk, walkMs])

  // The camera: opens where the child stands, glides in, follows the walk, and keeps its place if the width changes.
  const [world, setWorld] = useState(() => worldAtY(stationPos(next).y))
  const [live, setLive] = useState<number[]>(() => [worldAtY(stationPos(next).y)])
  const [away, setAway] = useState<'up' | 'down' | null>(null)
  const anchor = useRef(0)
  const gliding = useRef(0)
  const topFor = useCallback((n: number) => { const el = scroller.current!; return (stationPos(n).y / MAP_H) * el.scrollHeight - el.clientHeight * 0.56 }, [])
  const glide = useCallback((to: number, ms: number) => {
    const el = scroller.current
    if (!el) return
    cancelAnimationFrame(gliding.current)
    const from = el.scrollTop, t0 = performance.now()
    if (still || ms <= 0) { el.scrollTop = to; return }
    const tick = (t: number) => {
      const q = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - q, 3)
      el.scrollTop = from + (to - from) * e
      if (q < 1) gliding.current = requestAnimationFrame(tick)
    }
    gliding.current = requestAnimationFrame(tick)
  }, [still])
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    let frame = 0
    const read = () => {
      frame = 0
      const u = MAP_H / el.scrollHeight, top = el.scrollTop * u, mid = top + (el.clientHeight * u) / 2, bottom = top + el.clientHeight * u
      anchor.current = (el.scrollTop + el.clientHeight * 0.56) / el.scrollHeight
      setWorld(worldAtY(mid))
      const vis = WORLDS.map((w) => w.id).filter((id) => worldTop(id) - (id === 7 ? 420 : 60) < bottom + 240 && worldBottom(id) + 60 > top - 240)
      setLive((old) => (old.join() === vis.join() ? old : vis))
      const y = stationPos(next).y
      setAway(y < top + 40 ? 'up' : y > bottom - 120 ? 'down' : null)
      sky.current?.style.setProperty('--sy', mid.toFixed(0))
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(read) }
    const stop = () => cancelAnimationFrame(gliding.current)
    // start a little short of the target and settle, or start at the last station and follow the guide
    el.scrollTop = walk ? topFor(walk.from) : topFor(next) + (still ? 0 : 150)
    read()
    glide(topFor(next), walk ? walkMs : 900)
    let width = el.clientWidth
    const ro = new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; el.scrollTop = anchor.current * el.scrollHeight - el.clientHeight * 0.56 } })
    el.addEventListener('scroll', onScroll, { passive: true })
    el.addEventListener('pointerdown', stop, { passive: true })
    el.addEventListener('wheel', stop, { passive: true })
    ro.observe(el)
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(gliding.current); el.removeEventListener('scroll', onScroll); el.removeEventListener('pointerdown', stop); el.removeEventListener('wheel', stop); ro.disconnect() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next])

  // where the guide perches, and the way he flies to get there
  const beside = (n: number) => { const p = stationPos(n); return { x: Math.min(MAP_W - 30, Math.max(30, p.x + (p.x > MAP_W / 2 ? 56 : -56))), y: p.y - 26 } }
  const here = beside(next)
  const steps = useMemo(() => {
    if (!walk) return null
    const pts = [beside(walk.from)]
    for (let i = walk.from; i < walk.to; i++) for (let t = 0.15; t < 0.9; t += 0.14) { const q = roadPoint(i, t); pts.push({ x: q.x, y: q.y - 26 }) }
    pts.push(beside(walk.to))
    return { left: pts.map((q) => pct(q.x, MAP_W)), top: pts.map((q) => pct(q.y, MAP_H)) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walk])
  // he looks at the station he waits beside, and ahead when he flies
  const faceRight = walk ? beside(walk.to).x > beside(walk.from).x : here.x < stationPos(next).x
  // a tap on him: he cheers for a moment
  const [hello, setHello] = useState(0)
  const [greeting, setGreeting] = useState(false)
  useEffect(() => { if (!hello) return; setGreeting(true); const t = window.setTimeout(() => setGreeting(false), 1600); return () => window.clearTimeout(t) }, [hello])
  const litTo = walk && reach === walk.to ? walk.from : reach
  const whole = useMemo(() => roadPath(0, PATH_POINTS.length - 1), [])
  const lit = useMemo(() => roadPath(0, litTo), [litTo])
  const fresh = walk && reach === walk.to ? roadPath(walk.from, walk.to) : ''

  const peekH = peek ? hadith(peek) : null
  const peekP = peek ? get(map, peek) : null
  const wNow = WORLDS[world - 1]

  return (
    <div className="relative h-full overflow-hidden bg-[#061a1c]">
      <div ref={scroller} className="scroll-y no-scrollbar h-full">
        <div className="map-canvas relative w-full overflow-hidden" style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }}>
          {/* the painted worlds */}
          {WORLDS.map((w) => <div key={w.id} className="map-art" style={artFrame(w.id)}><WorldArt id={w.id} /></div>)}
          <div className="map-art" style={{ top: 0, height: pct(SUMMIT_H, MAP_H) }}><SummitArt /></div>

          {/* the road: pale stone ahead, gold behind */}
          <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden>
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={whole} stroke="#0c2f28" strokeOpacity=".2" strokeWidth="38" transform="translate(2.5 6)" />
              <path d={whole} stroke="#c9b283" strokeWidth="37" />
              <path d={whole} stroke="#f9efd6" strokeWidth="30.5" />
              <path d={whole} stroke="#fffaf0" strokeWidth="13" strokeOpacity=".7" transform="translate(-3 -1)" />
              <path d={whole} stroke="#d9c595" strokeWidth="4.2" strokeDasharray="0.1 13" />
              {lit && (<>
                <path d={lit} stroke="#ffe08a" strokeOpacity=".4" strokeWidth="50" />
                <path d={lit} stroke="#d1922a" strokeWidth="37" />
                <path d={lit} stroke="#ffd466" strokeWidth="30.5" />
                <path d={lit} stroke="#fff2c2" strokeWidth="13" strokeOpacity=".85" transform="translate(-3 -1)" />
                <path d={lit} stroke="#fffbe6" strokeWidth="4.6" strokeDasharray="0.1 13" />
              </>)}
              {fresh && (<>
                <motion.path d={fresh} stroke="#d1922a" strokeWidth="37" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: walkMs / 1000, ease: 'linear' }} />
                <motion.path d={fresh} stroke="#ffd466" strokeWidth="30.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: walkMs / 1000, ease: 'linear' }} />
              </>)}
              {next > 1 && !walk && <path d={segmentPath(next - 1)} stroke="#fff" strokeWidth="5" strokeDasharray="1 21" className="road-flow" />}
            </g>
            <g transform={`translate(${PATH_POINTS[0].x} ${PATH_POINTS[0].y})`}><circle r="17" cy="3" fill="#0c2f28" opacity=".2" /><circle r="17" fill="#fffaf0" /><circle r="11" fill="#ef7e6b" /><circle r="4.5" cx="-3" cy="-3" fill="#fff" opacity=".5" /></g>
          </svg>

          <MapSprites layer="ground" live={live} />

          {/* world signposts */}
          {WORLDS.map((w) => {
            const doneInWorld = HADITHS.filter((h) => h.number >= w.from && h.number <= w.to && ['complete', 'parent-verified', 'needs-review'].includes(statuses[h.number - 1])).length
            return (
              <button key={w.id} onClick={() => nav(R.world(w.id))} className="sign absolute left-2.5 z-10 -translate-y-1/2" style={{ top: pct(worldBottom(w.id) - 98, MAP_H) }} aria-label={`العالم ${ar(w.id)}: ${w.name}. أتممت ${ar(doneInWorld)} من ٦`}>
                <WorldEmblem id={w.id} size={46} className="-ms-1" />
                <span className="min-w-0">
                  <span className="flex items-center gap-0.5 text-[0.6rem] font-bold text-[#8a6410]">العالم {ar(w.id)}<ChevronLeft size={11} /></span>
                  <span className="block font-display text-[1rem] font-extrabold leading-tight text-forest">{w.name}</span>
                  <span className="mt-1 flex gap-[3px]" aria-hidden>{Array.from({ length: 6 }, (_, i) => <span key={i} className={cn('size-[7px] rotate-45 rounded-[2px]', i < doneInWorld ? 'bg-sun-deep shadow-[0_0_0_1.5px_#fff3c4]' : 'bg-forest/15')} />)}</span>
                </span>
              </button>
            )
          })}

          {/* stations */}
          {HADITHS.map((h) => (
            <Station key={h.number} h={h} status={statuses[h.number - 1]} isNext={h.number === next} steps={stepsDone(get(map, h.number))} delay={Math.min(6, Math.abs(h.number - next)) * 70 + 150} avatar={<Avatar id={child.avatar} size={30} />} onOpen={() => setPeek(h.number)} />
          ))}

          {/* reward chests at the family's own milestones */}
          {sorted.filter((m) => !m.isGrand).map((m) => {
            const mp = milestoneProgress(m, map)
            return <ChestMarker key={m.id} m={m} state={mp.state} remaining={mp.remaining} onOpen={() => nav(R.reward(m.id))} />
          })}

          {/* the grand prize waits at the summit */}
          {grand && (
            <button onClick={() => nav(R.grand)} className="absolute z-10 w-[56%] -translate-x-1/2 -translate-y-full transition active:scale-[0.98]" style={pos(SUMMIT.x, SUMMIT.y - 30)} aria-label={`الجائزة الكبرى: ${grand.rewardName}`}>
              <span className="relative mx-auto mb-1.5 flex w-max items-center gap-1 rounded-full bg-gradient-to-b from-[#ffe08a] to-sun-deep px-3.5 py-1 text-xs font-extrabold text-forest shadow-[0_3px_0_#b17f1f,0_10px_20px_rgb(243_201_105/.45)]"><Star size={13} fill="currentColor" />الجائزة الكبرى</span>
              <span className="relative block rounded-[1.6rem] bg-gradient-to-b from-[#ffe9a8] via-sun to-sun-deep p-1 shadow-[0_0_50px_rgb(243_201_105/.6),0_14px_30px_rgb(0_0_0/.35)]">
                <span className="block rounded-[1.35rem] bg-paper p-1.5">
                  <RewardImage m={grand} rounded="rounded-[1rem]" />
                  <span className="block truncate px-1 pb-0.5 pt-1.5 text-center font-display text-base font-extrabold text-forest">{grand.rewardName || 'اختر الجائزة مع والديك'}</span>
                </span>
              </span>
            </button>
          )}

          {/* نبيه the hoopoe perches by the next station facing it, or flies there along the road */}
          <motion.div
            className="absolute z-20"
            initial={steps ? { left: steps.left[0], top: steps.top[0] } : false}
            animate={steps ? { left: steps.left, top: steps.top } : { left: pct(here.x, MAP_W), top: pct(here.y, MAP_H) }}
            transition={steps ? { duration: walkMs / 1000, ease: 'easeInOut' } : { duration: 0 }}
          >
            <button type="button" onClick={() => setHello((n) => n + 1)} className="relative block -translate-x-1/2 -translate-y-1/2 [-webkit-tap-highlight-color:transparent]" aria-label="نبيه الهدهد، رفيقك في الطريق">
              <span className={cn('absolute inset-x-3 -bottom-0.5 h-2.5 rounded-[50%] bg-[#0c2f28]/25 blur-[2px] transition duration-500', walk && 'scale-[.7] opacity-60')} />
              <span key={hello} className={cn('relative block', walk ? (still ? '-translate-y-3' : 'nb-hover') : !still && 'animate-pop')}>
                <span className={cn('block', faceRight && '-scale-x-100', walk && (faceRight ? 'rotate-6' : '-rotate-6'))}>
                  <Guide mood={walk ? 'happy' : greeting ? 'cheer' : 'wave'} fly={!!walk} size={62} alive />
                </span>
              </span>
            </button>
          </motion.div>

          <div ref={sky} className="pointer-events-none absolute inset-0 z-[25]"><MapSprites layer="sky" live={live} /></div>
        </div>
      </div>

      {/* heads-up display */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-[#06211d]/80 via-[#06211d]/35 to-transparent px-3 pb-10 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="pointer-events-auto flex items-center gap-2">
          <button onClick={() => setSwitcher(true)} className="hud-chip py-1 pl-3.5 pr-1" aria-label={`الملف الحالي: ${child.name}. تبديل الطفل`}>
            <Avatar id={child.avatar} size={38} className="ring-2 ring-sun" />
            <span className="font-display text-base font-extrabold text-forest">{child.name}</span>
          </button>
          <span className="flex-1" />
          <button onClick={() => nav(R.treasures)} className="hud-chip min-h-11 gap-1 px-3" aria-label={`أتممت ${k.complete} من ٤٢ حديثًا`}>
            <Star size={15} className="text-sun-deep" fill="currentColor" />
            <span className="font-display text-base font-extrabold text-forest">{ar(k.complete)}<span className="text-xs font-semibold text-ink-soft">/٤٢</span></span>
          </button>
          <button onClick={() => nav(R.parentGate)} className="grid size-11 shrink-0 place-items-center rounded-full bg-forest text-sun shadow-[0_3px_0_#06211d,0_8px_16px_-6px_rgb(0_0_0/.5)] active:translate-y-0.5" aria-label="رفيق الطريق: منطقة الوالدين"><Lock size={18} /></button>
        </div>
        <div className="pointer-events-auto mt-2 flex gap-2 overflow-x-auto no-scrollbar">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.button key={wNow.id} onClick={() => nav(R.world(wNow.id))} initial={{ y: -16, opacity: 0, scale: 0.85 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 12, opacity: 0, scale: 0.85 }} transition={{ type: 'spring', stiffness: 420, damping: 28 }} className="hud-pill py-0.5 pl-3 pr-1 font-display text-[0.85rem] font-bold" aria-label={`أنت الآن في ${wNow.name}`}>
              <WorldEmblem id={wNow.id} size={30} />{wNow.name}
            </motion.button>
          </AnimatePresence>
          {upcoming && (
            <button onClick={() => nav(R.reward(upcoming.id))} className="hud-pill pl-3 pr-1.5">
              <Chest state={milestoneProgress(upcoming, map).state} size={26} />
              {milestoneProgress(upcoming, map).remaining > 0 ? `بقي ${hadithCount(milestoneProgress(upcoming, map).remaining)} للمكافأة` : REWARD_STATE_LABEL[milestoneProgress(upcoming, map).state]}
            </button>
          )}
          {grand && (
            <button onClick={() => nav(R.grand)} className="hud-pill px-3">
              <Star size={14} className="text-sun" fill="currentColor" />الجائزة الكبرى: {milestoneProgress(grand, map).remaining > 0 ? `بقي ${hadithCount(milestoneProgress(grand, map).remaining)}` : REWARD_STATE_LABEL[milestoneProgress(grand, map).state]}
            </button>
          )}
          {due.length > 0 && (
            <button onClick={() => nav(R.review)} className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-coral px-3 text-xs font-bold text-white shadow-[0_3px_0_#c7614d] active:translate-y-0.5"><Clock3 size={14} />{hadithCount(due.length)} للمراجعة</button>
          )}
        </div>
      </div>

      {/* what to do now */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 space-y-2 bg-gradient-to-t from-[#06211d]/70 to-transparent px-3 pb-3 pt-12">
        <AnimatePresence>
          {away && (
            <motion.button initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }} onClick={() => glide(topFor(next), 900)} className="pointer-events-auto ms-auto flex min-h-11 items-center gap-1.5 rounded-full bg-paper py-1 pl-1 pr-3 text-xs font-bold text-forest shadow-[0_3px_0_#d9d3c0,0_10px_20px_-8px_rgb(0_0_0/.5)]" aria-label="عُد إلى محطتي">
              <Navigation size={15} className={cn('text-emerald', away === 'down' && 'rotate-180')} fill="currentColor" />محطتي
              <Avatar id={child.avatar} size={34} />
            </motion.button>
          )}
        </AnimatePresence>
        {celebrate && (
          <motion.button initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={() => nav(R.reward(celebrate.id))} className="sheen pointer-events-auto flex w-full items-center gap-3 rounded-3xl bg-gradient-to-b from-[#ffe08a] to-sun p-2.5 pl-4 text-start shadow-[0_4px_0_#c9962d] active:translate-y-0.5">
            <Chest state="ready" size={48} />
            <span className="flex-1"><span className="block font-display text-base font-extrabold text-forest">وصلت إلى كنز جديد!</span><span className="block text-xs font-medium text-forest/80">{celebrate.rewardName || celebrate.title}</span></span>
            <ChevronLeft className="text-forest" />
          </motion.button>
        )}
        {unsigned && !celebrate && (
          <button onClick={() => nav(R.agreement)} className="pointer-events-auto flex w-full items-center gap-3 rounded-3xl bg-lavender p-3 text-start shadow-[0_4px_0_#8f7fd0] active:translate-y-0.5">
            <span className="grid size-10 place-items-center rounded-full bg-paper text-forest"><PenLine size={18} /></span>
            <span className="flex-1"><span className="block font-display font-extrabold text-forest">عهد الطريق ينتظر التوقيع</span><span className="block text-xs text-forest/80">اجلس مع والديك ووقّعا معًا</span></span>
            <ChevronLeft className="text-forest" />
          </button>
        )}
        <motion.div initial={still ? false : { y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.25 }} className="pointer-events-auto flex items-center gap-2 rounded-[1.7rem] border border-white/60 bg-paper/95 p-2 shadow-[0_18px_40px_-14px_rgb(0_0_0/.55)] backdrop-blur">
          <button onClick={() => nav(R.today)} className="min-w-0 flex-1 rounded-2xl px-2 py-1 text-start">
            <span className="block text-[0.68rem] font-semibold text-ink-soft">رحلتي اليوم · {ar(daily.minutes || daily.budget)} دقائق</span>
            <span className="block truncate font-display text-base font-extrabold text-forest">{daily.tasks[0]?.title ?? `محطة «${hadith(next).title}»`}</span>
          </button>
          <Button className="sheen" onClick={() => nav(daily.tasks[0]?.to ?? R.hadith(next))} icon={<Play size={18} fill="currentColor" className="-scale-x-100" />}>هيا</Button>
        </motion.div>
      </div>

      {/* station preview */}
      <Sheet open={!!peekH} onClose={() => setPeek(null)} title={peekH ? `الحديث ${ar(peekH.number)}` : ''}>
        {peekH && peekP && (
          <div className="pb-2">
            <div className="flex items-center gap-3">
              <span className="grid size-16 shrink-0 place-items-center rounded-3xl text-forest" style={{ background: STATUS_META[statuses[peekH.number - 1]].fill, boxShadow: `inset 0 0 0 3px ${STATUS_META[statuses[peekH.number - 1]].ring}` }}><HadithIcon name={peekH.icon} size={30} /></span>
              <div className="min-w-0">
                <h3 className="font-display text-2xl font-extrabold leading-tight text-forest">{peekH.title}</h3>
                <p className="text-sm text-ink-soft">{STATUS_META[statuses[peekH.number - 1]].label} · نحو {ar(peekH.minutes)} دقيقة</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-1.5" aria-label={`أُنجزت ${stepsDone(peekP)} من ٨ خطوات`}>
              {STEPS.map((s) => <span key={s.id} className={cn('h-2.5 flex-1 rounded-full', peekP.steps[s.id] ? 'bg-emerald' : 'bg-forest/12')} title={s.label} />)}
            </div>
            <p className="mt-1.5 text-xs text-ink-soft">{stepsDone(peekP) === 0 ? 'ثماني خطوات صغيرة: أكتشف، أستمع، أحفظ، أفهم، أعيش القصة، ألعب، أعمل، أُسمّع.' : `أنجزت ${ar(stepsDone(peekP))} من ٨ خطوات.`}</p>
            <Button block size="lg" className="mt-4" onClick={() => nav(R.hadith(peekH.number))}>{stepsDone(peekP) === 0 ? 'ابدأ المحطة' : stepsDone(peekP) === 8 ? 'زُر المحطة من جديد' : 'أكمل المحطة'}</Button>
          </div>
        )}
      </Sheet>
      <ChildSwitcher open={switcher} onClose={() => setSwitcher(false)} />
    </div>
  )
}
