"""Scene Study backend tests: scenes list/detail, analyze-line (AI + cache + validation), tts speaker voices."""
import os
import re
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
H = {"Authorization": "Bearer test_session_1"}
LINE = "My mom wanted me to drop this off. She said you left it at our place last weekend."


@pytest.fixture(scope="module")
def s():
    ses = requests.Session()
    ses.headers.update(H)
    return ses


def _norm(t):
    return re.sub(r"\s+", " ", t).strip()


# Scenes list / detail
class TestScenes:
    def test_list(self, s):
        r = s.get(f"{API}/scenes")
        assert r.status_code == 200
        d = r.json()
        assert len(d) == 4
        ids = {x["id"] for x in d}
        assert ids == {"the-visit", "the-pitch", "the-train", "the-debate"}
        for x in d:
            assert isinstance(x["line_count"], int) and x["line_count"] > 0
            assert x["accent"] in ("us", "uk")
            assert "lines" not in x
        assert sorted(x["accent"] for x in d) == ["uk", "uk", "us", "us"]

    def test_detail(self, s):
        r = s.get(f"{API}/scenes/the-train")
        assert r.status_code == 200
        d = r.json()
        assert d["accent"] == "uk" and len(d["lines"]) == 6
        assert {l["speaker"] for l in d["lines"]} == {"a", "b"}
        assert all(l["name"] and l["text"] for l in d["lines"])

    def test_detail_404(self, s):
        assert s.get(f"{API}/scenes/nope").status_code == 404

    def test_unauth(self):
        assert requests.get(f"{API}/scenes").status_code == 401
        assert requests.get(f"{API}/scenes/the-visit").status_code == 401


# analyze-line
class TestAnalyze:
    def test_analyze_and_cache(self, s):
        t0 = time.time()
        r = s.post(f"{API}/analyze-line", json={"text": LINE, "accent": "us"}, timeout=90)
        first = time.time() - t0
        assert r.status_code == 200, r.text
        d = r.json()
        assert len(d["groups"]) >= 2
        for g in d["groups"]:
            assert isinstance(g["text"], str) and g["text"]
            assert isinstance(g["sounds_like"], str) and g["sounds_like"]
            assert isinstance(g["stressed"], list) and g["stressed"]
            # stressed are words, not characters
            assert all(len(w) > 1 or w.lower() in ("i", "a") for w in g["stressed"]), g["stressed"]
            # stressed words appear in group text
            for w in g["stressed"]:
                assert w.lower().strip(".,?!") in g["text"].lower(), (w, g["text"])
            assert isinstance(g["notes"], list)
            for n in g["notes"]:
                assert n["en"] and n["km"]
                assert re.search(r"[\u1780-\u17FF]", n["km"]), "km note not Khmer"
        assert d["intonation"]["en"] and d["intonation"]["km"]
        assert _norm(" ".join(g["text"] for g in d["groups"])) == _norm(LINE)
        print(f"first call {first:.1f}s")
        t1 = time.time()
        r2 = s.post(f"{API}/analyze-line", json={"text": LINE, "accent": "us"}, timeout=30)
        second = time.time() - t1
        assert r2.status_code == 200
        assert r2.json() == d
        assert second < 3, second
        print(f"cached call {second:.2f}s")

    def test_whitespace_normalized_cache(self, s):
        t1 = time.time()
        r = s.post(f"{API}/analyze-line", json={"text": "  " + LINE.replace(" ", "   ") + " ", "accent": "us"}, timeout=30)
        assert r.status_code == 200
        assert time.time() - t1 < 3

    @pytest.mark.parametrize("body", [
        {"text": "", "accent": "us"},
        {"text": "a", "accent": "us"},
        {"text": "x" * 401, "accent": "us"},
        {"text": "Hello there", "accent": "fr"},
        {"accent": "us"},
    ])
    def test_validation(self, s, body):
        assert s.post(f"{API}/analyze-line", json=body).status_code == 422

    def test_unauth(self):
        assert requests.post(f"{API}/analyze-line", json={"text": "Hello there", "accent": "us"}).status_code == 401


# TTS speaker voices
class TestTTS:
    def test_speaker_b_us(self, s):
        a = s.get(f"{API}/tts", params={"text": "What are you doing here?", "accent": "us", "speaker": "a"}, timeout=60)
        b = s.get(f"{API}/tts", params={"text": "What are you doing here?", "accent": "us", "speaker": "b"}, timeout=60)
        assert a.status_code == 200 and b.status_code == 200, b.text
        assert b.headers["content-type"].startswith("audio/mpeg") and len(b.content) > 1000
        assert a.content != b.content

    def test_speaker_b_uk(self, s):
        b = s.get(f"{API}/tts", params={"text": "Hurry up, we're going to miss the train!", "accent": "uk", "speaker": "b"}, timeout=60)
        assert b.status_code == 200, b.text
        assert len(b.content) > 1000
