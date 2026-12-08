import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, Mail, MailOpen, RefreshCw } from 'lucide-react'
import type { Encouragement } from '@/domain/types'
import { TOTAL, WORLDS } from '@/content'
import { counts } from '@/engines/progress'
import { REWARD_STATE_LABEL, grandPrize, milestoneProgress, sortMilestones } from '@/engines/rewards'
import { ar, cn, fmtDate, hadithCount, pct } from '@/lib/util'
import { R } from '@/routes'
import { useActiveChild, useMilestones, useNow, useProgressMap, useStore } from '@/store'
import { Avatar } from '@/art/Avatar'
import { BadgeArt, deriveBadges, type BadgeState } from '@/art/Badges'
import { Chest } from '@/art/Chest'
import { Button, Card, ProgressBar, Ring, Screen, SectionTitle, Sheet } from '@/ui/kit'
import { RewardImage } from '@/ui/MilestoneForm'
import { RecordingPlayer } from '@/ui/recording'
import { TreasureArt, worldComplete, worldDoneCount } from './common'

/** كنوزي — achievements, collectibles and rewards. Everything here celebrates effort and learning. */
export function TreasuresScreen() {
  const child = useActiveChild()
  const map = useProgressMap()
  const milestones = useMilestones()
  const now = useNow()
  const nav = useNavigate()
  const activity = useStore((s) => s.activity)
  const encouragements = useStore((s) => s.encouragements)
  const markSeen = useStore((s) => s.markEncouragementSeen)
  const [badge, setBadge] = useState<BadgeState | null>(null)
  const [letter, setLetter] = useState<Encouragement | null>(null)
  if (!child) return <Navigate to={R.map} replace />

  const c = counts(map, child.plan, now)
  const worldsDone = WORLDS.filter((w) => worldComplete(w, map, child.plan)).length
  const badges = deriveBadges(map, activity, child.id)
  const earned = badges.filter((b) => b.earned).length
  const list = sortMilestones(milestones)
  const grand = grandPrize(milestones)
  const gp = grand ? milestoneProgress(grand, map) : null
  const letters = encouragements.filter((e) => e.childId === child.id).sort((a, b) => b.at - a.at)
  const openLetter = (e: Encouragement) => { setLetter(e); markSeen(e.id) }

  return (
    <Screen title="كنوزي" subtitle="ثمرة جهدك وتعلّمك">
      {/* hero */}
      <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="grain relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-[#fdf0cc] to-paper p-4 shadow-card">
        <div className="flex items-center gap-3">
          <Avatar id={child.avatar} size={64} ring />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl font-extrabold text-forest">كنوز {child.name}</p>
            <p className="text-xs text-ink-soft">أتممت {hadithCount(c.complete)} من {ar(TOTAL)}</p>
          </div>
          <Ring value={c.complete / TOTAL} size={58} stroke={7} color="#d9a63a"><span className="font-display text-sm font-extrabold text-forest">{ar(pct(c.complete, TOTAL))}٪</span></Ring>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
          {[[c.memorized, 'محفوظ'], [c.understood, 'مفهوم'], [worldsDone, 'عوالم'], [c.reviews, 'مراجعات']].map(([v, l]) => (
            <div key={l as string} className="rounded-2xl bg-white/70 px-1 py-2.5">
              <div className="font-display text-2xl font-extrabold leading-none text-forest">{ar(v as number)}</div>
              <div className="mt-1 text-[0.68rem] font-medium text-ink-soft">{l}</div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* letters from parents */}
      {letters.length > 0 && (
        <>
          <SectionTitle hint="كلمات تشجيع كتبها لك والداك">رسائل من والديّ</SectionTitle>
          <div className="space-y-2">
            {letters.slice(0, 4).map((e) => (
              <Card key={e.id} onClick={() => openLetter(e)} className={cn('flex items-center gap-3 p-3', !e.seenAt && 'ring-2 ring-sun')}>
                <span className={cn('grid size-11 shrink-0 place-items-center rounded-2xl', e.seenAt ? 'bg-mint text-emerald-deep' : 'bg-sun text-forest')}>{e.seenAt ? <MailOpen size={20} aria-hidden /> : <Mail size={20} aria-hidden />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display font-bold text-forest">{e.seenAt ? e.text || 'رسالة صوتية' : 'رسالة جديدة تنتظرك'}</span>
                  <span className="block text-xs text-ink-soft">{fmtDate(e.at)}{e.voiceId ? ' · فيها تسجيل صوتي' : ''}</span>
                </span>
                <ChevronLeft size={18} className="text-ink-soft" aria-hidden />
              </Card>
            ))}
          </div>
        </>
      )}

      {/* grand prize */}
      {grand && gp && (
        <>
          <SectionTitle>جائزتي الكبرى</SectionTitle>
          <button onClick={() => nav(R.grand)} className="relative block w-full overflow-hidden rounded-[2rem] bg-forest text-start text-cream shadow-soft transition active:scale-[0.985]">
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              {[8, 22, 40, 58, 76, 90].map((x, i) => <span key={x} className="absolute size-1.5 rounded-full bg-sun animate-twinkle" style={{ left: `${x}%`, top: `${8 + ((i * 41) % 70)}%`, animationDelay: `${i * 0.4}s` }} />)}
            </div>
            <div className="relative flex items-center gap-3 p-4">
              <div className="w-28 shrink-0 rotate-[-3deg] rounded-2xl bg-cream p-1.5 shadow-lg"><RewardImage m={grand} rounded="rounded-xl" /></div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-cream/70">عند قمة الرحلة</p>
                <p className="truncate font-display text-xl font-extrabold">{grand.rewardName || 'الجائزة الكبرى'}</p>
                <p className="mt-0.5 text-xs text-sun">{grand.earnedAt ? REWARD_STATE_LABEL[gp.state] : `بقي ${hadithCount(gp.remaining)}`}</p>
                <ProgressBar value={gp.ratio} tone="sun" className="mt-2 bg-white/15" label="التقدم نحو الجائزة الكبرى" />
              </div>
            </div>
          </button>
        </>
      )}

      {/* milestone chests */}
      <SectionTitle hint="اتفقنا عليها في عهد الطريق">محطات المكافآت</SectionTitle>
      {list.filter((m) => !m.isGrand).length === 0 ? (
        <Card className="p-4 text-center text-sm text-ink-soft">لم تُحدَّد مكافآت بعد. اطلب من والديك إضافتها من «رفيق الطريق».</Card>
      ) : (
        <div className="space-y-2">
          {list.filter((m) => !m.isGrand).map((m, i) => {
            const mp = milestoneProgress(m, map)
            const fresh = mp.state === 'approved' && !m.celebratedAt
            return (
              <motion.div key={m.id} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                <Card onClick={() => nav(R.reward(m.id))} className={cn('flex items-center gap-3 p-3', fresh && 'ring-2 ring-sun', mp.state === 'ready' && 'ring-2 ring-emerald/50')}>
                  <Chest state={mp.state} size={56} className={fresh ? 'animate-float' : ''} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display font-bold text-forest">{m.rewardName || m.title}</span>
                    <span className="block truncate text-xs text-ink-soft">{m.title} · بعد {hadithCount(m.requiredCount)}</span>
                    {!m.earnedAt && <ProgressBar value={mp.ratio} className="mt-1.5 h-2" tone={mp.state === 'near' ? 'sun' : 'emerald'} label={`التقدم نحو ${m.rewardName || m.title}`} />}
                  </span>
                  <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-[0.68rem] font-semibold leading-none',
                    { locked: 'bg-cream-deep text-ink-soft', near: 'bg-[#fdf0cc] text-[#8a6410]', ready: 'bg-mint text-emerald-deep', approved: 'bg-sun text-forest', delivered: 'bg-forest text-cream' }[mp.state])}>
                    {fresh ? 'افتح الكنز!' : REWARD_STATE_LABEL[mp.state]}
                  </span>
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* world treasures */}
      <SectionTitle hint="تجمع كنز كل عالم حين تُتم محطاته الست">كنوز العوالم ({ar(worldsDone)} من {ar(WORLDS.length)})</SectionTitle>
      <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
        {WORLDS.map((w) => {
          const got = worldComplete(w, map, child.plan)
          const n = worldDoneCount(w, map, child.plan)
          return (
            <button key={w.id} onClick={() => nav(R.world(w.id))} className="w-28 shrink-0 rounded-3xl bg-paper p-3 text-center shadow-card transition active:scale-[0.97]" aria-label={`${w.treasure} من ${w.name}: ${got ? 'تم جمعه' : `أتممت ${ar(n)} من ٦ محطات`}`}>
              <TreasureArt world={w.id} collected={got} size={60} className="mx-auto" />
              <span className="mt-1.5 block truncate font-display text-sm font-bold text-forest">{w.treasure}</span>
              <span className="block truncate text-[0.68rem] text-ink-soft">{w.name}</span>
              <span className="mt-1.5 flex justify-center gap-[3px]" aria-hidden>
                {Array.from({ length: 6 }, (_, i) => <span key={i} className={cn('size-1.5 rounded-full', i < n ? 'bg-emerald' : 'bg-forest/15')} />)}
              </span>
              <span className="mt-1 block text-[0.65rem] font-semibold text-ink-soft">{got ? 'جمعته ✓' : `${ar(n)} من ٦`}</span>
            </button>
          )
        })}
      </div>

      {/* badges */}
      <SectionTitle hint="تحتفي بعاداتك الجميلة في التعلم">أوسمتي ({ar(earned)} من {ar(badges.length)})</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        {badges.map((b, i) => (
          <motion.button key={b.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.03 }} onClick={() => setBadge(b)} className="grid justify-items-center gap-1 rounded-3xl bg-paper px-1.5 py-3 shadow-card transition active:scale-95">
            <BadgeArt id={b.id} earned={b.earned} size={66} />
            <span className={cn('text-center font-display text-[0.8rem] font-bold leading-tight', b.earned ? 'text-forest' : 'text-ink-soft')}>{b.name}</span>
            <span className="text-[0.65rem] text-ink-soft">{b.earned ? 'مكتسب' : `${ar(b.have)} من ${ar(b.need)}`}</span>
          </motion.button>
        ))}
      </div>

      <button onClick={() => nav(R.review)} className="mt-4 flex min-h-14 w-full items-center gap-3 rounded-3xl bg-mint p-3 text-start active:scale-[0.99]">
        <span className="grid size-10 place-items-center rounded-full bg-emerald text-white"><RefreshCw size={18} aria-hidden /></span>
        <span className="flex-1 text-sm font-semibold text-forest">أتممت {ar(c.reviews)} {c.reviews === 1 ? 'مراجعة' : c.reviews === 2 ? 'مراجعتين' : 'مراجعات'} في زاد الطريق{c.due ? `، و${hadithCount(c.due)} بانتظارك` : ''}</span>
        <ChevronLeft size={18} className="text-emerald-deep" aria-hidden />
      </button>
      <p className="mt-4 px-4 text-center text-xs leading-relaxed text-ink-soft">الكنوز والأوسمة تحتفي بجهدك وتعلّمك، وما تكسبه منها يبقى لك دائمًا.</p>

      <Sheet open={!!badge} onClose={() => setBadge(null)} title={badge?.name}>
        {badge && (
          <div className="grid justify-items-center gap-3 pb-4 text-center">
            <BadgeArt id={badge.id} earned={badge.earned} size={130} />
            <p className={cn('rounded-full px-3 py-1 text-xs font-semibold', badge.earned ? 'bg-sun text-forest' : 'bg-cream-deep text-ink-soft')}>{badge.earned ? 'وسام مكتسب' : 'لم يُكتسب بعد'}</p>
            <p className="text-sm leading-relaxed text-forest"><b>كيف يُكتسب؟</b> {badge.earns}.</p>
            <div className="w-full"><ProgressBar value={badge.ratio} tone={badge.earned ? 'emerald' : 'sun'} label={badge.unit} /><p className="mt-1.5 text-xs text-ink-soft">{badge.unit}: {ar(badge.have)} من {ar(badge.need)}</p></div>
            <Button block tone="cream" onClick={() => setBadge(null)}>حسنًا</Button>
          </div>
        )}
      </Sheet>
      <Sheet open={!!letter} onClose={() => setLetter(null)} title="رسالة من والديّ">
        {letter && (
          <div className="space-y-3 pb-4">
            {letter.text && <p className="grain relative rounded-3xl bg-paper p-5 text-lg font-medium leading-loose text-forest shadow-card">«{letter.text}»</p>}
            {letter.voiceId && <RecordingPlayer id={letter.voiceId} />}
            <p className="text-center text-xs text-ink-soft">{fmtDate(letter.at)}</p>
          </div>
        )}
      </Sheet>
    </Screen>
  )
}
