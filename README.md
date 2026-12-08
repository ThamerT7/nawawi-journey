# طريق الأربعين النووية — The 40 Nawawi Journey

Interactive prototype of a children's app (ages 6–14) for memorizing, understanding, applying and
retaining the 42 hadiths of Imam al-Nawawi's collection, with a parent mode called «رفيق الطريق».

Everything runs in the browser and stays on the device. There is no backend.

## Run

```bash
npm install
npm run dev        # http://127.0.0.1:5199
npm run build      # typecheck + production build into dist/
npm run content    # rebuild src/content/generated/hadiths.json from data-src/raw
```

The app opens on a welcome flow. Choose «استكشف رحلة جاهزة» for two seeded demo children, or
«أنشئ رحلة طفلك» for the full parent setup. The demo parent PIN is 1234.

Add `?still` before the `#` in the URL to switch all animation off for one visit.

## Deploy

Live at https://nawawi-journey-production.up.railway.app (Railway project `nawawi-journey`).
`server.js` serves `dist/` with no dependencies; `railway.json` holds the build and start commands.

```bash
railway up --detach
```

## What is real, simulated, or a placeholder

| Area | State |
|---|---|
| Hadith text for all 42 | Real. Sliced from a public dataset, never typed by hand, and checked word for word against a second dataset. Vocalization is completed by tool and settled against a printed, fully vocalized edition where sources disagree (see below). A scholar has not signed it off. |
| Lessons for hadiths 1, 2, 16 | Demonstration content written for the prototype. Labelled in the app as awaiting scholarly review. |
| Lessons for the other 39 | Structure only. Explanation, story, discovery question and practical activity show labelled placeholders. Text-based memorization and games work. |
| Theme tags, child-friendly titles, memorization segments | Editorial first pass. Labelled as awaiting review. |
| Audio of the hadith | Synthetic speech (ElevenLabs, voice «Mohammed - Deep Arabic Narrator»), one recording per hadith made from the fully vocalized text, with approximate segment timings. Labelled in the app as machine speech awaiting a pronunciation check. Parents can mark each recording in «مراجعة نطق التسجيلات». |
| Narration of stories and explanations | Off by default. A parent can enable device speech, labelled as machine reading. |
| Recording | Real (MediaRecorder), stored in IndexedDB on the device. Falls back to unrecorded recitation. |
| Recitation assessment | Child self-check plus parent approval. No speech recognition is connected, and the app says so. |
| Progress, rewards, spaced review, recommendations, insights | Real, computed locally from logged evidence. |
| Parent PIN | Local demo protection only. |

The parent area lists every production integration and its current state at «رفيق الطريق ← الإعدادات ← الربط التقني».

## Hadith text pipeline

`tools/build-content.mjs` reads `data-src/raw/` and writes `src/content/generated/hadiths.json`.

- Source used: `fawazahmed0/hadith-api` (`ara-nawawi`). Cross-check source: `AhmedBaset/hadith-json`. Both trace back to sunnah.com.
- Each hadith is split into narrator line, hadith text, source citation, and (where present) a second narration or a companion's statement, using position anchors only.
- Edits are typographic and listed in the output file: the written salutation becomes ﷺ, HTML tags and stray quote marks are removed, in-text editorial reference numbers move to a separate field.
- The tool fails the integrity count if any word of the narrator line or hadith text differs from the source, or is missing from the second dataset. Current result: 42 of 42.

To import a reviewed edition later, replace the raw files (or add an adapter) and rerun `npm run content`. The parent area also has a JSON validator for the record shapes.

## Vocalization (tashkeel)

`tools/vocalize.mjs` runs inside the content build and never changes a letter.

- Base text: the dataset above, which leaves some endings and a few words unmarked.
- A fully vocalized digital reference (`data-src/raw/vocalized/`) is aligned word by word. Marks are merged only when both spell the word with the same letters and do not contradict each other.
- A word ending in sukun before a connecting alef takes the helping vowel (عَنِ الْإِسْلَامِ).
- Where the two contradict, the word was read from the printed edition «متون طالب العلم — المستوى الثاني» (تحقيق د. عبد المحسن القاسم, `data-src/raw/alqasim/0200Mutoon.pdf`) and recorded with its page in `data-src/vocalization-overrides.json`. Edit decisions in `tools/make-overrides.mjs`.
- `data-src/vocalization-report.json` lists what was merged, what was kept, and anything still open. Nothing is open in the parts that are read aloud.
- Bracketed insertions from the dataset's editor (reference numbers, and an added phrase in hadith 14 that neither printed edition has) are kept as notes outside the hadith wording.

## Audio

```bash
node tools/audio-lines.mjs write lines.json   # exact text to record, per hadith
node tools/audio-align.mjs                    # takes in data-src/audio/takes/NN.mp3 → public/audio + timings
```

Each take is the narrator line plus the main text. `audio-align.mjs` matches segment boundaries to the pauses in the recording, so timings are approximate. A new voice or a human reader only needs new files in `data-src/audio/takes/` and an updated `data-src/audio/voice.json`.

## Read aloud («اقرأ لي»)

