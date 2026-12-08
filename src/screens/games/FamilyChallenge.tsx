import { useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, Eye, HeartHandshake, MessageCircleHeart, UserRound } from 'lucide-react'
import { HADITHS, hadith as getHadith, scopeSegments } from '@/content'
import { get, isMemorized, isStarted, nextHadith } from '@/engines/progress'
import { useActiveChild, useProgressMap, useStore } from '@/store'
import { Button, Empty, ProgressBar, Screen, Tag } from '@/ui/kit'
import { Words } from '@/ui/hadith'
import { Avatar } from '@/art/Avatar'
import { Guide, GuideSays } from '@/art/Guide'
import { ar, cn } from '@/lib/util'
import { R } from '@/routes'
import { windowOf } from './builders'
import { GUIDE } from '@/content/speech-static'

const GENERIC_PROMPTS = ['هل تستطيع أن تخبر والديك عن معنى هذا الحديث؟', 'اختر موقفًا تستطيع فيه تطبيق ما تعلمته.']

/**
 * تحدي العائلة — parent and child recite one hadith together, turn by turn.
 * Cooperative by design: there is one shared path and no score for either side.
 */
export function FamilyChallenge() {
  const nav = useNavigate()
  const child = useActiveChild()
  const map = useProgressMap()
  const parentName = useStore((s) => s.parent.name)
  const logActivity = useStore((s) => s.logActivity)
  const [n, setN] = useState<number | null>(null)
  const [turn, setTurn] = useState(0)
  const [shown, setShown] = useState(false)
  const [hint, setHint] = useState(false)
  const [stage, setStage] = useState<'pick' | 'play' | 'talk' | 'done'>('pick')
  const [childStarts, setChildStarts] = useState(true)

  const h = n ? getHadith(n) : null
  const scope = child?.plan.scope ?? 'main'
  const segs = useMemo(() => (h ? windowOf(scopeSegments(h, scope), 8, 0) : []), [h, scope])
  if (!child) return <Navigate to={R.map} replace />

  const next = nextHadith(map, child.plan)
  const options = HADITHS.filter((x) => isMemorized(get(map, x.number)) || (x.number === next && isStarted(get(map, x.number))))
  const childTurn = (turn % 2 === 0) === childStarts
  const who = childTurn ? child.name : parentName
  const other = childTurn ? parentName : child.name
  const face = (isChild: boolean, size = 44) => isChild
    ? <Avatar id={child.avatar} size={size} />
    : <span className="grid shrink-0 place-items-center rounded-full bg-lavender-soft text-[#5b4bb0]" style={{ width: size, height: size }}><UserRound size={size * 0.55} aria-hidden /></span>

  const begin = (num: number) => { setN(num); setTurn(0); setShown(false); setHint(false); setStage('play') }
  const advance = () => {
    if (turn + 1 < segs.length) { setTurn(turn + 1); setShown(false); setHint(false) } else setStage('talk')
  }
  const finish = () => { if (n) logActivity('family', n, 'family-challenge'); setStage('done') }

  if (stage === 'pick') {
    return (
      <Screen title="تحدي العائلة" subtitle="نسمّع معًا بالتناوب" back>
        <GuideSays mood="wave" className="mb-3">{GUIDE.familyStart}</GuideSays>
        {options.length === 0 ? (
          <Empty title="نحتاج حديثًا محفوظًا أولًا" art={<Guide mood="think" size={96} />}>
            <p className="mb-3">حين يحفظ {child.name} أول حديث يُفتح هذا التحدي.</p>
            <Button onClick={() => nav(R.hadith(next))}>اذهب إلى المحطة الحالية</Button>
          </Empty>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-paper p-3 shadow-card">
              <span className="text-sm font-semibold text-forest">من يبدأ؟</span>
              <div className="flex gap-2">
                {[true, false].map((c) => (
                  <button key={String(c)} aria-pressed={childStarts === c} onClick={() => setChildStarts(c)} className={cn('flex min-h-11 items-center gap-2 rounded-full border-2 py-1 pe-3 ps-1 text-sm font-semibold transition', childStarts === c ? 'border-emerald bg-mint text-forest' : 'border-cream-deep text-ink-soft')}>
                    {face(c, 32)}{c ? child.name : parentName}
                  </button>
                ))}
              </div>
            </div>
            <p className="mb-2 px-1 text-sm font-semibold text-forest">اختارا حديثًا</p>
            <div className="space-y-2.5">
              {options.map((x) => (
                <button key={x.number} onClick={() => begin(x.number)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-paper px-3 text-start shadow-card active:scale-[0.985]">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint font-display font-extrabold text-forest">{ar(x.number)}</span>
                  <span className="min-w-0 flex-1 truncate font-display font-bold text-forest">{x.title}</span>
                  {!isMemorized(get(map, x.number)) && <span className="shrink-0 text-xs font-semibold text-sun-deep">قيد الحفظ</span>}
                  <ChevronLeft size={16} className="shrink-0 text-ink-soft" aria-hidden />
                </button>
              ))}
            </div>
          </>
        )}
      </Screen>
    )
  }

  if (!h) return <Navigate to={R.familyChallenge} replace />

  if (stage === 'play') {
    const seg = h.segments[segs[turn]]
    return (
      <Screen title="تحدي العائلة" subtitle={`الحديث ${ar(h.number)} · ${h.title}`} back={() => setStage('pick')}>
        <div className="space-y-4 pt-1">
          <div className="flex items-center gap-3">
            <ProgressBar value={(turn + (shown ? 1 : 0)) / segs.length} tone="sun" className="flex-1" label="ما قطعناه معًا" />
            <span className="shrink-0 text-xs font-semibold text-ink-soft">قطعنا معًا {ar(turn + (shown ? 1 : 0))} من {ar(segs.length)}</span>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={turn} initial={{ opacity: 0, x: childTurn ? 24 : -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="rounded-3xl bg-paper p-4 shadow-card">
              <div className="flex items-center gap-3">
                {face(childTurn, 52)}
                <div>
                  <p className="font-display text-xl font-extrabold text-forest">دور {who}</p>
                  <p className="text-sm text-ink-soft">{turn === 0 ? 'ابدأ الحديث من حفظك' : 'أكمل من حيث توقف رفيقك'}</p>
                </div>
              </div>
              <div className={cn('mt-3 rounded-2xl p-4', shown ? 'bg-mint' : 'border-2 border-dashed border-forest/15 bg-cream')}>
                {shown ? (
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hadith text-2xl font-bold text-forest" dir="rtl" lang="ar">{seg.text}</motion.p>
                ) : hint ? (
                  <Words text={seg.text} firstOnly className="text-2xl text-forest" />
                ) : (
                  <p className="py-3 text-center text-sm font-medium leading-relaxed text-ink-soft">المقطع مخفي. {who} يسمّعه بصوته، و{other} يتابع ويساعد إن احتاج.</p>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
          {!shown ? (
            <div className="flex gap-2">
              {!hint && <Button tone="cream" icon={<HeartHandshake size={18} />} onClick={() => setHint(true)}>ساعده بأول كلمة</Button>}
              <Button className="flex-1" tone="sun" icon={<Eye size={18} />} onClick={() => setShown(true)}>أظهر المقطع</Button>
            </div>
          ) : (
            <Button block size="lg" onClick={advance}>{turn + 1 < segs.length ? `التالي: دور ${other}` : 'وصلنا معًا إلى آخره'}</Button>
          )}
          <Tag kind="verified" />
        </div>
      </Screen>
    )
  }

  if (stage === 'talk') {
    const prompts = h.education?.discussion ?? GENERIC_PROMPTS
    return (
      <Screen title="نتحاور قليلًا" subtitle={`الحديث ${ar(h.number)} · ${h.title}`} back={() => setStage('play')}
        footer={<Button block size="lg" onClick={finish}>أنهينا التحدي معًا</Button>}>
        <GuideSays mood="listen" className="mb-3">{GUIDE.familyTalk}</GuideSays>
        {h.education && <Tag kind="demo" className="mb-2" />}
        <ul className="space-y-2.5">
          {prompts.map((p) => (
            <li key={p} className="flex gap-3 rounded-2xl bg-paper p-4 shadow-card">
              <MessageCircleHeart size={22} className="mt-0.5 shrink-0 text-coral" aria-hidden />
              <span className="font-medium leading-relaxed text-forest">{p}</span>
            </li>
          ))}
        </ul>
      </Screen>
    )
  }

  return (
    <Screen title="تحدي العائلة" back={R.games}>
      <div className="grid place-items-center gap-4 pt-6 text-center">
        <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 170, damping: 13 }} className="flex items-center gap-3">
          {face(true, 76)}
          <HeartHandshake size={34} className="text-coral" aria-hidden />
          {face(false, 76)}
        </motion.div>
        <p className="font-display text-2xl font-extrabold text-forest">أتممتما «{h.title}» معًا</p>
        <p className="max-w-xs text-sm leading-relaxed text-ink-soft">وقت جميل قضيتماه مع حديث رسول الله ﷺ. سُجّلت هذه الجلسة في مشاركة الأسرة.</p>
        <div className="mt-2 w-full space-y-2">
          <Button block size="lg" onClick={() => setStage('pick')}>حديث آخر معًا</Button>
          <Button block tone="cream" onClick={() => nav(R.map)}>عودة إلى طريقي</Button>
        </div>
      </div>
    </Screen>
  )
}
