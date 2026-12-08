import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { BadgeCheck, Check, ChevronLeft, HandHeart, MapPin, Stamp } from 'lucide-react'
import { HADITHS, hadith } from '@/content'
import { get, isStarted, nextHadith } from '@/engines/progress'
import { REWARD_STATE_LABEL, grandPrize, milestoneProgress, nextMilestone, qualifies } from '@/engines/rewards'
import { ar, cn, fmtDate, hadithCount } from '@/lib/util'
import { R } from '@/routes'
import { useActiveChild, useMilestones, useProgressMap, useStore } from '@/store'
import { Chest } from '@/art/Chest'
import { Guide, GuideSays } from '@/art/Guide'
import { Confetti } from '@/ui/Confetti'
import { Button, Card, Chip, ProgressBar, Screen, SectionTitle } from '@/ui/kit'
import { RewardImage } from '@/ui/MilestoneForm'
import { RecordingPlayer } from '@/ui/recording'
import { REQ_LABEL, hadithMissing } from './common'
import { GUIDE_SAY } from '@/content/speech-static'

/** One reward milestone, from "not yet" through the unlock celebration to the keepsake. */
export function RewardScreen() {
  const { id = '' } = useParams()
  const child = useActiveChild()
  const map = useProgressMap()
  const milestones = useMilestones()
  const nav = useNavigate()
  const markCelebrated = useStore((s) => s.markCelebrated)
  const m = milestones.find((x) => x.id === id)
  const [opened, setOpened] = useState(() => !!m?.celebratedAt)
  const [fresh, setFresh] = useState(false)

  if (!child) return <Navigate to={R.map} replace />
  if (!m) return <Navigate to={R.treasures} replace />
  const mp = milestoneProgress(m, map)
  const name = m.rewardName || m.title
  const unlocked = mp.state === 'approved' || mp.state === 'delivered'
  const grand = grandPrize(milestones)
  const gp = grand ? milestoneProgress(grand, map) : null
  const upcoming = nextMilestone(milestones)

  const open = () => { setOpened(true); setFresh(true); markCelebrated(m.id) }

  // ───────────────────────── unlocked: celebration, then keepsake
  if (unlocked) {
    return (
      <Screen back={R.treasures} title={opened ? name : 'كنز جديد!'} subtitle={m.title} tone="forest" className="relative"
        footer={opened ? <Button block size="lg" tone="sun" onClick={() => nav(R.map)}>أكمل الطريق</Button> : undefined}>
        {fresh && <Confetti kind={m.celebration} />}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          {[6, 18, 34, 52, 68, 82, 94].map((x, i) => <span key={x} className="absolute size-1.5 rounded-full bg-sun animate-twinkle" style={{ left: `${x}%`, top: `${6 + ((i * 29) % 40)}%`, animationDelay: `${i * 0.35}s` }} />)}
        </div>

        <AnimatePresence mode="wait">
          {!opened ? (
            <motion.div key="closed" exit={{ opacity: 0, scale: 0.9 }} className="relative grid min-h-[70%] place-items-center pt-6 text-center">
              <div>
                <p className="font-display text-2xl font-extrabold text-sun">أتممت كل المطلوب يا {child.name}!</p>
                <p className="mt-1 text-sm text-cream/75">{m.needsApproval ? 'اعتمد والداك مكافأتك. افتح الكنز لترى ما بداخله.' : 'تحققت شروط المحطة. افتح الكنز لترى ما بداخله.'}</p>
                <motion.button onClick={open} whileTap={{ scale: 0.94 }} animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }} className="relative mx-auto mt-8 grid place-items-center" aria-label="افتح الكنز">
                  <span className="absolute size-44 rounded-full bg-sun/30 animate-pulse-ring" />
                  <Chest state="ready" size={190} grand={m.isGrand} />
                </motion.button>
                <Button size="lg" tone="sun" className="mt-8 px-10" onClick={open}>افتح الكنز</Button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="open" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative pt-2">
              <motion.div initial={{ scale: 0.5, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }} className="grid place-items-center">
                <Chest state={mp.state} size={120} grand={m.isGrand} />
              </motion.div>
              <motion.div initial={{ y: 40, opacity: 0, rotate: -4 }} animate={{ y: 0, opacity: 1, rotate: -1.5 }} transition={{ delay: fresh ? 0.35 : 0, type: 'spring', stiffness: 120, damping: 14 }} className="relative mx-auto mt-2 w-[88%] rounded-[1.75rem] bg-cream p-3 pb-4 text-forest shadow-2xl">
                <RewardImage m={m} rounded="rounded-2xl" />
                <p className="mt-3 text-center font-display text-2xl font-extrabold">{name}</p>
                {m.rewardDescription && <p className="text-center text-sm text-ink-soft">{m.rewardDescription}</p>}
                {mp.state === 'delivered' && (
                  <span className="absolute -left-3 top-6 flex rotate-[-14deg] items-center gap-1 rounded-xl border-[3px] border-emerald-deep bg-cream/95 px-2.5 py-1 font-display text-sm font-extrabold text-emerald-deep shadow"><Stamp size={16} aria-hidden />تم استلامها</span>
                )}
              </motion.div>

              <p className="mt-4 text-center text-sm text-cream/80">
                {mp.state === 'delivered' ? `استلمتها ${m.deliveredAt ? fmtDate(m.deliveredAt) : ''} · تبقى ذكرى جميلة من طريقك` : 'مكافأتك معتمدة. يسلّمها لك والداك في الوقت الذي تتفقون عليه.'}
              </p>

              {(m.message || m.voiceMessageId) && (
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: fresh ? 0.7 : 0.1 }} className="mt-4 rounded-3xl bg-white/10 p-4">
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-sun"><HandHeart size={14} aria-hidden />رسالة من والديّ</p>
                  {m.message && <p className="text-lg font-medium leading-loose text-cream">«{m.message}»</p>}
                  {m.voiceMessageId && <div className="mt-2"><RecordingPlayer id={m.voiceMessageId} /></div>}
                </motion.div>
              )}

              {upcoming && upcoming.id !== m.id && (
                <button onClick={() => nav(upcoming.isGrand ? R.grand : R.reward(upcoming.id))} className="mt-4 flex w-full items-center gap-3 rounded-3xl bg-white/10 p-3 text-start active:scale-[0.99]">
                  <Chest state={milestoneProgress(upcoming, map).state} size={52} grand={upcoming.isGrand} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-cream/70">الكنز التالي على الطريق</span>
                    <span className="block truncate font-display font-bold text-cream">{upcoming.rewardName || upcoming.title}</span>
                    <span className="block text-xs text-sun">بقي {hadithCount(milestoneProgress(upcoming, map).remaining)}</span>
                  </span>
                  <ChevronLeft size={18} className="text-cream/70" aria-hidden />
                </button>
              )}
              {grand && gp && grand.id !== m.id && (
                <div className="mt-3 rounded-3xl bg-white/10 p-4">
                  <div className="mb-2 flex items-center justify-between text-sm"><span className="font-semibold text-cream">الطريق إلى الجائزة الكبرى</span><span className="text-sun">{ar(gp.count)} من {ar(gp.needed)}</span></div>
                  <ProgressBar value={gp.ratio} tone="sun" className="bg-white/15" label="التقدم نحو الجائزة الكبرى" />
                </div>
              )}
              <p className="mt-4 text-center text-xs text-cream/60">هذه المكافأة احتفال بجهدك وتعلّمك، وتبقى لك دائمًا.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </Screen>
    )
  }

  // ───────────────────────── ready: waiting for a parent
  if (mp.state === 'ready') {
    return (
      <Screen back={R.treasures} title={name} subtitle={m.title} tone="sky">
        <div className="grid place-items-center pt-2 text-center">
          <motion.div animate={{ rotate: [-2, 2, -2] }} transition={{ repeat: Infinity, duration: 3 }}><Chest state="ready" size={170} grand={m.isGrand} /></motion.div>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1.5 text-sm font-semibold text-emerald-deep"><BadgeCheck size={16} aria-hidden />{REWARD_STATE_LABEL.ready}</span>
          <h2 className="mt-3 text-2xl font-extrabold text-forest">أتممت كل المطلوب!</h2>
          <p className="mt-1 max-w-xs text-sm leading-relaxed text-ink-soft">بقيت خطوة واحدة: أن يعتمد أحد والديك المكافأة من «رفيق الطريق»، ثم يُفتح الكنز.</p>
        </div>
        <Card className="mt-4 p-3"><RewardImage m={m} rounded="rounded-2xl" /><p className="mt-2 text-center font-display text-lg font-bold text-forest">{name}</p></Card>
        <GuideSays mood="wave" size={84} className="mt-4" say={GUIDE_SAY.rewardReady}>نادِ أحد والديك وأخبره: «أتممت محطة {m.title}!»</GuideSays>
        <Button block size="lg" className="mt-2" onClick={() => nav(R.parentGate)}>هذا والدي، افتح «رفيق الطريق»</Button>
      </Screen>
    )
  }

  // ───────────────────────── locked / near: a focused plan, never a failure screen
  const reqKeys = (Object.keys(m.requires) as (keyof typeof m.requires)[]).filter((k) => m.requires[k])
  const inProgress = HADITHS.filter((h) => isStarted(get(map, h.number)) && !qualifies(get(map, h.number), m.requires) && !m.specificHadiths.includes(h.number))
    .map((h) => ({ h, missing: hadithMissing(get(map, h.number), m.requires, h) }))
    .sort((a, b) => a.missing.length - b.missing.length)
    .slice(0, 4)
  const nextN = nextHadith(map, child.plan)
  const near = mp.state === 'near'

  return (
    <Screen back={R.treasures} title={name} subtitle={m.title} tone="cream"
      footer={<Button block size="lg" icon={<MapPin size={20} />} onClick={() => nav(R.hadith(inProgress[0]?.h.number ?? mp.specificMissing[0] ?? nextN))}>هيا نقترب من الكنز</Button>}>
      <div className="grid place-items-center text-center">
        <Chest state={mp.state} size={150} grand={m.isGrand} />
        <span className={cn('mt-1 rounded-full px-3 py-1.5 text-sm font-semibold', near ? 'bg-[#fdf0cc] text-[#8a6410]' : 'bg-cream-deep text-ink-soft')}>{REWARD_STATE_LABEL[mp.state]}</span>
        <h2 className="mt-3 text-xl font-extrabold leading-snug text-forest">{near ? 'اقتربت جدًا من الكنز، بقي أن نراجع بعض الأحاديث معًا' : 'كل محطة تتمها تقرّبك من هذا الكنز'}</h2>
      </div>

      <Card className="mt-4 p-4">
        <div className="mb-2 flex items-end justify-between">
          <span className="text-sm font-semibold text-forest">أحاديث محتسبة</span>
          <span className="font-display text-2xl font-extrabold leading-none text-forest">{ar(mp.count)}<span className="text-sm font-medium text-ink-soft"> من {ar(mp.needed)}</span></span>
        </div>
        <ProgressBar value={mp.ratio} tone={near ? 'sun' : 'emerald'} label="التقدم نحو المكافأة" />
        <p className="mt-2 text-sm text-ink-soft">بقي {hadithCount(mp.remaining)}.</p>
      </Card>

      <div className="mt-3 flex gap-3 rounded-3xl bg-paper p-3 shadow-card">
        <div className="w-24 shrink-0"><RewardImage m={m} rounded="rounded-2xl" /></div>
        <div className="min-w-0 flex-1 self-center">
          <p className="text-xs text-ink-soft">المكافأة التي اتفقنا عليها</p>
          <p className="font-display text-lg font-bold leading-tight text-forest">{name}</p>
          {m.rewardDescription && <p className="text-xs text-ink-soft">{m.rewardDescription}</p>}
        </div>
      </div>

      <SectionTitle hint="هكذا يُحتسب كل حديث لهذه المحطة">المطلوب في كل حديث</SectionTitle>
      <div className="flex flex-wrap gap-1.5">
        {reqKeys.map((k) => <Chip key={k}><Check size={13} aria-hidden />{REQ_LABEL[k]}</Chip>)}
        {m.needsApproval && <Chip className="bg-lavender-soft">ثم يعتمد والداي المكافأة</Chip>}
      </div>

      <SectionTitle hint="خطوات صغيرة واضحة">خطتك إلى الكنز</SectionTitle>
      <div className="space-y-2">
        {mp.specificMissing.map((n) => {
          const h = hadith(n)
          const miss = hadithMissing(get(map, n), m.requires, h)
          return <PlanRow key={`s-${n}`} to={R.hadith(n)} n={n} title={h.title} note={`حديث لا بد منه في هذه المحطة · ${miss.join('، ') || 'ابدأ محطته'}`} strong />
        })}
        {inProgress.map(({ h, missing }) => <PlanRow key={h.number} to={R.hadith(h.number)} n={h.number} title={h.title} note={`بقي: ${missing.join('، ')}`} />)}
        {inProgress.length + mp.specificMissing.length < mp.remaining && !inProgress.some((x) => x.h.number === nextN) && !mp.specificMissing.includes(nextN) && (
          <PlanRow to={R.hadith(nextN)} n={nextN} title={hadith(nextN).title} note="المحطة التالية على الطريق" />
        )}
      </div>
      <div className="mt-4 flex items-center gap-2"><Guide mood="happy" size={64} /><p className="flex-1 text-sm leading-relaxed text-ink-soft">لا عجلة. نتعلم على مهل، وكل ما أتممتَه محفوظ لك.</p></div>
    </Screen>
  )
}

function PlanRow({ to, n, title, note, strong }: { to: string; n: number; title: string; note: string; strong?: boolean }) {
  return (
    <Link to={to} className={cn('flex min-h-14 items-center gap-3 rounded-3xl bg-paper p-3 shadow-card transition active:scale-[0.985]', strong && 'ring-2 ring-sun')}>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint font-display font-extrabold text-forest">{ar(n)}</span>
      <span className="min-w-0 flex-1"><span className="block truncate font-display font-bold text-forest">{title}</span><span className="block text-xs leading-relaxed text-ink-soft">{note}</span></span>
      <ChevronLeft size={18} className="shrink-0 text-ink-soft" aria-hidden />
    </Link>
  )
}