Every question, choice, explanation, story scene and feedback line has a speaker button (`src/ui/ReadAloud.tsx`). A sentence that has a recording is played from it. The guide's speech bubbles are recorded too (`GUIDE` in `src/content/speech-static.ts`); a bubble that shows the child's name, a count or a title the parents wrote is spoken without that part (`GUIDE_SAY`, passed as `say` to `GuideSays`), and a station title is spoken from its own recording. Anything without a recording can be read by the device's own Arabic voice (Web Speech API), labelled «صوت الجهاز الآلي», but only if a parent turns that on in Settings; otherwise no button is shown for it. The hadith text is never read by the device voice.

All 644 sentences (549 lesson and contest lines, 53 guide lines, 42 station titles) were recorded on 2026-12-05 with the synthetic voice «Mohammed - Deep Arabic Narrator» (ElevenLabs, Eleven v4), 45 minutes in all, 53 MB. Nobody qualified has listened to them yet. A station title that quotes its hadith takes the hadith's own vocalization.

Recording pipeline:

1. `node tools/speech-lines.mjs` collects the sentences into `data-src/speech/lines.json`. A sentence's id is a hash of its exact displayed text (`lineId` in `src/content/speech-static.ts`), so changing the wording drops its recording.
2. `node tools/speech-vocalized.mjs check` validates `data-src/speech/vocalized.json`: marks only, no letter or punctuation mark changed, no word left bare, and a quotation of hadith words takes the hadith's own vetted vocalization. The vocalization of these sentences was written for the prototype, not taken from a source, and needs a reviewer.
3. `node tools/speech-vocalized.mjs write FILE` gives the lines to record; takes go to `data-src/speech/takes/<id>.mp3`.
4. `node tools/speech-takes.mjs LOG DOWNLOADS FROM_STAMP` files a session's downloads under their ids (same order as generated) and flags takes whose length does not fit their text.
5. `node tools/speech-audio.mjs` publishes them to `public/audio/say` and writes `src/content/generated/speech.json`.

## Structure

```
src/
  domain/types.ts        data models: hadith, segment, educational content, audio, progress, milestone
  content/               catalogue of 42, worlds, themes, demo lessons, generated text
  engines/               progress and status, spaced review, rewards, adaptive recommendations, daily session
  store/                 zustand store, persisted to localStorage, with seeded demo families
  integrations/          interfaces for the services production will need
  ui/, art/              design system and original illustrations
  art/map/               the adventure map: geometry (geo), props drawn from the foot (props),
                         seven painted worlds (worlds), moving sprites (sprites), world emblems
  screens/
    onboarding/          welcome, parent setup wizard, «عهد الطريق»
    child/               adventure map, world, library, daily session
    lesson/              station hub, eight steps, audio player, memorization lab, recitation
    games/               four game engines behind 14 games, station, world and family challenges
    review/, rewards/    «زاد الطريق», treasures, reward unlock, grand prize, graduation, certificate
    parent/              dashboard, 42-hadith matrix, review and approval, test mode, rewards, plan, settings
```

## How the map is drawn and moved

- Each world is one static SVG picture (`WorldArt`), 800 map units tall, with a seam painted into the world below. Pictures never animate, so scrolling stays cheap.
- Everything that moves (clouds, birds, boats, windmill, snow, aurora) is an HTML sprite in `sprites.tsx`, animated only with transform and opacity, sized in map units through `--u`, and mounted only while its world is near the screen.
- The road is its own SVG layer: stone ahead, gold behind. When the child has advanced since the map was last open, the guide flies the new stretch while it turns gold and the camera follows.
- The guide «نبيه» is a golden hoopoe (`src/art/Guide.tsx`), drawn as vector art after the family's own character sheet. He perches beside the next station facing it, flies with `fly`, and cheers when tapped.
- Screens slide in by direction (`.page-fwd`, `.page-back`, `.page-tab`) and their sections rise one after another (`.stagger`).
- `?still` in the URL, or the family's "reduce motion" setting, turns all of this off (`useStill()` in `src/lib/motion.ts`).
- Scenery only: no people are drawn anywhere on the map.

## Deploying

`railway up --detach --service <service id>` from this folder. The upload leaves the recordings out (`public/audio` in `.railwayignore`, about 74 MB) because the CLI gives up on uploads longer than about 90 seconds. The build runs `tools/audio-sync.mjs`, which copies every recording listed in `audio-manifest.json` from the site that is already live and checks each one against its size and SHA-1; a mismatch fails the build and the previous deployment stays live.

After adding or changing recordings: run `npm run audio:manifest`, remove the `public/audio` line from `.railwayignore` for one upload on a fast connection, then put it back.

## Rules the code keeps

- A hadith is complete only when the family's requirements are met from evidence. Opening a lesson or playing audio never completes it.
- A reward latches when earned and is never removed, including when a later review goes badly.
- Wrong options in games are real words from the same hadith, and are never presented as prophetic speech.
- No prophet or companion is depicted. Story characters are invented contemporary children.
- No leaderboards, sibling comparison, timers, lives, ads, or purchases.

## Before any release

1. A qualified scholar checks the 42 texts against a chosen printed edition and reviews every piece of educational content.
2. Specialists decide how hadiths 4, 8, 14, 17, 25 and 29 are presented to each age band. The app currently flags them for learning beside a parent.
3. A qualified listener checks every synthetic recording against the vocalized text, or a human reader replaces them.
4. Real parental authentication, and a decision on cloud storage and consent for recordings.
5. Microphone recording needs a test on real phones. It could not be exercised inside the development preview pane.
