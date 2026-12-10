"""Knowledge base for the three MVP services. Content is DEMO data modelled on the
proposal; replace with verified official guides (and pgvector embeddings) before any pilot."""
import re

CHUNKS = [
 dict(service="transcript", language="en", source_url="https://example.edu.lk/registrar/transcripts (demo)",
      text="University transcript: apply to the Registrar's office with a completed request form, copy of NIC, "
           "proof of fee payment (Rs. 1,500 per sealed copy) and your student/registration number. Processing takes 5 working days. "
           "Sealed copies for overseas study are posted or collected in person."),
 dict(service="transcript", language="si", source_url="https://example.edu.lk/registrar/transcripts (demo)",
      text="සම්පූර්ණ ශ්‍රේණි පත්‍රිකාව (transcript): ලේඛකාධිකාරි කාර්යාලයට අයදුම්පත, ජාතික හැඳුනුම්පත් පිටපතක්, ගාස්තු රිසිට්පත (රු. 1,500) සහ ලියාපදිංචි අංකය ඉදිරිපත් කරන්න. වැඩ කරන දින 5ක් ගත වේ."),
 dict(service="police", language="en", source_url="https://example.police.lk/clearance (demo)",
      text="Police clearance certificate: bring original NIC or passport, a recent passport-size photo, proof of address, "
           "the completed application and the fee receipt (Rs. 500 ordinary, Rs. 2,000 urgent). Visit the divisional police station "
           "or the clearance counter. Ready in 7-14 days."),
 dict(service="nic", language="en", source_url="https://example.drp.gov.lk/nic (demo)",
      text="NIC renewal/replacement: bring birth certificate, the Grama Niladhari certificate, two photographs, "
           "a police report if the card was lost, and the fee (Rs. 200 renewal, Rs. 1,000 replacement)."),
 dict(service="utility", language="en", source_url="https://example.ceb.lk/disputes (demo)",
      text="Utility bill dispute: provide the account number, the last 3 bills, a photo of the meter reading and a written complaint. "
           "A meter check is scheduled within 10 working days; do not withhold the undisputed amount."),
]

DOCS_REQUIRED = {
 "transcript": ["nic", "fee_receipt"],
 "police": ["nic", "photo", "proof_of_address"],
 "nic": ["birth_certificate", "photo"],
 "utility": ["bill", "meter_photo"],
}
OFFICES = {"transcript": "University Registrar", "police": "Divisional Police Station",
           "nic": "Dept. of Registration of Persons", "utility": "CEB Customer Service"}

KEYWORDS = {
 "transcript": ["transcript", "degree", "certificate", "ශ්‍රේණි", "උපාධි", "university"],
 "police": ["police", "clearance", "පොලිස්", "visa", "migration"],
 "nic": ["nic", "id card", "identity", "හැඳුනුම්පත"],
 "utility": ["bill", "electricity", "water", "meter", "ceb", "utility", "බිල්පත"],
}

def detect_service(text):
    t = text.lower()
    scores = {s: sum(k.lower() in t for k in ks) for s, ks in KEYWORDS.items()}
    best = max(scores, key=scores.get)
    return best if scores[best] else None

def search(service, language="en", k=3):
    pool = [c for c in CHUNKS if c["service"] == service]
    pool.sort(key=lambda c: c["language"] != language)   # prefer user's language
    return pool[:k]
