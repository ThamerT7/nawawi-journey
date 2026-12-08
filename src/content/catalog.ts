import type { HadithMeta, ThemeId } from '@/domain/types'

/**
 * Editorial catalogue for the 42 hadiths.
 * Titles are educational labels; narrator names are read from each hadith's own isnad text.
 * Theme tags are a first editorial pass and are shown in the app as awaiting scholarly review.
 */
type Row = [title: string, narrator: string, themes: ThemeId[], icon: string, guidance?: string]
const G = 'في هذا الحديث ألفاظ وأحكام تحتاج إلى شرح مختص. يُنصح أن يتعلمه الطفل بمرافقة أحد والديه أو معلمه.'

const ROWS: Record<number, Row> = {
  1: ['إنما الأعمال بالنيات', 'عمر بن الخطاب', ['niyyah'], 'Compass'],
  2: ['حديث جبريل', 'عمر بن الخطاب', ['ibadah', 'muraqabah'], 'MessageCircleQuestion'],
  3: ['أركان الإسلام', 'عبد الله بن عمر', ['ibadah'], 'Landmark'],
  4: ['مراحل خلق الإنسان', 'عبد الله بن مسعود', [], 'Sprout', G],
  5: ['نتّبع ولا نبتدع', 'عائشة أم المؤمنين', [], 'Route'],
  6: ['الحلال بيّن والحرام بيّن', 'النعمان بن بشير', ['muraqabah', 'dabt'], 'Scale'],
  7: ['الدين النصيحة', 'تميم الداري', ['muamalah'], 'HandHeart'],
  8: ['حرمة المسلم', 'عبد الله بن عمر', [], 'ShieldCheck', G],
  9: ['أفعل ما أستطيع', 'أبو هريرة', ['ibadah'], 'Footprints'],
  10: ['إن الله طيب لا يقبل إلا طيبًا', 'أبو هريرة', ['ibadah'], 'Apple'],
  11: ['دع ما يريبك', 'الحسن بن علي', ['dabt', 'muraqabah'], 'Lightbulb'],
  12: ['ترك ما لا يعنيني', 'أبو هريرة', ['akhlaq', 'dabt'], 'Focus'],
  13: ['أحب لأخي ما أحب لنفسي', 'أنس بن مالك', ['akhlaq', 'rahmah', 'muamalah'], 'HeartHandshake'],
  14: ['حرمة دم المسلم', 'عبد الله بن مسعود', [], 'Shield', G],
  15: ['قل خيرًا أو اصمت', 'أبو هريرة', ['akhlaq', 'muamalah'], 'MessageCircleHeart'],
  16: ['لا تغضب', 'أبو هريرة', ['dabt', 'akhlaq'], 'Wind'],
  17: ['الإحسان في كل شيء', 'شداد بن أوس', ['ihsan', 'rahmah'], 'Sparkles', G],
  18: ['اتق الله حيثما كنت', 'أبو ذر ومعاذ بن جبل', ['muraqabah', 'akhlaq'], 'Eye'],
  19: ['احفظ الله يحفظك', 'عبد الله بن عباس', ['muraqabah'], 'Umbrella'],
  20: ['الحياء', 'أبو مسعود الأنصاري', ['akhlaq'], 'Flower2'],
  21: ['قل آمنت بالله ثم استقم', 'سفيان بن عبد الله', ['ibadah'], 'Mountain'],
  22: ['الطريق إلى الجنة', 'جابر بن عبد الله', ['ibadah'], 'DoorOpen'],
  23: ['الطهور شطر الإيمان', 'أبو مالك الأشعري', ['ibadah'], 'Droplets'],
  24: ['يا عبادي', 'أبو ذر الغفاري', ['muraqabah'], 'CloudSun'],
  25: ['أبواب الصدقة كثيرة', 'أبو ذر الغفاري', ['ihsan'], 'Gift', G],
  26: ['كل يوم صدقة', 'أبو هريرة', ['ihsan', 'muamalah'], 'Sun'],
  27: ['البر حسن الخلق', 'النواس بن سمعان ووابصة بن معبد', ['akhlaq', 'muraqabah'], 'Smile'],
  28: ['عليكم بسنتي', 'العرباض بن سارية', [], 'BookOpen'],
  29: ['أبواب الخير', 'معاذ بن جبل', ['ibadah', 'dabt'], 'KeyRound', G],
  30: ['حدود الله', 'أبو ثعلبة الخشني', ['masuliyyah', 'ibadah'], 'Fence'],
  31: ['الزهد', 'سهل بن سعد الساعدي', ['akhlaq'], 'Feather'],
  32: ['لا ضرر ولا ضرار', 'أبو سعيد الخدري', ['muamalah', 'masuliyyah'], 'Handshake'],
  33: ['البينة على المدعي', 'عبد الله بن عباس', ['sidq', 'masuliyyah'], 'FileCheck'],
  34: ['تغيير المنكر', 'أبو سعيد الخدري', ['masuliyyah'], 'Megaphone'],
  35: ['كونوا عباد الله إخوانًا', 'أبو هريرة', ['akhlaq', 'muamalah'], 'Users'],
  36: ['من نفّس عن مؤمن كربة', 'أبو هريرة', ['ihsan', 'rahmah', 'muamalah'], 'LifeBuoy'],
  37: ['الحسنات والسيئات', 'عبد الله بن عباس', ['niyyah'], 'Star'],
  38: ['محبة الله لعبده', 'أبو هريرة', ['ibadah'], 'Heart'],
  39: ['رفع الخطأ والنسيان', 'عبد الله بن عباس', ['rahmah'], 'Eraser'],
  40: ['كن في الدنيا كأنك غريب', 'عبد الله بن عمر', ['masuliyyah'], 'Backpack'],
  41: ['اتباع ما جاء به النبي ﷺ', 'عبد الله بن عمرو بن العاص', ['ibadah'], 'Navigation'],
  42: ['سعة مغفرة الله', 'أنس بن مالك', ['rahmah'], 'CloudRain'],
}

