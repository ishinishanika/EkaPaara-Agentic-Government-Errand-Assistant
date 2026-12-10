"""Smart office navigation: where to go, how to get there, and one combined trip for several errands.

DEMO DATA: coordinates are approximate and hours/transport hints are indicative. Verify with each
office before a real visit. The planner itself (nearest-office choice, best visiting order, opening
hours, merged document list) is real logic and works on whatever data is loaded."""
import datetime as dt, itertools, math
from urllib.parse import quote
from . import knowledge

WEEKDAY_HOURS = ("08:30", "16:15")
SERVICE_MINUTES = {"transcript": 30, "police": 40, "nic": 45, "utility": 30, "grama_niladhari": 25}
SERVICE_NAMES = {"transcript": "University transcript", "police": "Police clearance", "nic": "ID card (NIC)",
                 "utility": "Utility bill dispute", "grama_niladhari": "Grama Niladhari certificate"}
EXTRA_DOCS = {"grama_niladhari": ["nic", "proof_of_address"]}

OFFICES = [
    dict(id="drp-battaramulla", name="Dept. for Registration of Persons (Suhurupaya)", short="DRP Battaramulla", district="Colombo",
         address="Sampathpaya, Battaramulla", lat=6.9007, lng=79.9180, services=["nic"],
         transport=[("bus", "Buses run along Pelawatta and Parliament Road to Battaramulla."), ("tuk", "Three-wheelers are easy to find at the Battaramulla junction.")]),
    dict(id="police-hq-colombo", name="Police Clearance Division, Police Headquarters", short="Police HQ Colombo", district="Colombo",
         address="Colombo 01", lat=6.9338, lng=79.8445, services=["police"],
         transport=[("train", "Colombo Fort railway station is about a 10 minute walk."), ("bus", "Most Colombo city buses stop at Fort or Pettah.")]),
    dict(id="police-nugegoda", name="Nugegoda Divisional Police Station", short="Nugegoda Police", district="Colombo",
         address="Nugegoda", lat=6.8721, lng=79.8896, services=["police"],
         transport=[("bus", "Frequent buses along High Level Road stop in Nugegoda town.")]),
    dict(id="police-kandy", name="Kandy Divisional Police Station", short="Kandy Police", district="Kandy",
         address="Kandy", lat=7.2931, lng=80.6350, services=["police"],
         transport=[("train", "Kandy railway station is a short ride away."), ("bus", "Walk from Kandy bus stand or take a three-wheeler.")]),
    dict(id="uoc-registrar", name="University of Colombo, Registrar's Office", short="Univ. of Colombo", district="Colombo",
         address="College House, Colombo 03", lat=6.9019, lng=79.8588, services=["transcript"], university="University of Colombo",
         transport=[("bus", "Buses along Reid Avenue and Bauddhaloka Mawatha pass the university.")]),
    dict(id="uom-exams", name="University of Moratuwa, Examinations Division", short="Univ. of Moratuwa", district="Colombo",
         address="Katubedda, Moratuwa", lat=6.7960, lng=79.9010, services=["transcript"], university="University of Moratuwa",
         transport=[("train", "Moratuwa railway station, then a short bus or three-wheeler ride."), ("bus", "Buses along Galle Road and Katubedda.")]),
    dict(id="uop-registrar", name="University of Peradeniya, Registrar's Office", short="Univ. of Peradeniya", district="Kandy",
         address="Peradeniya", lat=7.2545, lng=80.5970, services=["transcript"], university="University of Peradeniya",
         transport=[("train", "Peradeniya Junction station, then a bus or three-wheeler."), ("bus", "Kandy to Peradeniya buses run all day.")]),
    dict(id="uok-exams", name="University of Kelaniya, Examinations Branch", short="Univ. of Kelaniya", district="Gampaha",
         address="Dalugama, Kelaniya", lat=6.9714, lng=79.9189, services=["transcript"], university="University of Kelaniya",
         transport=[("train", "Kelaniya railway station, then a short ride."), ("bus", "Buses on Kandy Road stop near the university.")]),
    dict(id="ceb-colombo", name="CEB Customer Service Centre, Colombo City", short="CEB Colombo", district="Colombo",
         address="Colombo 02", lat=6.9290, lng=79.8490, services=["utility"],
         transport=[("train", "Colombo Fort or Slave Island station, then a short ride."), ("bus", "Many routes stop near Union Place.")]),
    dict(id="ceb-kandy", name="CEB Customer Service Centre, Kandy", short="CEB Kandy", district="Kandy",
         address="Kandy", lat=7.2906, lng=80.6337, services=["utility"],
         transport=[("bus", "Walk from the Kandy bus stand.")]),
    dict(id="ds-colombo", name="Divisional Secretariat, Colombo", short="DS Colombo", district="Colombo",
         address="Colombo", lat=6.9195, lng=79.8624, services=["grama_niladhari"],
         transport=[("bus", "Buses along Dr. Colvin R de Silva Mawatha and Union Place.")]),
    dict(id="ds-kandy", name="Divisional Secretariat, Kandy", short="DS Kandy", district="Kandy",
         address="Kandy", lat=7.2899, lng=80.6340, services=["grama_niladhari"],
         transport=[("bus", "Walk from the Kandy bus stand.")]),
]
BY_ID = {o["id"]: o for o in OFFICES}

