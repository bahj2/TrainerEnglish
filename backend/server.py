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
async def tts(request: Request, text: str = Query(..., max_length=600), accent: str = "us", speed: str = "normal", speaker: str = "a"):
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


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
