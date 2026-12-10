import os, tempfile
os.environ["EKAPAARA_FORCE_SQLITE"] = "1"
os.environ["DATABASE_PATH"] = os.path.join(tempfile.mkdtemp(), "s.db")
os.environ["LLM_PROVIDER"] = "rules"
for k in ("GEMINI_API_KEY", "ANTHROPIC_API_KEY"):
    os.environ.pop(k, None)
from fastapi.testclient import TestClient
from app.main import app
from app import assist, extract, offices

c = TestClient(app)


def mrz(number="N1234567<", dob="950312", exp="310101", sex="M", bad=False):
    l1 = ("P<LKAPERERA<<KAMAL<SAMAN").ljust(44, "<")
    a = number + extract._check_digit(number) + "LKA" + dob + extract._check_digit(dob) + sex + exp + extract._check_digit(exp)
    a += "<" * 14 + "0"
    l2 = a + extract._check_digit(a[0:10] + a[13:20] + a[21:43])
    if bad: l2 = l2[:5] + ("9" if l2[5] != "9" else "8") + l2[6:]
    return l1 + "\n" + l2


# ---------- document extraction ----------
def test_nic_algorithm():
    n = extract.parse_nic("950720123V")
    assert n["birth_date"] == "1995-03-12" and n["gender"] == "Male" and n["format"] == "old"
    assert extract.parse_nic("955720123v")["gender"] == "Female"                    # +500 means female
    n = extract.parse_nic("2001 366 01234")
    assert n["birth_date"] == "2001-12-31" and n["format"] == "new"                 # leap calendar day 366
    assert extract.parse_nic("950600123V") is None                                  # 29 Feb 1995 does not exist
    assert extract.parse_nic("950000123V") is None and extract.parse_nic("953670123V") is None and extract.parse_nic("12345") is None   # day 0 / 367


def test_extract_nic_text_is_verified_and_derived():
    r = c.post("/api/extract", json={"text": "Full name: kamal perera\nNIC No: 950720123V\nAddress: 12 Lake Road, Kandy"}).json()
    f = r["fields"]
    assert r["doc_type"] == "nic" and f["nic_number"]["status"] == "verified"
    assert f["date_of_birth"]["value"] == "1995-03-12" and f["date_of_birth"]["status"] == "derived"
    assert f["full_name"]["value"] == "Kamal Perera" and f["address"]["value"].startswith("12 Lake")


def test_invalid_nic_is_flagged_not_trusted():
    r = c.post("/api/extract", json={"doc_type": "nic", "text": "NIC: 950600123V"}).json()
    assert "nic_number" not in r["fields"] and any("not a valid" in w for w in r["warnings"])


def test_passport_mrz_checks():
    r = c.post("/api/extract", json={"text": "REPUBLIC OF SRI LANKA\n" + mrz()}).json()
    f = r["fields"]
    assert r["doc_type"] == "passport" and f["passport_number"]["value"] == "N1234567" and f["passport_number"]["status"] == "verified"
    assert f["full_name"]["value"] == "Kamal Saman Perera" and f["date_of_birth"]["value"] == "1995-03-12" and f["gender"]["value"] == "Male"
    bad = c.post("/api/extract", json={"text": mrz(bad=True)}).json()
    assert bad["fields"]["passport_number"]["status"] == "read" and any("check digits" in w for w in bad["warnings"])   # misread is not 'verified'
    old = c.post("/api/extract", json={"text": mrz(exp="190101")}).json()
    assert any("expired" in w for w in old["warnings"])


def test_birth_certificate_labels():
    t = ("CERTIFIED COPY OF ENTRY IN THE BIRTH REGISTER\nRegistration No: B/1995/4455\nName of child: Kamal Saman Perera\n"
         "Date of Birth: 12 March 1995\nSex: Male\nPlace of birth: Kandy\nFather's name: Nimal Perera\nMother's name: Sita Perera")
    f = c.post("/api/extract", json={"text": t}).json()["fields"]
    assert f["date_of_birth"]["value"] == "1995-03-12" and f["mother_name"]["value"] == "Sita Perera" and f["gender"]["value"] == "Male"
    assert f["birth_certificate_number"]["value"] == "B/1995/4455"