export const HADITH_META: HadithMeta[] = Object.entries(ROWS).map(([n, [title, narrator, themes, icon, parentGuidance]]) => ({
  number: Number(n), id: `nawawi-${String(n).padStart(2, '0')}`, title, narrator, themes, icon, parentGuidance,
}))

export const THEMES: Record<ThemeId, { label: string; color: string }> = {
  niyyah: { label: 'النية والإخلاص', color: '#38947c' },
  akhlaq: { label: 'الأخلاق', color: '#ef927e' },
  sidq: { label: 'الصدق', color: '#83c5e8' },
  rahmah: { label: 'الرحمة', color: '#b7a9e6' },
  ibadah: { label: 'العبادة', color: '#174c40' },
  ihsan: { label: 'الإحسان', color: '#d9a63a' },
  muamalah: { label: 'التعامل مع الآخرين', color: '#d9705b' },
  masuliyyah: { label: 'المسؤولية', color: '#5d736d' },
  muraqabah: { label: 'مراقبة الله', color: '#2b7a65' },
  dabt: { label: 'ضبط النفس', color: '#8a78d0' },
}

export interface World {
  id: number
  name: string
  tagline: string
  from: number
  to: number
  treasure: string
  /** sky top, sky bottom, far ground, near ground, accent */
  palette: { skyTop: string; skyBottom: string; far: string; near: string; accent: string; path: string }
}

/** Motivational adventure themes — not a scholarly classification of the hadiths. */
export const WORLDS: World[] = [
  { id: 1, name: 'وادي البداية', tagline: 'هنا تبدأ الخطوة الأولى', from: 1, to: 6, treasure: 'بذرة البداية', palette: { skyTop: '#bfe6f5', skyBottom: '#e9f6e4', far: '#8fcfa9', near: '#5fb58d', accent: '#f3c969', path: '#fff3d1' } },
  { id: 2, name: 'غابة الاكتشاف', tagline: 'بين الأشجار أسرار جميلة', from: 7, to: 12, treasure: 'ورقة الاكتشاف', palette: { skyTop: '#a8dccf', skyBottom: '#d6efd9', far: '#3f9c7d', near: '#2b7a65', accent: '#ef927e', path: '#f7e8c3' } },
  { id: 3, name: 'جزيرة الأخلاق', tagline: 'شاطئ دافئ وقلوب طيبة', from: 13, to: 18, treasure: 'صدفة الأخلاق', palette: { skyTop: '#9ad4ee', skyBottom: '#d8eefa', far: '#62b6dd', near: '#f6dea5', accent: '#ef927e', path: '#fff6dc' } },
  { id: 4, name: 'جبال المثابرة', tagline: 'خطوة بعد خطوة نصل', from: 19, to: 24, treasure: 'حجر المثابرة', palette: { skyTop: '#c9c0ee', skyBottom: '#e9e4f8', far: '#8f86c4', near: '#6f7fa8', accent: '#f3c969', path: '#f3eefc' } },
  { id: 5, name: 'مدينة الحكمة', tagline: 'نوافذ مضيئة وأفكار عميقة', from: 25, to: 30, treasure: 'مفتاح الحكمة', palette: { skyTop: '#f6c6a8', skyBottom: '#fbe7c9', far: '#e2a184', near: '#c97f66', accent: '#174c40', path: '#fff3e0' } },
  { id: 6, name: 'حدائق الإحسان', tagline: 'نزرع الخير فيزهر', from: 31, to: 36, treasure: 'زهرة الإحسان', palette: { skyTop: '#bfe9dc', skyBottom: '#f3f8dc', far: '#9bd18a', near: '#6fba7b', accent: '#ef927e', path: '#fffbe6' } },
  { id: 7, name: 'قمة الرحلة', tagline: 'النجوم قريبة من هنا', from: 37, to: 42, treasure: 'نجمة القمة', palette: { skyTop: '#123a33', skyBottom: '#2b6f62', far: '#1f5a4d', near: '#2f7d6a', accent: '#f3c969', path: '#d9f0e6' } },
]

export const worldOf = (n: number) => WORLDS.find((w) => n >= w.from && n <= w.to) ?? WORLDS[0]
