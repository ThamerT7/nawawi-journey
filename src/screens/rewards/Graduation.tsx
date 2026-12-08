import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Award, Check, Eye, EyeOff, HandHeart, Infinity as InfinityIcon, MapPin } from 'lucide-react'
import { HADITHS, TOTAL, WORLDS } from '@/content'
import { allComplete, counts, get, isApplied, isMemorized, isReviewed, nextHadith } from '@/engines/progress'
import { REWARD_STATE_LABEL, grandPrize, milestoneProgress } from '@/engines/rewards'
import { ar, cn, daysBetween, hadithCount, pct } from '@/lib/util'
import { R } from '@/routes'
import { useActiveChild, useAgreement, useMilestones, useNow, useProgressMap, useStore } from '@/store'
import { Guide } from '@/art/Guide'
import { Logo } from '@/art/Logo'
import { Avatar } from '@/art/Avatar'
import { Confetti } from '@/ui/Confetti'
import { Button, Card, ProgressBar, Ring, Screen, SectionTitle, Tag } from '@/ui/kit'
import { RewardImage } from '@/ui/MilestoneForm'
import { worldComplete } from './common'

/** The end of the 42-station path — and the start of the lifelong one. */
export function GraduationScreen() {
  const child = useActiveChild()
  const map = useProgressMap()
  const milestones = useMilestones()
  const agreement = useAgreement()
  const now = useNow()
  const nav = useNavigate()
  const activity = useStore((s) => s.activity)
  const [preview, setPreview] = useState(false)
  if (!child) return <Navigate to={R.map} replace />

  const complete = allComplete(map, child.plan)
  const c = counts(map, child.plan, now)
  const ps = HADITHS.map((h) => ({ h, p: get(map, h.number) }))
  const applied = ps.filter(({ h, p }) => isApplied(p, h) && p.startedAt).length
  const reviewedAll = ps.filter(({ p }) => isMemorized(p) && isReviewed(p)).length
  const family = activity.filter((a) => a.childId === child.id && (a.type === 'verify' || a.type === 'test' || a.type === 'family')).length
  const days = Math.max(1, daysBetween(child.createdAt, now))
  const earnedMilestones = milestones.filter((m) => m.earnedAt).length
  const worldsDone = WORLDS.filter((w) => worldComplete(w, map, child.plan)).length
  const grand = grandPrize(milestones)
  const gp = grand ? milestoneProgress(grand, map) : null
  const message = grand?.message || agreement?.parentMessage || ''

  const checklist: [string, number][] = [
    ['مراجعة المجموعة كاملة', reviewedAll],
    ['التقييم النهائي للحفظ', c.memorized],
    ['التقييم النهائي للفهم', c.understood],
    ['الفهم العملي والتطبيق', applied],
    ['اعتماد الوالدين أو المعلم', c.verified],
  ]

  // ───────────────────────── still on the way
  if (!complete && !preview) {
    const nextN = nextHadith(map, child.plan)
    return (
      <Screen title="قمة الرحلة" subtitle="التخرج من طريق الأربعين" back tone="sky" footer={<Button block size="lg" icon={<MapPin size={20} />} onClick={() => nav(R.hadith(nextN))}>أكمل الطريق</Button>}>
        <div className="relative overflow-hidden rounded-[2rem] bg-forest p-5 text-center text-cream">
          <svg viewBox="0 0 320 120" className="absolute inset-x-0 bottom-0 w-full" preserveAspectRatio="none" aria-hidden><path d="M0 120L80 44l36 30 54-60 60 70 40-36 50 72z" fill="#2f7d6a" /><path d="M170 14l-10 12h20z" fill="#fff8e9" /></svg>
          <div className="relative">
            <Ring value={c.complete / TOTAL} size={104} stroke={10} color="#f3c969" track="rgb(255 248 233 / 0.18)"><span className="font-display text-2xl font-extrabold">{ar(pct(c.complete, TOTAL))}٪</span></Ring>
            <p className="mt-3 font-display text-xl font-extrabold">القمة تنتظرك يا {child.name}</p>
            <p className="mt-1 pb-10 text-sm text-cream/75">أتممت {hadithCount(c.complete)}، وبقي {hadithCount(TOTAL - c.complete)}.</p>
          </div>
        </div>

        <SectionTitle hint="هذا ما يكتمل به التخرج، بأرقامك الحقيقية">على طريق القمة</SectionTitle>
        <Card className="space-y-3 p-4">
          {checklist.map(([label, n]) => (
            <div key={label}>
              <div className="mb-1 flex items-center justify-between text-sm"><span className="font-semibold text-forest">{label}</span><span className="text-xs text-ink-soft">{ar(n)} من {ar(TOTAL)}</span></div>
              <ProgressBar value={n / TOTAL} className="h-2.5" tone={n >= TOTAL ? 'emerald' : 'sun'} label={label} />
            </div>
          ))}
        </Card>
        <div className="mt-3 flex items-center gap-2"><Guide mood="happy" size={70} /><p className="flex-1 text-sm leading-relaxed text-ink-soft">نمشي محطة بعد محطة. حين تُتم المحطات كلها تُفتح هنا شاشة التخرج وشهادتك.</p></div>

        <Card className="mt-4 border-2 border-dashed border-lavender bg-lavender-soft/50 p-4 shadow-none">
          <Tag kind="sim">معاينة للعرض التجريبي</Tag>
          <p className="mt-2 text-sm leading-relaxed text-forest">الوصول إلى ٤٢ حديثًا يحتاج أسابيع. يمكنك معاينة شاشة التخرج الآن؛ المعاينة لا تغيّر أي بيانات ولا تمنح أي إنجاز.</p>
          <Button tone="lavender" size="sm" className="mt-3" icon={<Eye size={16} />} onClick={() => setPreview(true)}>معاينة احتفال التخرج</Button>
        </Card>
      </Screen>
    )
  }

  // ───────────────────────── graduation (real, or labelled preview)
  return (
    <Screen back title={preview && !complete ? 'معاينة التخرج' : undefined} tone="forest" className="relative"
      right={preview && !complete ? <Button tone="cream" size="sm" flat icon={<EyeOff size={16} />} onClick={() => setPreview(false)}>إنهاء المعاينة</Button> : undefined}
      footer={
        <div className="grid gap-2">
          <Button block size="lg" tone="sun" icon={<Award size={20} />} onClick={() => nav(R.certificate)}>شهادة الإتمام</Button>
          <Button block tone="emerald" icon={<InfinityIcon size={20} />} onClick={() => nav(R.lifelong)}>ابدأ رحلة العمر</Button>
        </div>
      }>
      <Confetti kind="stars" count={36} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-96 overflow-hidden" aria-hidden>
        {Array.from({ length: 22 }, (_, i) => <span key={i} className="absolute rounded-full bg-sun animate-twinkle" style={{ left: `${(i * 43) % 100}%`, top: `${(i * 29) % 90}%`, width: 2 + (i % 3) * 2, height: 2 + (i % 3) * 2, animationDelay: `${(i % 6) * 0.35}s` }} />)}
      </div>

      {preview && !complete && <div className="relative mb-2 flex justify-center"><Tag kind="sim">معاينة: لم تكتمل الرحلة بعد، والأرقام أدناه أرقامك الحالية</Tag></div>}

      <div className="relative grid place-items-center pt-1 text-center">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 12 }}><Logo size={150} onDark /></motion.div>
        <motion.h1 initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="mt-1 text-[1.9rem] font-extrabold leading-tight text-sun">أتممت طريق الأربعين النووية</motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="mt-2 max-w-[19rem] text-[1.02rem] font-medium leading-loose text-cream">«هذه ليست نهاية الطريق، بل بداية حياة نتعلم فيها من هدي رسول الله ﷺ».</motion.p>
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 }} className="mt-3 flex items-end gap-1">
          <Guide mood="cheer" size={92} />
          <div className="mb-3 grid justify-items-center"><Avatar id={child.avatar} size={72} ring /><span className="mt-1 font-display text-lg font-extrabold text-cream">{child.name}</span></div>
        </motion.div>
      </div>

      <div className="relative mt-4 grid grid-cols-3 gap-2 text-center">
        {([[c.memorized, 'حديثًا محفوظًا'], [c.understood, 'حديثًا مفهومًا'], [days, 'يومًا في الرحلة'], [c.reviews, 'مراجعة مكتملة'], [earnedMilestones, 'محطة إنجاز'], [family, 'مشاركة عائلية']] as [number, string][]).map(([v, l], i) => (
          <motion.div key={l} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 + i * 0.06 }} className="rounded-2xl bg-white/10 px-1 py-3">
            <div className="font-display text-2xl font-extrabold leading-none text-cream">{ar(v)}</div>
            <div className="mt-1 text-[0.68rem] text-cream/70">{l}</div>
          </motion.div>
        ))}
      </div>
      <p className="relative mt-2 text-center text-xs text-cream/60">{ar(worldsDone)} من {ar(WORLDS.length)} عوالم اكتملت كنوزها</p>

      <div className="relative mt-4 rounded-3xl bg-cream p-4 text-forest">
        <p className="mb-2 font-display text-lg font-bold">ملخص التقييم الختامي</p>
        <ul className="space-y-2.5">
          {checklist.map(([label, n]) => {
            const ok = n >= TOTAL
            return (
              <li key={label} className="flex items-center gap-2.5 text-sm">
                <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border-2', ok ? 'border-emerald bg-emerald text-white' : 'border-dashed border-forest/30 text-transparent')}><Check size={14} aria-hidden /></span>
                <span className="flex-1 font-semibold">{label}</span>
                <span className={cn('text-xs', ok ? 'font-semibold text-emerald-deep' : 'text-ink-soft')}>{ok ? 'اكتمل' : `${ar(n)} من ${ar(TOTAL)}`}</span>
              </li>
            )
          })}
        </ul>
        <p className="mt-3 border-t border-cream-deep pt-3 text-xs leading-relaxed text-ink-soft">التقييم تعليمي: يقيس الحفظ والفهم والتطبيق والتثبيت، ولا يقيس الإيمان أو الإخلاص. واعتماد الحفظ يبقى للوالدين أو المعلم.</p>
      </div>

      {message && (
        <div className="relative mt-3 rounded-3xl bg-white/10 p-4">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-sun"><HandHeart size={14} aria-hidden />تهنئة من والديّ</p>
          <p className="text-lg font-medium leading-loose text-cream">«{message}»</p>
        </div>
      )}

      {grand && gp && (
        <button onClick={() => nav(grand.earnedAt ? R.reward(grand.id) : R.grand)} className="relative mt-3 flex w-full items-center gap-3 rounded-3xl bg-white/10 p-3 text-start active:scale-[0.99]">
          <div className="w-20 shrink-0 rounded-xl bg-cream p-1"><RewardImage m={grand} rounded="rounded-lg" /></div>
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-cream/70">الجائزة الكبرى</span>
            <span className="block truncate font-display text-lg font-bold text-cream">{grand.rewardName || 'الجائزة الكبرى'}</span>
            <span className="block text-xs text-sun">{grand.earnedAt ? REWARD_STATE_LABEL[gp.state] : `تستحقها حين تكتمل شروطها · بقي ${hadithCount(gp.remaining)}`}</span>
          </span>
        </button>
      )}
      <p className="relative mt-4 text-center text-xs leading-relaxed text-cream/60">تبقى كل أحاديثك وأنشطة المراجعة مفتوحة لك بعد الجائزة، في «رحلة العمر».</p>
    </Screen>
  )
}