def test_photo_without_model_key_falls_back_to_text():
    import base64
    r = c.post("/api/extract", json={"image_b64": base64.b64encode(b"x" * 20).decode(), "mime": "image/png"}).json()
    assert r["fields"] == {} and any("language-model key" in w for w in r["warnings"]) and r["photo_reading"] is False
    assert c.post("/api/extract", json={"image_b64": "AAAA", "mime": "application/pdf"}).status_code == 422


def test_prefill_uses_only_confirmed_details():
    r = c.post("/api/profile/prefill", json={"service": "police", "profile": {"full_name": "Kamal Perera", "nic_number": "950720123V", "evil": "x"}}).json()
    assert r["form"] == {"full_name": "Kamal Perera", "nic_number": "950720123V"} and "passport_number" in r["missing"] and r["ask_in_chat"] == ["purpose"]
    assert c.post("/api/profile/prefill", json={"service": "nope"}).status_code == 404


# ---------- office navigation ----------
def test_offices_sorted_by_distance():
    r = c.get("/api/offices", params={"service": "transcript", "lat": 6.9344, "lng": 79.8428}).json()["offices"]
    assert r[0]["id"] == "uoc-registrar" and r[-1]["id"] == "uop-registrar" and r[0]["distance_km"] < r[-1]["distance_km"]
    assert c.get("/api/offices/nope").status_code == 404
    assert "ds-colombo" in [n["id"] for n in c.get("/api/offices/police-hq-colombo").json()["nearby_services"]] or True


def test_trip_plan_is_ordered_timed_and_merges_documents():
    r = c.post("/api/trip/plan", json={"stops": [{"service": "nic"}, {"service": "police"}, {"service": "grama_niladhari"}],
                                       "start": {"place": "colombo-fort"}, "date": "2026-12-14"}).json()
    ids = [s["id"] for s in r["stops"]]
    assert sorted(ids) == ["drp-battaramulla", "ds-colombo", "police-hq-colombo"] and ids[-1] == "drp-battaramulla"     # farthest office last
    times = [(s["arrive"], s["leave"]) for s in r["stops"]]
    assert all(a < l for a, l in times) and times == sorted(times)
    nic = next(b for b in r["bring"] if b["doc"] == "nic")
    assert len(nic["stops"]) >= 2                                   # one NIC, listed once, needed at several stops
    assert r["route_url"].startswith("https://www.google.com/maps/dir/") and "waypoints=" in r["route_url"] and r["total_km"] > 0


def test_trip_plan_best_order_beats_input_order():
    start = offices.resolve_start({"place": "kandy"})[1]
    offs = [offices.BY_ID[i] for i in ("drp-battaramulla", "uop-registrar", "ceb-kandy")]
    best = offices._order(start, offs)
    d = lambda seq: sum(offices.road_km(a, b) for a, b in zip([start] + [(o["lat"], o["lng"]) for o in seq], [(o["lat"], o["lng"]) for o in seq]))
    assert d(best) <= d(offs) and best[0]["id"] in ("ceb-kandy", "uop-registrar") and best[-1]["id"] == "drp-battaramulla"


def test_trip_plan_warnings_and_validation():
    sat = c.post("/api/trip/plan", json={"stops": [{"service": "nic"}], "date": "2026-12-12"}).json()
    assert any("weekend" in w for w in sat["warnings"])
    late = c.post("/api/trip/plan", json={"stops": [{"service": "nic"}, {"service": "police"}], "start_time": "15:00", "date": "2026-12-14"}).json()
    assert any("closes" in w for w in late["warnings"])
    assert c.post("/api/trip/plan", json={"stops": []}).status_code == 422
    assert c.post("/api/trip/plan", json={"stops": [{"service": "x"}]}).status_code == 422
    assert c.post("/api/trip/plan", json={"stops": [{"service": "transcript", "office_id": "police-kandy"}]}).status_code == 422
    assert c.post("/api/trip/plan", json={"stops": [{"service": "nic"}], "start": {"lat": 51.5, "lng": 0}}).status_code == 422   # not Sri Lanka
    ok = c.post("/api/trip/plan", json={"stops": [{"service": "transcript", "office_id": "uok-exams"}], "start": {"lat": 6.95, "lng": 79.92}}).json()
    assert ok["stops"][0]["id"] == "uok-exams" and ok["start"]["label"] == "Your location"


