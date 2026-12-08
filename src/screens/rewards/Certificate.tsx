import { Navigate } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { TOTAL } from '@/content'
import { allComplete, counts } from '@/engines/progress'
import { ar, fmtDateLong } from '@/lib/util'
import { R } from '@/routes'
import { useActiveChild, useNow, useProgressMap, useStore } from '@/store'
import { Logo } from '@/art/Logo'
import { Button, Notice, Screen, Tag } from '@/ui/kit'

const Corner = ({ className }: { className: string }) => (
  <svg viewBox="0 0 60 60" className={`absolute size-12 ${className}`} aria-hidden>
    <path d="M4 56V22C4 12 12 4 22 4h34" fill="none" stroke="#d9a63a" strokeWidth="3" strokeLinecap="round" />
    <path d="M14 56V26c0-7 5-12 12-12h30" fill="none" stroke="#38947c" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 7" />
    <circle cx="22" cy="22" r="4" fill="#ef927e" />
  </svg>
)

/** Printable certificate of educational completion. Not an ijazah, and it says so on its face. */
export function CertificateScreen() {
  const child = useActiveChild()
  const map = useProgressMap()
  const now = useNow()
  const parentName = useStore((s) => s.parent.name)
  if (!child) return <Navigate to={R.map} replace />

  const complete = allComplete(map, child.plan)
  const c = counts(map, child.plan, now)
  const date = complete ? Math.max(...Object.values(map).map((p) => p.completedAt ?? 0), child.createdAt) : now

  return (
    <Screen title="شهادة الإتمام" back tone="cream" className="cert-screen"
      footer={<div className="no-print"><Button block size="lg" icon={<Printer size={20} />} onClick={() => window.print()}>{complete ? 'اطبع الشهادة أو احفظها PDF' : 'اطبع المعاينة'}</Button></div>}>
      <style>{`@media print {
        @page { size: A4 portrait; margin: 14mm; }
        html, body, #root { height: auto !important; background: #fff !important; }
        #root > div { height: auto !important; overflow: visible !important; display: block !important; background: #fff !important; }
        #frame { width: 100% !important; height: auto !important; border-radius: 0 !important; box-shadow: none !important; }
        #frame > div, .cert-screen, .cert-screen main { height: auto !important; overflow: visible !important; display: block !important; animation: none !important; }
        .cert-screen header, .cert-screen footer { display: none !important; }
        .cert-paper { box-shadow: none !important; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
      }`}</style>

      {!complete && (
        <div className="no-print mb-3">
          <Notice kind="sim" title="هذه معاينة للشهادة">تصدر الشهادة حين تكتمل المحطات الاثنتان والأربعون بحسب خطة الأسرة. الأرقام الظاهرة هي أرقام {child.name} الحالية.</Notice>
        </div>
      )}

      <div className="cert-paper print-area grain relative overflow-hidden rounded-[1.75rem] border-[3px] border-forest bg-paper p-6 pb-7 text-center shadow-card">
        <Corner className="right-2 top-2" />
        <Corner className="left-2 top-2 -scale-x-100" />
        <Corner className="bottom-2 right-2 -scale-y-100" />
        <Corner className="bottom-2 left-2 -scale-100" />
        {!complete && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
            <span className="rotate-[-24deg] font-display text-[5.5rem] font-extrabold leading-none text-forest/[0.08]">معاينة</span>
          </div>
        )}

        <div className="relative">
          <Logo size={104} className="mx-auto" />
          <p className="mt-1 text-xs font-semibold tracking-wide text-emerald-deep">طريق الأربعين النووية</p>
          <h2 className="mt-2 text-[1.7rem] font-extrabold leading-tight text-forest">شهادة إتمام تعليمي</h2>
          <div className="mx-auto mt-2 h-1 w-16 rounded-full bg-sun" />

          <p className="mt-4 text-sm text-ink-soft">تُمنح هذه الشهادة إلى</p>
          <p className="mt-1 font-display text-4xl font-extrabold leading-tight text-forest">{child.name}</p>
          <p className="mx-auto mt-3 max-w-[18rem] text-[0.95rem] leading-loose text-ink">
            تقديرًا لإتمام رحلة «طريق الأربعين النووية» التعليمية: حفظ أحاديث الأربعين النووية وفهم معانيها ومراجعتها مع الأسرة.
          </p>

          <div className="mx-auto mt-4 grid max-w-xs grid-cols-3 gap-2">
            {([[c.memorized, 'حديثًا محفوظًا'], [c.understood, 'حديثًا مفهومًا'], [c.reviews, 'مراجعة']] as [number, string][]).map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-mint px-1 py-2.5">
                <div className="font-display text-2xl font-extrabold leading-none text-forest">{ar(v)}</div>
                <div className="mt-1 text-[0.66rem] text-ink-soft">{l}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-soft">من أصل {ar(TOTAL)} حديثًا · {ar(c.verified)} منها معتمدة من الوالدين</p>

          <div className="mt-6 flex items-end justify-between gap-4 text-start">
            <div className="flex-1">
              <p className="text-[0.7rem] text-ink-soft">التاريخ</p>
              <p className="border-b-2 border-dotted border-forest/30 pb-1 text-sm font-semibold text-forest">{fmtDateLong(date)}</p>
            </div>
            <div className="flex-1">
              <p className="text-[0.7rem] text-ink-soft">توقيع ولي الأمر</p>
              <p className="border-b-2 border-dotted border-forest/30 pb-1 text-sm font-semibold text-forest">{parentName || ' '}</p>
            </div>
          </div>

          <p className="mt-5 rounded-2xl bg-cream px-3 py-2.5 text-[0.72rem] leading-relaxed text-ink-soft">
            هذه شهادة إتمام تعليمي داخل التطبيق فقط. ليست إجازة ولا سندًا ولا تزكية، ولا تمنح إذنًا شرعيًا بالرواية أو التعليم.
          </p>
        </div>
      </div>

      <div className="no-print mt-3 flex justify-center"><Tag kind={complete ? 'verified' : 'sim'}>{complete ? 'صادرة بعد اكتمال الرحلة' : 'معاينة لا تُعد شهادة'}</Tag></div>
    </Screen>
  )
}
