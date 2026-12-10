from tests.test_flow import c, H, new_case, os


def _admin(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "test-admin-token")


def test_officer_document_issue_reaches_citizen(monkeypatch):
    _admin(monkeypatch)
    cid = new_case()
    r = c.post(f"/api/admin/requests/{cid}/thread", headers=H, json={"body": "The photo is blurry. Please upload it again.", "kind": "document_issue", "doc": "NIC copy"})
    assert r.status_code == 200
    msgs = c.get(f"/api/cases/{cid}/thread").json()["messages"]
    assert len(msgs) == 1 and msgs[0]["sender"] == "officer" and msgs[0]["kind"] == "document_issue" and msgs[0]["doc"] == "NIC copy"


def test_citizen_reply_flags_request_as_awaiting_officer(monkeypatch):
    _admin(monkeypatch)
    cid = new_case()
    c.post(f"/api/admin/requests/{cid}/thread", headers=H, json={"body": "Please send your NIC again."})
    row = lambda: next(x for x in c.get("/api/admin/requests", headers=H).json()["requests"] if x["case_id"] == cid)
    assert row()["awaiting_officer"] is False
    assert c.post(f"/api/cases/{cid}/thread", json={"body": "Uploaded a new photo."}).status_code == 200
    assert row()["awaiting_officer"] is True and row()["chat_total"] == 2
    c.post(f"/api/admin/requests/{cid}/thread", headers=H, json={"body": "Thanks, got it."})
    assert row()["awaiting_officer"] is False


def test_chat_validation_and_auth(monkeypatch):
    _admin(monkeypatch)
    cid = new_case()
    assert c.post(f"/api/admin/requests/{cid}/thread", json={"body": "hi"}).status_code == 401          # no token
    assert c.get(f"/api/admin/requests/{cid}/thread").status_code == 401
    assert c.post(f"/api/admin/requests/{cid}/thread", headers=H, json={"body": "x", "kind": "document_issue"}).status_code == 422   # doc missing
    assert c.post(f"/api/admin/requests/{cid}/thread", headers=H, json={"body": "   "}).status_code == 422
    assert c.post(f"/api/cases/{cid}/thread", json={"body": ""}).status_code == 422
    assert c.post(f"/api/cases/{cid}/thread", json={"body": "a" * 1001}).status_code == 422
    assert c.post("/api/cases/nope/thread", json={"body": "hi"}).status_code == 404
    assert c.get(f"/api/cases/{cid}/thread").json()["messages"] == []


def test_citizen_cannot_pose_as_officer(monkeypatch):
    cid = new_case()
    c.post(f"/api/cases/{cid}/thread", json={"body": "hello", "sender": "officer", "kind": "document_issue"})
    m = c.get(f"/api/cases/{cid}/thread").json()["messages"][0]
    assert m["sender"] == "citizen" and m["kind"] == "chat"


def test_citizen_message_limit(monkeypatch):
    cid = new_case()
    for _ in range(100):
        assert c.post(f"/api/cases/{cid}/thread", json={"body": "hi"}).status_code == 200
    assert c.post(f"/api/cases/{cid}/thread", json={"body": "one more"}).status_code == 429


def test_officer_decision_is_sent_to_citizen_as_a_message(monkeypatch):
    from tests.test_flow import _submitted_case
    _admin(monkeypatch)
    cid = _submitted_case()
    r = c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "approve", "note": "All documents are clear."})
    assert r.status_code == 200
    msgs = c.get(f"/api/cases/{cid}/thread").json()["messages"]
    last = msgs[-1]
    assert last["sender"] == "officer" and last["kind"] == "chat"
    assert "approved your request" in last["body"] and "All documents are clear." in last["body"]


def test_reject_and_request_info_also_message_the_citizen(monkeypatch):
    from tests.test_flow import _submitted_case
    _admin(monkeypatch)
    cid = _submitted_case()
    c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "request_info", "note": "Please upload a clearer NIC."})
    c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "reject", "note": "Photo is too dark."})
    bodies = [m["body"] for m in c.get(f"/api/cases/{cid}/thread").json()["messages"]]
    assert any("needs a little more information" in b and "Please upload a clearer NIC." in b for b in bodies)
    assert any("could not approve" in b and "Photo is too dark." in b for b in bodies)
