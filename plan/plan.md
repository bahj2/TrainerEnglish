# Lexicon Ear — Advanced Vocabulary & Accent Trainer (a rebuild of the reference site)

A web app for learning C1–C2 English words by hearing them in natural American and British speech, typing what you hear, and saying them aloud.
It recreates the reference site: dashboard, word library, word pages, Listening drill, Accent Lab and spaced review, with AI voices, AI pronunciation scoring and an AI coach.

## Who it's for
- Upper-intermediate and advanced English learners (IELTS/TOEFL, university, business use) who know basic English and want to build a richer vocabulary and sound more natural.
- People who learn best by listening and speaking rather than reading word lists.

## Core features and experience
- **Sign in with Google** — each learner keeps their own saved words, review schedule, streak and scores.
- **Dashboard ("Good to see you.")** — today's date, number of words due for review with a "Start review" button, shortcuts to Listening drill and Accent Lab, and four stats: day streak, words saved, listening accuracy %, pronunciation score. A "Words to discover" strip suggests three unsaved words.
- **Word library** — 144 curated C1–C2 words, each with level, part of speech, short definition and phonetic spelling. Filter by theme: Academic, Business, Emotions & Character, Debate & Argument, Society & Politics, Science & Technology, Nuanced Description, Action & Change. Search by word.
- **Word page** — word, level, part of speech, US and UK phonetics, stress pattern (e.g. e·QUIV·o·cal), definition, "Save to My Words".
  - *Listen:* play the word and example sentences in American or British voice at slow / normal / fast.
  - *Say it:* record yourself saying the word or the example sentence; AI transcribes it and shows a score plus which words matched or were missed.
  - Synonyms and collocations.
  - *AI coach:* "Get memory hook & more examples" generates a memorable hook and 3 fresh example sentences, saved so they appear next time.
- **Listening drill** — two modes: "Type what you hear" (hear a full sentence, type it, see word-by-word corrections) and "Fill the gap" (hear the sentence, pick the missing word from 4 options). Settings: American/British, slow/normal/fast, All words / My words. 10 sentences per round, score at the end, feeds the listening % on the dashboard.
- **Accent Lab ("Sound more natural.")** — three modes, same accent/speed/word-set settings:
  - *Shadowing:* hear a native sentence, repeat straight away, play your recording next to the native one, get an AI match score.
  - *Sound pairs:* minimal pairs that learners confuse (e.g. ship/sheep, live/leave, sink/think); hear one and pick which it was, or record yourself saying one.
  - *Word stress:* hear a word and tap the stressed syllable.
- **Review (spaced repetition)** — saved words come back at growing intervals (1, 3, 7, 14, 30 days). Each card: hear the word, recall the meaning, reveal, then rate "Forgot / Hard / Good / Easy", which sets the next review date.
- **Voice choice** — realistic AI voices by default; a setting to switch to the device's built-in voices (free, instant, works offline-ish). If AI voice fails, the app falls back to the device voice automatically.

## User flow
1. Learner lands on a short welcome page and signs in with Google.
2. Dashboard shows words due today and suggestions; they open a suggested word.
3. On the word page they listen in US and UK accents, record themselves, get a score, ask the AI coach for a memory hook, and save the word.
4. They run a Listening drill using "My words", type what they hear and see corrections.
5. They go to Accent Lab to shadow sentences and practise sound pairs.
6. Next days, the dashboard shows words due; "Start review" runs the flashcards and the streak grows.

## UI/UX feel
- Calm, editorial "language notebook" look: generous white space, a refined serif for words and headings paired with a clean sans for body text, one warm accent colour.
- Large, tappable play and record buttons with clear listening/recording states (pulsing ring, waveform).
- Short, friendly copy matching the reference ("Train your ear", "Ready when you are.").
- Works well on phones and desktop; top navigation on desktop, bottom tab bar on mobile (Home, Library, Listening, Accent Lab, Review).

## Implementation phases
**Phase 1 — MVP (built now)**
- Google sign-in, dashboard with stats and streak, word library (144 words, 8 themes, search), word pages with US/UK audio at 3 speeds, recording with AI pronunciation score, synonyms/collocations, AI coach, Save to My Words.
- Listening drill (Type what you hear, Fill the gap).
- Accent Lab (Shadowing, Sound pairs, Word stress).
- Spaced review with 4-button rating.
- AI voice / device voice setting with automatic fallback.

**Phase 2**
- More natural British voices from a dedicated voice provider.
- Progress page with charts over time; daily goal and reminder emails.
- Add your own words to the library.

**Phase 3**
- More accents (Australian, Irish, Indian English) and a larger word bank (B2, IELTS lists).
- Short listening passages (mini podcasts) built from saved words.
- Teacher/class mode to assign word lists.

## Assumptions
- "Realistic AI voices" and "Built-in browser voices" were both chosen: AI voices are the default, and the device voices are a switchable option and automatic fallback.
- The AI voices are excellent for American English but carry a mostly American accent; for "British", the app uses the most British-sounding AI voice and lets learners switch to their device's UK English voice for a truer accent. A dedicated British voice provider is planned for Phase 2.
- Sign-in was skipped, so Google sign-in is used; there is no admin area.
- AI voices, pronunciation scoring and the AI coach all draw on the Emergent Universal Key balance; generated audio is stored and reused so each sentence is only paid for once.
- Pronunciation scoring compares what the AI heard with the target text (word-level match), not sound-by-sound phonetic analysis.
- The 144-word list, themes, definitions, phonetics, stress patterns, synonyms, collocations, example sentences and sound pairs are written by me to match the reference site and can be edited later.
- Recordings are used only for scoring and are not kept.
- Streak counts a day when the learner completes any drill, review or recording.
- App name "Lexicon Ear" is a placeholder; English-only interface.
