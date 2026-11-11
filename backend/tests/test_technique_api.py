# Technique training API tests: types listing + AI drill job
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
H = {"Authorization": "Bearer test_session_1", "Content-Type": "application/json"}

EXPECTED = {
    "ielts": {"tfng", "mcq", "gap", "notes", "lmcq", "essay", "longturn"},
    "toefl": {"mcq", "lmcq", "discussion", "longturn"},
    "duolingo": {"mcq", "gap", "notes", "lmcq", "discussion", "longturn"},
}


# --- types ---
@pytest.mark.parametrize("exam", ["ielts", "toefl", "duolingo"])
def test_types_per_exam(exam):
    r = requests.get(f"{BASE_URL}/api/technique/types", params={"exam": exam}, headers=H)
    assert r.status_code == 200
    data = r.json()
    assert {t["id"] for t in data} == EXPECTED[exam]
    for t in data:
        assert len(t["steps"]) == 4
        for s in t["steps"]:
            assert s["en"] and s["km"]
        assert t["skill"] in ("reading", "listening", "writing", "speaking")


def test_types_bad_exam():
    r = requests.get(f"{BASE_URL}/api/technique/types", params={"exam": "xyz"}, headers=H)
    assert r.status_code == 422


def test_types_unauth():
    r = requests.get(f"{BASE_URL}/api/technique/types", params={"exam": "ielts"})
    assert r.status_code == 401


# --- drill validation ---
@pytest.mark.parametrize("payload", [{"exam": "ielts", "type_id": "nope"}, {"exam": "toefl", "type_id": "tfng"},
                                     {"exam": "toefl", "type_id": "gap"}, {"exam": "duolingo", "type_id": "essay"}])
def test_drill_404(payload):
    r = requests.post(f"{BASE_URL}/api/technique/drill", json=payload, headers=H)
    assert r.status_code == 404


def test_drill_bad_exam_422():
    r = requests.post(f"{BASE_URL}/api/technique/drill", json={"exam": "xx", "type_id": "mcq"}, headers=H)
    assert r.status_code == 422


def _poll(jid, timeout=150):
    end = time.time() + timeout
    while time.time() < end:
        j = requests.get(f"{BASE_URL}/api/jobs/{jid}", headers=H).json()
        if j["status"] != "running":
            return j
        time.sleep(4)
    pytest.fail("job timed out")


# --- drill AI job ---
@pytest.mark.parametrize("exam,type_id", [("ielts", "tfng"), ("toefl", "lmcq")])
def test_drill_valid(exam, type_id):
    r = requests.post(f"{BASE_URL}/api/technique/drill", json={"exam": exam, "type_id": type_id}, headers=H)
    assert r.status_code == 200
    jid = r.json()["job_id"]
    j = _poll(jid)
    assert j["status"] == "done", j.get("error")
    d = j["result"]
    assert d["title"] and d["text"]
    assert d["skill"] == {"tfng": "reading", "lmcq": "listening"}[type_id]
    assert len(d["questions"]) >= 1
    for q in d["questions"]:
        assert q["prompt"]
        assert len(q["steps"]) == 4, f"steps={len(q['steps'])}"
        for s in q["steps"]:
            for k in ("instruction_en", "instruction_km", "why_en", "why_km"):
                assert s.get(k), k
            assert 2 <= len(s["options"]) <= 5
            assert s["answer"] in s["options"], (s["answer"], s["options"])


def test_job_other_user_404():
    r = requests.get(f"{BASE_URL}/api/jobs/doesnotexist", headers=H)
    assert r.status_code == 404
