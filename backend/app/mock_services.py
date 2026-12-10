"""Mock government back-ends (proposal step 3). Deterministic so demos are repeatable."""
from datetime import date, timedelta
from . import db, knowledge

def slots(service, days=14):
    """Prefer Saturday / evening slots, per the proposal."""
    out, d = [], date.today() + timedelta(days=1)
    while len(out) < 6 and (d - date.today()).days <= days:
        if d.weekday() == 5:
            out.append({"date": d.isoformat(), "time": "09:40", "counter": "Counter 4"})
        elif d.weekday() < 5:
            out.append({"date": d.isoformat(), "time": "16:30", "counter": "Counter 2"})
        d += timedelta(days=1)
    return out

def best_slot(service):
    """Saturday if one is offered, else the earliest slot (proposal: avoid costing leave days)."""
    all_slots = slots(service)
    return next((s for s in all_slots if date.fromisoformat(s["date"]).weekday() == 5), all_slots[0])

def submit_application(case_id, service, form):
    ref = f"EP-{service[:2].upper()}-{date.today().year}-{abs(hash(case_id)) % 9000 + 1000}"
    db.audit(case_id, "mock_submit", {"ref": ref})
    return {"reference": ref, "status": "received"}
