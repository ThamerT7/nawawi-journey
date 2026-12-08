/**
 * Import validator for verified content files. It checks shape and internal consistency only and
 * never writes anything: real imports go through scholarly review first.
 */
export interface Issue { path: string; message: string }
export interface ValidationResult { kind: 'hadith' | 'education' | 'unknown'; label: string; issues: Issue[]; preview?: string }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v)
const PART_KINDS = ['isnad', 'matn', 'takhrij', 'athar']
const AGES = ['6-8', '9-11', '12-14']
const STATUSES = ['verified-source', 'demo-pending-review', 'placeholder']

function validateHadith(v: Record<string, unknown>, at: string): ValidationResult {
  const issues: Issue[] = []
  const bad = (path: string, message: string) => issues.push({ path: `${at}${path}`, message })
  if (!isInt(v.number) || v.number < 1 || v.number > 42) bad('.number', 'رقم الحديث يجب أن يكون عددًا صحيحًا بين ١ و٤٢')
  const parts = Array.isArray(v.parts) ? v.parts : null
  if (!parts || parts.length === 0) bad('.parts', 'قائمة الأجزاء مطلوبة وغير فارغة')
  parts?.forEach((p, i) => {
    if (!isObj(p)) return bad(`.parts[${i}]`, 'يجب أن يكون كائنًا')
    if (!PART_KINDS.includes(p.kind as string)) bad(`.parts[${i}].kind`, `القيمة يجب أن تكون إحدى: ${PART_KINDS.join(' / ')}`)
    if (!isStr(p.text)) bad(`.parts[${i}].text`, 'نص الجزء مطلوب')
    else if (/[<>]|\s{2,}/.test(p.text)) bad(`.parts[${i}].text`, 'النص يحتوي وسوم HTML أو مسافات مكررة')
    if (p.secondary !== undefined && typeof p.secondary !== 'boolean') bad(`.parts[${i}].secondary`, 'يجب أن تكون قيمة منطقية')
  })
  if (parts && !parts.some((p) => isObj(p) && p.kind === 'matn' && !p.secondary)) bad('.parts', 'لا يوجد جزء «matn» رئيسي لنص الحديث')
  const segments = Array.isArray(v.segments) ? v.segments : null
  if (!segments || segments.length === 0) bad('.segments', 'مقاطع الحفظ مطلوبة')
  segments?.forEach((s, i) => {
    if (!isObj(s)) return bad(`.segments[${i}]`, 'يجب أن يكون كائنًا')
    if (!isInt(s.part) || !parts || s.part < 0 || s.part >= parts.length) bad(`.segments[${i}].part`, 'يشير إلى جزء غير موجود')
    else if (isObj(parts[s.part]) && (parts[s.part] as Record<string, unknown>).kind !== s.kind) bad(`.segments[${i}].kind`, 'نوع المقطع لا يطابق نوع الجزء الذي ينتمي إليه')
    if (!isStr(s.text)) bad(`.segments[${i}].text`, 'نص المقطع مطلوب')
    else if (isInt(s.words) && s.text.split(' ').length !== s.words) bad(`.segments[${i}].words`, `عدد الكلمات المسجّل (${s.words}) لا يطابق النص (${s.text.split(' ').length})`)
    if (!isInt(s.words)) bad(`.segments[${i}].words`, 'عدد الكلمات مطلوب')
    if (typeof s.secondary !== 'boolean') bad(`.segments[${i}].secondary`, 'يجب أن تكون قيمة منطقية')
  })
  // Integrity: the segments of a part, joined, must reproduce the part's verified text exactly.
  if (parts && segments && issues.length === 0) {
    parts.forEach((p, i) => {
      const joined = segments.filter((s) => (s as Record<string, unknown>).part === i).map((s) => (s as Record<string, unknown>).text).join(' ')
      if (joined !== (p as Record<string, unknown>).text) bad(`.parts[${i}]`, 'مقاطع هذا الجزء لا تعيد تكوين نصه حرفيًا')
    })
  }
  const sessions = Array.isArray(v.sessions) ? v.sessions : null
  if (!sessions || sessions.length === 0) bad('.sessions', 'جلسات الحفظ مطلوبة')
  sessions?.forEach((s, i) => {
    if (!isObj(s)) return bad(`.sessions[${i}]`, 'يجب أن يكون كائنًا')
    if (s.title !== null && typeof s.title !== 'string') bad(`.sessions[${i}].title`, 'العنوان نص أو null')
    if (!Array.isArray(s.segments) || s.segments.length === 0) bad(`.sessions[${i}].segments`, 'قائمة المقاطع مطلوبة')
    else s.segments.forEach((x, k) => { if (!isInt(x) || !segments || x < 0 || x >= segments.length) bad(`.sessions[${i}].segments[${k}]`, 'يشير إلى مقطع غير موجود') })
  })
  if (!Array.isArray(v.books) || v.books.some((b) => typeof b !== 'string')) bad('.books', 'قائمة المصادر يجب أن تكون نصوصًا')
  if (!isInt(v.mainWordCount) || v.mainWordCount < 1) bad('.mainWordCount', 'عدد كلمات المتن مطلوب')
  if (!isObj(v.verification)) bad('.verification', 'بيانات التحقق مطلوبة')
  else for (const k of ['wordsMatchSource', 'crossCheckedSecondSource', 'scholarReviewed']) if (typeof v.verification[k] !== 'boolean') bad(`.verification.${k}`, 'يجب أن تكون قيمة منطقية')
  const matn = parts?.find((p) => isObj(p) && p.kind === 'matn')
  return { kind: 'hadith', label: `نص الحديث ${isInt(v.number) ? v.number : '؟'}`, issues, preview: isObj(matn) && isStr(matn.text) ? matn.text : undefined }
}

