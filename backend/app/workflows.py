"""Declarative errand workflows + validators + user-facing message templates.

Everything the user is told about steps, fees and approval comes from here or from the
knowledge base, never from free LLM text. Sinhala/Tamil strings are DRAFTS: have a fluent
speaker review them before any pilot (proposal step 1)."""
import re

UNIVERSITIES = ["Moratuwa", "Colombo", "Peradeniya", "Kelaniya", "Sri Jayewardenepura", "Ruhuna", "Jaffna"]


# ---- slot validators: return a normalised value or None -------------------
def v_university(text):
    t = text.lower()
    for u in UNIVERSITIES:
        if u.lower() in t:
            return f"University of {u}"
    t = text.strip()
    return t if 3 <= len(t) <= 80 and re.search(r"[A-Za-z඀-෿஀-௿]", t) else None

def v_year(text):
    m = re.search(r"\b(19[5-9]\d|20\d{2})\b", text)
    return m.group(1) if m else None

def v_purpose(text):
    t = text.lower()
    for key in ("visa", "migration", "employment", "job", "study"):
        if key in t:
            return "employment" if key == "job" else key
    return text.strip()[:40] if 3 <= len(text.strip()) <= 40 else None

def v_reason(text):
    t = text.lower()
    if any(k in t for k in ("lost", "stolen", "replace")): return "replacement"
    if any(k in t for k in ("renew", "expire", "expired")): return "renewal"
    return text.strip()[:40] if 3 <= len(text.strip()) <= 40 else None

def v_account(text):
    m = re.search(r"\b(\d{6,15})\b", text.replace("-", ""))
    return m.group(1) if m else None

def v_issue(text):
    t = text.strip()
    return t[:200] if 3 <= len(t) <= 200 else None


WORKFLOWS = {
    "transcript": {
        "title": {"en": "University transcript", "si": "විශ්වවිද්‍යාල ශ්‍රේණි පත්‍රිකාව", "ta": "பல்கலைக்கழக மதிப்பெண் பட்டியல்"},
        "slots": [
            {"name": "university", "validate": v_university,
             "ask": {"en": "Which university did you graduate from?",
                     "si": "ඔබ උපාධිය ලැබුවේ කුමන විශ්වවිද්‍යාලයෙන්ද?",
                     "ta": "நீங்கள் எந்தப் பல்கலைக்கழகத்தில் பட்டம் பெற்றீர்கள்?"}},
            {"name": "graduation_year", "validate": v_year,
             "ask": {"en": "In which year did you graduate?",
                     "si": "ඔබ උපාධිය ලැබුවේ කුමන වසරේද?",
                     "ta": "எந்த ஆண்டில் பட்டம் பெற்றீர்கள்?"}},
        ],
    },
    "police": {
        "title": {"en": "Police clearance", "si": "පොලිස් නිෂ්කාශන වාර්තාව", "ta": "காவல்துறை அனுமதிச் சான்றிதழ்"},
        "slots": [
            {"name": "purpose", "validate": v_purpose,
             "ask": {"en": "What do you need it for (visa, migration, employment)?",
                     "si": "එය අවශ්‍ය කුමක් සඳහාද (වීසා, සංක්‍රමණ, රැකියා)?",
                     "ta": "இது எதற்குத் தேவை (விசா, குடியேற்றம், வேலை)?"}},
        ],
    },
    "nic": {
        "title": {"en": "NIC renewal", "si": "ජාතික හැඳුනුම්පත අලුත් කිරීම", "ta": "அடையாள அட்டை புதுப்பித்தல்"},
        "slots": [
            {"name": "reason", "validate": v_reason,
             "ask": {"en": "Is this a renewal or a replacement for a lost card?",
                     "si": "මෙය අලුත් කිරීමක්ද, නැතහොත් නැතිවූ හැඳුනුම්පතක් වෙනුවටද?",
                     "ta": "இது புதுப்பித்தலா அல்லது தொலைந்த அட்டைக்கான மாற்றமா?"}},
        ],
    },
    "utility": {
        "title": {"en": "Utility bill dispute", "si": "උපයෝගිතා බිල්පත් ගැටලුව", "ta": "பயன்பாட்டுக் கட்டண முறையீடு"},
        "slots": [
            {"name": "account_number", "validate": v_account,
             "ask": {"en": "What is your account number (6-15 digits)?",
                     "si": "ඔබේ ගිණුම් අංකය කුමක්ද (ඉලක්කම් 6-15)?",
                     "ta": "உங்கள் கணக்கு எண் என்ன (6-15 இலக்கங்கள்)?"}},
            {"name": "issue", "validate": v_issue,
             "ask": {"en": "Briefly, what is wrong with the bill?",
                     "si": "බිල්පතේ ඇති ගැටලුව කෙටියෙන් සඳහන් කරන්න.",
                     "ta": "கட்டணத்தில் உள்ள பிரச்சினையைச் சுருக்கமாகக் கூறுங்கள்."}},
        ],
    },
}

