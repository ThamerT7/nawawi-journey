import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Backpack, Gem, Lock, Puzzle, Route, Signpost, UserPlus } from 'lucide-react'
import { useActiveChild, useNow, useProgressMap, useStore } from '@/store'
import { dueHadiths } from '@/engines/srs'
import { counts } from '@/engines/progress'
import { R } from '@/routes'
import { AGE_BAND_LABEL, ageBand, ar, cn } from '@/lib/util'
import { Avatar } from '@/art/Avatar'
import { Button, Sheet } from '@/ui/kit'

const TABS = [
  { to: R.map, label: 'طريقي', icon: Route },
  { to: R.library, label: 'محطاتي', icon: Signpost },
  { to: R.games, label: 'تحدياتي', icon: Puzzle },
  { to: R.review, label: 'زاد الطريق', icon: Backpack },
  { to: R.treasures, label: 'كنوزي', icon: Gem },
]

export function TabBar() {
  const map = useProgressMap()
  const now = useNow()
  const due = dueHadiths(map, now).length
  return (
    <nav className="no-print relative z-20 shrink-0 bg-paper px-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-1px_0_var(--color-cream-deep),0_-14px_30px_-18px_rgb(12_47_40/.45)]" aria-label="التنقل الرئيسي">
      <ul className="flex">
        {TABS.map((t) => (
          <li key={t.to} className="flex-1">
            <NavLink to={t.to} className="group relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl">
              {({ isActive }) => (
                <>
                  <span className={cn('relative grid h-8 w-14 place-items-center rounded-full transition-colors', isActive ? 'text-forest' : 'text-ink-soft')}>
                    {isActive && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-gradient-to-b from-[#ffe08a] to-sun shadow-[inset_0_1.5px_0_rgb(255_255_255/.6),0_2px_0_#d9a63a]" transition={{ type: 'spring', stiffness: 460, damping: 32 }} />}
                    <span key={String(isActive)} className={cn('relative grid place-items-center', isActive && 'animate-pop')}><t.icon size={21} strokeWidth={isActive ? 2.6 : 2} aria-hidden /></span>
                    {t.to === R.review && due > 0 && <span className="absolute -top-1 right-1 grid min-w-5 place-items-center rounded-full bg-coral px-1 text-[0.65rem] font-bold leading-5 text-white shadow-[0_0_0_2px_#fffdf7]" aria-label={`${due} للمراجعة`}>{ar(due)}</span>}
                  </span>
                  <span className={cn('text-[0.68rem] leading-tight', isActive ? 'font-bold text-forest' : 'font-medium text-ink-soft')}>{t.label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Shell for the five child tabs. */
export function ChildLayout() {
  const child = useActiveChild()
  const { pathname } = useLocation()
  if (!child) return <Navigate to={R.onboarding} replace />
  return (
    <div className="flex h-full flex-col">
      <div key={pathname} className="page page-tab min-h-0 flex-1"><Outlet /></div>
      <TabBar />
    </div>
  )
}

/** Sheet for switching between the family's children and reaching the parent area. */
export function ChildSwitcher({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const children = useStore((s) => s.children)
  const active = useStore((s) => s.activeChildId)
  const progress = useStore((s) => s.progress)
  const setActive = useStore((s) => s.setActiveChild)
  const now = useNow()
  return (
    <Sheet open={open} onClose={onClose} title="من يسير على الطريق اليوم؟">
      <ul className="space-y-2">
        {children.map((c) => {
          const k = counts(progress[c.id], c.plan, now)
          return (
            <li key={c.id}>
              <button onClick={() => { setActive(c.id); onClose() }} aria-pressed={c.id === active} className={cn('flex w-full items-center gap-3 rounded-3xl border-2 p-3 text-start transition active:scale-[0.99]', c.id === active ? 'border-emerald bg-mint' : 'border-cream-deep bg-paper')}>
                <Avatar id={c.avatar} size={54} />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-extrabold text-forest">{c.name}</span>
                  <span className="block text-xs text-ink-soft">{AGE_BAND_LABEL[ageBand(c.age)]} · أتمّ {ar(k.complete)} من ٤٢</span>
                </span>
                {c.id === active && <span className="rounded-full bg-emerald px-2.5 py-1 text-xs font-bold text-white">الآن</span>}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-center text-xs text-ink-soft">لكل طفل طريقه الخاص وإنجازه الخاص.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button tone="cream" icon={<UserPlus size={18} />} onClick={() => { onClose(); nav(R.onboarding) }}>طفل جديد</Button>
        <Button tone="forest" icon={<Lock size={18} />} onClick={() => { onClose(); nav(R.parentGate) }}>رفيق الطريق</Button>
      </div>
    </Sheet>
  )
}
