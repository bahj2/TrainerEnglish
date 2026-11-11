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

## Backlog
- P1: Dedicated British voice provider (ElevenLabs); progress charts; daily goal & reminder emails; add own words
- P2: More accents, larger word bank, mini listening passages, teacher/class mode
- Minor: error states on page loads; inflected gap answers vs base-form distractors
