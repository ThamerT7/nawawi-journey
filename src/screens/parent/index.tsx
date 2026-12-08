import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useParentUnlocked, useStore } from '@/store'
import { R } from '@/routes'
import { DAY } from '@/lib/util'
import { AgreementEditor } from './Agreement'
import { AudioReview } from './AudioReview'
import { ChildEditor, Children } from './Children'
import { ContentScreen } from './Content'
import { Dashboard } from './Dashboard'
import { Encourage, Family } from './Family'
import { HadithDetail } from './HadithDetail'
import { IntegrationsScreen } from './Integrations'
import { Matrix } from './Matrix'
import { Plan } from './Plan'
import { Report } from './Report'
import { ReviewAttempt, Reviews } from './Reviews'
import { RewardEditor, Rewards } from './Rewards'
import { SettingsScreen } from './Settings'
import { TestMode } from './TestMode'

export { ParentGate } from './Gate'

/** Applies the family's "delete after 30 days" preference whenever the parent area opens. */
function useRetentionSweep() {
  const retention = useStore((s) => s.settings.retention)
  useEffect(() => {
    if (retention !== '30-days') return
    const { recordings, deleteRecording } = useStore.getState()
    recordings.filter((r) => r.kind !== 'encouragement' && Date.now() - r.at > 30 * DAY).forEach((r) => deleteRecording(r.id))
  }, [retention])
}

/** «رفيق الطريق» — everything behind the parental gate. */
export function ParentArea() {
  const unlocked = useParentUnlocked()
  const { pathname } = useLocation()
  useRetentionSweep()
  if (!unlocked) return <Navigate to={`${R.parentGate}?to=${encodeURIComponent(pathname)}`} replace />
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="matrix" element={<Matrix />} />
      <Route path="hadith/:n" element={<HadithDetail />} />
      <Route path="reviews" element={<Reviews />} />
      <Route path="reviews/:n/:attemptId" element={<ReviewAttempt />} />
      <Route path="test" element={<TestMode />} />
      <Route path="rewards" element={<Rewards />} />
      <Route path="rewards/:id" element={<RewardEditor />} />
      <Route path="agreement" element={<AgreementEditor />} />
      <Route path="children" element={<Children />} />
      <Route path="children/:id" element={<ChildEditor />} />
      <Route path="plan" element={<Plan />} />
      <Route path="report" element={<Report />} />
      <Route path="family" element={<Family />} />
      <Route path="family/encourage" element={<Encourage />} />
      <Route path="settings" element={<SettingsScreen />} />
      <Route path="content" element={<ContentScreen />} />
      <Route path="integrations" element={<IntegrationsScreen />} />
      <Route path="audio-review" element={<AudioReview />} />
      <Route path="*" element={<Navigate to={R.parent} replace />} />
    </Routes>
  )
}