function validateQuestions(list: unknown, path: string, bad: (p: string, m: string) => void) {
  if (!Array.isArray(list)) return bad(path, 'قائمة الأسئلة مطلوبة')
  list.forEach((q, i) => {
    if (!isObj(q)) return bad(`${path}[${i}]`, 'يجب أن يكون كائنًا')
    if (!isStr(q.id)) bad(`${path}[${i}].id`, 'المعرّف مطلوب')
    if (!isStr(q.prompt)) bad(`${path}[${i}].prompt`, 'نص السؤال مطلوب')
    if (!Array.isArray(q.options) || q.options.length < 2) return bad(`${path}[${i}].options`, 'خياران على الأقل')
    if (q.options.filter((o) => isObj(o) && o.correct === true).length !== 1) bad(`${path}[${i}].options`, 'يجب أن يكون خيار واحد فقط صحيحًا')
    q.options.forEach((o, k) => {
      if (!isObj(o)) return bad(`${path}[${i}].options[${k}]`, 'يجب أن يكون كائنًا')
      if (!isStr(o.text)) bad(`${path}[${i}].options[${k}].text`, 'نص الخيار مطلوب')
      if (!isStr(o.feedback)) bad(`${path}[${i}].options[${k}].feedback`, 'لكل خيار تغذية راجعة تشرح ولا توبّخ')
    })
    if (q.ages !== undefined && (!Array.isArray(q.ages) || q.ages.some((a) => !AGES.includes(a as string)))) bad(`${path}[${i}].ages`, `الفئات العمرية: ${AGES.join(' / ')}`)
  })
}

