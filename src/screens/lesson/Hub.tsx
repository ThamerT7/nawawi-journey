import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { BookOpen, Check, ChevronLeft, Heart, Info, Trophy, Users, Volume2 } from 'lucide-react'
import { CONTENT_META, DIFFICULTY_LABEL, HADITHS, THEMES, hadith, hasAudio, worldOf } from '@/content'
import { useActiveChild, useHadithProgress, useNow, useStore } from '@/store'
import { STEPS, nextStep, remaining, statusOf, stepsDone } from '@/engines/progress'
import { R } from '@/routes'
import { ar, cn, relDay } from '@/lib/util'
import { DimRow, HadithParts, StatusBadge } from '@/ui/hadith'
import { HadithIcon } from '@/ui/HadithIcon'
import { Button, Card, Chip, IconButton, Notice, Screen, SectionTitle, Sheet, Tag } from '@/ui/kit'
import { STEP_ICON } from './shared'

/** A hadith station: the verified text, where the child stands, and the eight-step mini journey. */
export function HadithHub() {
  const { n } = useParams()
  const nav = useNavigate()
  const child = useActiveChild()
  const num = Number(n)
  const p = useHadithProgress(num)
  const now = useNow()
  const toggleFavorite = useStore((s) => s.toggleFavorite)
  const [reading, setReading] = useState(false)
  if (!child || !(num >= 1 && num <= HADITHS.length)) return <Navigate to={R.map} replace />
  const h = hadith(num)
  const w = worldOf(num)
  const next = nextStep(p)
  const left = remaining(p, child.plan, h)
  const status = statusOf(p, child.plan, h, now)
  const sessions = h.sessions.length

  return (
    <Screen
      back={R.map}
      title={`الحديث ${ar(num)}`}
      subtitle={`${w.name} · العالم ${ar(w.id)}`}
      right={<IconButton label={p.favorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'} onClick={() => toggleFavorite(num)} className="text-coral"><Heart size={20} fill={p.favorite ? 'currentColor' : 'none'} /></IconButton>}
      footer={<Button block size="lg" onClick={() => nav(R.step(num, next ?? 'recite'))}>{stepsDone(p) === 0 ? 'ابدأ المحطة' : next ? `تابع: ${STEPS.find((s) => s.id === next)!.label}` : 'سمّع مرة أخرى'}</Button>}
    >
      {/* hero */}
      <div className="relative overflow-hidden rounded-[2rem] bg-forest p-5 text-cream shadow-card">
        <div className="pointer-events-none absolute -left-10 -top-10 size-40 rounded-full bg-emerald/40 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 right-6 size-36 rounded-full bg-sun/20 blur-2xl" />
        <div className="relative flex items-start gap-3">
          <span className="grid size-16 shrink-0 place-items-center rounded-3xl bg-sun text-forest"><HadithIcon name={h.icon} size={30} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[1.7rem] font-extrabold leading-tight">{h.title}</h2>
            <p className="mt-0.5 text-sm text-cream/75">الراوي: {h.narrator}</p>
          </div>
        </div>
        <div className="relative mt-4 flex flex-wrap items-center gap-2">
          <StatusBadge status={status} />
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">{DIFFICULTY_LABEL[h.difficulty]} · نحو {ar(h.minutes)} دقيقة</span>
          {sessions > 1 && <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">{ar(sessions)} جلسات حفظ</span>}
        </div>
        <button onClick={() => setReading(true)} className="relative mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-cream font-display font-bold text-forest active:scale-[0.99]"><BookOpen size={18} />اقرأ الحديث كاملًا</button>
      </div>

      {h.parentGuidance && (
        <Notice kind="demo" title="تعلّم هذا الحديث مع أحد والديك" className="mt-3">في هذا الحديث ألفاظ تحتاج إلى شرح من والديك أو معلمك.</Notice>
      )}

      {/* listen, then the meanings contest */}
      <button onClick={() => nav(R.quiz(num))} className="edge mt-3 flex w-full items-center gap-3 rounded-3xl bg-sun p-3 text-start text-forest [--edge:#c9962d]">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-forest text-sun"><Trophy size={26} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-xl font-extrabold leading-tight">مسابقة المعاني</span>
          <span className="flex items-center gap-1 text-sm font-medium text-forest/80">{hasAudio(num) && <Volume2 size={14} />}{hasAudio(num) ? 'استمع للحديث ثم اجمع النجوم' : 'اقرأ الحديث ثم اجمع النجوم'}{h.meaningQuiz.length === 0 && ' · من نص الحديث'}</span>
        </span>
        {p.understanding.passed && <span className="rounded-full bg-forest px-2.5 py-1 text-xs font-bold text-sun">اجتزتها</span>}
        <ChevronLeft />
      </button>

      {/* four dimensions */}
      <Card className="mt-3">
        <div className="flex items-center justify-between">
          <p className="font-display font-extrabold text-forest">أين وصلت؟</p>
          <DimRow p={p} h={h} now={now} size={34} showLabel />
        </div>
        {p.retention.dueAt && <p className="mt-2 text-xs text-ink-soft">المراجعة القادمة: {p.retention.dueAt <= now ? 'حان وقتها' : relDay(p.retention.dueAt, now)}</p>}
        {left.length > 0 && stepsDone(p) > 0 && (
          <ul className="mt-3 space-y-1 border-t border-cream-deep pt-2 text-sm text-ink-soft">
            <li className="font-semibold text-forest">بقي لإتمام المحطة:</li>
            {left.map((t) => <li key={t} className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-sun-deep" />{t}</li>)}
          </ul>
        )}
        {left.length === 0 && stepsDone(p) > 0 && <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-deep"><Check size={16} />أتممت هذه المحطة. زُرها متى شئت للمراجعة.</p>}
      </Card>

      {/* the eight steps as a small winding path */}
      <SectionTitle hint="ثماني خطوات صغيرة، بالترتيب الذي يناسبك">طريق المحطة</SectionTitle>
      <ol className="relative">
        <span className="absolute bottom-8 right-[1.85rem] top-8 w-0 border-r-[3px] border-dashed border-sun-deep/50" aria-hidden />
        {STEPS.map((s, i) => {
          const I = STEP_ICON[s.id]
          const done = !!p.steps[s.id]
          const isNext = s.id === next
          return (
            <li key={s.id} className={cn('relative mb-2', i % 2 ? 'pr-0' : '')}>
              <button onClick={() => nav(R.step(num, s.id))} className={cn('flex w-full items-center gap-3 rounded-3xl p-2.5 text-start transition active:scale-[0.99]', isNext ? 'bg-paper shadow-card ring-2 ring-sun' : 'bg-transparent')}>
                <span className={cn('relative z-10 grid size-[3.7rem] shrink-0 place-items-center rounded-full border-[3px]', done ? 'border-forest bg-emerald text-white' : isNext ? 'border-sun-deep bg-sun text-forest' : 'border-cream-deep bg-paper text-ink-soft')}>
                  <I size={24} />
                  {done && <span className="absolute -bottom-1 -left-1 grid size-6 place-items-center rounded-full border-2 border-cream bg-forest text-sun"><Check size={12} /></span>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.68rem] font-semibold text-ink-soft">الخطوة {ar(i + 1)}</span>
                  <span className="block font-display text-lg font-extrabold leading-tight text-forest">{s.label}</span>
                  <span className="block text-xs text-ink-soft">{s.verb}</span>
                </span>
                {isNext && <span className="rounded-full bg-forest px-3 py-1 text-xs font-bold text-sun">التالي</span>}
              </button>
            </li>
          )
        })}
      </ol>

      {h.themes.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {h.themes.map((t) => <Chip key={t}><span className="size-2 rounded-full" style={{ background: THEMES[t].color }} />{THEMES[t].label}</Chip>)}
          <Tag kind="demo">تصنيف تجريبي</Tag>
        </div>
      )}
      {child.age <= 8 && <p className="mt-4 flex items-center gap-2 rounded-2xl bg-lavender-soft p-3 text-sm text-forest"><Users size={18} className="shrink-0" />في هذا العمر يكون التعلّم أجمل مع أحد الوالدين: يقرأ لك وتردد خلفه.</p>}

      <Sheet open={reading} onClose={() => setReading(false)} title={h.title} tall>
        <div className="mb-3 flex flex-wrap gap-1.5">
          <Tag kind="verified">نص مطابق آليًا لمصدرين رقميين</Tag>
          <Tag kind="demo">بانتظار مراجعة مختص على طبعة محققة</Tag>
        </div>
        <div className="rounded-3xl bg-paper p-4 shadow-card"><HadithParts h={h} scope="full" size="md" /></div>
        <div className="mt-3 space-y-2 rounded-3xl bg-paper p-4 text-sm text-ink-soft shadow-card">
          <p className="flex items-center gap-2 font-display font-bold text-forest"><Info size={16} />عن هذا النص</p>
          <p>الراوي: <b className="text-forest">{h.narrator}</b></p>
          {h.books.length > 0 && <p>المصادر المذكورة في التخريج: <b className="text-forest">{h.books.join('، ')}</b></p>}
          {h.editorialRefs.length > 0 && <p>إحالة تحريرية في المصدر: {h.editorialRefs.join('؛ ')}</p>}
          <p>درجة الحديث وملاحظات أهل العلم: كما وردت في التخريج أعلاه. الملاحظات العلمية الإضافية تُضاف بعد المراجعة.</p>
          <p className="text-xs">{CONTENT_META.edition}</p>
        </div>
      </Sheet>
    </Screen>
  )
}