YES = {"yes", "y", "ok", "okay", "approve", "confirm", "ow", "ඔව්", "ஆம்", "ஆமாம்"}
NO = {"no", "n", "cancel", "stop", "edit", "නැහැ", "இல்லை"}


def _t(d, lang): return d.get(lang) or d["en"]

MSG = {
    "ask_service": {
        "en": "Which service do you need? For example: university transcript, police clearance, NIC renewal, or a utility bill issue.",
        "si": "ඔබට අවශ්‍ය සේවාව කුමක්ද? උදා: ශ්‍රේණි පත්‍රිකාව, පොලිස් නිෂ්කාශන වාර්තාව, හැඳුනුම්පත අලුත් කිරීම, උපයෝගිතා බිල්පත් ගැටලුවක්.",
        "ta": "உங்களுக்கு எந்தச் சேவை தேவை? எ.கா: மதிப்பெண் பட்டியல், காவல்துறை அனுமதி, அடையாள அட்டை புதுப்பித்தல், பயன்பாட்டுக் கட்டணப் பிரச்சினை."},
    "no_guidance": {
        "en": "I could not find official guidance for this, so I won't guess. Please contact the office directly.",
        "si": "මේ සඳහා නිල මාර්ගෝපදේශයක් සොයාගත නොහැකි වූ බැවින් අනුමාන නොකරමි. කරුණාකර කාර්යාලය සමඟ කෙලින්ම සම්බන්ධ වන්න.",
        "ta": "இதற்கான அதிகாரப்பூர்வ வழிகாட்டுதல் கிடைக்கவில்லை, எனவே ஊகிக்க மாட்டேன். அலுவலகத்தை நேரடியாகத் தொடர்புகொள்ளுங்கள்."},
    "requirements": {
        "en": "Here is what the official guide says:\n{text}\nSource: {source}\nPlease send photos of: {docs}.",
        "si": "නිල මාර්ගෝපදේශය පවසන්නේ:\n{text}\nමූලාශ්‍රය: {source}\nකරුණාකර මේවායේ ඡායාරූප එවන්න: {docs}.",
        "ta": "அதிகாரப்பூர்வ வழிகாட்டி கூறுவது:\n{text}\nமூலம்: {source}\nஇவற்றின் புகைப்படங்களை அனுப்புங்கள்: {docs}."},
    "retake": {
        "en": "I could not accept that {doc}: {reason}",
        "si": "{doc} පිළිගත නොහැකි විය: {reason}",
        "ta": "{doc} ஏற்கப்படவில்லை: {reason}"},
    "doc_ok_more": {
        "en": "Got your {doc}. Still needed: {docs}.",
        "si": "ඔබේ {doc} ලැබුණා. තවමත් අවශ්‍යයි: {docs}.",
        "ta": "உங்கள் {doc} கிடைத்தது. இன்னும் தேவை: {docs}."},
    "qa_answer": {
        "en": "{text}\nSource: {source}",
        "si": "{text}\nමූලාශ්‍රය: {source}",
        "ta": "{text}\nமூலம்: {source}"},
    "qa_none": {
        "en": "I don't have official information on that, so I won't guess. Please check with the office directly.",
        "si": "ඒ ගැන නිල තොරතුරු මා සතුව නැති නිසා අනුමාන නොකරමි. කරුණාකර කාර්යාලයෙන් කෙලින්ම විමසන්න.",
        "ta": "அதைப் பற்றிய அதிகாரப்பூர்வ தகவல் என்னிடம் இல்லை, எனவே ஊகிக்க மாட்டேன். அலுவலகத்தில் நேரடியாகக் கேளுங்கள்."},
    "docs_wait": {
        "en": "Still needed: {docs}. Please send a photo.",
        "si": "තවමත් අවශ්‍යයි: {docs}. කරුණාකර ඡායාරූපයක් එවන්න.",
        "ta": "இன்னும் தேவை: {docs}. புகைப்படம் அனுப்புங்கள்."},
    "approve_ask": {
        "en": "All documents look good. I will submit your {service} application to {office} and book the earliest Saturday slot ({slot}). Reply YES to approve, or NO to change something.",
        "si": "සියලු ලේඛන හොඳයි. ඔබේ {service} අයදුම්පත {office} වෙත ඉදිරිපත් කර {slot} සඳහා වේලාවක් වෙන් කරමි. අනුමත කිරීමට YES (ඔව්) ලෙස පිළිතුරු දෙන්න, වෙනස් කිරීමට NO ලෙස දෙන්න.",
        "ta": "அனைத்து ஆவணங்களும் சரி. உங்கள் {service} விண்ணப்பத்தை {office} க்குச் சமர்ப்பித்து {slot} நேரத்தை ஒதுக்குவேன். ஒப்புக்கொள்ள YES (ஆம்), மாற்ற NO என்று பதிலளிக்கவும்."},
    "approve_wait": {
        "en": "Nothing has been submitted. Reply YES to approve, or NO to change something.",
        "si": "කිසිවක් ඉදිරිපත් කර නැත. අනුමත කිරීමට YES (ඔව්), වෙනස් කිරීමට NO ලෙස පිළිතුරු දෙන්න.",
        "ta": "எதுவும் சமர்ப்பிக்கப்படவில்லை. ஒப்புக்கொள்ள YES (ஆம்), மாற்ற NO என்று பதிலளிக்கவும்."},
    "cancelled": {
        "en": "No problem, nothing was submitted. Send a new document or tell me what to change.",
        "si": "කමක් නැත, කිසිවක් ඉදිරිපත් කර නැත. නව ලේඛනයක් එවන්න හෝ වෙනස් කළ යුතු දේ කියන්න.",
        "ta": "பரவாயில்லை, எதுவும் சமர்ப்பிக்கப்படவில்லை. புதிய ஆவணத்தை அனுப்புங்கள் அல்லது மாற்ற வேண்டியதைக் கூறுங்கள்."},
    "done": {
        "en": "Submitted (reference {ref}). Your One-Trip Pass: bring {bring}. {when}, {counter} at {office}.",
        "si": "ඉදිරිපත් කළා (යොමු අංකය {ref}). ඔබේ One-Trip Pass: ගෙන එන්න {bring}. {when}, {counter}, {office}.",
        "ta": "சமர்ப்பிக்கப்பட்டது (குறிப்பு எண் {ref}). உங்கள் One-Trip Pass: கொண்டு வாருங்கள் {bring}. {when}, {counter}, {office}."},
    "closed": {
        "en": "Your request is complete. Open your One-Trip Pass for the details.",
        "si": "ඔබේ ඉල්ලීම සම්පූර්ණයි. විස්තර සඳහා ඔබේ One-Trip Pass බලන්න.",
        "ta": "உங்கள் கோரிக்கை முடிந்தது. விவரங்களுக்கு உங்கள் One-Trip Pass ஐப் பாருங்கள்."},
}

def msg(key, lang, **kw): return _t(MSG[key], lang).format(**kw)
