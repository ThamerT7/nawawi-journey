/**
 * «اقرأ لي» — what is shared between the app and the recording tools: how a sentence gets its
 * recording id, how composed feedback is split into reusable recordings, and the fixed interface
 * sentences that are recorded once.
 */

/** Stable id of a sentence, from its exact displayed text (cyrb53, the same in the app and in node). */
export function lineId(text: string) {
  const s = text.normalize('NFC').trim()
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')
}

export const CHOICE_LABELS = ['الاختيار الأول', 'الاختيار الثاني', 'الاختيار الثالث', 'الاختيار الرابع']
export const SAY = {
  wellDone: 'أحسنت!',
  theAnswer: 'الجواب',
  learned: 'ما نتعلمه من الحديث',
  learnedContest: 'ما تعلمناه من الحديث',
  storyMeaning: 'معنى الحديث في القصة',
  think: 'فكّر',
  whatToDo: 'ماذا أفعل؟',
  withParent: 'مع والديّ',
  beforeStart: 'قبل أن نبدأ. قل لأحد والديك ما الذي يخطر ببالك حين تسمع هذا العنوان، ثم استمعا للحديث معًا.',
  talk: 'أسئلة للحوار',
  talk1: 'ما الكلمة التي لم تفهمها في الحديث؟',
  talk2: 'ماذا يطلب منا هذا الحديث أن نفعل؟',
  talk3: 'أين نرى معنى هذا الحديث في بيتنا؟',
  bravo: 'أحسنت يا بطل!',
  almost: 'اقتربت كثيرًا، حاول مرة أخرى.',
}
/** Sentences produced by the games and the contest themselves. */
const GAME_LINES = [
  'اختر الكلمة التي تكمل النص', 'اختر ما يأتي بعد هذا المقطع', 'أي عبارة ظهرت قبل قليل؟', 'من راوي هذا الحديث؟',
  'أي مقطع سمعته الآن؟', 'ما الذي يأتي بعد هذا المقطع؟',
  'هذه هي الكلمة في موضعها.', 'هذه كلمة من الحديث، لكن موضعها ليس هنا. اقرأ ما حولها وحاول مرة أخرى.',
  'هكذا يتصل النص.', 'هذا مقطع من الحديث، لكنه لا يأتي هنا. حاول مرة أخرى.',
  'هذه هي العبارة.', 'هذه عبارة من الحديث، لكنها ليست التي ظهرت. يمكنك أن تراها مرة أخرى.',
  'راوي هذا الحديث صحابي آخر. اقرأ التلميح وحاول مرة أخرى.',
  'أذن واعية! هذا هو المقطع.', 'هذا مقطع آخر من الحديث. استمع مرة ثانية.',
  'ممتاز، هكذا يتتابع نص الحديث.', 'هذا من الحديث، لكن موضعه في مكان آخر.', 'هذا راوٍ لحديث آخر من الأربعين.',
]
export const STATIC_LINES = [...CHOICE_LABELS, ...Object.values(SAY), ...GAME_LINES]

