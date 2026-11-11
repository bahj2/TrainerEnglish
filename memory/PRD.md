# Lexicon Ear — PRD

## Original problem
"https://vocab-accents--6o7c6w2w.preview.emergentagent.com/listening can build this website?" — rebuild of an advanced vocabulary & accent trainer (approved plan: Lexicon Ear).

## Personas
Upper-intermediate/advanced English learners (IELTS/TOEFL, university, business) who learn by listening and speaking.

## Architecture
- FastAPI + MongoDB (`server.py`, word bank in `words.py`, 144 words / 8 themes)
- Emergent Google Auth (cookie session_token, Bearer fallback)
- OpenAI TTS tts-1 (US=nova, UK=fable; speeds 0.75/1/1.25), cached in `tts_cache`
- Whisper-1 STT for pronunciation scoring (word-level match vs target)
- Claude Sonnet 5.5 AI coach (hook + 3 examples, stored in `coach`)
- React + Tailwind + shadcn; device speechSynthesis fallback / setting

## Implemented (2026-06)
- Landing + Google sign-in, Dashboard (due, shortcuts, streak, saved, listening %, pronunciation, 3 suggestions)
- Library (search, theme filters, My words, save toggle)
- Word page (US/UK IPA, stress, listen at 3 speeds, record & score, synonyms, collocations, AI coach)
- Listening drill (Type what you hear / Fill the gap, 10 per round)
- Accent Lab (Shadowing with own playback, Sound pairs hear/say, Word stress)
- Spaced review (1/3/7/14/30 days; Forgot/Hard/Good/Easy)
- Voice setting AI vs device, automatic fallback
- Tested: iteration_1 100% backend & frontend
- Fast Speech / Connected Speech (/connected): 6 patterns (linking, swallowed T, gonna/wanna, weak forms, dropped H, D+you=J) with English + Khmer rules; speed ladder 0.75x→1x→1.5x; type-what-you-hear with 'sounds like' feedback; 90% round unlocks next speed; progress per user; dashboard mastered count. Tested iteration_2.

- Scene Study (/scenes): 4 original dialogue scenes (2 US, 2 UK, two speaker voices), watch whole scene, per-line AI breakdown (Claude: thought groups, stressed words, sounds-like, English+Khmer notes, intonation, cached), back-chaining, dictation, shadowing; 'Study your own line' for any pasted sentence. Tested iteration_3; stressed-word parsing fixed.

- Movie Notebook (/notebook): paste subtitles/transcript (<=6000 chars) -> Claude extracts up to 12 phrasal verbs/idioms/expressions/words with English + Khmer meanings, formal equivalent, original sentence, sounds-like; save to spaced Review (mixed with words); line breakdown per sentence. Mobile "More" tab (Fast Speech, Scenes, Notebook). Tested iteration_4.

- Exam Prep (/exam): IELTS / TOEFL / Duolingo with goal score; estimated scores (overall, listening, speaking, vocab, pronunciation) from practice; "Where to improve next" with now→goal points + English/Khmer advice; 4-level path with missions; speaking tasks (open: Whisper + Claude examiner with criteria, improvements with points, better answer; repeat: pronunciation recorder). Tested iteration_5; per-exam isolation and score clamping fixed.

- Practice & Mock Tests (/practice): AI-generated sets in official format for IELTS/TOEFL/Duolingo × Reading/Listening/Writing/Speaking via background jobs (/api/jobs polling); techniques + per-question hints (en/km), evidence highlighting, explanations; writing graded by AI examiner (criteria, improvements with points, corrections, model answer); full 4-section mock test with skip-speaking option; results feed Exam Prep estimates. Tested iteration_6; listening schema normalization fixed.

- Technique Training (/technique): question-type cards per exam with 4 fixed steps (en+km); AI step-by-step drills (one MCQ micro-task per step with feedback). Real exam mode in /practice (timer + navigator + auto-submit, no hints) and mock tests always in exam mode. Desktop nav: main items + "Exam & more" dropdown. Tested iteration_7.

- Mock Test History (/history): every Real exam mode result (reading/listening/writing/speaking) + full mock saved to `mock_history` with full review data (answers, passage/script, feedback); trend cards, recharts growth line per skill, review of past answers, delete. APIs: POST/GET /api/history, GET/DELETE /api/history/{id}. Tested iteration_8 (chart line fix after).
- Study Guide (/guide): bilingual en/km tabs — study routine, "do I need to memorise words?", reading/listening/writing exam steps, Speaking (step-by-step per question type per exam, phrases to remember with audio, mistakes to avoid), exam day. Tested iteration_8.

## Backlog
- P1: IELTS Writing Task 1 (charts)
- P1: Exam-style Listening tasks (IELTS note completion, TOEFL lecture questions, DET listen & type); full mock tests; score history chart
- P1: AI-generated scenes from saved words; YouTube link import of transcript lines
- P1: London accent (Adele-style) pack; accept contractions (gonna) as correct; more sentences per pattern
- P1: Dedicated British voice provider (ElevenLabs); progress charts; daily goal & reminder emails; add own words
- P2: More accents, larger word bank, mini listening passages, teacher/class mode
- Minor: error states on page loads; inflected gap answers vs base-form distractors
