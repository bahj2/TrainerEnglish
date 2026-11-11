import asyncio
import hashlib
import io
import json
import logging
import os
import random
import re
import uuid
from contextlib import suppress
from datetime import datetime, timezone, timedelta, date
from difflib import SequenceMatcher
from pathlib import Path
from typing import Optional, Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File, Form, Query
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from pymongo import ASCENDING, IndexModel
from pymongo.errors import DuplicateKeyError
from starlette.middleware.cors import CORSMiddleware

from emergentintegrations.llm.openai import OpenAITextToSpeech, OpenAISpeechToText
from emergentintegrations.llm.chat import LlmChat, UserMessage

from words import WORDS, WORD_MAP, THEMES
from connected import PATTERNS, PATTERN_MAP
from scenes import SCENES, SCENE_MAP
from exams import EXAMS, TASKS, TASK_MAP, LEVEL_ABILITY, LEVEL_NAMES, LEVEL_TASKS, to_score, ability_for
from practice import FORMATS, WRITING_CRITERIA
from techniques import TYPES, TYPE_MAP

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

client = AsyncIOMotorClient(os.environ['MONGO_URL'])
db = client[os.environ['DB_NAME']]
LLM_KEY = os.environ['EMERGENT_LLM_KEY']

INDEXES: dict[str, list[IndexModel]] = {
    "users": [IndexModel([("user_id", ASCENDING)], name="user_id", unique=True),
              IndexModel([("email", ASCENDING)], name="email", unique=True)],
    "user_sessions": [IndexModel([("session_token", ASCENDING)], name="token", unique=True)],
    "saved_words": [IndexModel([("user_id", ASCENDING), ("word_id", ASCENDING)], name="user_word", unique=True)],
    "stats": [IndexModel([("user_id", ASCENDING)], name="user_id", unique=True)],
    "tts_cache": [IndexModel([("key", ASCENDING)], name="key", unique=True)],
    "coach": [IndexModel([("user_id", ASCENDING), ("word_id", ASCENDING)], name="user_word", unique=True)],
    "connected_progress": [IndexModel([("user_id", ASCENDING), ("pattern_id", ASCENDING)], name="user_pattern", unique=True)],
    "line_analysis": [IndexModel([("key", ASCENDING)], name="key", unique=True)],
    "notebook": [IndexModel([("user_id", ASCENDING), ("phrase_key", ASCENDING)], name="user_phrase", unique=True),
                 IndexModel([("user_id", ASCENDING), ("due", ASCENDING)], name="user_due"),
                 IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "exam_attempts": [IndexModel([("user_id", ASCENDING), ("created_at", ASCENDING)], name="user_created")],
    "jobs": [IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "practice_attempts": [IndexModel([("user_id", ASCENDING), ("exam", ASCENDING), ("skill", ASCENDING)], name="user_exam_skill")],
    "mock_history": [IndexModel([("id", ASCENDING)], name="id", unique=True),
                     IndexModel([("user_id", ASCENDING), ("exam", ASCENDING), ("created_at", ASCENDING)], name="user_exam_created")],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logging.getLogger(__name__).error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)

app = FastAPI()
api = APIRouter(prefix="/api")

INTERVALS = [1, 3, 7, 14, 30]
VOICES = {"us": "nova", "uk": "fable"}
SPEAKER_VOICES = {("us", "b"): "onyx", ("uk", "b"): "sage"}
SPEEDS = {"slow": 0.75, "normal": 1.0, "fast": 1.25, "xfast": 1.5}
LADDER = ["slow", "normal", "xfast"]


def now():
    return datetime.now(timezone.utc)


# ---------- auth ----------
async def get_user(request: Request) -> dict:
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(401, "Not authenticated")
    sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not sess:
        raise HTTPException(401, "Invalid session")
    exp = sess["expires_at"]
    if isinstance(exp, str):
        exp = datetime.fromisoformat(exp)
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < now():
        raise HTTPException(401, "Session expired")
    user = await db.users.find_one({"user_id": sess["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(401, "User not found")
    return user


class SessionIn(BaseModel):
    session_id: str


@api.post("/auth/session")
async def create_session(body: SessionIn, response: Response):
    async with httpx.AsyncClient(timeout=20) as c:
        r = await c.get("https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                        headers={"X-Session-ID": body.session_id})
    if r.status_code != 200:
        raise HTTPException(401, "Invalid session id")
    data = r.json()
    existing = await db.users.find_one({"email": data["email"]}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one({"user_id": user_id}, {"$set": {"name": data["name"], "picture": data.get("picture")}})
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({"user_id": user_id, "email": data["email"], "name": data["name"],
                                   "picture": data.get("picture"), "created_at": now().isoformat()})
    await db.user_sessions.insert_one({"user_id": user_id, "session_token": data["session_token"],
                                       "expires_at": (now() + timedelta(days=7)).isoformat(),
                                       "created_at": now().isoformat()})
    response.set_cookie("session_token", data["session_token"], httponly=True, secure=True,
                        samesite="none", path="/", max_age=7 * 24 * 3600)
    return await db.users.find_one({"user_id": user_id}, {"_id": 0})


@api.get("/auth/me")
async def me(request: Request):
    return await get_user(request)


@api.post("/auth/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/", secure=True, samesite="none")
    return {"ok": True}


# ---------- helpers ----------
async def saved_ids(user_id: str) -> set:
    docs = await db.saved_words.find({"user_id": user_id}, {"_id": 0, "word_id": 1}).to_list(1000)
    return {d["word_id"] for d in docs}


async def mark_activity(user_id: str):
    await db.stats.update_one({"user_id": user_id},
                              {"$addToSet": {"days": now().date().isoformat()}}, upsert=True)


def compute_streak(days: list) -> int:
    s = set(days or [])
    d = now().date()
    if d.isoformat() not in s:
        d -= timedelta(days=1)
    n = 0
    while d.isoformat() in s:
        n += 1
        d -= timedelta(days=1)
    return n


def norm_words(text: str) -> list:
    return re.findall(r"[a-z0-9']+", text.lower().replace("’", "'"))


def compare(target: str, heard: str):
    t, h = norm_words(target), norm_words(heard)
    matched = [False] * len(t)
    sm = SequenceMatcher(a=t, b=h, autojunk=False)
    for blk in sm.get_matching_blocks():
        for i in range(blk.size):
            matched[blk.a + i] = True
    for i, w in enumerate(t):
        if not matched[i] and any(SequenceMatcher(a=w, b=x).ratio() >= 0.8 for x in h):
            matched[i] = True
    score = round(100 * sum(matched) / len(t)) if t else 0
    return score, [{"word": w, "matched": m} for w, m in zip(t, matched)]


# ---------- words ----------
@api.get("/themes")
async def themes():
    return THEMES


@api.get("/words")
async def list_words(request: Request, theme: Optional[str] = None, q: Optional[str] = None):
    user = await get_user(request)
    saved = await saved_ids(user["user_id"])
    out = []
    for w in WORDS:
        if theme and w["theme"] != theme:
            continue
        if q and q.lower() not in w["word"].lower():
            continue
        out.append({**w, "saved": w["id"] in saved})
    return out


@api.get("/words/{word_id}")
async def get_word(word_id: str, request: Request):
    user = await get_user(request)
    w = WORD_MAP.get(word_id)
    if not w:
        raise HTTPException(404, "Word not found")
    saved = await db.saved_words.find_one({"user_id": user["user_id"], "word_id": word_id}, {"_id": 0})
    coach = await db.coach.find_one({"user_id": user["user_id"], "word_id": word_id}, {"_id": 0})
    return {**w, "saved": bool(saved), "coach": coach}


@api.post("/words/{word_id}/save")
async def save_word(word_id: str, request: Request):
    user = await get_user(request)
    if word_id not in WORD_MAP:
        raise HTTPException(404, "Word not found")
    await db.saved_words.update_one(
        {"user_id": user["user_id"], "word_id": word_id},
        {"$setOnInsert": {"step": 0, "due": now().isoformat(), "saved_at": now().isoformat()}}, upsert=True)
    return {"saved": True}


@api.delete("/words/{word_id}/save")
async def unsave_word(word_id: str, request: Request):
    user = await get_user(request)
    await db.saved_words.delete_one({"user_id": user["user_id"], "word_id": word_id})
    return {"saved": False}


@api.get("/my-words")
async def my_words(request: Request):
    user = await get_user(request)
    ids = await saved_ids(user["user_id"])
    return [{**w, "saved": True} for w in WORDS if w["id"] in ids]


COACH_SYS = ("You are an expert English vocabulary coach for C1-C2 learners. "
             "Reply ONLY with JSON: {\"hook\": string, \"examples\": [3 strings]}. "
             "The hook is a vivid, memorable mnemonic (max 2 sentences). Each example is a natural, "
             "modern sentence that uses the exact word.")


@api.post("/words/{word_id}/coach")
async def coach(word_id: str, request: Request):
    user = await get_user(request)
    w = WORD_MAP.get(word_id)
    if not w:
        raise HTTPException(404, "Word not found")
    chat = LlmChat(api_key=LLM_KEY, session_id=f"coach-{uuid.uuid4().hex}", system_message=COACH_SYS) \
        .with_model("anthropic", "claude-sonnet-5-5")
    try:
        text = await chat.send_message(UserMessage(
            text=f"Word: {w['word']} ({w['pos']}) — {w['definition']}"))
        data = json.loads(re.search(r"\{.*\}", text, re.S).group(0))
        doc = {"hook": str(data["hook"]), "examples": [str(x) for x in data["examples"]][:3]}
    except Exception as e:
        logging.exception("coach failed")
        raise HTTPException(502, f"AI coach unavailable: {e}")
    await db.coach.update_one({"user_id": user["user_id"], "word_id": word_id},
                              {"$set": {**doc, "updated_at": now().isoformat()}}, upsert=True)
    return doc


# ---------- audio ----------
@api.get("/tts")
async def tts(request: Request, text: str = Query(..., max_length=1500), accent: str = "us", speed: str = "normal", speaker: str = "a"):
    await get_user(request)
    voice = SPEAKER_VOICES.get((accent, speaker)) or VOICES.get(accent, "nova")
    spd = SPEEDS.get(speed, 1.0)
    key = hashlib.sha1(f"{text}|{voice}|{spd}".encode()).hexdigest()
    cached = await db.tts_cache.find_one({"key": key}, {"_id": 0, "audio": 1})
    if cached:
        audio = bytes(cached["audio"])
    else:
        try:
            audio = await OpenAITextToSpeech(api_key=LLM_KEY).generate_speech(
                text=text, model="tts-1", voice=voice, speed=spd)
        except Exception as e:
            logging.exception("tts failed")
            raise HTTPException(502, f"Voice unavailable: {e}")
        await db.tts_cache.update_one({"key": key}, {"$set": {"key": key, "audio": audio}}, upsert=True)
    return Response(content=audio, media_type="audio/mpeg", headers={"Cache-Control": "private, max-age=604800"})


@api.post("/score")
async def score(request: Request, audio: UploadFile = File(...), target: str = Form(...)):
    user = await get_user(request)
    raw = await audio.read()
    if not raw or len(raw) > 24 * 1024 * 1024:
        raise HTTPException(400, "Recording is empty or too large")
    ext = (audio.filename or "rec.webm").rsplit(".", 1)[-1].lower()
    if ext not in {"webm", "mp3", "mp4", "m4a", "wav", "mpeg", "mpga", "ogg"}:
        ext = "webm"
    buf = io.BytesIO(raw)
    buf.name = f"recording.{ext}"
    try:
        res = await OpenAISpeechToText(api_key=LLM_KEY).transcribe(
            file=buf, model="whisper-1", response_format="json", language="en", prompt=target)
        heard = res.text.strip()
    except Exception as e:
        logging.exception("stt failed")
        raise HTTPException(502, f"Could not transcribe: {e}")
    sc, words = compare(target, heard)
    await db.stats.update_one({"user_id": user["user_id"]},
                              {"$inc": {"pron_sum": sc, "pron_count": 1},
                               "$addToSet": {"days": now().date().isoformat()}}, upsert=True)
    return {"score": sc, "heard": heard, "words": words}


# ---------- drills ----------
def make_gap(w: dict, sentence: str):
    tokens = re.findall(r"\S+", sentence)
    stem = w["word"].lower()[:max(4, len(w["word"]) - 2)]
    idx = next((i for i, t in enumerate(tokens) if t.lower().strip(".,;:!?'\"").startswith(stem)), None)
    if idx is None:
        return None
    tok = tokens[idx]
    m = re.match(r"^([\w'-]+)(.*)$", tok)
    answer, tail = (m.group(1), m.group(2)) if m else (tok, "")
    pool = [x["word"] for x in WORDS if x["pos"] == w["pos"] and x["id"] != w["id"]]
    options = random.sample(pool, 3) + [answer]
    random.shuffle(options)
    return {"before": " ".join(tokens[:idx]), "after": (tail + " " + " ".join(tokens[idx + 1:])).strip(),
            "answer": answer, "options": options}


async def pick_words(user_id: str, source: str, n: int):
    pool = WORDS
    fallback = False
    if source == "mine":
        ids = await saved_ids(user_id)
        mine = [w for w in WORDS if w["id"] in ids]
        if mine:
            pool = mine
        else:
            fallback = True
    picks = [random.choice(pool) for _ in range(n)] if len(pool) < n else random.sample(pool, n)
    return picks, fallback


@api.get("/drill/sentences")
async def drill_sentences(request: Request, source: str = "all", n: int = Query(10, ge=1, le=20)):
    user = await get_user(request)
    picks, fallback = await pick_words(user["user_id"], source, n)
    items = []
    for w in picks:
        s = random.choice(w["examples"])
        items.append({"word_id": w["id"], "word": w["word"], "sentence": s, "gap": make_gap(w, s)})
    return {"items": items, "fallback": fallback}


@api.get("/drill/stress")
async def drill_stress(request: Request, source: str = "all", n: int = Query(10, ge=1, le=20)):
    user = await get_user(request)
    picks, fallback = await pick_words(user["user_id"], source, n)
    return {"items": [{k: w[k] for k in ("id", "word", "syllables", "stress_index", "stress", "us", "uk")} for w in picks],
            "fallback": fallback}


class ProgressIn(BaseModel):
    kind: Literal["listening", "stress", "shadowing", "pairs"]
    correct: int = Field(ge=0, le=20)
    total: int = Field(ge=1, le=20)


@api.post("/progress")
async def progress(body: ProgressIn, request: Request):
    user = await get_user(request)
    if body.correct > body.total:
        raise HTTPException(400, "correct cannot exceed total")
    inc = {}
    if body.kind == "listening":
        inc = {"listen_correct": body.correct, "listen_total": body.total}
    upd = {"$addToSet": {"days": now().date().isoformat()}}
    if inc:
        upd["$inc"] = inc
    await db.stats.update_one({"user_id": user["user_id"]}, upd, upsert=True)
    return {"ok": True}


# ---------- review ----------
@api.get("/review/due")
async def review_due(request: Request):
    user = await get_user(request)
    docs = await db.saved_words.find({"user_id": user["user_id"], "due": {"$lte": now().isoformat()}},
                                     {"_id": 0}).sort("due", 1).to_list(200)
    return [{**WORD_MAP[d["word_id"]], "step": d.get("step", 0), "kind": "word"}
            for d in docs if d["word_id"] in WORD_MAP] + \
        await db.notebook.find({"user_id": user["user_id"], "due": {"$lte": now().isoformat()}},
                               {"_id": 0, "user_id": 0}).sort("due", 1).to_list(200)


def next_step(step: int, rating: str) -> int:
    step = {"forgot": 0, "hard": step, "good": step + 1, "easy": step + 2}[rating]
    return min(step, len(INTERVALS) - 1)


class RateIn(BaseModel):
    rating: Literal["forgot", "hard", "good", "easy"]


@api.post("/review/{word_id}")
async def review_rate(word_id: str, body: RateIn, request: Request):
    user = await get_user(request)
    doc = await db.saved_words.find_one({"user_id": user["user_id"], "word_id": word_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Word not saved")
    step = next_step(doc.get("step", 0), body.rating)
    due = now() + timedelta(days=INTERVALS[step])
    await db.saved_words.update_one({"user_id": user["user_id"], "word_id": word_id},
                                    {"$set": {"step": step, "due": due.isoformat()}})
    await mark_activity(user["user_id"])
    return {"step": step, "due": due.isoformat(), "interval_days": INTERVALS[step]}


# ---------- movie notebook ----------
NOTEBOOK_SYS = (
    "You help Khmer-speaking English learners learn from films, TV series and YouTube. "
    "From the transcript, pick up to 12 items that are most useful for understanding everyday native speech: "
    "phrasal verbs, idioms, informal expressions, and B2-C2 words. Skip basic A1-B1 words, names and swear words. "
    "Prefer items a learner will hear again in other shows. For each item give: "
    "phrase (dictionary/base form, e.g. 'put up with'); type (one of: phrasal verb, idiom, expression, word); "
    "level (B2, C1 or C2); meaning_en (simple English, max 15 words); meaning_km (natural Khmer explanation); "
    "formal (a more formal or written equivalent, or empty string); "
    "sentence (copy the exact line from the transcript where it appears); "
    "sounds_like (how ONLY the phrase itself sounds in fast speech as said in that line, e.g. 'pu-dup-with', "
    "plain lowercase letters, no IPA, stressed syllable in CAPITALS). "
    "meaning_km must be correct, natural Khmer that a Cambodian learner would write. "
    "Reply ONLY with JSON: {\"items\": [...]}."
)
NB_TYPES = {"phrasal verb", "idiom", "expression", "word"}


class ExtractIn(BaseModel):
    text: str = Field(min_length=20, max_length=6000)
    source: str = Field(default="", max_length=120)


@api.post("/notebook/extract")
async def notebook_extract(body: ExtractIn, request: Request):
    user = await get_user(request)
    chat = LlmChat(api_key=LLM_KEY, session_id=f"nb-{uuid.uuid4().hex}", system_message=NOTEBOOK_SYS) \
        .with_model("anthropic", "claude-sonnet-5-5")
    try:
        raw = await chat.send_message(UserMessage(text=f"Source: {body.source or 'unknown'}\nTranscript:\n{body.text}"))
        data = json.loads(re.search(r"\{.*\}", raw, re.S).group(0))
        items = []
        for it in data["items"][:12]:
            t = str(it.get("type", "word")).lower()
            items.append({
                "phrase": str(it["phrase"]).strip()[:120],
                "type": t if t in NB_TYPES else "expression",
                "level": str(it.get("level", "C1"))[:2],
                "meaning_en": str(it.get("meaning_en", ""))[:300],
                "meaning_km": str(it.get("meaning_km", ""))[:600],
                "formal": str(it.get("formal", "") or "")[:120],
                "sentence": str(it.get("sentence", ""))[:400],
                "sounds_like": str(it.get("sounds_like", ""))[:200],
            })
    except Exception as e:
        logging.exception("notebook extract failed")
        raise HTTPException(502, f"Could not read this transcript: {e}")
    saved = await db.notebook.find({"user_id": user["user_id"]}, {"_id": 0, "phrase_key": 1}).to_list(2000)
    keys = {d["phrase_key"] for d in saved}
    await mark_activity(user["user_id"])
    return [{**i, "saved": i["phrase"].lower() in keys} for i in items]


class NoteIn(BaseModel):
    phrase: str = Field(min_length=1, max_length=120)
    type: Literal["phrasal verb", "idiom", "expression", "word"]
    level: str = Field(default="C1", max_length=2)
    meaning_en: str = Field(max_length=300)
    meaning_km: str = Field(default="", max_length=600)
    formal: str = Field(default="", max_length=120)
    sentence: str = Field(default="", max_length=400)
    sounds_like: str = Field(default="", max_length=200)
    source: str = Field(default="", max_length=120)


@api.post("/notebook")
async def notebook_save(body: NoteIn, request: Request):
    user = await get_user(request)
    key = body.phrase.strip().lower()
    existing = await db.notebook.find_one({"user_id": user["user_id"], "phrase_key": key}, {"_id": 0, "user_id": 0})
    if existing:
        return existing
    doc = {**body.model_dump(), "id": uuid.uuid4().hex, "kind": "phrase", "phrase_key": key,
           "user_id": user["user_id"], "step": 0, "due": now().isoformat(), "created_at": now().isoformat()}
    try:
        await db.notebook.insert_one(doc)
    except DuplicateKeyError:
        return await db.notebook.find_one({"user_id": user["user_id"], "phrase_key": key}, {"_id": 0, "user_id": 0})
    doc.pop("_id", None)
    doc.pop("user_id")
    return doc


@api.get("/notebook")
async def notebook_list(request: Request):
    user = await get_user(request)
    return await db.notebook.find({"user_id": user["user_id"]}, {"_id": 0, "user_id": 0}) \
        .sort("created_at", -1).to_list(2000)


@api.delete("/notebook/{note_id}")
async def notebook_delete(note_id: str, request: Request):
    user = await get_user(request)
    r = await db.notebook.delete_one({"user_id": user["user_id"], "id": note_id})
    if not r.deleted_count:
        raise HTTPException(404, "Not found")
    return {"ok": True}


@api.post("/notebook/{note_id}/review")
async def notebook_review(note_id: str, body: RateIn, request: Request):
    user = await get_user(request)
    q = {"user_id": user["user_id"], "id": note_id}
    doc = await db.notebook.find_one(q, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Not found")
    step = next_step(doc.get("step", 0), body.rating)
    due = now() + timedelta(days=INTERVALS[step])
    await db.notebook.update_one(q, {"$set": {"step": step, "due": due.isoformat()}})
    await mark_activity(user["user_id"])
    return {"step": step, "due": due.isoformat(), "interval_days": INTERVALS[step]}


# ---------- exam prep ----------
FOCUS_TEXT = {
    "listening": ("Raise your listening accuracy: do Listening drills at Normal and Fast, and unlock Fast Speech patterns.",
                  "បង្កើនការស្តាប់៖ ធ្វើ Listening drill នៅល្បឿន Normal និង Fast ហើយបើកល្បឿនថ្មីក្នុង Fast Speech។", "/listening"),
    "speaking": ("Practise exam speaking tasks and apply the examiner's top improvements in your next answer.",
                 "ហាត់សំណួរ Speaking តាមទម្រង់ប្រឡង ហើយអនុវត្តការណែនាំរបស់អ្នកប្រឡងក្នុងចម្លើយបន្ទាប់។", "/exam#speaking"),
    "vocabulary": ("Grow your active vocabulary: save Academic words and phrases from films, then review them daily.",
                   "បង្កើនវាក្យសព្ទ៖ រក្សាទុកពាក្យ Academic និង phrases ពីរឿង ហើយរំលឹកឡើងវិញរៀងរាល់ថ្ងៃ។", "/library"),
    "pronunciation": ("Improve clarity: shadow sentences in Accent Lab and Scenes until your match score is 85+.",
                      "កែលម្អការបញ្ចេញសំឡេង៖ និយាយតាមឃ្លានៅ Accent Lab និង Scenes រហូតពិន្ទុបាន 85+។", "/accent"),
    "reading": ("Do exam-style reading sets: skim first, then scan for keywords and check the highlighted evidence for every mistake.",
                "ហាត់ Reading តាមទម្រង់ប្រឡង៖ អានរំលងមុន បន្ទាប់មកស្វែងរកពាក្យគន្លឹះ ហើយពិនិត្យកន្លែងដែលមានចម្លើយសម្រាប់កំហុសនីមួយៗ។", "/practice?skill=reading"),
    "writing": ("Write timed answers and rewrite them using the corrections and the model answer.",
                "សរសេរចម្លើយក្នុងពេលកំណត់ ហើយសរសេរឡើងវិញដោយប្រើការកែតម្រូវ និងចម្លើយគំរូ។", "/practice?skill=writing"),
}
SKILL_NAMES = {"listening": "Listening", "reading": "Reading", "writing": "Writing", "speaking": "Speaking",
               "vocabulary": "Vocabulary", "pronunciation": "Pronunciation"}
WEIGHTS = {"listening": 0.22, "reading": 0.22, "writing": 0.2, "speaking": 0.2, "vocabulary": 0.08, "pronunciation": 0.08}


async def practice_ability(uid: str, exam: str, skill: str):
    docs = await db.practice_attempts.find({"user_id": uid, "exam": exam, "skill": skill}, {"_id": 0, "ability": 1}) \
        .sort("created_at", -1).to_list(5)
    return sum(d["ability"] for d in docs) / len(docs) if docs else None


async def abilities(uid: str, exam: str) -> dict:
    st = await db.stats.find_one({"user_id": uid}, {"_id": 0}) or {}
    lt = st.get("listen_total", 0)
    prog = await db.connected_progress.find({"user_id": uid}, {"_id": 0, "level": 1}).to_list(100)
    fast = 100 * sum(p.get("level", 0) for p in prog) / (len(PATTERNS) * len(LADDER))
    listening = 0.8 * (100 * st.get("listen_correct", 0) / lt) + 0.2 * fast if lt >= 10 else None
    pl = await practice_ability(uid, exam, "listening")
    if pl is not None:
        listening = 0.6 * pl + 0.4 * listening if listening is not None else pl
    reading = await practice_ability(uid, exam, "reading")
    writing = await practice_ability(uid, exam, "writing")
    pc = st.get("pron_count", 0)
    reviewed = await db.saved_words.count_documents({"user_id": uid, "step": {"$gte": 1}}) + \
        await db.notebook.count_documents({"user_id": uid, "step": {"$gte": 1}})
    saved_any = await db.saved_words.count_documents({"user_id": uid}) + await db.notebook.count_documents({"user_id": uid})
    attempts = await db.exam_attempts.find({"user_id": uid, "exam": exam, "kind": {"$ne": "repeat"}}, {"_id": 0, "ability": 1}).sort("created_at", -1).to_list(5)
    return {
        "listening": round(listening) if listening is not None else None,
        "reading": round(reading) if reading is not None else None,
        "writing": round(writing) if writing is not None else None,
        "speaking": round(sum(a["ability"] for a in attempts) / len(attempts)) if attempts else None,
        "vocabulary": round(min(100, 30 + reviewed * 0.7)) if saved_any else None,
        "pronunciation": round(st.get("pron_sum", 0) / pc) if pc else None,
    }


class GoalIn(BaseModel):
    exam: Literal["ielts", "toefl", "duolingo"]
    target: float


@api.put("/exam/goal")
async def exam_goal(body: GoalIn, request: Request):
    user = await get_user(request)
    if body.target not in EXAMS[body.exam]["targets"]:
        raise HTTPException(400, "Unsupported target")
    await db.users.update_one({"user_id": user["user_id"]}, {"$set": {f"exam_goals.{body.exam}": body.target}})
    return {"ok": True}


@api.get("/exam/overview")
async def exam_overview(request: Request, exam: Literal["ielts", "toefl", "duolingo"] = "ielts"):
    user = await get_user(request)
    uid, meta = user["user_id"], EXAMS[exam]
    target = (user.get("exam_goals") or {}).get(exam, meta["default"])
    ab = await abilities(uid, exam)
    recent = await db.exam_attempts.find({"user_id": uid, "exam": exam, "kind": {"$ne": "repeat"}}, {"_id": 0, "score": 1}) \
        .sort("created_at", -1).to_list(5)
    speak_now = None
    if recent:
        avg = sum(float(a["score"]) for a in recent) / len(recent)
        speak_now = round(avg * 2) / 2 if exam == "ielts" else int(round(avg)) if exam == "toefl" else int(5 * round(avg / 5))
        ab["speaking"] = ability_for(exam, speak_now)
    known = {k: v for k, v in ab.items() if v is not None}
    core = any(k in known for k in ("listening", "speaking", "reading", "writing"))
    overall = sum(v * WEIGHTS[k] for k, v in known.items()) / sum(WEIGHTS[k] for k in known) if core and len(known) >= 2 else None
    need = ability_for(exam, target)
    tasks_done = await db.exam_attempts.count_documents({"user_id": uid, "exam": exam})
    levels, current = [], None
    for i, thr in enumerate(LEVEL_ABILITY):
        missions = [{"id": k, "label": f"{SKILL_NAMES[k]} ≈ {to_score(exam, thr)}", "current": ab[k] or 0, "target": thr,
                     "current_label": str(to_score(exam, ab[k])) if ab[k] is not None else "—", "target_label": str(to_score(exam, thr)),
                     "done": (ab[k] or 0) >= thr, "link": FOCUS_TEXT[k][2]} for k in WEIGHTS]
        missions.append({"id": "tasks", "label": f"{LEVEL_TASKS[i]} speaking tasks", "current": tasks_done,
                         "target": LEVEL_TASKS[i], "done": tasks_done >= LEVEL_TASKS[i], "link": "/exam#speaking"})
        done = all(m["done"] for m in missions)
        if not done and current is None:
            current = i
        levels.append({"name": LEVEL_NAMES[i], "score": to_score(exam, thr), "missions": missions, "done": done})
    focus = []
    for k in WEIGHTS:
        v = ab[k]
        gap = need - (v or 0)
        if v is not None and gap <= 0:
            continue
        en, km, link = FOCUS_TEXT[k]
        now_score = speak_now if k == "speaking" and speak_now is not None else (to_score(exam, v) if v is not None else None)
        focus.append({"skill": k, "name": SKILL_NAMES[k], "measured": v is not None, "ability": v, "need": need,
                      "now": now_score, "points_gap": round(target - now_score, 1) if now_score is not None else None,
                      "gain": round(gap * WEIGHTS[k], 1), "en": en, "km": km, "link": link})
    focus.sort(key=lambda f: (f["measured"], -f["gain"]))
    estimates = {k: (to_score(exam, v) if v is not None else None) for k, v in ab.items()}
    if speak_now is not None:
        estimates["speaking"] = speak_now
    return {
        "exam": exam, "name": meta["name"], "targets": meta["targets"], "target": target,
        "abilities": ab, "need": need,
        "estimates": estimates | {"overall": to_score(exam, overall) if overall is not None else None},
        "levels": levels, "current_level": current if current is not None else len(levels),
        "focus": focus,
    }


@api.get("/exam/tasks")
async def exam_tasks(request: Request, exam: Literal["ielts", "toefl", "duolingo"] = "ielts"):
    user = await get_user(request)
    best = {}
    async for a in db.exam_attempts.find({"user_id": user["user_id"], "exam": exam}, {"_id": 0, "task_id": 1, "score": 1}):
        best[a["task_id"]] = max(best.get(a["task_id"], 0), a["score"])
    return [{**t, "best": best.get(t["id"])} for t in TASKS if t["exam"] == exam]


EXAMINER_SYS = (
    "You are an experienced, strict but kind {name} speaking examiner coaching a Khmer-speaking learner. "
    "You get the task and a speech-recognition transcript of the spoken answer (punctuation may be missing; "
    "judge pronunciation only from clues like misrecognised words, and say so). "
    "Score realistically; do not inflate. Reply ONLY with JSON: "
    "{{\"score\": number ({scale}), \"ability\": integer 0-100 (overall speaking ability, 50=B2-, 75=C1, 90=C2), "
    "\"criteria\": [{{\"name\": one of {criteria}, \"score\": number on the same scale, \"comment_en\": string, \"comment_km\": string}}], "
    "\"strengths\": [{{\"en\", \"km\"}}] (2 items), "
    "\"improvements\": [{{\"en\", \"km\", \"points\": short string like '+0.5 band' or '+5 points'}}] (the 3 changes that would raise the score most), "
    "\"better_answer\": an improved model answer in natural spoken English using C1 vocabulary (max 130 words), "
    "\"useful_phrases\": [4-6 short phrases from the better answer worth learning]}}. "
    "km fields must be natural, correct Khmer."
)


class RepeatIn(BaseModel):
    task_id: str
    score: int = Field(ge=0, le=100)


@api.post("/exam/repeat")
async def exam_repeat(body: RepeatIn, request: Request):
    user = await get_user(request)
    task = TASK_MAP.get(body.task_id)
    if not task or task["kind"] != "repeat":
        raise HTTPException(404, "Task not found")
    await db.exam_attempts.insert_one({"user_id": user["user_id"], "exam": task["exam"], "task_id": task["id"],
                                       "kind": "repeat", "score": body.score, "ability": body.score,
                                       "created_at": now().isoformat()})
    return {"ok": True}


@api.post("/exam/speak")
async def exam_speak(request: Request, audio: UploadFile = File(...), task_id: str = Form(...),
                     duration: float = Form(0), exam: str = Form(""), part: str = Form(""), prompt: str = Form("")):
    user = await get_user(request)
    task = TASK_MAP.get(task_id)
    if task_id == "custom" and exam in EXAMS and 3 <= len(prompt) <= 600:
        task = {"id": "custom", "exam": exam, "kind": "open", "part": part[:40] or "Speaking", "prompt": prompt}
    if not task or task["kind"] != "open":
        raise HTTPException(404, "Task not found")
    raw = await audio.read()
    if not raw or len(raw) > 24 * 1024 * 1024:
        raise HTTPException(400, "Recording is empty or too large")
    buf = io.BytesIO(raw)
    buf.name = "answer." + ("mp4" if (audio.filename or "").endswith("mp4") else "webm")
    try:
        heard = (await OpenAISpeechToText(api_key=LLM_KEY).transcribe(
            file=buf, model="whisper-1", response_format="json", language="en")).text.strip()
    except Exception as e:
        logging.exception("exam stt failed")
        raise HTTPException(502, f"Could not transcribe: {e}")
    words = len(norm_words(heard))
    if words < 5:
        raise HTTPException(400, "Answer too short — speak for at least a few sentences.")
    meta = EXAMS[task["exam"]]
    wpm = round(words / (duration / 60)) if duration > 3 else None
    chat = LlmChat(api_key=LLM_KEY, session_id=f"exam-{uuid.uuid4().hex}",
                   system_message=EXAMINER_SYS.format(name=meta["name"], scale=meta["speak_scale"],
                                                      criteria=json.dumps(meta["criteria"]))) \
        .with_model("anthropic", "claude-sonnet-5-5")
    try:
        out = await chat.send_message(UserMessage(text=(
            f"Task ({task['part']}): {task['prompt']}\nSpeaking time: {round(duration)}s, words: {words}, "
            f"words per minute: {wpm}\nTranscript: {heard}")))
        data = json.loads(re.search(r"\{.*\}", out, re.S).group(0))
        ability = max(0, min(100, int(data["ability"])))
        lo, hi = {"ielts": (0, 9), "toefl": (0, 120), "duolingo": (10, 160)}[task["exam"]]
        sc = max(lo, min(hi, float(data["score"])))
        sc = round(sc * 2) / 2 if task["exam"] == "ielts" else int(round(sc)) if task["exam"] == "toefl" else int(5 * round(sc / 5))
        result = {
            "transcript": heard, "duration": round(duration), "wpm": wpm, "score": sc, "ability": ability,
            "criteria": [{"name": str(c.get("name")), "score": c.get("score"), "comment_en": str(c.get("comment_en", "")),
                          "comment_km": str(c.get("comment_km", ""))} for c in data.get("criteria", [])],
            "strengths": [{"en": str(s.get("en", "")), "km": str(s.get("km", ""))} for s in data.get("strengths", [])],
            "improvements": [{"en": str(s.get("en", "")), "km": str(s.get("km", "")), "points": str(s.get("points", ""))}
                             for s in data.get("improvements", [])],
            "better_answer": str(data.get("better_answer", "")),
            "useful_phrases": [str(p) for p in data.get("useful_phrases", [])][:6],
        }
    except Exception as e:
        logging.exception("exam eval failed")
        raise HTTPException(502, f"Examiner unavailable: {e}")
    await db.exam_attempts.insert_one({"user_id": user["user_id"], "exam": task["exam"], "task_id": task_id,
                                       "kind": "open", "score": result["score"], "ability": ability,
                                       "created_at": now().isoformat()})
    await mark_activity(user["user_id"])
    return result


# ---------- practice & mock tests ----------
GEN_SYS = (
    "You are a senior {name} examiner and expert test-prep coach for Khmer-speaking learners. "
    "Create ONE original, realistic practice set exactly in the official format described. Use natural, exam-level English. "
    "Every answer must be clearly supported by the text; 'evidence' must be an EXACT, verbatim quote (5-25 words) "
    "copied from the passage/script where the answer is found (for Not Given, quote the closest related sentence). "
    "All *_km fields must be natural, correct Khmer. Reply ONLY with JSON."
)
Q_SCHEMA = ('{"id": int, "type": "mcq"|"tfng"|"gap", "prompt": str, "options": [str] (mcq: 4 options; tfng: ["True","False","Not Given"]; gap: []), '
            '"answer": str (the exact option TEXT, not a letter; or the word(s) for gap), "accept": [alternative correct answers for gap], '
            '"how_to_en": str (a hint telling what to look for and where, without giving the answer), "how_to_km": str, '
            '"evidence": str, "explanation_en": str, "explanation_km": str}')
GEN_SCHEMA = {
    "reading": '{"title": str, "passage": str (paragraphs separated by \\n\\n, labelled "A ", "B "... for IELTS), '
               '"techniques": [{"en","km"}] (3 expert strategies for THIS question set), '
               '"questions": [' + Q_SCHEMA + ']} - use EXACTLY these keys.',
    "listening": '{"title": str, "context": str (one line the candidate reads before listening), '
                 '"script": [{"speaker": "a"|"b", "name": str, "text": str (max 2-3 sentences, under 300 characters; split long talks into many lines)}] '
                 '(natural spoken English with fillers, corrections and distractors), '
                 '"techniques": [{"en","km"}] (3), "questions": [' + Q_SCHEMA + '; evidence quotes the script]} - use EXACTLY these keys.',
    "writing": '{"title": str, "prompt": str (the full task exactly as the candidate sees it, including any posts), '
               '"minutes": int, "min_words": int, "techniques": [{"en","km"}] (4 expert strategies), '
               '"plan": [{"en","km"}] (a 4-step paragraph plan for this prompt), "useful_language": [6 phrases]}',
    "speaking": '{"title": str, "techniques": [{"en","km"}] (3), '
                '"questions": [{"part": str, "prompt": str, "seconds": int, "prep": int, "how_to_en": str, "how_to_km": str}]}',
}


class GenIn(BaseModel):
    exam: Literal["ielts", "toefl", "duolingo"]
    skill: Literal["reading", "listening", "writing", "speaking"]
    topic: str = Field(default="", max_length=80)


JOB_TASKS = set()


async def start_job(uid: str, make):
    jid = uuid.uuid4().hex
    await db.jobs.insert_one({"id": jid, "user_id": uid, "status": "running", "created_at": now().isoformat()})

    async def runner():
        try:
            res = await make()
            await db.jobs.update_one({"id": jid}, {"$set": {"status": "done", "result": res}})
        except HTTPException as e:
            await db.jobs.update_one({"id": jid}, {"$set": {"status": "error", "error": str(e.detail)}})
        except Exception as e:
            logging.exception("job failed")
            await db.jobs.update_one({"id": jid}, {"$set": {"status": "error", "error": str(e)}})
    t = asyncio.create_task(runner())
    JOB_TASKS.add(t)
    t.add_done_callback(JOB_TASKS.discard)
    return {"job_id": jid}


@api.get("/jobs/{job_id}")
async def get_job(job_id: str, request: Request):
    user = await get_user(request)
    job = await db.jobs.find_one({"id": job_id, "user_id": user["user_id"]}, {"_id": 0, "user_id": 0})
    if not job:
        raise HTTPException(404, "Job not found")
    if job["status"] == "running" and datetime.fromisoformat(job["created_at"]) < now() - timedelta(minutes=5):
        job["status"], job["error"] = "error", "This took too long - please try again."
    return job


@api.post("/practice/generate")
async def practice_generate(body: GenIn, request: Request):
    user = await get_user(request)
    return await start_job(user["user_id"], lambda: _generate(body))


async def _generate(body: GenIn):
    chat = LlmChat(api_key=LLM_KEY, session_id=f"gen-{uuid.uuid4().hex}",
                   system_message=GEN_SYS.format(name=EXAMS[body.exam]["name"])) \
        .with_model("anthropic", "claude-sonnet-5-5")
    topic = body.topic or random.choice(["environment", "technology", "education", "health", "urban life", "history",
                                         "psychology", "business", "space science", "culture", "transport", "food"])
    try:
        raw = await chat.send_message(UserMessage(text=(
            f"Format: {FORMATS[body.exam][body.skill]}\nTopic area: {topic}\nJSON schema: {GEN_SCHEMA[body.skill]}")))
        data = json.loads(re.search(r"\{.*\}", raw, re.S).group(0))
        for i, q in enumerate(data.get("questions", [])):
            q["id"] = i + 1
            q["prompt"] = q.get("prompt") or q.get("question") or ""
            q["explanation_en"] = q.get("explanation_en") or q.get("explanation") or ""
            q["how_to_en"] = q.get("how_to_en") or q.get("how_to") or q.get("hint") or ""
            q["options"] = [re.sub(r"^[A-D][.)]\s+", "", str(o)) for o in q.get("options") or []]
            q.setdefault("accept", [])
            ans = str(q.get("answer", "")).strip()
            if q["options"] and re.fullmatch(r"[A-Da-d]", ans):
                ans = q["options"]["ABCD".index(ans.upper())]
            q["answer"] = re.sub(r"^[A-D][.)]\s+", "", ans) if q["options"] else ans
        if body.skill in ("reading", "listening") and not data.get("questions"):
            raise ValueError("no questions")
    except Exception as e:
        logging.exception("practice generate failed")
        raise HTTPException(502, f"Could not create the practice set: {e}")
    return {"exam": body.exam, "skill": body.skill, "topic": topic, **data}


class PracticeResultIn(BaseModel):
    exam: Literal["ielts", "toefl", "duolingo"]
    skill: Literal["reading", "listening"]
    correct: int = Field(ge=0, le=40)
    total: int = Field(ge=1, le=40)


@api.post("/practice/result")
async def practice_result(body: PracticeResultIn, request: Request):
    user = await get_user(request)
    if body.correct > body.total:
        raise HTTPException(400, "correct cannot exceed total")
    ability = round(100 * body.correct / body.total)
    score = to_score(body.exam, ability)
    await db.practice_attempts.insert_one({"user_id": user["user_id"], "exam": body.exam, "skill": body.skill,
                                           "correct": body.correct, "total": body.total, "ability": ability,
                                           "score": score, "created_at": now().isoformat()})
    await mark_activity(user["user_id"])
    return {"ability": ability, "score": score}


WRITE_SYS = (
    "You are a strict but kind {name} writing examiner coaching a Khmer-speaking learner. Score realistically; do not inflate. "
    "Reply ONLY with JSON: {{\"score\": number ({scale}), \"ability\": integer 0-100 (50=B2-, 75=C1, 90=C2), "
    "\"criteria\": [{{\"name\": one of {criteria}, \"score\": number on the same scale, \"comment_en\", \"comment_km\"}}], "
    "\"improvements\": [{{\"en\", \"km\", \"points\": like '+0.5 band' or '+5 points'}}] (3 changes that raise the score most), "
    "\"corrections\": [{{\"original\": exact sentence or phrase from the answer, \"better\": improved version, \"why_en\", \"why_km\"}}] (up to 6), "
    "\"model_answer\": a high-scoring model answer for the same task}}. km fields must be natural Khmer."
)


class WriteIn(BaseModel):
    exam: Literal["ielts", "toefl", "duolingo"]
    prompt: str = Field(min_length=10, max_length=2500)
    answer: str = Field(min_length=20, max_length=6000)
    minutes_used: float = 0


@api.post("/practice/writing/grade")
async def writing_grade(body: WriteIn, request: Request):
    user = await get_user(request)
    return await start_job(user["user_id"], lambda: _grade(body, user))


async def _grade(body: WriteIn, user: dict):
    meta = EXAMS[body.exam]
    words = len(norm_words(body.answer))
    chat = LlmChat(api_key=LLM_KEY, session_id=f"write-{uuid.uuid4().hex}",
                   system_message=WRITE_SYS.format(name=meta["name"], scale=meta["speak_scale"],
                                                   criteria=json.dumps(WRITING_CRITERIA[body.exam]))) \
        .with_model("anthropic", "claude-sonnet-5-5")
    try:
        raw = await chat.send_message(UserMessage(text=(
            f"Task: {body.prompt}\nWords: {words}, minutes used: {round(body.minutes_used)}\nAnswer:\n{body.answer}")))
        data = json.loads(re.search(r"\{.*\}", raw, re.S).group(0))
        lo, hi = {"ielts": (0, 9), "toefl": (0, 120), "duolingo": (10, 160)}[body.exam]
        sc = max(lo, min(hi, float(data["score"])))
        sc = round(sc * 2) / 2 if body.exam == "ielts" else int(round(sc)) if body.exam == "toefl" else int(5 * round(sc / 5))
        ability = max(0, min(100, int(data["ability"])))
    except Exception as e:
        logging.exception("writing grade failed")
        raise HTTPException(502, f"Examiner unavailable: {e}")
    await db.practice_attempts.insert_one({"user_id": user["user_id"], "exam": body.exam, "skill": "writing",
                                           "ability": ability, "score": sc, "created_at": now().isoformat()})
    await mark_activity(user["user_id"])
    return {"score": sc, "ability": ability, "words": words, "criteria": data.get("criteria", []),
            "improvements": data.get("improvements", []), "corrections": data.get("corrections", []),
            "model_answer": str(data.get("model_answer", ""))}


# ---------- mock test history ----------
class HistoryIn(BaseModel):
    exam: Literal["ielts", "toefl", "duolingo"]
    skill: Literal["reading", "listening", "writing", "speaking", "full"]
    score: Optional[float] = None
    detail: str = Field(default="", max_length=80)
    title: str = Field(default="", max_length=200)
    mock_id: Optional[str] = Field(default=None, max_length=40)
    review: dict = Field(default_factory=dict)


@api.post("/history")
async def history_save(body: HistoryIn, request: Request):
    user = await get_user(request)
    if len(json.dumps(body.review)) > 300_000:
        raise HTTPException(413, "Review data too large")
    hid = uuid.uuid4().hex
    await db.mock_history.insert_one({"id": hid, "user_id": user["user_id"], **body.model_dump(), "created_at": now().isoformat()})
    return {"id": hid}


@api.get("/history")
async def history_list(request: Request, exam: Literal["ielts", "toefl", "duolingo"] = "ielts"):
    user = await get_user(request)
    return await db.mock_history.find({"user_id": user["user_id"], "exam": exam}, {"_id": 0, "user_id": 0, "review": 0}) \
        .sort("created_at", ASCENDING).to_list(500)


@api.get("/history/{hid}")
async def history_get(hid: str, request: Request):
    user = await get_user(request)
    doc = await db.mock_history.find_one({"id": hid, "user_id": user["user_id"]}, {"_id": 0, "user_id": 0})
    if not doc:
        raise HTTPException(404, "Result not found")
    return doc


@api.delete("/history/{hid}")
async def history_delete(hid: str, request: Request):
    user = await get_user(request)
    res = await db.mock_history.delete_one({"id": hid, "user_id": user["user_id"]})
    if not res.deleted_count:
        raise HTTPException(404, "Result not found")
    return {"ok": True}


# ---------- technique training ----------
@api.get("/technique/types")
async def technique_types(request: Request, exam: Literal["ielts", "toefl", "duolingo"] = "ielts"):
    await get_user(request)
    return [t for t in TYPES if exam in t["exam"]]


DRILL_SYS = (
    "You are an expert {name} teacher training a BEGINNER, Khmer-speaking learner to use a test technique step by step. "
    "Create a short practice item for the question type '{qtype}'. "
    "The fixed technique steps are:\n{steps}\n"
    "Make ONE mini exam item: 'text' = a short passage (90-140 words) for reading, a short spoken script for listening "
    "(write it as plain speech), or the task prompt for writing/speaking. Then 2 questions in that format "
    "(for writing/speaking: 1 question = the task itself). For EACH question, write one guided micro-task per technique step, "
    "in the same order, each a multiple-choice check of that step (e.g. 'Which are the keywords?', 'What type of word is missing?', "
    "'Which sentence in the text matches?', 'So the answer is…'; for writing: 'Which is the best thesis?', 'Which idea best supports it?'). "
    "Each micro-task: {{\"instruction_en\", \"instruction_km\", \"options\": [3-4 strings], \"answer\": exact option text, "
    "\"why_en\", \"why_km\" (explain why it is right and why the others are wrong)}}. "
    "Reply ONLY with JSON: {{\"title\": str, \"text\": str, \"questions\": [{{\"prompt\": str, \"steps\": [micro-tasks]}}]}}. "
    "km fields must be natural, correct Khmer."
)


class DrillIn(BaseModel):
    exam: Literal["ielts", "toefl", "duolingo"]
    type_id: str


@api.post("/technique/drill")
async def technique_drill(body: DrillIn, request: Request):
    user = await get_user(request)
    t = TYPE_MAP.get(body.type_id)
    if not t or body.exam not in t["exam"]:
        raise HTTPException(404, "Question type not found")

    async def make():
        steps = "\n".join(f"{i + 1}. {s['en']}" for i, s in enumerate(t["steps"]))
        chat = LlmChat(api_key=LLM_KEY, session_id=f"drill-{uuid.uuid4().hex}",
                       system_message=DRILL_SYS.format(name=EXAMS[body.exam]["name"], qtype=t["name"], steps=steps)) \
            .with_model("anthropic", "claude-sonnet-5-5")
        raw = await chat.send_message(UserMessage(text=f"Skill: {t['skill']}. Topic: {random.choice(['travel', 'science', 'work', 'health', 'nature', 'cities', 'education'])}"))
        data = json.loads(re.search(r"\{.*\}", raw, re.S).group(0))
        if not data.get("questions"):
            raise ValueError("no questions")
        for q in data["questions"]:
            for s in q["steps"]:
                s["options"] = [str(o) for o in s.get("options", [])]
                if s.get("answer") not in s["options"] and re.fullmatch(r"[A-Da-d]", str(s.get("answer", ""))):
                    s["answer"] = s["options"]["ABCD".index(s["answer"].upper())]
                if str(s.get("answer", "")) not in s["options"]:
                    s["options"].append(str(s.get("answer", "")))
        await mark_activity(user["user_id"])
        return {"type": t, "skill": t["skill"], **data}
    return await start_job(user["user_id"], make)


# ---------- connected speech ----------
@api.get("/connected")
async def connected_list(request: Request):
    user = await get_user(request)
    docs = await db.connected_progress.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(100)
    prog = {d["pattern_id"]: d for d in docs}
    return [{**p, "level": prog.get(p["id"], {}).get("level", 0), "best": prog.get(p["id"], {}).get("best", {})}
            for p in PATTERNS]


class RoundIn(BaseModel):
    speed: Literal["slow", "normal", "xfast"]
    score: int = Field(ge=0, le=100)


@api.post("/connected/{pattern_id}/round")
async def connected_round(pattern_id: str, body: RoundIn, request: Request):
    user = await get_user(request)
    if pattern_id not in PATTERN_MAP:
        raise HTTPException(404, "Pattern not found")
    q = {"user_id": user["user_id"], "pattern_id": pattern_id}
    doc = await db.connected_progress.find_one(q, {"_id": 0}) or {}
    level = doc.get("level", 0)
    if LADDER.index(body.speed) > min(level, len(LADDER) - 1):
        raise HTTPException(400, "This speed is still locked")
    best = doc.get("best", {})
    best[body.speed] = max(best.get(body.speed, 0), body.score)
    unlocked = level < len(LADDER) and body.speed == LADDER[level] and body.score >= 90
    if unlocked:
        level += 1
    await db.connected_progress.update_one(q, {"$set": {"level": level, "best": best,
                                                        "updated_at": now().isoformat()}}, upsert=True)
    await mark_activity(user["user_id"])
    return {"level": level, "unlocked": unlocked, "best": best}


# ---------- scene study ----------
@api.get("/scenes")
async def scenes_list(request: Request):
    await get_user(request)
    return [{k: s[k] for k in ("id", "title", "setting", "accent")} | {"line_count": len(s["lines"])} for s in SCENES]


@api.get("/scenes/{scene_id}")
async def scene_get(scene_id: str, request: Request):
    await get_user(request)
    s = SCENE_MAP.get(scene_id)
    if not s:
        raise HTTPException(404, "Scene not found")
    return s


ANALYSIS_SYS = (
    "You are an American/British pronunciation coach who analyses movie dialogue line by line "
    "(like 'Learn English with Movies' lessons) for Khmer-speaking C1 learners. "
    "Split the line into thought groups: the natural chunks a native speaker says in one breath (2-8 words). "
    "Joining every group's text with spaces must reproduce the line exactly, same words and punctuation. "
    "For each group give: text; sounds_like (casual respelling of fast natural speech in plain lowercase letters, "
    "no IPA symbols, with the stressed syllable in CAPITALS, e.g. 'whaddaya WANT frm me'); "
    "stressed (a JSON array of the 1-2 single words in the group that carry the most stress, copied exactly as written); "
    "notes (1-3 short notes on reductions, schwa, linking, flap/stop/dropped T or D, dropped H, contractions); "
    "each note is {\"en\": short English, \"km\": natural Khmer translation}. "
    "Also give intonation: one note {en, km} about the pitch/energy of the whole line. "
    "Reply ONLY with JSON: {\"groups\": [{\"text\",\"sounds_like\",\"stressed\",\"notes\"}], \"intonation\": {\"en\",\"km\"}}."
)


class AnalyzeIn(BaseModel):
    text: str = Field(min_length=2, max_length=400)
    accent: Literal["us", "uk"] = "us"


@api.post("/analyze-line")
async def analyze_line(body: AnalyzeIn, request: Request):
    user = await get_user(request)
    text = " ".join(body.text.split())
    key = hashlib.sha1(f"{text}|{body.accent}".encode()).hexdigest()
    cached = await db.line_analysis.find_one({"key": key}, {"_id": 0, "analysis": 1})
    if cached:
        return cached["analysis"]
    accent = "American" if body.accent == "us" else "British (southern England)"
    chat = LlmChat(api_key=LLM_KEY, session_id=f"line-{uuid.uuid4().hex}", system_message=ANALYSIS_SYS) \
        .with_model("anthropic", "claude-sonnet-5-5")
    try:
        raw = await chat.send_message(UserMessage(text=f"Accent: {accent}\nLine: {text}"))
        data = json.loads(re.search(r"\{.*\}", raw, re.S).group(0))
        def as_list(v):
            return [v] if isinstance(v, str) else list(v or [])

        def stressed_words(v, group_text):
            words = [w for item in as_list(v) for w in re.split(r"[,\s]+", str(item)) if w]
            present = set(norm_words(group_text))
            return [w for w in words if norm_words(w) and norm_words(w)[0] in present]
        groups = [{"text": str(g["text"]), "sounds_like": str(g.get("sounds_like", "")),
                   "stressed": stressed_words(g.get("stressed"), str(g["text"])),
                   "notes": [{"en": str(n.get("en", "")), "km": str(n.get("km", ""))} for n in as_list(g.get("notes"))
                             if isinstance(n, dict)]}
                  for g in data["groups"]]
        intonation = data.get("intonation") or {}
        analysis = {"text": text, "groups": groups,
                    "intonation": {"en": str(intonation.get("en", "")), "km": str(intonation.get("km", ""))}}
    except Exception as e:
        logging.exception("analysis failed")
        raise HTTPException(502, f"Line analysis unavailable: {e}")
    await db.line_analysis.update_one({"key": key}, {"$set": {"key": key, "analysis": analysis}}, upsert=True)
    await mark_activity(user["user_id"])
    return analysis


# ---------- dashboard ----------
@api.get("/dashboard")
async def dashboard(request: Request):
    user = await get_user(request)
    uid = user["user_id"]
    st = await db.stats.find_one({"user_id": uid}, {"_id": 0}) or {}
    ids = await saved_ids(uid)
    due = await db.saved_words.count_documents({"user_id": uid, "due": {"$lte": now().isoformat()}})
    unsaved = [w for w in WORDS if w["id"] not in ids]
    lt = st.get("listen_total", 0)
    pc = st.get("pron_count", 0)
    mastered = await db.connected_progress.count_documents({"user_id": uid, "level": {"$gte": len(LADDER)}})
    return {
        "connected_mastered": mastered,
        "connected_total": len(PATTERNS),
        "notebook_count": await db.notebook.count_documents({"user_id": uid}),
        "streak": compute_streak(st.get("days")),
        "saved": len(ids),
        "due": due + await db.notebook.count_documents({"user_id": uid, "due": {"$lte": now().isoformat()}}),
        "listening": round(100 * st.get("listen_correct", 0) / lt) if lt else None,
        "pronunciation": round(st.get("pron_sum", 0) / pc) if pc else None,
        "suggestions": random.sample(unsaved, min(3, len(unsaved))),
    }


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


@app.on_event("startup")
async def start_index_build():
    app.state.index_task = asyncio.create_task(ensure_indexes())
    await db.jobs.update_many({"status": "running"}, {"$set": {"status": "error", "error": "Server restarted — please try again."}})


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
