import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Check, HandHeart, Mountain } from 'lucide-react'
import { TOTAL } from '@/content'
import { counts, nextHadith } from '@/engines/progress'
import { REWARD_STATE_LABEL, grandPrize, milestoneProgress } from '@/engines/rewards'
import { ar, cn, hadithCount, pct } from '@/lib/util'
import { R } from '@/routes'
import { useActiveChild, useMilestones, useNow, useProgressMap } from '@/store'
import { Guide } from '@/art/Guide'
import { Button, Empty, ProgressBar, Ring, Screen } from '@/ui/kit'
import { RewardImage } from '@/ui/MilestoneForm'
import { RecordingPlayer } from '@/ui/recording'
import { REQ_LABEL, requirementCounts } from './common'

/** The grand prize at the summit: where the child stands and what truly remains. */
export function GrandPrizeScreen() {
  const child = useActiveChild()
  const map = useProgressMap()
  const milestones = useMilestones()
  const now = useNow()
  const nav = useNavigate()
  if (!child) return <Navigate to={R.map} replace />
  const grand = grandPrize(milestones)

  if (!grand) {
    return (
      <Screen title="الجائزة الكبرى" back tone="cream">
        <Empty title="لم تُحدَّد الجائزة الكبرى بعد" art={<Guide mood="think" size={120} />}>اجلس مع والديك واختارا معًا جائزة ختام الطريق من «رفيق الطريق».</Empty>
        <Button block size="lg" onClick={() => nav(R.parentGate)}>افتح «رفيق الطريق»</Button>
      </Screen>
    )
  }
  const gp = milestoneProgress(grand, map)
  const c = counts(map, child.plan, now)
  const reqs = requirementCounts(map, grand.requires)
  const earned = !!grand.earnedAt
  const stars = Array.from({ length: 16 }, (_, i) => ({ x: (i * 61) % 100, y: (i * 37) % 46, d: (i % 5) * 0.4, s: 1 + (i % 3) }))

  return (
    <Screen title="جائزتي الكبرى" subtitle="عند قمة الرحلة" back tone="forest" className="relative"
      footer={<Button block size="lg" tone="sun" onClick={() => nav(earned ? R.reward(grand.id) : R.hadith(nextHadith(map, child.plan)))}>{earned ? (gp.state === 'ready' ? 'جاهزة للاعتماد' : 'افتح كنز القمة') : 'أكمل الطريق إلى القمة'}</Button>}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden" aria-hidden>
        {stars.map((s, i) => <span key={i} className="absolute rounded-full bg-sun animate-twinkle" style={{ left: `${s.x}%`, top: `${s.y + 4}%`, width: s.s * 2, height: s.s * 2, animationDelay: `${s.d}s` }} />)}
        <svg viewBox="0 0 400 120" className="absolute bottom-0 w-full opacity-40" preserveAspectRatio="none"><path d="M0 120L70 50l40 34 60-70 70 80 50-44 110 70z" fill="#2f7d6a" /></svg>
      </div>

      <motion.div initial={{ y: 30, opacity: 0, rotate: -5 }} animate={{ y: 0, opacity: 1, rotate: -2 }} transition={{ type: 'spring', stiffness: 110, damping: 14 }} className="relative mx-auto mt-2 w-[86%] rounded-[1.75rem] bg-cream p-3 pb-4 shadow-2xl">
        <span className="absolute -top-3 left-1/2 h-7 w-20 -translate-x-1/2 rotate-2 rounded-md bg-sun/90 shadow" aria-hidden />
        <RewardImage m={grand} rounded="rounded-2xl" />
        <p className="mt-3 text-center font-display text-2xl font-extrabold text-forest">{grand.rewardName || 'الجائزة الكبرى'}</p>
        {grand.rewardDescription && <p className="text-center text-sm text-ink-soft">{grand.rewardDescription}</p>}
      </motion.div>

      <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="relative mt-5 text-center font-display text-[1.35rem] font-extrabold leading-snug text-sun">
        {earned ? (gp.state === 'ready' ? 'وصلت إلى القمة! بقي اعتماد والديك.' : 'وصلت إلى جائزتك الكبرى!') : `بقي لك ${hadithCount(gp.remaining)} للوصول إلى جائزتك الكبرى!`}
      </motion.p>

      <div className="relative mt-4 flex items-center gap-4 rounded-3xl bg-white/10 p-4">
        <Ring value={gp.ratio} size={92} stroke={9} color="#f3c969" track="rgb(255 248 233 / 0.15)">
          <span className="font-display text-xl font-extrabold text-cream">{ar(pct(gp.count, gp.needed))}٪</span>
        </Ring>
        <div className="grid flex-1 grid-cols-2 gap-2 text-center">
          <div className="rounded-2xl bg-white/10 p-2.5"><div className="font-display text-2xl font-extrabold leading-none text-cream">{ar(gp.count)}</div><div className="mt-1 text-[0.7rem] text-cream/70">محتسبة</div></div>
          <div className="rounded-2xl bg-white/10 p-2.5"><div className="font-display text-2xl font-extrabold leading-none text-sun">{ar(gp.remaining)}</div><div className="mt-1 text-[0.7rem] text-cream/70">بقيت</div></div>
        </div>
      </div>

      {(grand.message || grand.voiceMessageId) && (
        <div className="relative mt-3 rounded-3xl bg-white/10 p-4">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-sun"><HandHeart size={14} aria-hidden />رسالة من والديّ</p>
          {grand.message && <p className="text-lg font-medium leading-loose text-cream">«{grand.message}»</p>}
          {grand.voiceMessageId && earned && <div className="mt-2"><RecordingPlayer id={grand.voiceMessageId} /></div>}
          {grand.voiceMessageId && !earned && <p className="mt-1 text-xs text-cream/60">وفي انتظارك رسالة صوتية تُفتح عند القمة.</p>}
        </div>
      )}

      <div className="relative mt-3 rounded-3xl bg-cream p-4 text-forest">
        <p className="mb-1 flex items-center gap-1.5 font-display text-lg font-bold"><Mountain size={18} aria-hidden />ما بقي على القمة</p>
        <p className="mb-3 text-xs text-ink-soft">يُحتسب الحديث حين: {(Object.keys(grand.requires) as (keyof typeof grand.requires)[]).filter((k) => grand.requires[k]).map((k) => REQ_LABEL[k]).join('، ')}.</p>
        <div className="space-y-3">
          {reqs.map((r) => {
            const done = r.count >= grand.requiredCount
            return (
              <div key={r.key}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 font-semibold">{done && <Check size={15} className="text-emerald-deep" aria-hidden />}{r.label}</span>
                  <span className={cn('text-xs', done ? 'font-semibold text-emerald-deep' : 'text-ink-soft')}>{done ? 'اكتمل' : `${ar(r.count)} من ${ar(grand.requiredCount)} · بقي ${ar(grand.requiredCount - r.count)}`}</span>
                </div>
                <ProgressBar value={r.count / grand.requiredCount} tone={done ? 'emerald' : 'sun'} className="h-2.5" label={r.label} />
              </div>
            )
          })}
          {grand.needsApproval && (
            <p className="flex items-center gap-1.5 border-t border-cream-deep pt-3 text-sm"><span className={cn('grid size-5 place-items-center rounded-full border-2', grand.approvedAt ? 'border-emerald bg-emerald text-white' : 'border-dashed border-forest/30')}>{grand.approvedAt && <Check size={12} aria-hidden />}</span>اعتماد الوالدين للجائزة <span className="text-xs text-ink-soft">· {grand.approvedAt ? 'تم' : 'بعد اكتمال المطلوب'}</span></p>
          )}
        </div>
        <p className="mt-3 border-t border-cream-deep pt-3 text-xs leading-relaxed text-ink-soft">رحلتك كاملة: أتممت {hadithCount(c.complete)} من {ar(TOTAL)} بحسب خطة أسرتك ({ar(pct(c.complete, TOTAL))}٪). {earned ? REWARD_STATE_LABEL[gp.state] + '.' : ''}</p>
      </div>
      <p className="relative mt-4 text-center text-xs leading-relaxed text-cream/60">الجائزة احتفال بتعلّمك ومثابرتك. وبعدها تبقى أحاديثك معك في رحلة العمر.</p>
    </Screen>
  )
}
