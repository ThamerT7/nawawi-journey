import type { ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { RecallVerdict, RecitationAttempt, UnderstandingVerdict } from '@/domain/types'
import { useActiveChild, useMilestones, useNow, useProgressMap, useStore } from '@/store'
import { Avatar } from '@/art/Avatar'
import { Screen } from '@/ui/kit'
import { R } from '@/routes'
import { ar, cn } from '@/lib/util'

// ───────────────────────── Shared wording
export const RECALL: { value: RecallVerdict; label: string; hint: string; good: boolean }[] = [
  { value: 'accurate', label: 'تسميع كامل ودقيق', hint: 'يُعتمد الحفظ', good: true },
  { value: 'minor', label: 'بمساعدة يسيرة', hint: 'يُعتمد الحفظ مع مراجعة قريبة', good: true },
  { value: 'substantial', label: 'بمساعدة كبيرة', hint: 'نوصي بمزيد من التدريب', good: false },
  { value: 'incomplete', label: 'لم يكتمل بعد', hint: 'نوصي بمزيد من التدريب', good: false },
]
export const UNDERSTANDING: { value: UnderstandingVerdict; label: string; hint: string }[] = [
  { value: 'shown', label: 'أظهر الفهم', hint: 'شرح المعنى بكلماته' },
  { value: 'needs', label: 'يحتاج إلى مزيد من الشرح', hint: 'نعود للمعنى معًا' },
]
export const recallLabel = (v?: RecallVerdict) => RECALL.find((r) => r.value === v)?.label ?? '—'
export const understandingLabel = (v?: UnderstandingVerdict) => UNDERSTANDING.find((r) => r.value === v)?.label ?? 'لم يُقيَّم بعد'
export const SELF_RATING: Record<RecitationAttempt['selfRating'], string> = { all: 'قال إنه تذكّره كله', most: 'قال إنه تذكّر معظمه', some: 'قال إنه تذكّر بعضه' }
export const ATTEMPT_STATUS: Record<RecitationAttempt['status'], string> = { pending: 'بانتظار استماعك', approved: 'معتمد', practice: 'أُوصي بمزيد من التدريب' }
export const years = (n: number) => `${ar(n)} ${n >= 3 && n <= 10 ? 'سنوات' : 'سنة'}`
export const fmtDateTime = (t: number) => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(t)

/** Everything a parent screen needs about the active child. */
export function useFamily() {
  const child = useActiveChild()
  const map = useProgressMap()
  const milestones = useMilestones()
  const now = useNow()
  const activity = useStore((s) => s.activity)
  return { child, map, milestones, now, activity }
}
export const NoChild = () => <Navigate to={R.p.children} replace />

// ───────────────────────── Scaffold: forest header, calm cream body
interface PScreenProps { title: ReactNode; subtitle?: ReactNode; back?: boolean | string; right?: ReactNode; footer?: ReactNode; children: ReactNode; bodyClassName?: string }
export function PScreen({ title, subtitle, back = R.parent, right, footer, children, bodyClassName }: PScreenProps) {
  const nav = useNavigate()
  return (
    <Screen
      tone="cream"
      footer={footer}
      bodyClassName={cn('pt-4', bodyClassName)}
      header={
        <header className="no-print z-10 shrink-0 rounded-b-[1.75rem] bg-forest px-3 pb-4 pt-[max(0.75rem,env(safe-area-inset-top))] text-cream shadow-soft">
          <div className="flex items-center gap-2">
            {back && (
              <button aria-label="رجوع" onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))} className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-cream transition active:scale-95">
                <ChevronRight size={22} />
              </button>
            )}
            <div className="min-w-0 flex-1 ps-1">
              <p className="text-[0.68rem] font-semibold text-sun">رفيق الطريق</p>
              <h1 className="truncate text-xl font-extrabold leading-tight">{title}</h1>
              {subtitle && <p className="truncate text-xs text-cream/70">{subtitle}</p>}
            </div>
            {right}
          </div>
        </header>
      }
    >
      {children}
    </Screen>
  )
}

/** Titled paper panel. */
export function Panel({ title, hint, action, children, className }: { title?: ReactNode; hint?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('mb-3 rounded-3xl bg-paper p-4 shadow-card', className)}>
      {(title || action) && (
        <div className="mb-2 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-base font-bold leading-tight text-forest">{title}</h2>}
            {hint && <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** Navigation row with icon, hint and an optional count badge. */
export function NavRow({ icon, title, hint, to, onClick, badge, className }: { icon: ReactNode; title: string; hint?: string; to?: string; onClick?: () => void; badge?: ReactNode; className?: string }) {
  const nav = useNavigate()
  return (
    <button onClick={onClick ?? (() => to && nav(to))} className={cn('flex min-h-14 w-full items-center gap-3 rounded-2xl px-2 py-2 text-start transition active:bg-mint/60', className)}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-forest">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-forest">{title}</span>
        {hint && <span className="block truncate text-xs text-ink-soft">{hint}</span>}
      </span>
      {badge !== undefined && badge !== null && badge !== 0 && <span className="grid min-w-7 place-items-center rounded-full bg-coral px-2 py-0.5 text-xs font-bold text-white">{badge}</span>}
      <ChevronLeft size={18} className="shrink-0 text-ink-soft/60" aria-hidden />
    </button>
  )
}

/** Child selector. Each child is an independent journey; nothing here compares siblings. */
export function ChildTabs({ className }: { className?: string }) {
  const children = useStore((s) => s.children)
  const active = useStore((s) => s.activeChildId)
  const setActive = useStore((s) => s.setActiveChild)
  if (children.length < 2) return null
  return (
    <div className={cn('no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1', className)} role="tablist" aria-label="اختيار الطفل">
      {children.map((c) => (
        <button key={c.id} role="tab" aria-selected={c.id === active} onClick={() => setActive(c.id)} className={cn('flex min-h-12 shrink-0 items-center gap-2 rounded-full py-1 pe-4 ps-1 text-sm font-semibold transition', c.id === active ? 'bg-forest text-cream' : 'bg-paper text-forest shadow-card')}>
          <Avatar id={c.avatar} size={38} />
          {c.name}
        </button>
      ))}
    </div>
  )
}

/** Large one-tap choice list used for recall and understanding verdicts. */
export function ChoiceList<T extends string>({ value, onChange, options, columns = 1 }: { value: T | undefined; onChange: (v: T) => void; options: { value: T; label: string; hint?: string; good?: boolean }[]; columns?: 1 | 2 }) {
  return (
    <div className={cn('grid gap-2', columns === 2 && 'grid-cols-2')} role="radiogroup">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)} className={cn('flex min-h-14 items-center gap-3 rounded-2xl border-2 px-3 py-2 text-start transition active:scale-[0.99]', on ? 'border-forest bg-mint' : 'border-cream-deep bg-paper')}>
            <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border-2', on ? 'border-forest bg-forest' : 'border-forest/30')}>{on && <span className="size-2 rounded-full bg-sun" />}</span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-forest">{o.label}</span>
              {o.hint && <span className="block text-xs text-ink-soft">{o.hint}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
