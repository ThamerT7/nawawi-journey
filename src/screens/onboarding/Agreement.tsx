import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Printer, Share2 } from 'lucide-react'
import { useActiveChild, useAgreement, useMilestones, useStore } from '@/store'
import { sortMilestones } from '@/engines/rewards'
import { R } from '@/routes'
import { ar, hadithCount } from '@/lib/util'
import { Confetti } from '@/ui/Confetti'
import { Button, Screen } from '@/ui/kit'
import { AgreementDocument } from './AgreementDocument'

/** The family's agreement for the active child: view, sign together, print or share privately. */
export function AgreementScreen() {
  const nav = useNavigate()
  const child = useActiveChild()
  const agreement = useAgreement()
  const milestones = useMilestones()
  const parentName = useStore((s) => s.parent.name)
  const sign = useStore((s) => s.signAgreement)
  const [party, setParty] = useState(false)
  const [shared, setShared] = useState('')
  if (!child || !agreement) return <Navigate to={R.map} replace />
  const both = !!agreement.childSignedAt && !!agreement.parentSignedAt

  const text = [
    `عهد الطريق — ${child.name}`,
    ...agreement.goals.map((g) => `• ${g}`),
    `التزامنا اليومي: ${ar(child.plan.dailyMinutes)} دقائق`,
    ...sortMilestones(milestones).map((m) => `${m.isGrand ? 'الجائزة الكبرى' : `بعد ${hadithCount(m.requiredCount)}`}: ${m.rewardName || m.title}`),
    agreement.parentMessage ? `«${agreement.parentMessage}»` : '',
  ].filter(Boolean).join('\n')
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: 'عهد الطريق', text }); setShared('') } else { await navigator.clipboard.writeText(text); setShared('نُسخ نص العهد. أرسله لمن تحب من أسرتك.') }
    } catch { setShared('') }
  }
  const onSign = (who: 'child' | 'parent') => {
    sign(who)
    const other = who === 'child' ? agreement.parentSignedAt : agreement.childSignedAt
    if (other) setParty(true)
  }

  return (
    <Screen
      back
      title="عهد الطريق"
      subtitle={both ? 'موقّع من الطرفين' : 'اقرآه معًا ثم وقّعا'}
      className="relative"
      footer={
        <div className="no-print flex gap-2">
          <Button tone="cream" icon={<Printer size={18} />} onClick={() => window.print()}>طباعة أو حفظ PDF</Button>
          <Button tone="cream" icon={<Share2 size={18} />} onClick={share}>مشاركة خاصة</Button>
          {both && <Button className="flex-1" onClick={() => nav(R.map)}>إلى الطريق</Button>}
        </div>
      }
    >
      {party && <Confetti kind="confetti" />}
      <AgreementDocument child={child} agreement={agreement} milestones={milestones} parentName={parentName} onSign={onSign} />
      {shared && <p className="mt-3 text-center text-sm font-semibold text-emerald-deep" aria-live="polite">{shared}</p>}
      <p className="no-print mt-3 text-center text-xs leading-relaxed text-ink-soft">يعدّل الوالدان بنود العهد والمكافآت من «رفيق الطريق». المشاركة تتم من جهازكم إلى من تختارونه فقط.</p>
    </Screen>
  )
}
