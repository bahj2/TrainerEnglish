# Seeds TEST_ history docs for UI testing; prints ids as JSON
import os, json, time, requests
B = os.environ["REACT_APP_BACKEND_URL"].rstrip("/") + "/api/history"
H = {"Authorization": "Bearer test_session_1"}
qs = [{"id": "1", "type": "mcq", "prompt": "TEST_ What is the main idea?", "options": ["Cats", "Dogs", "Birds"], "answer": "B", "accept": [], "evidence": "Dogs are loyal.", "explanation_en": "Para 1 says dogs.", "explanation_km": "កថាខណ្ឌ១"},
      {"id": "2", "type": "gap", "prompt": "TEST_ Dogs are ____.", "options": [], "answer": "loyal", "accept": ["faithful"], "evidence": "Dogs are loyal.", "explanation_en": "Word loyal.", "explanation_km": "ពាក្យ"}]
crit = [{"name": "Task Response", "score": 6, "comment_en": "OK", "comment_km": "ល្អ"}]
docs = [
 ("reading", 5.5, "1/2", "TEST_Read A", "m1", {"passage": "Dogs are loyal.\n\nSecond para.", "questions": qs, "answers": {"1": "Cats", "2": "faithful"}}),
 ("listening", 6.0, "2/2", "TEST_Listen", "m1", {"context": "ctx", "script": [{"speaker": "A", "name": "Tom", "text": "Dogs are loyal."}], "questions": qs, "answers": {"1": "Dogs", "2": "loyal"}}),
 ("writing", 6.5, "260 words", "TEST_Write", "m1", {"prompt": "TEST_ Discuss.", "answer": "TEST_ my essay text", "result": {"score": 6.5, "words": 260, "criteria": crit, "improvements": ["More linking"], "corrections": [], "model_answer": "Model essay"}}),
 ("speaking", 6.0, "1 answers", "TEST_Speak", "m1", {"questions": [{"part": "Part 1", "prompt": "TEST_ Do you like dogs?", "result": {"transcript": "Yes I do", "duration": 10, "wpm": 100, "score": 6, "criteria": crit, "strengths": ["clear"], "improvements": ["longer"], "better_answer": "Yes, I adore dogs.", "useful_phrases": ["I'd say"]}}]}),
 ("full", 6.0, "4 sections", "TEST_Full IELTS mock", "m1", {"sections": [{"skill": s, "score": v, "detail": d} for s, v, d in [("reading", 5.5, "1/2"), ("listening", 6.0, "2/2"), ("writing", 6.5, "260 words"), ("speaking", 6.0, "1 answers")]]}),
 ("reading", 7.0, "2/2", "TEST_Read B", None, {"passage": "Dogs are loyal.", "questions": qs, "answers": {"1": "Dogs", "2": "loyal"}}),
]
ids = {}
for i, (sk, sc, de, ti, mid, rv) in enumerate(docs):
    r = requests.post(B, json={"exam": "ielts", "skill": sk, "score": sc, "detail": de, "title": ti, "mock_id": "TESTm1" if mid else None, "review": rv}, headers=H)
    ids[f"{sk}{i}"] = r.json()["id"]; time.sleep(0.05)
print(json.dumps(ids))