PLACES = {  # starting points people can choose without sharing a location
    "colombo-fort": ("Colombo Fort", 6.9344, 79.8428), "nugegoda": ("Nugegoda", 6.8649, 79.8997),
    "maharagama": ("Maharagama", 6.8480, 79.9265), "negombo": ("Negombo", 7.2083, 79.8358),
    "kandy": ("Kandy", 7.2906, 80.6337), "kelaniya": ("Kelaniya", 6.9553, 79.9220),
}


def km(a, b):
    """Great-circle distance in kilometres."""
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dl = math.radians(b[1] - a[1])
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))


def road_km(a, b): return km(a, b) * 1.35          # streets are longer than straight lines


def _pub(o, origin=None):
    out = {k: o[k] for k in ("id", "name", "short", "district", "address", "lat", "lng", "services")}
    out.update(hours="Mon to Fri, 8:30 am to 4:15 pm. Closed at weekends and on public holidays.", verified=False,
               transport=[{"mode": m, "text": t} for m, t in o["transport"]], university=o.get("university"),
               maps_url="https://www.google.com/maps/dir/?api=1&destination=%s,%s&travelmode=transit" % (o["lat"], o["lng"]))
    if origin: out["distance_km"] = round(road_km(origin, (o["lat"], o["lng"])), 1)
    return out


def nearby(office, radius_km=3.0):
    pt = (office["lat"], office["lng"])
    near = [(road_km(pt, (o["lat"], o["lng"])), o) for o in OFFICES if o["id"] != office["id"]]
    return [{**{k: o[k] for k in ("id", "short", "services")}, "distance_km": round(d, 1)} for d, o in sorted(near, key=lambda x: x[0]) if d <= radius_km]


def list_offices(service=None, origin=None):
    pool = [o for o in OFFICES if service is None or service in o["services"]]
    rows = [_pub(o, origin) for o in pool]
    return sorted(rows, key=lambda r: r.get("distance_km", 0)) if origin else rows


def get_office(oid):
    o = BY_ID.get(oid)
    return None if not o else {**_pub(o), "nearby_services": nearby(o)}


def resolve_start(start):
    """start: {"place": key} or {"lat":..,"lng":..}. Returns (label, (lat, lng))."""
    if not start: start = {"place": "colombo-fort"}
    if start.get("place") in PLACES:
        n, la, ln = PLACES[start["place"]]
        return n, (la, ln)
    la, ln = start.get("lat"), start.get("lng")
    if isinstance(la, (int, float)) and isinstance(ln, (int, float)) and 5.5 <= la <= 10.1 and 79.2 <= ln <= 82.1:
        return "Your location", (float(la), float(ln))
    raise ValueError("Choose a starting place in Sri Lanka, or share your location.")


def _hm(minutes): return "%02d:%02d" % divmod(int(minutes) % 1440, 60)


def _mins(hm): h, m = hm.split(":"); return int(h) * 60 + int(m)


def _travel(a, b):
    d = road_km(a, b)
    if d < 1.0: return d, round(d * 14), "Walk or a short three-wheeler ride"
    if d > 60: return d, round(d / 45 * 60 + 15), "Intercity bus or train"
    return d, round(d / 22 * 60 + 8), "Bus, train or three-wheeler"


