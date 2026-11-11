# Mock test history API tests (POST/GET list/GET one/DELETE, auth, validation)
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
H = {"Authorization": "Bearer test_session_1"}


@pytest.fixture(scope="module")
def created():
    ids = []
    yield ids
    for i in ids:
        requests.delete(f"{BASE_URL}/api/history/{i}", headers=H)


def _post(body):
    return requests.post(f"{BASE_URL}/api/history", json=body, headers=H)


READ_REVIEW = {"passage": "TEST_ passage", "questions": [{"id": "1", "type": "mcq", "prompt": "Q?", "options": ["a", "b"], "answer": "a"}], "answers": {"1": "b"}}


class TestHistory:
    def test_unauth(self):
        assert requests.get(f"{BASE_URL}/api/history").status_code == 401
        assert requests.post(f"{BASE_URL}/api/history", json={"exam": "ielts", "skill": "reading"}).status_code == 401
        assert requests.get(f"{BASE_URL}/api/history/abc").status_code == 401
        assert requests.delete(f"{BASE_URL}/api/history/abc").status_code == 401

    def test_invalid(self):
        assert _post({"exam": "gre", "skill": "reading"}).status_code == 422
        assert _post({"exam": "ielts", "skill": "grammar"}).status_code == 422
        assert requests.get(f"{BASE_URL}/api/history", params={"exam": "gre"}, headers=H).status_code == 422
        assert _post({"exam": "ielts", "skill": "reading", "detail": "x" * 81}).status_code == 422

    def test_create_list_get_delete(self, created):
        r1 = _post({"exam": "toefl", "skill": "reading", "score": 20, "detail": "4/8", "title": "TEST_r1", "mock_id": "TESTmock", "review": READ_REVIEW})
        assert r1.status_code == 200
        id1 = r1.json()["id"]; created.append(id1)
        assert isinstance(id1, str) and id1
        time.sleep(0.05)
        r2 = _post({"exam": "toefl", "skill": "full", "score": 80, "detail": "4 sections", "title": "TEST_full", "mock_id": "TESTmock",
                    "review": {"sections": [{"skill": "reading", "score": 20, "detail": "4/8"}]}})
        id2 = r2.json()["id"]; created.append(id2)
        r3 = _post({"exam": "toefl", "skill": "speaking", "score": None, "title": "TEST_null"})
        assert r3.status_code == 200
        created.append(r3.json()["id"])

        lst = requests.get(f"{BASE_URL}/api/history", params={"exam": "toefl"}, headers=H).json()
        mine = [x for x in lst if x["id"] in created]
        assert len(mine) == 3
        assert all("review" not in x and "_id" not in x and "user_id" not in x for x in lst)
        ts = [x["created_at"] for x in lst]
        assert ts == sorted(ts)
        assert [x["id"] for x in mine][:2] == [id1, id2]
        # other exam not included
        ielts = requests.get(f"{BASE_URL}/api/history", params={"exam": "ielts"}, headers=H).json()
        assert not any(x["id"] in created for x in ielts)

        d = requests.get(f"{BASE_URL}/api/history/{id1}", headers=H).json()
        assert d["review"] == READ_REVIEW and d["score"] == 20 and d["mock_id"] == "TESTmock" and "_id" not in d

        assert requests.delete(f"{BASE_URL}/api/history/{id1}", headers=H).json() == {"ok": True}
        assert requests.get(f"{BASE_URL}/api/history/{id1}", headers=H).status_code == 404
        assert requests.delete(f"{BASE_URL}/api/history/{id1}", headers=H).status_code == 404

    def test_unknown_and_other_user(self, created):
        assert requests.get(f"{BASE_URL}/api/history/nope123", headers=H).status_code == 404
        assert requests.delete(f"{BASE_URL}/api/history/nope123", headers=H).status_code == 404

    def test_too_large(self):
        r = _post({"exam": "ielts", "skill": "writing", "review": {"answer": "x" * 310_000}})
        assert r.status_code == 413


def test_other_user_isolation():
    H2 = {"Authorization": "Bearer TEST_session_2"}
    if requests.get(f"{BASE_URL}/api/history", headers=H2).status_code != 200:
        pytest.skip("second test session not available")
    hid = _post({"exam": "ielts", "skill": "reading", "score": 6.5, "title": "TEST_iso"}).json()["id"]
    try:
        assert requests.get(f"{BASE_URL}/api/history/{hid}", headers=H2).status_code == 404
        assert requests.delete(f"{BASE_URL}/api/history/{hid}", headers=H2).status_code == 404
        assert not any(x["id"] == hid for x in requests.get(f"{BASE_URL}/api/history", headers=H2).json())
        assert requests.get(f"{BASE_URL}/api/history/{hid}", headers=H).status_code == 200
    finally:
        requests.delete(f"{BASE_URL}/api/history/{hid}", headers=H)
