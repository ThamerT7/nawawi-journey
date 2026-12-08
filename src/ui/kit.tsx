import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, X, FlaskConical, Hourglass, PlugZap, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { ar, cn } from '@/lib/util'

// ───────────────────────── Buttons
type Tone = 'emerald' | 'sun' | 'coral' | 'forest' | 'cream' | 'ghost' | 'sky' | 'lavender'
const TONES: Record<Tone, string> = {
  emerald: 'bg-emerald text-white [--edge:#1f6a56]',
  sun: 'bg-sun text-forest [--edge:#c9962d]',
  coral: 'bg-coral text-white [--edge:#c7614d]',
  forest: 'bg-forest text-cream [--edge:#0a2a23]',
  cream: 'bg-paper text-forest [--edge:#e3d9bd] border border-cream-deep',
  sky: 'bg-sky text-forest [--edge:#5aa6cf]',
  lavender: 'bg-lavender text-forest [--edge:#8f7fd0]',
  ghost: 'bg-transparent text-forest',
}
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> { tone?: Tone; size?: 'sm' | 'md' | 'lg'; block?: boolean; icon?: ReactNode; flat?: boolean }
export function Button({ tone = 'emerald', size = 'md', block, icon, flat, className, children, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={cn(
        'font-display inline-flex select-none items-center justify-center gap-2 rounded-2xl font-bold disabled:opacity-45 disabled:pointer-events-none',
        size === 'sm' ? 'min-h-10 px-3.5 text-sm' : size === 'lg' ? 'min-h-14 px-6 text-lg' : 'min-h-12 px-5 text-base',
        TONES[tone], tone !== 'ghost' && !flat && 'edge', block && 'w-full', className,
      )}
    >
      {icon}
      {children}
    </button>
  )
}
export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button {...rest} aria-label={label} title={label} className={cn('grid size-11 shrink-0 place-items-center rounded-full bg-paper/90 text-forest shadow-soft backdrop-blur active:scale-95 transition', className)}>
      {children}
    </button>
  )
}

// ───────────────────────── Surfaces
export function Card({ className, children, onClick, as = 'div' }: { className?: string; children: ReactNode; onClick?: () => void; as?: 'div' | 'button' | 'section' }) {
  const Tag = (onClick ? 'button' : as) as 'div'
  return (
    <Tag onClick={onClick} className={cn('block w-full rounded-3xl bg-paper p-4 text-start shadow-card', onClick && 'transition active:scale-[0.985]', className)}>
      {children}
    </Tag>
  )
}
export function Chip({ children, className, active, onClick }: { children: ReactNode; className?: string; active?: boolean; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'span'
  return (
    <Tag onClick={onClick} aria-pressed={onClick ? !!active : undefined} className={cn('inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.8rem] font-medium transition', active ? 'bg-forest text-cream' : 'bg-mint text-forest', onClick && 'min-h-10 px-4', className)}>
      {children}
    </Tag>
  )
}
export function SectionTitle({ children, hint, action }: { children: ReactNode; hint?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-5 flex items-end justify-between gap-3 px-1">
      <div>
        <h2 className="text-lg font-bold leading-tight text-forest">{children}</h2>
        {hint && <p className="mt-0.5 text-xs text-ink-soft">{hint}</p>}
      </div>
      {action}
    </div>
  )
}

/** Honest labels: what is simulated, what awaits review, what is not connected. */
const TAGS = {
  sim: { icon: FlaskConical, text: 'محاكاة', cls: 'bg-lavender-soft text-[#5b4bb0]' },
  demo: { icon: Hourglass, text: 'محتوى تجريبي بانتظار المراجعة العلمية', cls: 'bg-[#fdf0cc] text-[#8a6410]' },
  placeholder: { icon: Hourglass, text: 'قيد الإعداد', cls: 'bg-cream-deep text-ink-soft' },
  offline: { icon: PlugZap, text: 'غير متصل بعد', cls: 'bg-cream-deep text-ink-soft' },
  verified: { icon: ShieldCheck, text: 'نص مطابق للمصدر', cls: 'bg-mint text-emerald-deep' },
} as const
export function Tag({ kind, children, className }: { kind: keyof typeof TAGS; children?: ReactNode; className?: string }) {
  const t = TAGS[kind]
  const I = t.icon
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold leading-none', t.cls, className)}>
      <I size={12} aria-hidden />
      {children ?? t.text}
    </span>
  )
}
export function Notice({ kind = 'sim', title, children, className }: { kind?: keyof typeof TAGS; title: string; children?: ReactNode; className?: string }) {
  const t = TAGS[kind]
  const I = t.icon
  return (
    <div className={cn('flex gap-3 rounded-2xl p-3 text-sm', t.cls, className)} role="note">
      <I size={18} className="mt-0.5 shrink-0" aria-hidden />
      <div>
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-[0.8rem] leading-relaxed opacity-90">{children}</div>}
      </div>
    </div>
  )
}

