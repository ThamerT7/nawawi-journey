import type { AudioTrack, HadithRecord, ReviewResult } from '@/domain/types'

/**
 * Integration seams for production. Every adapter below is declared so the app can be wired to a
 * real service later; none of them is connected in this prototype, and the UI says so.
 */
export type IntegrationStatus = 'local-demo' | 'not-connected'

export interface HadithRepository { list(): Promise<HadithRecord[]>; get(n: number): Promise<HadithRecord> }
export interface AudioStreaming { resolve(track: AudioTrack): Promise<{ url: string; expiresAt: number } | null> }
export interface AudioSynchronization { timestamps(trackId: string): Promise<AudioTrack['timestamps']> }
export interface SpeechRecognition { transcribe(audio: Blob, opts: { language: 'ar'; childVoice: true }): Promise<{ words: { text: string; startMs: number; endMs: number; confidence: number }[] }> }
export interface RecitationFinding { type: 'missing' | 'extra' | 'incorrect' | 'order' | 'hesitation' | 'incomplete'; segment: number; word?: number; confidence: number }
export interface ChildSpeechAssessment { assess(audio: Blob, reference: HadithRecord): Promise<{ findings: RecitationFinding[]; confidence: 'estimated' | 'uncertain' }> }
export interface SpacedRepetitionService { next(history: { at: number; result: ReviewResult }[]): Promise<{ dueAt: number }> }
export interface AdaptiveLearningService { recommend(childId: string): Promise<{ activity: string; reason: string }[]> }
export interface ParentalAuth { verify(secret: string): Promise<boolean>; enrolBiometric?(): Promise<boolean> }
export interface CloudStorage { put(key: string, data: Blob): Promise<string>; remove(key: string): Promise<void> }
export interface PushNotifications { scheduleReviewReminder(childId: string, at: number): Promise<void> }
export interface ScholarlyCMS { submitForReview(contentId: string): Promise<void>; status(contentId: string): Promise<'draft' | 'in-review' | 'approved'> }

export const INTEGRATIONS: { id: string; name: string; status: IntegrationStatus; today: string; production: string }[] = [
  { id: 'hadith-db', name: 'قاعدة الأحاديث الموثقة', status: 'local-demo', today: 'ملف JSON محلي مولّد من مصدرين رقميين مع مطابقة آلية للألفاظ', production: 'قاعدة بيانات معتمدة على طبعة محققة يراجعها مختصون' },
  { id: 'audio-streaming', name: 'بث التسجيلات الصوتية', status: 'not-connected', today: 'لا توجد تسجيلات؛ يظهر المشغّل بوضع المعاينة الصامتة', production: 'تسجيلات بشرية مرخّصة لقارئ مؤهل' },
  { id: 'audio-sync', name: 'مزامنة الصوت مع النص', status: 'not-connected', today: 'توقيت تقديري بحسب عدد الكلمات', production: 'طوابع زمنية حقيقية لكل مقطع وكلمة' },
  { id: 'asr', name: 'التعرف على الكلام العربي', status: 'not-connected', today: 'غير متصل', production: 'محرك معتمد ومختبَر على أصوات الأطفال' },
  { id: 'assessment', name: 'تقييم تسميع الطفل', status: 'not-connected', today: 'تقييم ذاتي من الطفل ثم اعتماد من الوالدين', production: 'تقدير آلي مساعد يبقى القرار فيه للوالدين أو المعلم' },
  { id: 'srs', name: 'محرك المراجعة المتباعدة', status: 'local-demo', today: 'يعمل محليًا بسلّم ١–٣–٧–١٤–٣٠–٦٠–٩٠ يومًا', production: 'معايرة الفواصل من بيانات فعلية' },
  { id: 'adaptive', name: 'محرك التعلم التكيفي', status: 'local-demo', today: 'قواعد محلية مبنية على سجل الطفل', production: 'نموذج يُبنى ويُختبر تربويًا' },
  { id: 'auth', name: 'توثيق الوالدين', status: 'local-demo', today: 'رمز من أربعة أرقام محفوظ على الجهاز', production: 'حساب موثّق وبصمة الجهاز' },
  { id: 'cloud', name: 'التخزين السحابي', status: 'not-connected', today: 'كل شيء على هذا الجهاز فقط', production: 'مزامنة مشفّرة بموافقة الوالدين' },
  { id: 'push', name: 'الإشعارات', status: 'not-connected', today: 'غير متصل', production: 'تذكير هادئ بمواعيد المراجعة للوالدين' },
  { id: 'cms', name: 'إدارة المحتوى العلمي', status: 'not-connected', today: 'شاشة معاينة للقراءة مع أداة تحقق من ملفات الاستيراد', production: 'تحرير ومراجعة واعتماد متعدد المراحل' },
]
