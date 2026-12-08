import clsx, { type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { AgeBand } from '@/domain/types'

/** Joins class names; a later utility overrides an earlier one of the same kind (bg, padding, colour…). */
export const cn = (...v: ClassValue[]) => twMerge(clsx(v))
export const DAY = 86_400_000

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
/** Arabic-Indic digits for anything shown to the family. */
export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)])
export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`
export const ageBand = (age: number): AgeBand => (age <= 8 ? '6-8' : age <= 11 ? '9-11' : '12-14')
export const AGE_BAND_LABEL: Record<AgeBand, string> = { '6-8': '٦–٨ سنوات', '9-11': '٩–١١ سنة', '12-14': '١٢–١٤ سنة' }

const DIAC = /[ً-ْٰـ]/g
/** Letters only, for search and tap-to-explain matching. Never used to display hadith text. */
export const plainAr = (s: string) => s.replace(DIAC, '').replace(/[^ء-ي\s]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim()
export const stripPunct = (w: string) => w.replace(/[،.؛:؟!«»"()\[\]]/g, '')

/** Deterministic shuffle so a round looks the same when React re-renders. */
export function shuffle<T>(list: T[], seed = 1): T[] {
  const a = [...list]
  let s = seed * 9301 + 49297
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
export const daysBetween = (a: number, b: number) => Math.round((startOfDay(b) - startOfDay(a)) / DAY)
export const fmtDate = (t: number) => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long' }).format(t)
export const fmtDateLong = (t: number) => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long', year: 'numeric' }).format(t)
export const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
export function relDay(t: number, now: number) {
  const d = daysBetween(now, t)
  if (d === 0) return 'اليوم'
  if (d === 1) return 'غدًا'
  if (d === -1) return 'أمس'
  if (d > 1) return `بعد ${ar(d)} ${d <= 10 ? 'أيام' : 'يومًا'}`
  return `منذ ${ar(-d)} ${-d <= 10 ? 'أيام' : 'يومًا'}`
}
/** «حديث واحد / حديثان / ٣ أحاديث / ١٢ حديثًا» */
export function hadithCount(n: number) {
  if (n === 0) return 'لا أحاديث'
  if (n === 1) return 'حديث واحد'
  if (n === 2) return 'حديثان'
  if (n <= 10) return `${ar(n)} أحاديث`
  return `${ar(n)} حديثًا`
}
export const pct = (a: number, b: number) => (b <= 0 ? 0 : Math.round((a / b) * 100))
/** Arabic count agreement for a regular noun: «خطوة واحدة / خطوتان / ٣ خطوات / ١٤ خطوة». */
export function countOf(n: number, one: string, two: string, few: string) {
  if (n === 0) return `لا ${few}`
  if (n === 1) return `${one} واحدة`
  if (n === 2) return two
  if (n <= 10) return `${ar(n)} ${few}`
  return `${ar(n)} ${one}`
}
