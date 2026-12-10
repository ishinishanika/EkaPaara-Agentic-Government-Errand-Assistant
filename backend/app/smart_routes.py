"""HTTP endpoints for the three 'smart' features. All are stateless: nothing a citizen sends here is
stored. Saved details live in the user's own browser and are sent back only to pre-fill a form."""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from . import assist, extract, offices

router = APIRouter(prefix="/api")


# ---- 1. document extraction ----
class ExtractIn(BaseModel):
    doc_type: str = "auto"
    text: str = Field("", max_length=extract.MAX_TEXT)
    image_b64: str = Field("", max_length=9_000_000)
    mime: str = ""


@router.post("/extract")
def extract_doc(b: ExtractIn):
    try:
        return {**extract.extract(b.doc_type, b.text, b.image_b64, b.mime), "photo_reading": extract.ocr_available()}
    except ValueError as e:
        raise HTTPException(422, str(e))


class PrefillIn(BaseModel):
    service: str
    profile: dict[str, str] = {}


@router.post("/profile/prefill")
def prefill(b: PrefillIn):
    try:
        return extract.prefill(b.service, b.profile)
    except KeyError:
        raise HTTPException(404, "unknown service")


@router.get("/extract/fields")
def field_labels(): return {"labels": extract.FIELD_LABELS, "forms": extract.FORM_FIELDS}


# ---- 2. office navigation ----
@router.get("/offices")
def list_offices(service: str | None = None, lat: float | None = Query(None), lng: float | None = Query(None)):
    origin = (lat, lng) if lat is not None and lng is not None else None
    return {"offices": offices.list_offices(service, origin), "places": {k: {"name": v[0], "lat": v[1], "lng": v[2]} for k, v in offices.PLACES.items()},
            "services": offices.SERVICE_NAMES}


@router.get("/offices/{oid}")
def one_office(oid: str):
    o = offices.get_office(oid)
    if not o: raise HTTPException(404, "office not found")
    return o


class Stop(BaseModel):
    service: str
    office_id: str | None = None


class TripIn(BaseModel):
    stops: list[Stop] = Field(..., max_length=6)
    start: dict = {}
    start_time: str = Field("08:30", pattern=r"^\d{2}:\d{2}$")
    date: str | None = None


@router.post("/trip/plan")
def plan(b: TripIn):
    try:
        return offices.plan_trip([s.model_dump() for s in b.stops], b.start, b.start_time, b.date)
    except ValueError as e:
        raise HTTPException(422, str(e))


# ---- 3. language assistant ----
class ExplainIn(BaseModel):
    text: str = Field(..., max_length=assist.MAX_TEXT)
    target: str = "en"


@router.post("/assist/explain")
def explain(b: ExplainIn):
    try:
        return assist.explain(b.text, b.target)
    except ValueError as e:
        raise HTTPException(422, str(e))


@router.get("/assist/glossary")
def glossary(lang: str = "en"):
    try:
        return {"terms": assist.glossary(lang)}
    except ValueError as e:
        raise HTTPException(422, str(e))
