# Exam Prep feature tests: overview, goal, tasks, speak (Whisper + Claude examiner)
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
H = {"Authorization": "Bearer test_session_1"}
ANSWER = ("I really love my hometown because it is a peaceful place near the river. "
          "The people are friendly and the food at the local market is delicious. "
          "However, I would change the traffic, because the roads are often crowded in the morning. "
          "If the city built more public transport, life would be much easier for everyone.")


@pytest.fixture(scope="module")
def s():
    x = requests.Session()
    x.headers.update(H)
    return x


def tts(s, text):
    r = s.get(f"{BASE_URL}/api/tts", params={"text": text, "accent": "uk"}, timeout=60)
    assert r.status_code == 200, r.text[:200]
    return r.content


# --- overview
@pytest.mark.parametrize("exam,default,name", [("ielts", 7.0, "IELTS"), ("toefl", 100, "TOEFL iBT"), ("duolingo", 125, "Duolingo English Test")])
def test_overview_structure(s, exam, default, name):
    r = s.get(f"{BASE_URL}/api/exam/overview", params={"exam": exam})
    assert r.status_code == 200
    d = r.json()
    assert d["name"] == name and d["target"] == default
    assert set(d["estimates"]) >= {"overall", "listening", "speaking", "vocabulary", "pronunciation"}
    assert len(d["levels"]) == 4
    assert [l["name"] for l in d["levels"]] == ["Foundation", "Upper", "Advanced", "Expert"]
    for l in d["levels"]:
        assert any(m["id"] == "tasks" for m in l["missions"])
    for f in d["focus"]:
        assert {"skill", "measured", "now", "points_gap", "en", "km", "link"} <= set(f)
    # overall null rule
    ab = d["abilities"]
    known = [k for k, v in ab.items() if v is not None]
    core = ab["listening"] is not None or ab["speaking"] is not None
    if not (core and len(known) >= 2):
        assert d["estimates"]["overall"] is None
    for k, v in ab.items():
        if v is None and k != "speaking":
            assert d["estimates"][k] is None
    print(exam, d["abilities"], d["estimates"], d["current_level"], [f["skill"] for f in d["focus"]])


def test_overview_bad_exam(s):
    assert s.get(f"{BASE_URL}/api/exam/overview", params={"exam": "cambridge"}).status_code == 422


def test_overview_unauth():
    assert requests.get(f"{BASE_URL}/api/exam/overview").status_code == 401


# --- goal
def test_goal_persist_and_invalid(s):
    r = s.put(f"{BASE_URL}/api/exam/goal", json={"exam": "ielts", "target": 6.5})
    assert r.status_code == 200
    assert s.get(f"{BASE_URL}/api/exam/overview", params={"exam": "ielts"}).json()["target"] == 6.5
    r = s.put(f"{BASE_URL}/api/exam/goal", json={"exam": "toefl", "target": 110})
    assert r.status_code == 200
    assert s.get(f"{BASE_URL}/api/exam/overview", params={"exam": "toefl"}).json()["target"] == 110
    assert s.put(f"{BASE_URL}/api/exam/goal", json={"exam": "ielts", "target": 9.5}).status_code == 400
    assert s.put(f"{BASE_URL}/api/exam/goal", json={"exam": "duolingo", "target": 120}).status_code == 400
    assert s.put(f"{BASE_URL}/api/exam/goal", json={"exam": "foo", "target": 7}).status_code == 422
    assert requests.put(f"{BASE_URL}/api/exam/goal", json={"exam": "ielts", "target": 7.0}).status_code == 401


# --- tasks
@pytest.mark.parametrize("exam,rep,opn", [("ielts", 0, 6), ("toefl", 3, 2), ("duolingo", 2, 3)])
def test_tasks(s, exam, rep, opn):
    d = s.get(f"{BASE_URL}/api/exam/tasks", params={"exam": exam}).json()
    assert sum(t["kind"] == "repeat" for t in d) == rep
    assert sum(t["kind"] == "open" for t in d) == opn
    assert all("best" in t and t["exam"] == exam for t in d)


# --- speak
def test_speak_repeat_task_404(s):
    r = s.post(f"{BASE_URL}/api/exam/speak", files={"audio": ("a.mp3", b"xx", "audio/mpeg")},
               data={"task_id": "toefl-rep-1", "duration": "5"})
    assert r.status_code == 404
    r = s.post(f"{BASE_URL}/api/exam/speak", files={"audio": ("a.mp3", b"xx", "audio/mpeg")},
               data={"task_id": "nope", "duration": "5"})
    assert r.status_code == 404


def test_speak_short_400(s):
    audio = tts(s, "Hello.")
    r = s.post(f"{BASE_URL}/api/exam/speak", files={"audio": ("answer.mp3", audio, "audio/mpeg")},
               data={"task_id": "ielts-p1-home", "duration": "2"}, timeout=90)
    print(r.status_code, r.text[:200])
    assert r.status_code == 400


def test_speak_ielts_full(s):
    audio = tts(s, ANSWER)
    r = s.post(f"{BASE_URL}/api/exam/speak", files={"audio": ("answer.mp3", audio, "audio/mpeg")},
               data={"task_id": "ielts-p1-home", "duration": "22"}, timeout=120)
    print(r.status_code, r.text[:1500])
    assert r.status_code == 200
    d = r.json()
    assert len(d["transcript"].split()) > 20
    assert 0 <= float(d["score"]) <= 9
    assert 0 <= d["ability"] <= 100
    names = {c["name"] for c in d["criteria"]}
    assert names <= {"Fluency & Coherence", "Lexical Resource", "Grammatical Range & Accuracy", "Pronunciation"}, names
    assert len(names) == 4
    assert len(d["improvements"]) == 3 and all(i["points"] for i in d["improvements"])
    assert d["better_answer"]
    assert all(c["comment_km"] for c in d["criteria"])
    o = s.get(f"{BASE_URL}/api/exam/overview", params={"exam": "ielts"}).json()
    assert o["estimates"]["speaking"] == round(float(d["score"]) * 2) / 2
    assert o["abilities"]["speaking"] == d["ability"]
    tasks = s.get(f"{BASE_URL}/api/exam/tasks", params={"exam": "ielts"}).json()
    assert next(t for t in tasks if t["id"] == "ielts-p1-home")["best"] == d["score"]
    tm = o["levels"][0]["missions"][-1]
    assert tm["id"] == "tasks" and tm["current"] >= 1


def test_speak_toefl_criteria(s):
    audio = tts(s, "I prefer studying in a group because my classmates can explain difficult ideas to me. "
                   "For example, last semester we prepared for a chemistry exam together and everyone got better grades. "
                   "Also, studying with friends keeps me motivated and I do not get bored.")
    r = s.post(f"{BASE_URL}/api/exam/speak", files={"audio": ("answer.mp3", audio, "audio/mpeg")},
               data={"task_id": "toefl-int-1", "duration": "18"}, timeout=120)
    print(r.status_code, r.text[:800])
    assert r.status_code == 200
    d = r.json()
    assert {c["name"] for c in d["criteria"]} == {"Delivery", "Language Use", "Topic Development"}
    assert 0 <= float(d["score"]) <= 120
    o = s.get(f"{BASE_URL}/api/exam/overview", params={"exam": "toefl"}).json()
    assert o["estimates"]["speaking"] == int(round(float(d["score"])))
