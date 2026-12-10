"""Knowledge base for the four MVP services. Content is DEMO data modelled on the
proposal; replace with verified official guides (and pgvector embeddings) before any pilot.
DRAFT: Sinhala and Tamil passages are first drafts and should be reviewed by fluent speakers."""
import re

CHUNKS = [
 dict(service="transcript", language="en", source_url="https://example.edu.lk/registrar/transcripts (demo)",
      text="University transcript: apply to the Registrar's office with a completed request form, copy of NIC, "
           "proof of fee payment (Rs. 1,500 per sealed copy) and your student/registration number. Processing takes 5 working days. "
           "Sealed copies for overseas study are posted or collected in person."),
 dict(service="transcript", language="si", source_url="https://example.edu.lk/registrar/transcripts (demo)",
      text="සම්පූර්ණ ශ්‍රේණි පත්‍රිකාව (transcript): ලේඛකාධිකාරි කාර්යාලයට අයදුම්පත, ජාතික හැඳුනුම්පත් පිටපතක්, ගාස්තු රිසිට්පත (රු. 1,500) සහ ලියාපදිංචි අංකය ඉදිරිපත් කරන්න. වැඩ කරන දින 5ක් ගත වේ."),
 dict(service="transcript", language="ta", source_url="https://example.edu.lk/registrar/transcripts (demo)",
      text="பல்கலைக்கழக மதிப்பெண் பட்டியல் (transcript): பதிவாளர் அலுவலகத்தில் பூர்த்தி செய்த விண்ணப்பம், தேசிய அடையாள அட்டை (NIC) நகல், கட்டண ரசீது (ரூ. 1,500) மற்றும் பதிவு எண்ணைச் சமர்ப்பிக்கவும். 5 வேலை நாட்கள் ஆகும்."),
 dict(service="police", language="en", source_url="https://example.police.lk/clearance (demo)",
      text="Police clearance certificate: bring original NIC or passport, a recent passport-size photo, proof of address, "
           "the completed application and the fee receipt (Rs. 500 ordinary, Rs. 2,000 urgent). Visit the divisional police station "
           "or the clearance counter. Ready in 7-14 days."),
 dict(service="police", language="si", source_url="https://example.police.lk/clearance (demo)",
      text="පොලිස් නිෂ්කාශන වාර්තාව: මුල් ජාතික හැඳුනුම්පත හෝ විදේශ ගමන් බලපත්‍රය, මෑතකදී ගත් ඡායාරූපයක්, ලිපිනය තහවුරු කිරීමේ ලේඛනය සහ ගාස්තු රිසිට්පත (සාමාන්‍ය රු. 500, හදිසි රු. 2,000) ගෙන එන්න. දින 7-14 කින් සූදානම් වේ."),
 dict(service="police", language="ta", source_url="https://example.police.lk/clearance (demo)",
      text="காவல்துறை அனுமதிச் சான்றிதழ்: அசல் தேசிய அடையாள அட்டை (NIC) அல்லது கடவுச்சீட்டு, சமீபத்திய புகைப்படம், முகவரிச் சான்று மற்றும் கட்டண ரசீது (சாதாரண ரூ. 500, அவசர ரூ. 2,000) கொண்டு வாருங்கள். 7-14 நாட்களில் தயாராகும்."),
 dict(service="nic", language="en", source_url="https://example.drp.gov.lk/nic (demo)",
      text="NIC renewal/replacement: bring birth certificate, the Grama Niladhari certificate, two photographs, "
           "a police report if the card was lost, and the fee (Rs. 200 renewal, Rs. 1,000 replacement)."),
 dict(service="nic", language="si", source_url="https://example.drp.gov.lk/nic (demo)",
      text="ජාතික හැඳුනුම්පත (NIC) අලුත් කිරීම: උප්පැන්න සහතිකය, ග්‍රාම නිලධාරි සහතිකය, ඡායාරූප දෙකක්, කාඩ්පත නැති වූයේ නම් පොලිස් වාර්තාව සහ ගාස්තුව (අලුත් කිරීම රු. 200, නැතිවූ කාඩ්පත රු. 1,000) ගෙන එන්න."),
 dict(service="nic", language="ta", source_url="https://example.drp.gov.lk/nic (demo)",
      text="தேசிய அடையாள அட்டை (NIC) புதுப்பித்தல்: பிறப்புச் சான்றிதழ், கிராம சேவகர் சான்றிதழ், இரண்டு புகைப்படங்கள், அட்டை தொலைந்தால் பொலிஸ் அறிக்கை மற்றும் கட்டணம் (புதுப்பித்தல் ரூ. 200, மாற்று ரூ. 1,000) கொண்டு வாருங்கள்."),
 dict(service="utility", language="en", source_url="https://example.ceb.lk/disputes (demo)",
      text="Utility bill dispute: provide the account number, the last 3 bills, a photo of the meter reading and a written complaint. "
           "A meter check is scheduled within 10 working days; do not withhold the undisputed amount."),
 dict(service="utility", language="si", source_url="https://example.ceb.lk/disputes (demo)",
      text="උපයෝගිතා බිල්පත් ගැටලුව: ගිණුම් අංකය, අවසන් බිල්පත් 3, මීටර කියවීමේ ඡායාරූපයක් සහ ලිඛිත පැමිණිල්ලක් ලබා දෙන්න. වැඩ කරන දින 10ක් ඇතුළත මීටර පරීක්ෂාවක් සිදු කෙරේ."),
 dict(service="utility", language="ta", source_url="https://example.ceb.lk/disputes (demo)",
      text="பயன்பாட்டுக் கட்டண முறையீடு: கணக்கு எண், கடைசி 3 கட்டண ரசீதுகள், மீட்டர் அளவீட்டின் புகைப்படம் மற்றும் எழுத்துப்பூர்வ புகாரை வழங்கவும். 10 வேலை நாட்களுக்குள் மீட்டர் சரிபார்ப்பு திட்டமிடப்படும்."),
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
 "transcript": ["transcript", "degree", "certificate", "ශ්‍රේණි", "උපාධි", "විශ්වවිද්‍යාල", "university", "மதிப்பெண்", "பல்கலைக்கழக"],
 "police": ["police", "clearance", "පොලිස්", "නිෂ්කාශන", "visa", "migration", "காவல்துறை", "பொலிஸ்"],
 "nic": ["nic", "id card", "identity", "හැඳුනුම්පත", "அடையாள அட்டை"],
 "utility": ["bill", "electricity", "water", "meter", "ceb", "utility", "බිල්පත", "විදුලි", "ජල", "மின்சார", "கட்டண", "நீர்"],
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
