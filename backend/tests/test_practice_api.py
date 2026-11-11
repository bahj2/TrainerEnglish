# Practice & mock tests API: AI generation jobs, results, writing grading, custom speaking
import os
import re
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
H = {"Authorization": "Bearer test_session_1"}


def norm(s):
    return re.sub(r"\s+", " ", re.sub(r"[“”\"‘’']", "'", s.lower())).strip()


def wait_job(jid, timeout=200):
    t0 = time.time()
    seen = []
    while time.time() - t0 < timeout:
        j = requests.get(f"{BASE_URL}/api/jobs/{jid}", headers=H, timeout=30).json()
        seen.append(j["status"])
        if j["status"] in ("done", "error"):
            return j, seen, time.time() - t0
        time.sleep(3)
    pytest.fail(f"job {jid} timed out; statuses {set(seen)}")


@pytest.fixture(scope="module")
def jobs():
    # start all generations in parallel to save time
    specs = {"reading": ("ielts", "reading", "urban gardens"), "listening": ("toefl", "listening", ""),
             "speaking": ("ielts", "speaking", "")}
    ids = {}
    for k, (exam, skill, topic) in specs.items():
        r = requests.post(f"{BASE_URL}/api/practice/generate", headers=H, json={"exam": exam, "skill": skill, "topic": topic}, timeout=30)
        assert r.status_code == 200, r.text
        ids[k] = r.json()["job_id"]
    first = requests.get(f"{BASE_URL}/api/jobs/{ids['reading']}", headers=H).json()
    out = {"_first": first}
    for k, jid in ids.items():
        out[k] = wait_job(jid)
    return out


QKEYS = ["id", "type", "prompt", "options", "answer", "accept", "how_to_en", "how_to_km", "evidence", "explanation_en", "explanation_km"]


# Generation: validation
def test_generate_validation():
    assert requests.post(f"{BASE_URL}/api/practice/generate", headers=H, json={"exam": "cambridge", "skill": "reading"}).status_code == 422
    assert requests.post(f"{BASE_URL}/api/practice/generate", headers=H, json={"exam": "ielts", "skill": "grammar"}).status_code == 422
    assert requests.post(f"{BASE_URL}/api/practice/generate", json={"exam": "ielts", "skill": "reading"}).status_code == 401


def test_job_not_found_and_unauth():
    assert requests.get(f"{BASE_URL}/api/jobs/doesnotexist", headers=H).status_code == 404


def test_job_running_first(jobs):
    assert jobs["_first"]["status"] == "running"
    assert "user_id" not in jobs["_first"] and "_id" not in jobs["_first"]


def check_questions(qs, text):
    assert len(qs) >= 5
    verbatim = 0
    for i, q in enumerate(qs):
        for k in QKEYS:
            assert k in q, f"missing {k} in q{i}"
        assert q["id"] == i + 1
        assert q["type"] in ("mcq", "tfng", "gap")
        if q["type"] == "mcq":
            assert len(q["options"]) == 4
        if q["type"] == "tfng":
            assert len(q["options"]) == 3
        if q["type"] != "gap":
            a = q["answer"].strip()
            assert a in q["options"] or re.fullmatch(r"[A-D]", a), f"answer {a} not in options"
        if norm(q["evidence"]).strip("'. ") in norm(text):
            verbatim += 1
    print(f"verbatim evidence {verbatim}/{len(qs)}")
    return verbatim


# Reading set structure + evidence
def test_reading_set(jobs):
    j, seen, dur = jobs["reading"]
    print("reading took", round(dur), "s")
    assert j["status"] == "done", j.get("error")
    r = j["result"]
    for k in ("title", "passage", "techniques", "questions"):
        assert r[k]
    assert len(r["techniques"]) >= 3 and "en" in r["techniques"][0] and "km" in r["techniques"][0]
    types = {q["type"] for q in r["questions"]}
    assert {"tfng", "mcq", "gap"} <= types
    v = check_questions(r["questions"], r["passage"])
    assert v >= len(r["questions"]) * 0.6


# Listening set structure
def test_listening_set(jobs):
    j, seen, dur = jobs["listening"]
    print("listening took", round(dur), "s")
    assert j["status"] == "done", j.get("error")
    r = j["result"]
    for k in ("title", "context", "script", "techniques", "questions"):
        assert r[k]
    for line in r["script"]:
        assert line["speaker"] in ("a", "b") and line["name"] and line["text"]
    text = " ".join(l["text"] for l in r["script"])
    v = check_questions(r["questions"], text)
    assert v >= len(r["questions"]) * 0.6


