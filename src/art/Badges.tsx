import { BookMarked, Brain, Compass, Ear, Leaf, Lightbulb, Lock, Mountain, RefreshCw, Users, type LucideIcon } from 'lucide-react'
import type { ActivityEvent, ProgressMap } from '@/domain/types'
import { HADITHS } from '@/content'
import { get, isMemorized, isStarted, isUnderstood } from '@/engines/progress'
import { INTERVALS } from '@/engines/srs'
import { ar, cn, startOfDay } from '@/lib/util'

/**
 * Collectible badges. Each one celebrates a learning behaviour that the app has actually observed
 * (progress map + activity log). None of them measures faith, sincerity, or spiritual standing.
 */
export type BadgeId = 'listener' | 'memorizer' | 'meaning' | 'reviewer' | 'diligent' | 'reflective' | 'family' | 'explorer' | 'memory'
type Frame = 'scallop' | 'shield' | 'hex'
interface BadgeDef { id: BadgeId; name: string; earns: string; unit: string; need: number; icon: LucideIcon; frame: Frame; color: string; deep: string }

export const BADGES: BadgeDef[] = [
  { id: 'listener', name: 'المستمع الجيد', earns: 'أكمل خطوة «أستمع» في ثلاثة أحاديث', unit: 'أحاديث استمعت إليها', need: 3, icon: Ear, frame: 'scallop', color: '#83c5e8', deep: '#3f8fbd' },
  { id: 'memorizer', name: 'الحافظ المثابر', earns: 'أثبت حفظ خمسة أحاديث', unit: 'أحاديث محفوظة', need: 5, icon: BookMarked, frame: 'shield', color: '#38947c', deep: '#174c40' },
  { id: 'meaning', name: 'مستكشف المعاني', earns: 'أظهر فهم معاني ثلاثة أحاديث', unit: 'أحاديث مفهومة', need: 3, icon: Lightbulb, frame: 'hex', color: '#f3c969', deep: '#b17f1f' },
  { id: 'reviewer', name: 'بطل المراجعة', earns: 'أتمّ خمس مراجعات في زاد الطريق', unit: 'مراجعات', need: 5, icon: RefreshCw, frame: 'scallop', color: '#ef927e', deep: '#c7614d' },
  { id: 'diligent', name: 'المجتهد', earns: 'تعلّم في خمسة أيام مختلفة', unit: 'أيام تعلّم', need: 5, icon: Mountain, frame: 'shield', color: '#b7a9e6', deep: '#6f5fc0' },
  { id: 'reflective', name: 'المتعلم المتأمل', earns: 'أتمّ نشاط «سُنّتي اليوم» في حديثين', unit: 'أنشطة تطبيق', need: 2, icon: Leaf, frame: 'hex', color: '#8fcfa9', deep: '#2b7a65' },
  { id: 'family', name: 'رفيق الأسرة', earns: 'شارك والديه ثلاث جلسات: تسميع أو اختبار أو تشجيع', unit: 'جلسات عائلية', need: 3, icon: Users, frame: 'scallop', color: '#f6b7a8', deep: '#d9705b' },
  { id: 'explorer', name: 'مستكشف الطريق', earns: 'بدأ ست محطات على الطريق', unit: 'محطات بدأتها', need: 6, icon: Compass, frame: 'shield', color: '#62b6dd', deep: '#2f7fa8' },
  { id: 'memory', name: 'صاحب الذاكرة القوية', earns: `أوصل حديثًا إلى درجة «كل ${ar(INTERVALS[3])} يومًا» في سلّم التثبيت`, unit: 'درجات في سلّم التثبيت', need: 4, icon: Brain, frame: 'hex', color: '#e9c46a', deep: '#a8771a' },
]

export interface BadgeState extends BadgeDef { earned: boolean; have: number; ratio: number }

