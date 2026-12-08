import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft } from 'lucide-react'
import { useStore } from '@/store'
import { STEPS } from '@/engines/progress'
import { R } from '@/routes'
import { cn } from '@/lib/util'
import { Guide } from '@/art/Guide'
import { Logo } from '@/art/Logo'
import { JourneyBackdrop } from '@/art/Scene'
import { Button, Tag } from '@/ui/kit'
import { STEP_ICON } from '@/screens/lesson/shared'

const LINES = [
  'هل أنت مستعد لرحلة جميلة نتعلم فيها كلام رسول الله ﷺ؟',
  'أمامك طريق مليء بالمعاني الجميلة والتحديات والإنجازات.',
  'في كل محطة حديث جديد وشيء جميل نتعلمه.',
]

/** Splash, brand introduction, the guide's welcome, then the choice between setup and the demo. */
export function Welcome() {
  const nav = useNavigate()
  const setParent = useStore((s) => s.setParent)
  const hasChild = useStore((s) => s.children.length > 0)
  const [stage, setStage] = useState(0)
  const [line, setLine] = useState(0)
  useEffect(() => { if (stage !== 0) return; const t = window.setTimeout(() => setStage(1), 2200); return () => window.clearTimeout(t) }, [stage])
  const explore = () => { setParent({ welcomed: true }); nav(R.map) }
  const setup = () => { setParent({ welcomed: true }); nav(R.onboarding) }

  return (
    <div className="relative h-full overflow-hidden bg-forest text-cream [container-type:size]">
      {/* the road at first light, behind everything; it dims when there is text to read */}
      <JourneyBackdrop />
      <motion.div className="pointer-events-none absolute inset-0 bg-[#072421]" initial={false} animate={{ opacity: stage === 0 ? 0 : 0.62 }} transition={{ duration: 0.5 }} />

      <AnimatePresence mode="wait">
        {stage === 0 && (
          <motion.button key="splash" onClick={() => setStage(1)} className="relative grid h-full w-full place-items-start px-6 pt-[max(2.25rem,env(safe-area-inset-top))] text-center" exit={{ opacity: 0, scale: 1.04 }} aria-label="متابعة">
            <div className="w-full">
              <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 140, damping: 12 }}><Logo size={176} onDark className="mx-auto [@media(max-height:740px)]:-mb-6 [@media(max-height:740px)]:origin-top [@media(max-height:740px)]:scale-75" /></motion.div>
              <motion.h1 initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className="mt-4 font-display text-4xl font-extrabold leading-tight [text-shadow:0_2px_14px_#072421] [@media(max-height:740px)]:text-[1.85rem]">طريق الأربعين النووية</motion.h1>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-2 text-lg text-sun [text-shadow:0_1px_10px_#072421] [@media(max-height:740px)]:mt-1 [@media(max-height:740px)]:text-base">رحلة صغيرة، أثر يدوم العمر.</motion.p>
            </div>
          </motion.button>
        )}

        {stage === 1 && (
          <motion.div key="brand" className="relative flex h-full flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}>
            <Logo size={110} onDark />
            <h2 className="mt-5 font-display text-[2.1rem] font-extrabold leading-[1.25]">أحفظ حديثه،<br />أفهم سنته،<br /><span className="text-sun">وأقتدي به.</span></h2>
            <p className="mt-4 leading-relaxed text-cream/85">اثنان وأربعون حديثًا جمعها الإمام النووي، نمشي إليها محطة محطة: الطفل يتعلم، والوالدان رفيقا الطريق.</p>
            <div className="mt-6 grid grid-cols-4 gap-2">
              {STEPS.map((s, i) => {
                const I = STEP_ICON[s.id]
                return (
                  <motion.div key={s.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.07 }} className="grid place-items-center gap-1 rounded-2xl bg-white/8 p-2 text-center">
                    <span className="grid size-9 place-items-center rounded-full bg-sun text-forest"><I size={17} /></span>
                    <span className="text-[0.68rem] font-semibold leading-tight">{s.label}</span>
                  </motion.div>
                )
              })}
            </div>
            <span className="flex-1" />
            <Button tone="sun" size="lg" block onClick={() => setStage(2)}>تعرّف على دليل الطريق<ChevronLeft size={20} /></Button>
          </motion.div>
        )}

        {stage === 2 && (
          <motion.div key="guide" className="relative flex h-full flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }}>
            <p className="text-center text-sm font-semibold text-sun">أنا نبيه، دليلك على الطريق</p>
            <div className="grid flex-1 place-items-center">
              <div className="w-full">
                <AnimatePresence mode="wait">
                  <motion.div key={line} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} className="relative mx-auto max-w-[19rem] rounded-[2rem] rounded-bl-lg bg-cream p-5 text-center font-display text-2xl font-bold leading-snug text-forest shadow-soft">
                    {LINES[line]}
                  </motion.div>
                </AnimatePresence>
                <Guide mood={line === 0 ? 'wave' : line === 1 ? 'happy' : 'cheer'} size={190} className="mx-auto mt-4" float />
              </div>
            </div>
            <div className="mb-4 flex justify-center gap-1.5" aria-hidden>{LINES.map((_, i) => <span key={i} className={cn('h-2 rounded-full transition-all', i === line ? 'w-6 bg-sun' : 'w-2 bg-white/25')} />)}</div>
            <Button tone="sun" size="lg" block onClick={() => (line + 1 < LINES.length ? setLine(line + 1) : setStage(3))}>{line + 1 < LINES.length ? 'نعم، مستعد!' : 'هيا نبدأ'}</Button>
          </motion.div>
        )}

        {stage === 3 && (
          <motion.div key="choose" className="relative flex h-full flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
            <h2 className="font-display text-3xl font-extrabold leading-tight">الطريق أجمل<br />حين نمشيه معًا</h2>
            <p className="mt-2 text-cream/80">هذه الخطوة للوالدين: اجلسا مع طفلكما واتفقا على أهداف الرحلة ومكافآتها قبل أن تبدأ.</p>
            <div className="mt-6 space-y-3">
              <button onClick={setup} className="edge block w-full rounded-3xl bg-sun p-4 text-start text-forest [--edge:#c9962d]">
                <span className="block font-display text-xl font-extrabold">أنشئ رحلة طفلك</span>
                <span className="mt-0.5 block text-sm font-medium text-forest/80">ملف الطفل، خطة التعلّم، المكافآت، وعهد الطريق</span>
              </button>
              {hasChild && (
                <button onClick={explore} className="block w-full rounded-3xl border-2 border-white/25 bg-white/8 p-4 text-start active:scale-[0.99]">
                  <span className="flex items-center gap-2 font-display text-xl font-extrabold">استكشف رحلة جاهزة<Tag kind="sim">بيانات تجريبية</Tag></span>
                  <span className="mt-0.5 block text-sm text-cream/75">طفلان تجريبيان بتقدّم مختلف، لتجرب كل شيء فورًا</span>
                </button>
              )}
            </div>
            <span className="flex-1" />
            <p className="text-xs leading-relaxed text-cream/60">نموذج تفاعلي: كل البيانات والتسجيلات تبقى على هذا الجهاز. المحتوى التعليمي تجريبي بانتظار المراجعة العلمية.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