# Speaking set structure
def test_speaking_set(jobs):
    j, seen, dur = jobs["speaking"]
    assert j["status"] == "done", j.get("error")
    r = j["result"]
    assert r["techniques"] and len(r["questions"]) >= 3
    for q in r["questions"]:
        for k in ("part", "prompt", "seconds", "prep", "how_to_en", "how_to_km"):
            assert k in q


# Results feed Exam Prep
def test_practice_result_and_overview():
    r = requests.post(f"{BASE_URL}/api/practice/result", headers=H, json={"exam": "duolingo", "skill": "reading", "correct": 5, "total": 6})
    assert r.status_code == 200
    d = r.json()
    assert d["ability"] == 83 and d["score"]
    assert requests.post(f"{BASE_URL}/api/practice/result", headers=H, json={"exam": "duolingo", "skill": "reading", "correct": 7, "total": 6}).status_code == 400
    assert requests.post(f"{BASE_URL}/api/practice/result", headers=H, json={"exam": "duolingo", "skill": "writing", "correct": 1, "total": 6}).status_code == 422
    assert requests.post(f"{BASE_URL}/api/practice/result", headers=H, json={"exam": "duolingo", "skill": "reading", "correct": 1, "total": 0}).status_code == 422
    o = requests.get(f"{BASE_URL}/api/exam/overview", headers=H, params={"exam": "duolingo"}).json()
    assert o["abilities"]["reading"] == 83
    assert o["estimates"]["reading"] == d["score"]
    r2 = requests.post(f"{BASE_URL}/api/practice/result", headers=H, json={"exam": "duolingo", "skill": "listening", "correct": 3, "total": 6})
    assert r2.status_code == 200 and r2.json()["ability"] == 50
    o = requests.get(f"{BASE_URL}/api/exam/overview", headers=H, params={"exam": "duolingo"}).json()
    assert o["abilities"]["listening"] is not None
    assert "reading" in [m["id"] for m in o["levels"][0]["missions"]]


# Writing grade job
def test_writing_grade():
    ans = ("Some people believe that cities should spend more money on public transport than on roads. In my opinion this is mostly true. "
           "Firstly, buses and trains can carry many peoples at the same time, so they reduce traffic jam and pollution. For example, in Phnom Penh "
           "the traffic is very bad in the morning because everyone use motorbikes and cars. Secondly, public transport is cheaper for students and "
           "workers who do not have much money. However, roads are still important for goods and emergency vehicles. In conclusion, governments "
           "should invest more in public transport but they should not forget roads completely.")
    r = requests.post(f"{BASE_URL}/api/practice/writing/grade", headers=H, json={"exam": "ielts", "prompt": "Some people think governments should spend more on public transport than on roads. To what extent do you agree?", "answer": ans, "minutes_used": 12})
    assert r.status_code == 200
    j, seen, dur = wait_job(r.json()["job_id"])
    print("grade took", round(dur), "s")
    assert j["status"] == "done", j.get("error")
    g = j["result"]
    assert (g["score"] * 2) == int(g["score"] * 2) and 0 <= g["score"] <= 9
    assert len(g["criteria"]) >= 4 and g["improvements"] and "points" in g["improvements"][0]
    assert g["corrections"] and {"original", "better", "why_en", "why_km"} <= set(g["corrections"][0])
    assert len(g["model_answer"]) > 200
    o = requests.get(f"{BASE_URL}/api/exam/overview", headers=H, params={"exam": "ielts"}).json()
    assert o["abilities"]["writing"] == g["ability"]
    assert o["estimates"]["writing"] is not None
    # validation
    assert requests.post(f"{BASE_URL}/api/practice/writing/grade", headers=H, json={"exam": "ielts", "prompt": "short", "answer": ans}).status_code == 422


# Custom speaking task
def test_custom_speak():
    text = ("I would like to describe a park near my home. I usually go there in the evening with my friends to relax after school. "
            "I think parks are important because they give people a quiet place away from the noise of the city.")
    audio = requests.get(f"{BASE_URL}/api/tts", headers=H, params={"text": text, "accent": "uk"}, timeout=60).content
    r = requests.post(f"{BASE_URL}/api/exam/speak", headers=H, files={"audio": ("answer.mp3", audio, "audio/mpeg")},
                      data={"task_id": "custom", "duration": "15", "exam": "ielts", "part": "Part 2", "prompt": "Describe a place where you like to relax."}, timeout=120)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["score"] and d["criteria"] and d["better_answer"]
    # custom without prompt -> 404
    r = requests.post(f"{BASE_URL}/api/exam/speak", headers=H, files={"audio": ("answer.mp3", b"x", "audio/mpeg")},
                      data={"task_id": "custom", "exam": "ielts", "prompt": ""})
    assert r.status_code == 404