/** What the guide «نبيه» says in his speech bubbles, word for word as shown. */
export const GUIDE = {
  quizListen: 'استمع للحديث أولًا وتابع الكلمات، ثم نبدأ المسابقة.',
  quizRead: 'اقرأ الحديث أولًا بتمعّن، ثم نبدأ المسابقة.',
  quizGood: 'أحسنت! أعد المسابقة لتجمع النجوم الباقية.',
  quizStart: 'بداية طيبة. استمع للحديث مرة أخرى ثم جرّب من جديد.',
  reviewGoal: 'الهدف أن يبقى الحديث معك العمر كله، لا أن نحفظه لجائزة ثم ننساه.',
  reviewNothingDue: 'لا شيء مستحق اليوم. إن أحببت، اختر حديثًا تراجعه الآن.',
  reviewRecall: 'أغمض عينيك وسمّع الحديث بصوتك من ذاكرتك، ثم اضغط لترى النص وتتأكد.',
  reviewEasy: 'ما شاء الله، حفظك ثابت!',
  reviewGood: 'أحسنت، تذكرته جيدًا.',
  reviewHard: 'اجتهدت وتذكرت. سنراجعه في الموعد نفسه ليقوى.',
  reviewForgot: 'لا بأس أبدًا. سنراجعه قريبًا ويعود أقوى.',
  tellParents: 'هل تستطيع أن تخبر والديك عن معنى هذا الحديث بكلماتك؟',
  storyWait: 'حتى تجهز القصة: احكِ لوالديك موقفًا من يومك يشبه معنى هذا الحديث.',
  applyWait: 'كيف يمكنك تطبيق ما تعلمته اليوم؟ اختر موقفًا تستطيع فيه العمل بهذا الحديث.',
  reciteMost: 'أحسنت يا بطل، تذكرت معظم الحديث! بقي جزء صغير نراجعه معًا.',
  reciteSome: 'اقتربت كثيرًا، حاول مرة أخرى بعد تمرين قصير.',
  reciteImproved: 'لقد تحسن حفظك مقارنة بالمحاولة السابقة.',
  gameNice: 'عمل جميل!',
  gameProgress: 'عمل جميل، وأنت تتقدم في كل محاولة.',
  stationRetry: 'عمل جميل! بقيت بعض أسئلة الفهم نحاولها مرة أخرى.',
  stationDone: 'أحسنت يا بطل! أنهيت تحدي المحطة.',
  worldRecalled: 'أحسنت! تذكرت ما حفظته من هذا العالم.',
  worldClose: 'اقتربت جدًا من الكنز، بقي أن نراجع بعض الأحاديث معًا.',
  worldWait: 'تحدي العالم ينتظرك بعد أن تحفظ بعض أحاديثه. لنبدأ بأول محطة!',
  familyStart: 'اجلسا معًا. يسمّع أحدكما مقطعًا، ثم يكمل الآخر. لا فائز ولا خاسر، نصل إلى آخر الحديث معًا.',
  familyTalk: 'أحسنتما! قبل أن ننتهي، اختارا سؤالًا وتحدثا عنه دقيقة.',
  parentsWelcome: 'أهلًا بكم! أنتم «رفيق الطريق»: تختارون الخطة والمكافآت، وتستمعون لطفلكم وتعتمدون حفظه.',
  rewardsAgree: 'اجلسوا معًا واتفقوا: بعد كم حديث تأتي كل مكافأة؟ المكافأة قد تكون نزهة أو وقتًا خاصًّا، وليست شراءً بالضرورة.',
}
/**
 * Spoken form of the bubbles that show something which cannot be recorded ahead: the child's name,
 * a count, or a title the parents wrote. The recording says the same sentence without that part.
 */
export const GUIDE_SAY = {
  niceThinking: 'تفكير جميل! لنسمع الآن ماذا علّمنا رسول الله ﷺ.',
  newStation: 'محطة جديدة عنوانها',
  expect: 'ماذا تتوقع أن نتعلم فيها؟',
  quizPerfect: 'ما شاء الله! فهمت الحديث فهمًا جميلًا.',
  reciteYoung: 'اجلس بجانب أحد والديك وسمّع له الحديث من حفظك. أنا أستمع!',
  reciteReady: 'جاهز؟ سمّع الحديث من حفظك دون أن تنظر إلى النص.',
  reciteAll: 'أحسنت! سمّعت الحديث كله!',
  todayEnough: 'ما شاء الله! يكفي هذا لليوم إن أحببت.',
  todayPlanned: 'أهلًا! اخترت لك خطوات قصيرة تناسب وقتك اليوم.',
  todayFree: 'اليوم ليس من أيام خطتك، لكن الطريق مفتوح إن أحببت خطوة صغيرة.',
  worldPartial: 'نبدأ التحدي بما حفظت؟',
  rewardReady: 'نادِ أحد والديك وأخبره أنك أتممت المحطة!',
}
/** Bubbles that name one of the seven worlds: recorded once per world. */
export const GUIDE_WORLD = {
  allMemorized: (world: string) => `حفظت أحاديث ${world} كلها. جاهز لتحدي العالم؟`,
  done: (world: string) => `أتممت ${world}! أحسنت يا بطل.`,
}
export const guideLines = (worlds: string[]) => [...Object.values(GUIDE), ...Object.values(GUIDE_SAY), ...worlds.flatMap((w) => [GUIDE_WORLD.allMemorized(w), GUIDE_WORLD.done(w)])]

/**
 * Splits composed feedback into sentences that are recorded once and reused:
 * «أحسنت! …» → [أحسنت!, …] and «الجواب: «س». …» → [الجواب, س, …].
 */
export function speechParts(text: string): string[] {
  const t = text.normalize('NFC').trim()
  const answer = /^الجواب: «([^»]+)»\. (.+)$/s.exec(t)
  if (answer) return [SAY.theAnswer, answer[1], answer[2]]
  const praise = /^أحسنت! (.+)$/s.exec(t)
  if (praise) return [SAY.wellDone, praise[1]]
  return [t]
}
