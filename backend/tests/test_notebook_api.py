"""Movie Notebook regression tests: extract (AI), save/dedupe/list/delete, phrase review SRS, mixed review due, dashboard counts."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
H = {"Authorization": "Bearer test_session_1"}
TYPES = {"phrasal verb", "idiom", "expression", "word"}
SAMPLE = ("I can't put up with this anymore. We need to figure it out before it all falls apart. "
          "Honestly, you've gotta cut him some slack, he's been under the weather all week.")


@pytest.fixture(scope="module")
def s():
    ses = requests.Session()
    ses.headers.update(H)
    return ses


@pytest.fixture(scope="module")
def created(s):
    ids = []
    yield ids
    for i in ids:
        s.delete(f"{API}/notebook/{i}")


def note(phrase, **kw):
    d = {"phrase": phrase, "type": "idiom", "level": "C1", "meaning_en": "TEST meaning",
         "meaning_km": "សាកល្បង", "formal": "TEST formal", "sentence": f"Line with {phrase}.",
         "sounds_like": "test", "source": "TEST_source"}
    d.update(kw)
    return d


# ---- auth / validation ----
def test_unauth_401():
    assert requests.post(f"{API}/notebook/extract", json={"text": SAMPLE}).status_code == 401
    assert requests.get(f"{API}/notebook").status_code == 401
    assert requests.post(f"{API}/notebook", json=note("x")).status_code == 401


def test_extract_validation_422(s):
    assert s.post(f"{API}/notebook/extract", json={"text": "too short"}).status_code == 422
    assert s.post(f"{API}/notebook/extract", json={"text": "a" * 6001}).status_code == 422


def test_save_validation_422(s):
    assert s.post(f"{API}/notebook", json=note("TEST_bad", type="slang")).status_code == 422
    assert s.post(f"{API}/notebook", json=note("")).status_code == 422


# ---- extract (one live AI call) ----
def test_extract_live(s):
    r = s.post(f"{API}/notebook/extract", json={"text": SAMPLE, "source": "TEST_show"}, timeout=90)
    assert r.status_code == 200, r.text
    items = r.json()
    assert isinstance(items, list) and 1 <= len(items) <= 12
    keys = {"phrase", "type", "level", "meaning_en", "meaning_km", "formal", "sentence", "sounds_like", "saved"}
    for it in items:
        assert keys <= set(it), it
        assert it["type"] in TYPES
        assert it["phrase"] and it["meaning_en"]
        assert isinstance(it["saved"], bool)
    phrases = [i["phrase"].lower() for i in items]
    print("extracted:", phrases)
    # 'put up with' already saved for test-user-1 (pre-existing) -> saved flag true
    pu = [i for i in items if i["phrase"].lower() == "put up with"]
    if pu:
        assert pu[0]["saved"] is True
    # sentences should come from the transcript
    assert any(i["sentence"] and i["sentence"][:15] in SAMPLE for i in items)


# ---- CRUD + dedupe ----
def test_save_dedupe_list_delete(s, created):
    p = f"TEST_Phrase {uuid.uuid4().hex[:6]}"
    r = s.post(f"{API}/notebook", json=note(p))
    assert r.status_code == 200
    d = r.json()
    created.append(d["id"])
    assert d["phrase"] == p and d["kind"] == "phrase" and d["step"] == 0
    assert "_id" not in d and "user_id" not in d
    r2 = s.post(f"{API}/notebook", json=note(p.upper() + "  "))
    assert r2.status_code == 200 and r2.json()["id"] == d["id"]
    lst = s.get(f"{API}/notebook").json()
    assert sum(1 for x in lst if x["id"] == d["id"]) == 1
    assert all("_id" not in x and "user_id" not in x for x in lst)
    assert lst[0]["id"] == d["id"]  # newest first
    assert s.delete(f"{API}/notebook/{d['id']}").status_code == 200
    created.remove(d["id"])
    assert all(x["id"] != d["id"] for x in s.get(f"{API}/notebook").json())
    assert s.delete(f"{API}/notebook/{d['id']}").status_code == 404
    assert s.delete(f"{API}/notebook/nonexistent").status_code == 404


# ---- review ----
def test_phrase_in_review_due_and_rate(s, created):
    p = f"TEST_review {uuid.uuid4().hex[:6]}"
    d = s.post(f"{API}/notebook", json=note(p)).json()
    created.append(d["id"])
    due = s.get(f"{API}/review/due").json()
    card = [c for c in due if c.get("id") == d["id"]]
    assert card and card[0]["kind"] == "phrase" and card[0]["sentence"] and "_id" not in card[0]
    assert s.post(f"{API}/notebook/{d['id']}/review", json={"rating": "meh"}).status_code == 422
    assert s.post(f"{API}/notebook/nope/review", json={"rating": "good"}).status_code == 404
    r = s.post(f"{API}/notebook/{d['id']}/review", json={"rating": "good"})
    assert r.status_code == 200 and r.json()["interval_days"] == 3 and r.json()["step"] == 1
    assert all(c.get("id") != d["id"] for c in s.get(f"{API}/review/due").json())


def test_word_review_still_works_and_dashboard(s, created):
    words = s.get(f"{API}/words").json()
    wid = words[0]["id"]
    before = s.get(f"{API}/dashboard").json()
    assert "notebook_count" in before
    assert s.post(f"{API}/words/{wid}/save").status_code in (200, 201)
    p = f"TEST_dash {uuid.uuid4().hex[:6]}"
    d = s.post(f"{API}/notebook", json=note(p)).json()
    created.append(d["id"])
    try:
        due = s.get(f"{API}/review/due").json()
        kinds = {c.get("kind") for c in due}
        assert {"word", "phrase"} <= kinds
        wc = [c for c in due if c.get("id") == wid][0]
        assert wc["kind"] == "word"
        dash = s.get(f"{API}/dashboard").json()
        assert dash["notebook_count"] == before["notebook_count"] + 1
        assert dash["due"] == before["due"] + 2
        r = s.post(f"{API}/review/{wid}", json={"rating": "good"})
        assert r.status_code == 200 and r.json()["interval_days"] == 3
    finally:
        s.delete(f"{API}/words/{wid}/save")