// ───────────────────────── Progress
export function ProgressBar({ value, className, tone = 'emerald', label }: { value: number; className?: string; tone?: 'emerald' | 'sun' | 'coral' | 'forest'; label?: string }) {
  const v = Math.max(0, Math.min(1, value))
  const fill = { emerald: 'bg-emerald', sun: 'bg-sun', coral: 'bg-coral', forest: 'bg-forest' }[tone]
  return (
    <div className={cn('h-3 overflow-hidden rounded-full bg-forest/10', className)} role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <motion.div className={cn('h-full rounded-full', fill)} initial={false} animate={{ width: `${v * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
    </div>
  )
}
export function Ring({ value, size = 64, stroke = 7, color = '#38947c', track = 'rgb(23 76 64 / 0.1)', children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} initial={false} animate={{ strokeDashoffset: c * (1 - v) }} transition={{ type: 'spring', stiffness: 90, damping: 18 }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}
export function Stat({ value, label, className, sub }: { value: ReactNode; label: string; className?: string; sub?: string }) {
  return (
    <div className={cn('rounded-2xl bg-paper p-3 text-center shadow-card', className)}>
      <div className="font-display text-2xl font-extrabold leading-none text-forest">{typeof value === 'number' ? ar(value) : value}</div>
      <div className="mt-1 text-[0.72rem] font-medium text-ink-soft">{label}</div>
      {sub && <div className="mt-0.5 text-[0.65rem] text-ink-soft/80">{sub}</div>}
    </div>
  )
}

// ───────────────────────── Page scaffold
interface ScreenProps {
  title?: ReactNode
  subtitle?: ReactNode
  back?: boolean | string | (() => void)
  right?: ReactNode
  footer?: ReactNode
  tone?: 'cream' | 'forest' | 'sky' | 'paper'
  children: ReactNode
  className?: string
  bodyClassName?: string
  header?: ReactNode
}
export function Screen({ title, subtitle, back, right, footer, tone = 'cream', children, className, bodyClassName, header }: ScreenProps) {
  const nav = useNavigate()
  const dark = tone === 'forest'
  return (
    <div className={cn('flex h-full flex-col', { cream: 'bg-cream', forest: 'bg-forest text-cream', sky: 'bg-sky-soft', paper: 'bg-paper' }[tone], className)}>
      {(title || back || right) && (
        <header className="z-10 flex shrink-0 items-center gap-2 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
          {back ? (
            <IconButton label="رجوع" onClick={() => (typeof back === 'function' ? back() : typeof back === 'string' ? nav(back) : nav(-1))} className={dark ? 'bg-white/10 text-cream shadow-none' : ''}>
              <ChevronRight size={22} />
            </IconButton>
          ) : (
            <span className="w-1" />
          )}
          <div className="min-w-0 flex-1">
            {title && <h1 className={cn('truncate text-xl font-extrabold leading-tight', dark ? 'text-cream' : 'text-forest')}>{title}</h1>}
            {subtitle && <p className={cn('truncate text-xs', dark ? 'text-cream/70' : 'text-ink-soft')}>{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      {header}
      <main className={cn('stagger scroll-y no-scrollbar min-h-0 flex-1 px-4 pb-6', bodyClassName)}>{children}</main>
      {footer && <footer className={cn('shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3', dark ? 'bg-forest' : 'bg-gradient-to-t from-cream via-cream to-cream/0')}>{footer}</footer>}
    </div>
  )
}

/** Bottom sheet rendered inside the phone frame. */
export function Sheet({ open, onClose, title, children, tall }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; tall?: boolean }) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => setHost(document.getElementById('overlay-root')), [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!host) return null
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="pointer-events-auto absolute inset-0 z-50 flex items-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label="إغلاق" className="absolute inset-0 bg-forest-deep/50 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            role="dialog" aria-modal="true"
            className={cn('relative flex w-full flex-col rounded-t-[2rem] bg-cream shadow-2xl', tall ? 'max-h-[92%] min-h-[70%]' : 'max-h-[86%]')}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="flex shrink-0 items-center gap-3 px-5 pb-2 pt-4">
              <span className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-forest/15" />
              <h2 className="min-w-0 flex-1 truncate pt-2 text-lg font-extrabold text-forest">{title}</h2>
              <IconButton label="إغلاق" onClick={onClose} className="mt-1 size-9 bg-forest/5 shadow-none"><X size={18} /></IconButton>
            </div>
            <div className="scroll-y no-scrollbar min-h-0 flex-1 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    host,
  )
}

// ───────────────────────── Form controls
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1.5 block text-sm font-semibold text-forest">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  )
}
export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cn('min-h-12 w-full rounded-2xl border-2 border-cream-deep bg-paper px-4 text-base text-ink outline-none transition placeholder:text-ink-soft/50 focus:border-emerald', className)} />
}
export function TextArea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cn('min-h-24 w-full rounded-2xl border-2 border-cream-deep bg-paper px-4 py-3 text-base leading-relaxed text-ink outline-none transition placeholder:text-ink-soft/50 focus:border-emerald', className)} />
}
export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-12 w-full items-center gap-3 py-2 text-start">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-forest">{label}</span>
        {hint && <span className="block text-xs leading-relaxed text-ink-soft">{hint}</span>}
      </span>
      <span className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-emerald' : 'bg-forest/20')}>
        <span className={cn('absolute top-1 size-5 rounded-full bg-white shadow transition-all', checked ? 'right-6' : 'right-1')} />
      </span>
    </button>
  )
}
export function Segmented<T extends string | number>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string }) {
  return (
    <div className={cn('flex gap-1 rounded-2xl bg-forest/8 p-1', className)} role="radiogroup">
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)} className={cn('min-h-10 flex-1 rounded-xl px-2 text-sm font-semibold transition', o.value === value ? 'bg-paper text-forest shadow' : 'text-ink-soft')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
export function Stepper({ value, onChange, min = 0, max = 99, suffix }: { value: number; onChange: (v: number) => void; min?: number; max?: number; suffix?: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-2xl bg-paper p-1 shadow-card">
      <button type="button" aria-label="أقل" onClick={() => onChange(Math.max(min, value - 1))} className="grid size-10 place-items-center rounded-xl bg-mint text-xl font-bold text-forest active:scale-95">−</button>
      <span className="min-w-14 text-center font-display text-xl font-extrabold text-forest">{ar(value)}{suffix && <span className="ms-1 text-xs font-medium text-ink-soft">{suffix}</span>}</span>
      <button type="button" aria-label="أكثر" onClick={() => onChange(Math.min(max, value + 1))} className="grid size-10 place-items-center rounded-xl bg-mint text-xl font-bold text-forest active:scale-95">+</button>
    </div>
  )
}
export function Empty({ title, children, art }: { title: string; children?: ReactNode; art?: ReactNode }) {
  return (
    <div className="grid place-items-center gap-2 px-6 py-10 text-center">
      {art}
      <p className="font-display text-lg font-bold text-forest">{title}</p>
      {children && <div className="text-sm leading-relaxed text-ink-soft">{children}</div>}
    </div>
  )
}
