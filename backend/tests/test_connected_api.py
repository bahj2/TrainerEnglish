"""Connected Speech + Speed Ladder backend tests (patterns list, round unlock logic, tts xfast, dashboard)."""
import os
import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"
H = {"Authorization": "Bearer test_session_1"}
UID = "test-user-1"


def _env(k):
    for line in open("/app/backend/.env"):
        if line.startswith(k + "="):
            return line.split("=", 1)[1].strip().strip('"')


@pytest.fixture(scope="module")
def s():
    ses = requests.Session()
    ses.headers.update(H)
    return ses


@pytest.fixture(scope="module", autouse=True)
def reset_progress():
    # reset only test-user-1 connected progress (requested by main agent)
    col = MongoClient(_env("MONGO_URL"))[_env("DB_NAME")].connected_progress
    col.delete_many({"user_id": UID})
    yield
    col.delete_many({"user_id": UID})


class TestConnected:
    # list patterns
    def test_list_patterns(self, s):
        r = s.get(f"{API}/connected")
        assert r.status_code == 200
        d = r.json()
        assert [p["id"] for p in d] == ["linking", "dropped-t", "gonna", "weak-forms", "dropped-h", "blending"]
        for p in d:
            assert p["level"] == 0 and p["best"] == {}
            assert len(p["sentences"]) == 5
            assert p["rule_en"] and p["rule_km"] and p["example"]["written"] and p["example"]["sounds"]
            assert any("\u1780" <= c <= "\u17ff" for c in p["rule_km"])
            assert "_id" not in p

    def test_unauth(self):
        assert requests.get(f"{API}/connected").status_code == 401
        assert requests.post(f"{API}/connected/linking/round", json={"speed": "slow", "score": 90}).status_code == 401

    # validation
    def test_unknown_pattern_404(self, s):
        assert s.post(f"{API}/connected/nope/round", json={"speed": "slow", "score": 90}).status_code == 404

    def test_invalid_speed_422(self, s):
        assert s.post(f"{API}/connected/linking/round", json={"speed": "fast", "score": 90}).status_code == 422
        assert s.post(f"{API}/connected/linking/round", json={"speed": "slow", "score": 101}).status_code == 422
        assert s.post(f"{API}/connected/linking/round", json={"speed": "slow", "score": -1}).status_code == 422

    # ladder logic
    def test_ladder_flow(self, s):
        u = f"{API}/connected/linking/round"
        r = s.post(u, json={"speed": "normal", "score": 100})
        assert r.status_code == 400
        r = s.post(u, json={"speed": "xfast", "score": 100})
        assert r.status_code == 400
        r = s.post(u, json={"speed": "slow", "score": 80}).json()
        assert r == {"level": 0, "unlocked": False, "best": {"slow": 80}}
        r = s.post(u, json={"speed": "slow", "score": 70}).json()
        assert r["best"]["slow"] == 80 and r["level"] == 0
        r = s.post(u, json={"speed": "slow", "score": 90}).json()
        assert r["unlocked"] is True and r["level"] == 1 and r["best"]["slow"] == 90
        # lower already-unlocked speed allowed, no extra unlock
        r = s.post(u, json={"speed": "slow", "score": 100}).json()
        assert r["unlocked"] is False and r["level"] == 1 and r["best"]["slow"] == 100
        assert s.post(u, json={"speed": "xfast", "score": 100}).status_code == 400
        r = s.post(u, json={"speed": "normal", "score": 89}).json()
        assert r["unlocked"] is False and r["level"] == 1 and r["best"]["normal"] == 89
        r = s.post(u, json={"speed": "normal", "score": 95}).json()
        assert r["unlocked"] is True and r["level"] == 2
        r = s.post(u, json={"speed": "xfast", "score": 92}).json()
        assert r["unlocked"] is True and r["level"] == 3
        # after mastery still accepts xfast, no level beyond 3
        r = s.post(u, json={"speed": "xfast", "score": 100})
        assert r.status_code == 200
        assert r.json()["level"] == 3 and r.json()["unlocked"] is False and r.json()["best"]["xfast"] == 100
        # persisted
        p = next(x for x in s.get(f"{API}/connected").json() if x["id"] == "linking")
        assert p["level"] == 3 and p["best"] == {"slow": 100, "normal": 95, "xfast": 100}
        # dashboard
        d = s.get(f"{API}/dashboard").json()
        assert d["connected_mastered"] == 1 and d["connected_total"] == 6

    def test_other_pattern_independent(self, s):
        p = next(x for x in s.get(f"{API}/connected").json() if x["id"] == "gonna")
        assert p["level"] == 0

    # tts xfast
    def test_tts_xfast(self, s):
        r = s.get(f"{API}/tts", params={"text": "turn it off", "accent": "us", "speed": "xfast"}, timeout=60)
        assert r.status_code == 200
        assert r.headers["content-type"].startswith("audio/mpeg")
        assert len(r.content) > 1000
