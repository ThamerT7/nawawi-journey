import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Delete, LockKeyhole } from 'lucide-react'
import { useParentUnlocked, useStore } from '@/store'
import { Notice, Screen } from '@/ui/kit'
import { R } from '@/routes'
import { ar, cn } from '@/lib/util'

/** Parental gate. A local four-digit code for the prototype; production needs real authentication. */
export function ParentGate() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const unlocked = useParentUnlocked()
  const unlock = useStore((s) => s.unlockParent)
  const [pin, setPin] = useState('')
  const [wrong, setWrong] = useState(0)
  const wanted = params.get('to')
  const to = wanted && wanted.startsWith('/parent') && wanted !== R.parentGate ? wanted : R.parent

  useEffect(() => {
    if (pin.length < 4) return
    if (unlock(pin)) nav(to, { replace: true })
    else { setWrong((w) => w + 1); const t = window.setTimeout(() => setPin(''), 380); return () => window.clearTimeout(t) }
  }, [pin, unlock, nav, to])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) setPin((p) => (p.length < 4 ? p + e.key : p))
      if (e.key === 'Backspace') setPin((p) => p.slice(0, -1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (unlocked) return <Navigate to={to} replace />
  const press = (d: string) => setPin((p) => (p.length < 4 ? p + d : p))

  return (
    <Screen tone="forest" back={R.map} title="رفيق الطريق" subtitle="مساحة الوالدين">
      <div className="mx-auto flex max-w-xs flex-col items-center pt-4 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-white/10 text-sun"><LockKeyhole size={30} /></span>
        <h2 className="mt-3 text-2xl font-extrabold text-cream">أدخل رمز الوالدين</h2>
        <p className="mt-1 text-sm text-cream/70">الإعدادات والمكافآت واعتماد الحفظ خلف هذا الرمز.</p>

        <motion.div key={wrong} animate={wrong ? { x: [0, -10, 10, -7, 7, 0] } : {}} transition={{ duration: 0.38 }} className="mt-6 flex gap-3" dir="ltr" aria-label={`أُدخل ${ar(pin.length)} من ٤ أرقام`} role="status">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn('size-4 rounded-full border-2 transition', i < pin.length ? 'border-sun bg-sun' : 'border-cream/40')} />
          ))}
        </motion.div>
        <p className="mt-2 h-5 text-sm text-[#f7b3a3]" aria-live="polite">{wrong > 0 && pin.length === 0 ? 'الرمز غير صحيح. حاول مرة أخرى.' : ''}</p>

        <div className="mt-3 grid w-full grid-cols-3 gap-3" dir="ltr">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button key={d} onClick={() => press(d)} className="font-display grid h-16 place-items-center rounded-2xl bg-white/10 text-2xl font-extrabold text-cream transition active:scale-95 active:bg-white/20">{ar(d)}</button>
          ))}
          <span />
          <button onClick={() => press('0')} className="font-display grid h-16 place-items-center rounded-2xl bg-white/10 text-2xl font-extrabold text-cream transition active:scale-95 active:bg-white/20">{ar(0)}</button>
          <button onClick={() => setPin((p) => p.slice(0, -1))} aria-label="حذف رقم" className="grid h-16 place-items-center rounded-2xl text-cream/80 transition active:scale-95"><Delete size={26} /></button>
        </div>

        <Notice kind="sim" title="حماية محلية للعرض التجريبي" className="mt-6 text-start">
          رمز العرض هو ١٢٣٤ ويمكن تغييره من الإعدادات. الرمز محفوظ على هذا الجهاز فقط، والنسخة النهائية تحتاج إلى توثيق حقيقي لحساب الوالدين.
        </Notice>
      </div>
    </Screen>
  )
}
