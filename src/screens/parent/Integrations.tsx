import { CircleDot, PlugZap } from 'lucide-react'
import { INTEGRATIONS } from '@/integrations'
import { Notice } from '@/ui/kit'
import { ar, cn } from '@/lib/util'
import { PScreen } from './common'

/** What truly works in this prototype, and what waits for a production service. */
export function IntegrationsScreen() {
  const local = INTEGRATIONS.filter((i) => i.status === 'local-demo').length
  return (
    <PScreen title="ما يعمل وما ينتظر الربط" subtitle={`${ar(local)} تعمل محليًا · ${ar(INTEGRATIONS.length - local)} غير متصلة`}>
      <Notice kind="sim" title="نموذج تفاعلي بلا خادم" className="mb-3">كل ما تراه يعمل على هذا الجهاز. الخدمات التالية معرّفة كواجهات برمجية في src/integrations وتنتظر الربط الفعلي.</Notice>
      <ul className="space-y-2">
        {INTEGRATIONS.map((i) => {
          const on = i.status === 'local-demo'
          return (
            <li key={i.id} className="rounded-3xl bg-paper p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-sm font-bold text-forest">{i.name}</p>
                <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[0.7rem] font-bold', on ? 'bg-mint text-emerald-deep' : 'bg-cream-deep text-ink-soft')}>{on ? <CircleDot size={12} aria-hidden /> : <PlugZap size={12} aria-hidden />}{on ? 'يعمل محليًا' : 'غير متصل بعد'}</span>
              </div>
              <dl className="mt-2 space-y-1 text-xs leading-relaxed">
                <div className="flex gap-2"><dt className="w-14 shrink-0 font-semibold text-ink-soft">اليوم</dt><dd className="text-forest">{i.today}</dd></div>
                <div className="flex gap-2"><dt className="w-14 shrink-0 font-semibold text-ink-soft">الإنتاج</dt><dd className="text-forest">{i.production}</dd></div>
              </dl>
            </li>
          )
        })}
      </ul>
    </PScreen>
  )
}