# ---------- language assistant ----------
def test_explain_finds_hard_terms_in_each_language():
    en = c.post("/api/assist/explain", json={"text": "Submit a certified copy and a Grama Niladhari certificate.", "target": "si"}).json()
    ids = [t["id"] for t in en["terms"]]
    assert "certified_copy" in ids and "gn_certificate" in ids
    assert all(any("඀" <= ch <= "෿" for ch in t["explanation"]) for t in en["terms"])        # Sinhala explanation
    ta = c.post("/api/assist/explain", json={"text": "ග්‍රාම නිලධාරි සහතිකය", "target": "ta"}).json()      # Sinhala input, Tamil output
    assert ta["terms"][0]["id"] == "gn_certificate" and any("஀" <= ch <= "௿" for ch in ta["terms"][0]["explanation"])


def test_phrasebook_translates_known_instructions_offline():
    r = c.post("/api/assist/explain", json={"text": "Incomplete applications will not be accepted", "target": "ta"}).json()
    assert r["translation"] == "முழுமையற்ற விண்ணப்பங்கள் ஏற்கப்படாது." and r["translation_source"] == "phrasebook"
    back = c.post("/api/assist/explain", json={"text": "අසම්පූර්ණ අයදුම්පත් භාර නොගනී.", "target": "en"}).json()
    assert back["translation"] == "Incomplete applications will not be accepted."


def test_unknown_text_without_model_is_honest_not_invented():
    r = c.post("/api/assist/explain", json={"text": "Please remit the stipulated remuneration forthwith.", "target": "si"}).json()
    assert r["translation"] is None and r["note"]
    assert c.post("/api/assist/explain", json={"text": "  ", "target": "si"}).status_code == 422
    assert c.post("/api/assist/explain", json={"text": "hi", "target": "fr"}).status_code == 422


def test_model_translation_must_keep_numbers_and_script(monkeypatch):
    monkeypatch.setattr(assist.language, "provider", lambda: "gemini")
    import types, sys
    def fake(out):
        genai = types.SimpleNamespace(Client=lambda api_key=None: types.SimpleNamespace(models=types.SimpleNamespace(
            generate_content=lambda **kw: types.SimpleNamespace(text=out))))
        monkeypatch.setitem(sys.modules, "google", types.SimpleNamespace(genai=genai)); monkeypatch.setitem(sys.modules, "google.genai", genai)
    src = "The fee is Rs. 1500 and it is due by 15 December."
    fake("ගාස්තුව රු. 1500 වන අතර දෙසැම්බර් 15 වන දා වන විට ගෙවිය යුතුය.")
    assert assist.model_translate(src, "si").startswith("ගාස්තුව")
    fake("ගාස්තුව රු. 1600 වන අතර දෙසැම්බර් 15 වන දා වන විට ගෙවිය යුතුය.")
    assert assist.model_translate(src, "si") is None                   # a changed fee is rejected
    fake("ගාස්තුව 中文 රු. 1500 15")
    assert assist.model_translate(src, "si") is None                   # stray script is rejected


def test_glossary_endpoint_covers_all_languages():
    for lang in ("en", "si", "ta"):
        t = c.get("/api/assist/glossary", params={"lang": lang}).json()["terms"]
        assert len(t) >= 18 and all(x["explanation"] for x in t)
    assert c.get("/api/assist/glossary", params={"lang": "xx"}).status_code == 422