def _order(start, offs):
    if len(offs) <= 1: return list(offs)
    def total(seq):
        t, pt = 0.0, start
        for o in seq: t += road_km(pt, (o["lat"], o["lng"])); pt = (o["lat"], o["lng"])
        return t
    if len(offs) <= 7: return list(min(itertools.permutations(offs), key=total))
    rest, seq, pt = list(offs), [], start                           # greedy beyond 7 stops
    while rest:
        nxt = min(rest, key=lambda o: road_km(pt, (o["lat"], o["lng"]))); rest.remove(nxt); seq.append(nxt); pt = (nxt["lat"], nxt["lng"])
    return seq


def _default_date():
    d = dt.date.today() + dt.timedelta(days=1)
    while d.weekday() >= 5: d += dt.timedelta(days=1)
    return d


def plan_trip(stops, start=None, start_time="08:30", date=None):
    """stops: [{"service": key, "office_id": optional}] -> an ordered, timed one-trip plan."""
    if not stops: raise ValueError("Pick at least one errand.")
    label, origin = resolve_start(start)
    warnings, chosen = [], []
    for s in stops:
        svc = s.get("service")
        if svc not in SERVICE_NAMES: raise ValueError(f"Unknown errand: {svc}")
        if s.get("office_id"):
            o = BY_ID.get(s["office_id"])
            if not o or svc not in o["services"]: raise ValueError("That office does not handle this errand.")
        else:
            o = min((x for x in OFFICES if svc in x["services"]), key=lambda x: road_km(origin, (x["lat"], x["lng"])))
        chosen.append((svc, o))
    by_office = {}                                                  # two errands at one office become one stop
    for svc, o in chosen: by_office.setdefault(o["id"], {"office": o, "services": []})["services"].append(svc)
    ordered = _order(origin, [v["office"] for v in by_office.values()])
    try: day = dt.date.fromisoformat(date) if date else _default_date()
    except ValueError: raise ValueError("The date is not valid.")
    if day.weekday() >= 5: warnings.append(f"{day.strftime('%A')} is a weekend. These offices are closed, so pick a weekday.")
    t = _mins(start_time) if start_time else _mins("08:30")
    open_m, close_m = _mins(WEEKDAY_HOURS[0]), _mins(WEEKDAY_HOURS[1])
    pt, out_stops, total_km, bring = origin, [], 0.0, {}
    for i, o in enumerate(ordered, 1):
        svcs = by_office[o["id"]]["services"]
        dist, mins, mode = _travel(pt, (o["lat"], o["lng"]))
        arrive = t + mins
        wait = max(0, open_m - arrive)
        arrive += wait
        spend = sum(SERVICE_MINUTES[s] for s in svcs)
        leave = arrive + spend
        if leave > close_m: warnings.append(f"Stop {i} ({o['short']}) may not finish before it closes at {WEEKDAY_HOURS[1]}. Start earlier or split the trip over two days.")
        docs = []
        for s in svcs:
            for d in knowledge.DOCS_REQUIRED.get(s, []) + EXTRA_DOCS.get(s, []):
                if d not in docs: docs.append(d)
                bring.setdefault(d, []).append(i)
        out_stops.append({**_pub(o), "order": i, "services": svcs, "service_names": [SERVICE_NAMES[s] for s in svcs],
                          "leg": {"from": label if i == 1 else out_stops[-1]["short"], "distance_km": round(dist, 1), "minutes": mins, "how": mode},
                          "arrive": _hm(arrive), "leave": _hm(leave), "wait_minutes": wait, "bring": docs, "nearby_services": nearby(o)})
        total_km += dist; t = leave; pt = (o["lat"], o["lng"])
    pts = [origin] + [(s["lat"], s["lng"]) for s in out_stops]
    dest = pts[-1]
    wp = "|".join("%s,%s" % p for p in pts[1:-1])
    url = "https://www.google.com/maps/dir/?api=1&origin=%s,%s&destination=%s,%s&travelmode=transit" % (*origin, *dest)
    if wp: url += "&waypoints=" + quote(wp, safe="")
    return {"date": day.isoformat(), "start": {"label": label, "lat": origin[0], "lng": origin[1], "time": _hm(_mins(start_time or "08:30"))},
            "stops": out_stops, "merged": len(chosen) - len(out_stops),
            "total_km": round(total_km, 1), "finish": _hm(t), "total_minutes": t - _mins(start_time or "08:30"),
            "bring": [{"doc": d, "stops": s} for d, s in bring.items()], "warnings": warnings, "route_url": url, "verified": False}