/** Pure derivation from evidence. No badge is ever granted without the matching record. */
export function deriveBadges(map: ProgressMap | undefined, activity: ActivityEvent[], childId: string): BadgeState[] {
  const ps = HADITHS.map((h) => get(map, h.number))
  const mine = activity.filter((a) => a.childId === childId)
  const have: Record<BadgeId, number> = {
    listener: ps.filter((p) => p.steps.listen).length,
    memorizer: ps.filter(isMemorized).length,
    meaning: ps.filter(isUnderstood).length,
    reviewer: ps.reduce((a, p) => a + p.retention.reviews.length, 0),
    diligent: new Set(mine.map((a) => startOfDay(a.at))).size,
    reflective: ps.filter((p) => p.application.challengeDone).length,
    family: mine.filter((a) => a.type === 'verify' || a.type === 'test' || a.type === 'family').length,
    explorer: ps.filter(isStarted).length,
    memory: Math.max(0, ...ps.filter(isMemorized).map((p) => p.retention.intervalIndex + 1)),
  }
  return BADGES.map((b) => ({ ...b, have: Math.min(have[b.id], b.need), earned: have[b.id] >= b.need, ratio: Math.min(1, have[b.id] / b.need) }))
}

const SCALLOP = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [50 + Math.cos(a) * 34, 48 + Math.sin(a) * 34] as const })

function FrameShape({ frame, fill, stroke, dashed }: { frame: Frame; fill: string; stroke: string; dashed?: boolean }) {
  const s = { fill, stroke, strokeWidth: 3, strokeDasharray: dashed ? '5 5' : undefined, strokeLinejoin: 'round' as const }
  if (frame === 'shield') return <path d="M50 6l36 10v30c0 24-16 38-36 46C30 84 14 70 14 46V16z" {...s} />
  if (frame === 'hex') return <path d="M50 5l38 21v44L50 91 12 70V26z" {...s} />
  return (
    <g>
      {SCALLOP.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="11" fill={fill} stroke={stroke} strokeWidth={dashed ? 0 : 3} />)}
      <circle cx="50" cy="48" r="36" fill={fill} stroke={dashed ? stroke : 'none'} strokeWidth="3" strokeDasharray={dashed ? '5 5' : undefined} />
    </g>
  )
}

/** Badge artwork. Earned and locked differ by ribbon, outline style, and a lock mark — not colour alone. */
export function BadgeArt({ id, earned, size = 84, className }: { id: BadgeId; earned: boolean; size?: number; className?: string }) {
  const b = BADGES.find((x) => x.id === id) ?? BADGES[0]
  const Icon = b.icon
  return (
    <svg viewBox="0 0 100 114" width={size} height={size * 1.14} className={cn('shrink-0', className)} role="img" aria-label={`${b.name}: ${earned ? 'وسام مكتسب' : 'وسام لم يُكتسب بعد'}`}>
      {earned && (<><path d="M30 78l-8 32 16-8 6 10 6-30z" fill={b.deep} /><path d="M70 78l8 32-16-8-6 10-6-30z" fill={b.deep} opacity=".85" /></>)}
      <FrameShape frame={b.frame} fill={earned ? b.color : '#f6ead0'} stroke={earned ? b.deep : '#cbbf9f'} dashed={!earned} />
      {earned && <circle cx="50" cy="48" r="25" fill="#fffdf7" opacity=".92" />}
      <Icon x={32} y={30} size={36} color={earned ? b.deep : '#b9a88a'} strokeWidth={2.2} aria-hidden />
      {earned ? (
        <path d="M50 2l2.6 5.6 6.1.7-4.5 4.2 1.2 6L50 15.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7z" fill="#f3c969" stroke={b.deep} strokeWidth="1.4" strokeLinejoin="round" className="animate-twinkle" style={{ transformOrigin: '50px 10px' }} />
      ) : (
        <g><circle cx="50" cy="90" r="11" fill="#fffdf7" stroke="#cbbf9f" strokeWidth="2" /><Lock x={43} y={83} size={14} color="#8a7a5c" strokeWidth={2.4} aria-hidden /></g>
      )}
    </svg>
  )
}
