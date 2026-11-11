"""Lexicon Ear backend regression tests (auth, words, save/review SRS, tts, score, coach, drills, dashboard)."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
TOKEN = "test_session_1"
H = {"Authorization": f"Bearer {TOKEN}"}


@pytest.fixture(scope="module")
def s():
    ses = requests.Session()
    ses.headers.update(H)
    return ses


# ---- auth ----
def test_auth_me_ok(s):
    r = s.get(f"{API}/auth/me")
    assert r.status_code == 200
    d = r.json()
    assert d["user_id"] == "test-user-1" and "_id" not in d


def test_auth_me_401():
    assert requests.get(f"{API}/auth/me").status_code == 401
    assert requests.get(f"{API}/auth/me", headers={"Authorization": "Bearer nope"}).status_code == 401


def test_protected_401():
    assert requests.get(f"{API}/words").status_code == 401


# ---- words ----
def test_words_and_themes(s):
    w = s.get(f"{API}/words").json()
    assert len(w) == 144
    assert len({x["id"] for x in w}) == 144
    t = s.get(f"{API}/themes").json()
    assert len(t) == 8
    for th in t:
        assert len([x for x in w if x["theme"] == th]) > 0
    assert len(s.get(f"{API}/words", params={"q": "equiv"}).json()) >= 1


def test_word_detail(s):
    r = s.get(f"{API}/words/equivocal")
    assert r.status_code == 200
    d = r.json()
    for k in ("word", "us", "uk", "syllables", "stress_index", "synonyms", "collocations", "examples", "saved", "coach"):
        assert k in d
    assert s.get(f"{API}/words/nonexistent_xyz").status_code == 404


# ---- drills fallback (run before saving) ----
def test_drill_mine_fallback_no_saved(s):
    mine = s.get(f"{API}/my-words").json()
    if mine:
        pytest.skip("user already has saved words")
    d = s.get(f"{API}/drill/sentences", params={"source": "mine"}).json()
    assert d["fallback"] is True and len(d["items"]) == 10


def test_drill_sentences_all(s):
    d = s.get(f"{API}/drill/sentences", params={"source": "all"}).json()
    assert d["fallback"] is False and len(d["items"]) == 10
    gaps = [i["gap"] for i in d["items"] if i["gap"]]
    for g in gaps:
        assert {"before", "answer", "after", "options"} <= set(g)
        assert len(g["options"]) == 4 and g["answer"] in g["options"]
        assert len(set(o.lower() for o in g["options"])) == 4


def test_all_words_have_gap():
    """Every word/example should produce a gap item (else Fill-the-gap rounds < 10)."""
    import sys
    sys.path.insert(0, "/app/backend")
    from words import WORDS
    from server import make_gap
    missing = [(w["id"], ex) for w in WORDS for ex in w["examples"] if make_gap(w, ex) is None]
    assert not missing, f"{len(missing)} examples without gap: {missing[:10]}"


def test_drill_stress(s):
    d = s.get(f"{API}/drill/stress").json()
    assert len(d["items"]) == 10
    for it in d["items"]:
        assert 0 <= it["stress_index"] < len(it["syllables"])


# ---- save / review SRS ----
WID = "equivocal"


def test_save_review_flow(s):
    try:
        assert s.post(f"{API}/words/{WID}/save").json()["saved"] is True
        assert WID in [w["id"] for w in s.get(f"{API}/my-words").json()]
        assert s.get(f"{API}/words/{WID}").json()["saved"] is True
        due = s.get(f"{API}/review/due").json()
        assert WID in [w["id"] for w in due]
        # mine source now not fallback
        d = s.get(f"{API}/drill/sentences", params={"source": "mine"}).json()
        assert d["fallback"] is False and all(i["word_id"] == WID for i in d["items"])
        r = s.post(f"{API}/review/{WID}", json={"rating": "good"}).json()
        assert r["interval_days"] == 3 and r["step"] == 1
        assert WID not in [w["id"] for w in s.get(f"{API}/review/due").json()]
        assert s.post(f"{API}/review/{WID}", json={"rating": "easy"}).json()["interval_days"] == 14
        assert s.post(f"{API}/review/{WID}", json={"rating": "hard"}).json()["interval_days"] == 14
        assert s.post(f"{API}/review/{WID}", json={"rating": "easy"}).json()["interval_days"] == 30
        assert s.post(f"{API}/review/{WID}", json={"rating": "forgot"}).json()["interval_days"] == 1
        assert s.post(f"{API}/review/{WID}", json={"rating": "bad"}).status_code == 400
    finally:
        assert s.delete(f"{API}/words/{WID}/save").json()["saved"] is False
    assert WID not in [w["id"] for w in s.get(f"{API}/my-words").json()]
    assert s.post(f"{API}/review/{WID}", json={"rating": "good"}).status_code == 404


def test_save_unknown_404(s):
    assert s.post(f"{API}/words/nope_zzz/save").status_code == 404


# ---- audio ----
@pytest.fixture(scope="module")
def mp3(s):
    r = s.get(f"{API}/tts", params={"text": "The politician gave an equivocal answer.", "accent": "uk", "speed": "normal"}, timeout=60)
    assert r.status_code == 200, r.text
    return r.content


def test_tts(s, mp3):
    assert len(mp3) > 1000
    for acc in ("us", "uk"):
        for sp in ("slow", "normal", "fast"):
            r = s.get(f"{API}/tts", params={"text": "equivocal", "accent": acc, "speed": sp}, timeout=60)
            assert r.status_code == 200 and r.headers["content-type"].startswith("audio/mpeg")
    assert requests.get(f"{API}/tts", params={"text": "x"}).status_code == 401


def test_score(s, mp3):
    r = s.post(f"{API}/score", files={"audio": ("rec.mp3", mp3, "audio/mpeg")},
               data={"target": "The politician gave an equivocal answer."}, timeout=90)
    assert r.status_code == 200, r.text
    d = r.json()
    assert isinstance(d["score"], int) and d["score"] >= 70
    assert d["heard"] and len(d["words"]) == 6


def test_score_empty(s):
    r = s.post(f"{API}/score", files={"audio": ("rec.webm", b"", "audio/webm")}, data={"target": "x"})
    assert r.status_code == 400


# ---- coach ----
def test_coach(s):
    r = s.post(f"{API}/words/{WID}/coach", timeout=120)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["hook"] and len(d["examples"]) == 3
    g = s.get(f"{API}/words/{WID}").json()
    assert g["coach"]["hook"] == d["hook"]


# ---- progress / dashboard ----
def test_progress_dashboard(s):
    assert s.post(f"{API}/progress", json={"kind": "listening", "correct": 7, "total": 10}).json()["ok"]
    d = s.get(f"{API}/dashboard").json()
    for k in ("streak", "saved", "due", "listening", "pronunciation", "suggestions"):
        assert k in d
    assert d["listening"] is not None and 0 <= d["listening"] <= 100
    assert d["streak"] >= 1
    assert len(d["suggestions"]) == 3
