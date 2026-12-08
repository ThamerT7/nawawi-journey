import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Clock3, Gem, Swords } from 'lucide-react'
import { HADITHS, WORLDS } from '@/content'
import { useActiveChild, useMilestones, useNow, useProgressMap } from '@/store'
import { get, isComplete, isDue, isMemorized, statusOf } from '@/engines/progress'
import { milestoneProgress, REWARD_STATE_LABEL, sortMilestones } from '@/engines/rewards'
import { R } from '@/routes'
import { ar, cn, hadithCount } from '@/lib/util'
import { Chest } from '@/art/Chest'
import { DimRow, StatusBadge } from '@/ui/hadith'
import { HadithIcon } from '@/ui/HadithIcon'
import { Button, Card, ProgressBar, Screen, SectionTitle } from '@/ui/kit'
import { WorldVignette } from './MapArt'

/** One adventure world: its six stations, review needs, challenge and rewards along the way. */
export function WorldScreen() {
  const { id } = useParams()
  const nav = useNavigate()
  const child = useActiveChild()
  const map = useProgressMap()
  const milestones = useMilestones()
  const now = useNow()
  const w = WORLDS.find((x) => x.id === Number(id))
  if (!child || !w) return <Navigate to={R.map} replace />
  const list = HADITHS.filter((h) => h.number >= w.from && h.number <= w.to)
  const done = list.filter((h) => isComplete(get(map, h.number), child.plan, h)).length
  const memorized = list.filter((h) => isMemorized(get(map, h.number))).length
  const due = list.filter((h) => isDue(get(map, h.number), now))
  const rewards = sortMilestones(milestones).filter((m) => m.requiredCount >= w.from && m.requiredCount <= w.to)
  const dark = w.id === 7
  return (
    <Screen back={R.map} title={w.name} subtitle={`العالم ${ar(w.id)} · الأحاديث ${ar(w.from)}–${ar(w.to)}`} bodyClassName="px-0">
      <div className="relative mx-4 overflow-hidden rounded-[2rem] shadow-card">
        <WorldVignette id={w.id} className="block h-44 w-full" />
        <div className={cn('absolute inset-x-0 bottom-0 bg-gradient-to-t p-4 pt-10', dark ? 'from-forest-deep/90 text-cream' : 'from-paper via-paper/85 text-forest')}>
          <p className="font-display text-xl font-extrabold">{w.tagline}</p>
          <div className="mt-2 flex items-center gap-3">
            <ProgressBar value={done / 6} className="flex-1" tone={dark ? 'sun' : 'emerald'} label="تقدم العالم" />
            <span className="text-sm font-bold">{ar(done)} من ٦</span>
          </div>
        </div>
      </div>
      <p className="mx-5 mt-2 text-[0.7rem] leading-relaxed text-ink-soft">أسماء العوالم عناوين تحفيزية للمغامرة، وليست تصنيفًا علميًا للأحاديث.</p>

      <div className="px-4">
        {due.length > 0 && (
          <Card className="mt-3 flex items-center gap-3 bg-[#fde3dc]" onClick={() => nav(R.reviewRun(due[0].number))}>
            <span className="grid size-11 place-items-center rounded-full bg-coral text-white"><Clock3 size={20} /></span>
            <span className="flex-1"><span className="block font-display font-extrabold text-forest">عُد لتثبيت {hadithCount(due.length)}</span><span className="block text-xs text-ink-soft">زيارة قصيرة تقوّي ما حفظت</span></span>
            <ChevronLeft className="text-forest" />
          </Card>
        )}

        <SectionTitle hint="زُر أي محطة متى شئت">محطات العالم</SectionTitle>
        <ul className="space-y-2">
          {list.map((h) => {
            const p = get(map, h.number)
            return (
              <li key={h.number}>
                <Card onClick={() => nav(R.hadith(h.number))} className="flex items-center gap-3 p-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mint text-forest"><HadithIcon name={h.icon} size={22} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.68rem] font-semibold text-ink-soft">الحديث {ar(h.number)}</span>
                    <span className="block truncate font-display text-base font-extrabold text-forest">{h.title}</span>
                    <StatusBadge status={statusOf(p, child.plan, h, now)} className="mt-1" />
                  </span>
                  <DimRow p={p} h={h} now={now} size={24} />
                </Card>
              </li>
            )
          })}
        </ul>

        <SectionTitle hint="تقييم تراكمي لما تعلمته في هذا العالم">تحدي العالم</SectionTitle>
        <Card className="bg-forest text-cream">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-sun text-forest"><Swords size={22} /></span>
            <div className="flex-1">
              <p className="font-display text-lg font-extrabold">{memorized >= 3 ? 'أنت جاهز للتحدي' : 'يُفتح التحدي كلما حفظت أكثر'}</p>
              <p className="text-xs text-cream/75">حفظتَ {ar(memorized)} من ٦ في هذا العالم</p>
            </div>
          </div>
          <Button tone="sun" block className="mt-3" onClick={() => nav(R.worldChallenge(w.id))}>ادخل تحدي {w.name}</Button>
        </Card>

        <SectionTitle>كنز هذا العالم</SectionTitle>
        <Card className="flex items-center gap-3">
          <span className={cn('grid size-12 place-items-center rounded-2xl', done === 6 ? 'bg-sun text-forest' : 'bg-forest/8 text-ink-soft')}><Gem size={22} /></span>
          <span className="flex-1"><span className="block font-display font-extrabold text-forest">{w.treasure}</span><span className="block text-xs text-ink-soft">{done === 6 ? 'جمعتَه! رمز لإنجازك التعليمي في هذا العالم' : `رمز تعليمي تجمعه حين تتم المحطات الست · بقي ${ar(6 - done)}`}</span></span>
        </Card>

        {rewards.length > 0 && (
          <>
            <SectionTitle hint="من عهد الطريق بينك وبين والديك">مكافآت على هذا الجزء من الطريق</SectionTitle>
            <ul className="space-y-2">
              {rewards.map((m) => {
                const mp = milestoneProgress(m, map)
                return (
                  <li key={m.id}>
                    <Card onClick={() => nav(m.isGrand ? R.grand : R.reward(m.id))} className="flex items-center gap-3 p-3">
                      <Chest state={mp.state} size={52} grand={m.isGrand} />
                      <span className="min-w-0 flex-1"><span className="block truncate font-display font-extrabold text-forest">{m.rewardName || m.title}</span><span className="block text-xs text-ink-soft">بعد {hadithCount(m.requiredCount)} · {REWARD_STATE_LABEL[mp.state]}</span></span>
                      <ChevronLeft className="text-ink-soft" />
                    </Card>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </Screen>
  )
}
