import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BookOpen, Check, EyeOff, Globe2, ListChecks, Lightbulb, Shuffle, SkipForward, Target } from 'lucide-react'
import type { RecallVerdict, UnderstandingVerdict } from '@/domain/types'
import { HADITHS, TOTAL, WORLDS, hadith, worldOf } from '@/content'
import { get, isMemorized, isStarted, nextHadith } from '@/engines/progress'
import { useStore } from '@/store'
import { Guide } from '@/art/Guide'
import { HadithParts } from '@/ui/hadith'
import { Button, Chip, ProgressBar, Sheet, Tag, TextInput } from '@/ui/kit'
import { R } from '@/routes'
import { ar, cn, hadithCount, shuffle } from '@/lib/util'
import { ChildTabs, ChoiceList, NoChild, PScreen, Panel, RECALL, UNDERSTANDING, recallLabel, understandingLabel, useFamily } from './common'

type Mode = 'one' | 'selected' | 'world' | 'random' | 'understanding' | 'full'
interface Result { hadith: number; recall?: RecallVerdict; understanding?: UnderstandingVerdict; skipped?: boolean }
interface Session { mode: Mode; list: number[]; index: number; results: Result[] }

/** «اختبر طفلك» — a fast, face-to-face assessment. The parent holds the text; the child recites. */
export function TestMode() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const { child, map } = useFamily()
  const verdict = useStore((s) => s.parentVerdict)
  const preset = Number(params.get('h'))
  const [session, setSession] = useState<Session | null>(() => (preset >= 1 && preset <= TOTAL ? { mode: 'one', list: [preset], index: 0, results: [] } : null))
  const [picker, setPicker] = useState<null | 'one' | 'selected'>(null)
  const [chosen, setChosen] = useState<number[]>([])
  const [worldId, setWorldId] = useState<number | null>(null)
  const [recall, setRecall] = useState<RecallVerdict | undefined>()
  const [understanding, setUnderstanding] = useState<UnderstandingVerdict | undefined>()
  const [note, setNote] = useState('')
  const memorized = useMemo(() => HADITHS.filter((h) => isMemorized(get(map, h.number))).map((h) => h.number), [map])
  const started = useMemo(() => HADITHS.filter((h) => isStarted(get(map, h.number))).map((h) => h.number), [map])
  if (!child) return <NoChild />

  const currentWorld = worldOf(nextHadith(map, child.plan))
  const world = WORLDS.find((w) => w.id === worldId) ?? currentWorld
  const begin = (mode: Mode, list: number[]) => { if (list.length) { setSession({ mode, list, index: 0, results: [] }); setRecall(undefined); setUnderstanding(undefined); setNote('') } }

  // ───────────────────────── Setup
  if (!session) {
    const worldList = HADITHS.filter((h) => h.number >= world.from && h.number <= world.to).map((h) => h.number)
    const modes: { id: Mode; icon: React.ReactNode; title: string; hint: string; disabled?: boolean; go: () => void }[] = [
      { id: 'one', icon: <Target size={20} />, title: 'حديث واحد', hint: 'اختر حديثًا وابدأ فورًا', go: () => setPicker('one') },
      { id: 'selected', icon: <ListChecks size={20} />, title: 'أحاديث أختارها', hint: 'حدّد أكثر من حديث', go: () => { setChosen([]); setPicker('selected') } },
      { id: 'world', icon: <Globe2 size={20} />, title: `عالم «${world.name}»`, hint: `الأحاديث ${ar(world.from)}–${ar(world.to)}`, go: () => begin('world', worldList) },
      { id: 'random', icon: <Shuffle size={20} />, title: 'اختبار حفظ عشوائي', hint: memorized.length ? `حتى ٥ من ${hadithCount(memorized.length)} محفوظة` : 'يتاح بعد حفظ أول حديث', disabled: !memorized.length, go: () => begin('random', shuffle(memorized, Date.now() % 997).slice(0, 5)) },
      { id: 'understanding', icon: <Lightbulb size={20} />, title: 'تقييم الفهم', hint: started.length ? `حوار عن معاني ${hadithCount(started.length)} بدأها` : 'يتاح بعد بدء أول حديث', disabled: !started.length, go: () => begin('understanding', started) },
      { id: 'full', icon: <BookOpen size={20} />, title: 'المجموعة كاملة', hint: 'الأحاديث الـ٤٢ بالترتيب، ويمكن التوقف في أي وقت', go: () => begin('full', HADITHS.map((h) => h.number)) },
    ]
    return (
      <PScreen title="اختبر طفلك" subtitle="جلسة قصيرة وجهًا لوجه">
        <ChildTabs className="mb-3" />
        <div className="mb-3 flex items-center gap-3 rounded-3xl bg-paper p-3 shadow-card">
          <Guide mood="listen" size={64} />
          <p className="text-sm leading-relaxed text-forest">اجلس مع {child.name} في مكان هادئ. النص يظهر لك أنت، وهو يسمّع من حفظه. ضغطة واحدة تسجّل ما سمعت.</p>
        </div>
        <div className="space-y-2">
          {modes.map((m) => (
            <button key={m.id} disabled={m.disabled} onClick={m.go} className="flex min-h-16 w-full items-center gap-3 rounded-3xl bg-paper p-3 text-start shadow-card transition active:scale-[0.99] disabled:opacity-50">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-mint text-forest">{m.icon}</span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-forest">{m.title}</span><span className="block text-xs text-ink-soft">{m.hint}</span></span>
            </button>
          ))}
        </div>
        <p className="mb-1 mt-4 px-1 text-xs font-semibold text-ink-soft">اختبار عالم آخر</p>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {WORLDS.map((w) => <Chip key={w.id} active={w.id === world.id} onClick={() => setWorldId(w.id)}>{w.name}</Chip>)}
        </div>

        <Sheet open={picker !== null} onClose={() => setPicker(null)} title={picker === 'one' ? 'اختر حديثًا' : 'اختر الأحاديث'} tall>
          <div className="grid grid-cols-2 gap-2 pb-3">
            {HADITHS.map((h) => {
              const on = chosen.includes(h.number)
              const mem = isMemorized(get(map, h.number))
              return (
                <button key={h.number} aria-pressed={picker === 'selected' ? on : undefined} onClick={() => (picker === 'one' ? (setPicker(null), begin('one', [h.number])) : setChosen(on ? chosen.filter((x) => x !== h.number) : [...chosen, h.number].sort((a, b) => a - b)))} className={cn('flex min-h-12 items-center gap-2 rounded-2xl border-2 px-3 text-start text-sm transition', on ? 'border-forest bg-mint font-semibold text-forest' : 'border-cream-deep bg-paper text-forest')}>
                  <span className="font-display font-extrabold">{ar(h.number)}</span>
                  <span className="min-w-0 flex-1 truncate">{h.title}</span>
                  {mem && <Check size={14} className="shrink-0 text-emerald" aria-label="محفوظ" />}
                </button>
              )
            })}
          </div>
          {picker === 'selected' && <div className="sticky bottom-0 bg-cream pb-1 pt-2"><Button block disabled={!chosen.length} onClick={() => { setPicker(null); begin('selected', chosen) }}>ابدأ بـ{hadithCount(chosen.length)}</Button></div>}
        </Sheet>
      </PScreen>
    )
  }

  // ───────────────────────── Summary
  if (session.index >= session.list.length) {
    const assessed = session.results.filter((r) => !r.skipped)
    const approved = assessed.filter((r) => r.recall === 'accurate' || r.recall === 'minor').length
    return (
      <PScreen title="خلاصة الجلسة" subtitle={`${child.name} · ${hadithCount(assessed.length)} قُيّمت`} back={R.parent}>
        <div className="grid place-items-center gap-2 py-4 text-center">
          <Guide mood="cheer" size={104} />
          <p className="font-display text-xl font-extrabold text-forest">جلسة مباركة</p>
          <p className="max-w-xs text-sm leading-relaxed text-ink-soft">{assessed.length === 0 ? 'لم يُسجَّل تقييم في هذه الجلسة.' : `حُدّث تقدم ${child.name} فورًا${approved ? `، واعتُمد حفظ ${hadithCount(approved)}` : ''}.`}</p>
        </div>
        <Panel title="ما سُجِّل">
          <ul className="divide-y divide-cream-deep">
            {session.results.map((r) => (
              <li key={r.hadith} className="py-2">
                <button onClick={() => nav(R.p.hadith(r.hadith))} className="w-full text-start">
                  <span className="block text-sm font-bold text-forest">الحديث {ar(r.hadith)}: {hadith(r.hadith).title}</span>
                  <span className="block text-xs text-ink-soft">{r.skipped ? 'تُجووز دون تقييم' : [r.recall && `الحفظ: ${recallLabel(r.recall)}`, r.understanding && `الفهم: ${understandingLabel(r.understanding)}`].filter(Boolean).join(' · ')}</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="grid gap-2">
          <Button tone="forest" onClick={() => setSession(null)}>جلسة جديدة</Button>
          <Button tone="cream" onClick={() => nav(R.p.matrix)}>جدول الأحاديث</Button>
          <Button tone="ghost" onClick={() => nav(R.parent)}>لوحة المتابعة</Button>
        </div>
      </PScreen>
    )
  }

  // ───────────────────────── One hadith at a time
  const n = session.list[session.index]
  const h = hadith(n)
  const onlyUnderstanding = session.mode === 'understanding'
  const canSave = onlyUnderstanding ? !!understanding : !!recall || !!understanding
  const advance = (result: Result) => { setSession({ ...session, index: session.index + 1, results: [...session.results, result] }); setRecall(undefined); setUnderstanding(undefined); setNote('') }
  const save = () => {
    verdict(n, null, { recall: onlyUnderstanding ? undefined : recall, understanding, note: note.trim() || undefined })
    advance({ hadith: n, recall: onlyUnderstanding ? undefined : recall, understanding })
  }
  const last = session.index === session.list.length - 1

  return (
    <PScreen
      title={onlyUnderstanding ? 'تقييم الفهم' : 'جلسة تسميع'}
      subtitle={`${ar(session.index + 1)} من ${ar(session.list.length)} · ${child.name}`}
      back={false}
      right={<button onClick={() => setSession({ ...session, index: session.list.length })} className="min-h-11 rounded-full bg-white/10 px-4 text-xs font-semibold text-cream">إنهاء</button>}
      footer={
        <div className="flex gap-2">
          <Button tone="cream" icon={<SkipForward size={18} className="-scale-x-100" />} onClick={() => advance({ hadith: n, skipped: true })}>تخطَّ</Button>
          <Button className="flex-1" size="lg" tone="forest" disabled={!canSave} onClick={save}>{last ? 'سجّل وأنهِ' : 'سجّل والتالي'}</Button>
        </div>
      }
    >
      <ProgressBar value={session.index / session.list.length} className="mb-3" tone="sun" label="تقدم الجلسة" />
      <div className="mb-3 flex items-center gap-2 rounded-2xl bg-forest px-3 py-2 text-xs font-semibold text-cream"><EyeOff size={16} className="shrink-0 text-sun" aria-hidden />هذه الشاشة لك. أبعدها عن نظر {child.name} وهو يسمّع.</div>

      <Panel title={`الحديث ${ar(n)}: ${h.title}`} hint={onlyUnderstanding ? 'اسأله عن المعنى بكلماته.' : `قل له: سمّع لي حديث «${h.title}».`} action={<Tag kind="verified" />}>
        <HadithParts h={h} scope="full" size="sm" />
        {child.plan.scope === 'main' && !onlyUnderstanding && <p className="mt-2 text-xs text-ink-soft">المطلوب بحسب خطتكم: «نص الحديث» فقط، دون الراوي والتخريج.</p>}
      </Panel>

      {!onlyUnderstanding && (
        <Panel title="ماذا سمعت؟"><ChoiceList value={recall} onChange={setRecall} options={RECALL} columns={2} /></Panel>
      )}
      <Panel title="الفهم" hint={onlyUnderstanding ? undefined : 'اختياري'}>
        {h.education ? (
          <ul className="mb-2 space-y-1 text-sm leading-relaxed text-forest">{h.education.discussion.slice(0, 2).map((q) => <li key={q}>• {q}</li>)}</ul>
        ) : (
          <p className="mb-2 text-sm leading-relaxed text-forest">• هل تستطيع أن تخبرني عن معنى هذا الحديث بكلماتك؟<br />• اختر موقفًا تستطيع فيه تطبيق ما تعلمته.</p>
        )}
        <ChoiceList value={understanding} onChange={setUnderstanding} options={UNDERSTANDING} columns={2} />
      </Panel>
      <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="ملاحظة اختيارية" aria-label="ملاحظة اختيارية" />
      <p className="mt-2 px-1 text-[0.7rem] leading-relaxed text-ink-soft">نقيّم الحفظ والفهم التعليمي فقط. التوصية بمزيد من التدريب لا تسحب إنجازًا سابقًا ولا مكافأة مستحقة.</p>
    </PScreen>
  )
}