function validateEducation(v: Record<string, unknown>, at: string): ValidationResult {
  const issues: Issue[] = []
  const bad = (path: string, message: string) => issues.push({ path: `${at}${path}`, message })
  const strList = (x: unknown, path: string, min = 1) => { if (!Array.isArray(x) || x.length < min || x.some((s) => !isStr(s))) bad(path, `قائمة نصوص (${min} على الأقل)`) }
  if (!isInt(v.hadith) || v.hadith < 1 || v.hadith > 42) bad('.hadith', 'رقم الحديث يجب أن يكون بين ١ و٤٢')
  if (!STATUSES.includes(v.status as string)) bad('.status', `حالة المراجعة: ${STATUSES.join(' / ')}`)
  if (!isObj(v.discover)) bad('.discover', 'قسم «أكتشف» مطلوب')
  else { for (const k of ['question', 'scenario', 'art', 'ask']) if (!isStr(v.discover[k])) bad(`.discover.${k}`, 'نص مطلوب'); strList(v.discover.answers, '.discover.answers', 2) }
  if (!Array.isArray(v.vocabulary)) bad('.vocabulary', 'قائمة المفردات مطلوبة')
  else v.vocabulary.forEach((w, i) => { if (!isObj(w) || !isStr(w.word) || !isStr(w.meaning)) bad(`.vocabulary[${i}]`, 'كلمة ومعناها') })
  if (!isObj(v.explanation)) bad('.explanation', 'الشرح بحسب العمر مطلوب')
  else for (const a of AGES) strList(v.explanation[a], `.explanation["${a}"]`)
  strList(v.values, '.values'); strList(v.objectives, '.objectives'); strList(v.discussion, '.discussion')
  if (!isObj(v.story)) bad('.story', 'القصة مطلوبة')
  else {
    for (const k of ['title', 'meaning', 'reflection']) if (!isStr(v.story[k])) bad(`.story.${k}`, 'نص مطلوب')
    strList(v.story.characters, '.story.characters')
    if (!Array.isArray(v.story.scenes) || v.story.scenes.length === 0) bad('.story.scenes', 'مشهد واحد على الأقل')
    else v.story.scenes.forEach((s, i) => { if (!isObj(s) || !isStr(s.art) || !isStr(s.text)) bad(`.story.scenes[${i}]`, 'رسم ونص') })
    if (!isObj(v.story.decision)) bad('.story.decision', 'قرار القصة مطلوب')
    else {
      if (!isStr(v.story.decision.prompt)) bad('.story.decision.prompt', 'نص السؤال مطلوب')
      const ch = v.story.decision.choices
      if (!Array.isArray(ch) || ch.length < 2) bad('.story.decision.choices', 'خياران على الأقل')
      else {
        ch.forEach((c, i) => { if (!isObj(c) || !isStr(c.id) || !isStr(c.label) || !isStr(c.art) || !isStr(c.outcome) || typeof c.constructive !== 'boolean') bad(`.story.decision.choices[${i}]`, 'id و label و art و outcome و constructive') })
        if (!ch.some((c) => isObj(c) && c.constructive === true)) bad('.story.decision.choices', 'يلزم خيار بنّاء واحد على الأقل')
      }
    }
  }
  validateQuestions(v.quiz, '.quiz', bad)
  validateQuestions(v.scenarios, '.scenarios', bad)
  if (!isObj(v.challenge)) bad('.challenge', 'نشاط «سُنّتي اليوم» مطلوب')
  else for (const k of ['title', 'explanation', 'action', 'withParent', 'reflection']) if (!isStr(v.challenge[k])) bad(`.challenge.${k}`, 'نص مطلوب')
  if (!Array.isArray(v.pairs)) bad('.pairs', 'أزواج المعنى والمثال مطلوبة')
  else v.pairs.forEach((p, i) => { if (!isObj(p) || !isStr(p.meaning) || !isStr(p.example)) bad(`.pairs[${i}]`, 'معنى ومثال') })
  if (v.status === 'verified-source') bad('.status', 'المحتوى التعليمي لا يُستورد بحالة «موثّق المصدر» قبل اعتماد مراجع مختص')
  return { kind: 'education', label: `الدرس التعليمي للحديث ${isInt(v.hadith) ? v.hadith : '؟'}`, issues, preview: isObj(v.discover) && isStr(v.discover.question) ? v.discover.question : undefined }
}

export function validateImport(text: string): { error?: string; results: ValidationResult[] } {
  let data: unknown
  try { data = JSON.parse(text) } catch (e) { return { error: `الملف ليس JSON صالحًا: ${(e as Error).message}`, results: [] } }
  const list: unknown[] = Array.isArray(data) ? data : isObj(data) && Array.isArray(data.hadiths) ? data.hadiths : [data]
  if (list.length === 0) return { error: 'الملف لا يحتوي سجلات.', results: [] }
  const results = list.map((item, i): ValidationResult => {
    const at = list.length > 1 ? `[${i}]` : '$'
    if (!isObj(item)) return { kind: 'unknown', label: `السجل ${i + 1}`, issues: [{ path: at, message: 'يجب أن يكون كائنًا' }] }
    if ('parts' in item || 'number' in item) return validateHadith(item, at)
    if ('discover' in item || 'hadith' in item) return validateEducation(item, at)
    return { kind: 'unknown', label: `السجل ${i + 1}`, issues: [{ path: at, message: 'نوع غير معروف: المتوقع سجل حديث (number, parts…) أو درس تعليمي (hadith, discover…)' }] }
  })
  const numbers = results.filter((r) => r.kind === 'hadith').map((r) => r.label)
  const dup = numbers.find((n, i) => numbers.indexOf(n) !== i)
  if (dup) results.push({ kind: 'unknown', label: 'تكرار', issues: [{ path: '$', message: `${dup} مكرر في الملف` }] })
  return { results }
}
