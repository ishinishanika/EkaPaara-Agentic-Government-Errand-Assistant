"""Builds the 3-minute OnePath demo video script as a PDF.

Run from the backend folder:
  .venv\\Scripts\\python tools\\make_demo_script.py ..\\docs\\OnePath-Demo-Video-Script.pdf
"""
import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table,
                                TableStyle)

TEAL = colors.HexColor("#0A6F66")
DEEP = colors.HexColor("#073B3A")
SUN = colors.HexColor("#FFB627")
MIST = colors.HexColor("#EDF6F5")
SLATE = colors.HexColor("#4E6665")

ss = getSampleStyleSheet()
H1 = ParagraphStyle("H1", parent=ss["Heading1"], fontName="Helvetica-Bold", fontSize=22, textColor=DEEP, spaceAfter=8)
H2 = ParagraphStyle("H2", parent=ss["Heading2"], fontName="Helvetica-Bold", fontSize=14, textColor=TEAL, spaceBefore=10, spaceAfter=6)
BODY = ParagraphStyle("Body", parent=ss["BodyText"], fontName="Helvetica", fontSize=10, leading=14, alignment=TA_LEFT)
SMALL = ParagraphStyle("Small", parent=BODY, fontSize=9, leading=12, textColor=SLATE)
NARR = ParagraphStyle("Narr", parent=BODY, fontName="Helvetica-Oblique", fontSize=10.5, leading=15)
CELL = ParagraphStyle("Cell", parent=BODY, fontSize=9.5, leading=13)
CELLB = ParagraphStyle("CellB", parent=CELL, fontName="Helvetica-Bold", textColor=DEEP)


def P(text, style=BODY):
    return Paragraph(text, style)


def bullets(items, style=BODY):
    return [Paragraph("&bull;&nbsp;&nbsp;" + i, style) for i in items]


# (time, title, on-screen actions, narration, production notes)
SCENES = [
    ("0:00 – 0:15", "Opening: the landing page",
     ["Open the landing page full screen. Let the headline and the typing bar play.",
      "Slowly move the mouse over the floating One-Trip Pass card so the tilt and glare show.",
      "Pause for two seconds on the \"Done in one visit.\" headline."],
     "Getting a government errand done often means three trips. OnePath changes that. Tell us what you need, "
     "in your own words, and we prepare everything for one visit.",
     "Use the landing page at localhost:5173/landing.html. Start recording on the page with no menu open."),

    ("0:15 – 0:30", "The problem: the queue",
     ["Scroll down to the before-and-after photo. Hover it so the caption labels are visible.",
      "Hold for about three seconds on the \"After: one trip\" label."],
     "People arrive without the right paper, and the queue starts again. OnePath checks your documents before "
     "you travel, so you go once.",
     "The photo carries the message; keep the scroll slow and steady."),

    ("0:30 – 0:45", "How it works and services",
     ["Scroll to the four steps. Let each card rise in turn.",
      "Scroll to Services and hover the transcript card so its image zooms."],
     "Four simple steps: say what you need, check your papers, approve, and go once. Services such as "
     "university transcripts, police clearance and ID renewal are ready to start.",
     "Keep the cursor on the step cards briefly, so the hover lift shows."),

    ("0:45 – 1:10", "Live: the citizen asks in plain words",
     ["Click \"Start an errand\" and open the citizen app (index.html).",
      "Open Helper Bot (the chat bubble bottom right). Type: \"I need my university transcript\".",
      "Answer: \"University of Colombo\", then \"2022\".",
      "Let the official requirements card appear with its source. Click \"View official source\" once."],
     "Watch. I type: I need my university transcript. OnePath asks which university, then the year, and shows the "
     "official requirements with their source, so nothing is guessed.",
     "Sign in to the citizen account BEFORE typing, so the request is linked to that account for later steps. "
     "Type at a steady pace; use the zoom at 125% so the text is readable."),

    ("1:10 – 1:30", "Upload, approve and the One-Trip Pass",
     ["Attach two sample images (for example nic.jpg and receipt.jpg), one after the other.",
      "Show the \"Documents look good\" reply.",
      "Type YES. Show the reference number and the One-Trip Pass message."],
     "I upload my ID and fee receipt. Each file is checked. When everything is clear, OnePath shows a summary and "
     "waits for my YES. Nothing is sent without it. Then I get my One-Trip Pass.",
     "Use the sample files from the samples folder. Do not show file names that contain real personal data."),

    ("1:30 – 1:45", "Smart tools: Explain official text and Plan my trip",
     ["Go to the landing page, Smart tools section. Point at the \"Explain official text\" card.",
      "Click the Sinhala tab, then the Tamil tab, so the explanation changes each time.",
      "Scroll to the miniature map to show the route with three numbered stops."],
     "Smart tools help too. Explain official text turns a hard word like certified copy into plain English, Sinhala "
     "or Tamil. Plan my trip finds the best order for several offices.",
     "The card is on the landing page. Keep each language on screen for about three seconds."),

    ("1:45 – 2:05", "The officer console",
     ["Open admin.html and sign in with the officer access code (type it; do not show it on screen).",
      "On the overview, point at the banner \"Next: review the oldest request\". Click \"Review now\".",
      "In the request, show the \"Needs your decision\" card. Click \"Go to decision\".",
      "Click Approve. Show the confirmation message."],
     "Now the officer side. The overview says what to do next: review the oldest request. The officer checks the "
     "documents and approves. The decision goes to the citizen straight away.",
     "Use the officer access code in a field that is hidden on screen (press Show only off camera)."),

    ("2:05 – 2:25", "The citizen gets the email and the PDF",
     ["Switch to the citizen's inbox in Gmail. Open \"Your OnePath request has been approved\".",
      "Scroll slowly so the layout, the reference card and the note are visible.",
      "Back in the officer console, scroll to \"Send documents to the citizen\". Click \"One-Trip Pass (PDF)\".",
      "Show the toast message \"Emailed to …\". Blur the email address in the video editor."],
     "The citizen gets an email straight away. The officer can also send the One-Trip Pass as a PDF attachment, so "
     "the citizen has it on their phone.",
     "Prepare the inbox in advance and clear other mail. Gmail may send the message to Spam for a first test; mark it "
     "Not spam before recording."),

    ("2:25 – 2:35", "Secure accounts: forgot password",
     ["On the sign-in screen, click \"Forgot your password?\", enter the email and send.",
      "Open the reset page from the email (or the link you prepared) and show the password rules."],
     "Forgot your password? A secure link arrives by email. It works once and expires after thirty minutes.",
     "Keep this short. If time is tight, show only the reset page with the link."),

    ("2:35 – 2:50", "How it is built and deployed",
     ["Show a simple slide: Frontend on Vercel, backend on Google Cloud Run, data on Supabase, email through Gmail.",
      "Use the architecture slide made from the README (one slide, no code on screen)."],
     "It is built with plain HTML, JavaScript and FastAPI. It can be hosted on Vercel and Google Cloud, with Supabase "
     "for data and Gmail for email.",
     "Make the slide with the same colours as the site. Do not show any .env file or key on the slide."),

    ("2:50 – 3:00", "Closing",
     ["Return to the landing page. Show the closing banner \"Your next errand can be done in one trip.\"",
      "End on the OnePath logo."],
     "OnePath. Done in one visit. This is a prototype with simulated services. Thank you.",
     "End with the logo for three seconds, then fade out."),
]


def build(out_path: Path):
    doc = SimpleDocTemplate(str(out_path), pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm,
                            topMargin=18 * mm, bottomMargin=18 * mm,
                            title="OnePath demo video script", author="OnePath")
    story = []

    # ---- cover
    story += [Spacer(1, 40 * mm),
              P("OnePath", ParagraphStyle("Brand", parent=H1, fontSize=34, textColor=TEAL)),
              P("3-minute demo video: full script", ParagraphStyle("Sub", parent=H1, fontSize=20, textColor=DEEP)),
              Spacer(1, 6 * mm),
              P("Done in one visit. Prototype with simulated services.", NARR),
              Spacer(1, 14 * mm)]
    overview = Table([
        [P("<b>Length</b>", CELL), P("3 minutes (180 seconds), 11 scenes", CELL)],
        [P("<b>Format</b>", CELL), P("Screen recording at 1920 x 1080, with a voice-over and subtitles", CELL)],
        [P("<b>Audience</b>", CELL), P("Judges, officers, citizens, and the team", CELL)],
        [P("<b>Tone</b>", CELL), P("Calm, plain and friendly. Show the product, do not oversell it.", CELL)],
    ], colWidths=[32 * mm, 140 * mm])
    overview.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), MIST), ("VALIGN", (0, 0), (-1, -1), "TOP"),
                                  ("LINEBELOW", (0, 0), (-1, -2), 0.5, colors.white), ("PADDING", (0, 0), (-1, -1), 7)]))
    story += [overview, PageBreak()]

    # ---- before recording
    story.append(P("1. Before you record", H1))
    story += bullets([
        "<b>Run the system.</b> Start the backend (port 8000) and the website (port 5173). Check that the landing page, "
        "the citizen app and the officer console all load.",
        "<b>Accounts.</b> Have one signed-in citizen account ready, with an email you can open on camera. Sign in before "
        "you start the errand.",
        "<b>Officer access.</b> Know the officer access code. Do not show it on screen.",
        "<b>Sample files.</b> Prepare two image files called nic.jpg and receipt.jpg. Use fake or sample documents only.",
        "<b>Inbox.</b> Open Gmail in a separate window. Mark any OnePath test email that landed in Spam as Not spam.",
        "<b>Clean screen.</b> Close other apps and notifications. Use Do Not Disturb. Set the browser zoom to 110–125%.",
        "<b>Practice run.</b> Do one full run-through with a timer. Aim for 3:00; cut Scene 9 first if you are over.",
    ], BODY)
    story.append(Spacer(1, 4 * mm))
    story.append(P("2. Do NOT show on camera", H1))
    story += bullets([
        "The contents of <b>backend\\.env</b>: no keys, passwords, App Passwords or secrets.",
        "The officer access code or any admin token.",
        "Real names, phone numbers, NIC numbers or addresses. Blur the test email address.",
        "Terminal windows with error messages or file paths you do not want public.",
    ], BODY)
    story.append(Spacer(1, 4 * mm))
    story.append(P("3. Recording tools", H1))
    story += bullets([
        "Windows: Game Bar (Win + G) or Clipchamp for screen recording and simple editing.",
        "Voice-over: record in a quiet room with a headset microphone, then add it on top of the screen recording.",
        "Subtitles: add the narration as captions in the editor, so the video works with the sound off.",
    ], BODY)
    story.append(PageBreak())

    # ---- timeline
    story.append(P("4. Timeline at a glance", H1))
    rows = [[P("<b>Time</b>", CELLB), P("<b>Scene</b>", CELLB), P("<b>Length</b>", CELLB)]]
    for t, title, *_ in SCENES:
        rows.append([P(t, CELL), P(title, CELL), P(t.split("–")[1].strip() + " total", CELL)])
    tl = Table(rows, colWidths=[38 * mm, 100 * mm, 34 * mm], repeatRows=1)
    tl.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), MIST), ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D2E3E1")),
                            ("VALIGN", (0, 0), (-1, -1), "TOP"), ("PADDING", (0, 0), (-1, -1), 5)]))
    story += [tl, PageBreak()]

    # ---- scenes
    story.append(P("5. Scene-by-scene script", H1))
    for i, (t, title, actions, narration, notes) in enumerate(SCENES, 1):
        block = [P(f"Scene {i}  ·  {t}  ·  {title}", H2)]
        left = [P("<b>On screen</b>", CELLB)] + [P("&bull; " + a, CELL) for a in actions]
        right = [P("<b>Narration</b>", CELLB), P("&ldquo;" + narration + "&rdquo;", NARR),
                 Spacer(1, 3), P("<b>Production note:</b> " + notes, SMALL)]
        tbl = Table([[left, right]], colWidths=[84 * mm, 88 * mm])
        tbl.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"),
                                 ("BACKGROUND", (0, 0), (0, 0), colors.HexColor("#F7FBFA")),
                                 ("BACKGROUND", (1, 0), (1, 0), colors.HexColor("#FFF9EA")),
                                 ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#D2E3E1")),
                                 ("PADDING", (0, 0), (-1, -1), 8)]))
        block.append(tbl)
        story.append(KeepTogether(block))

    # ---- narration in one piece
    story.append(PageBreak())
    story.append(P("6. Full narration (read-through)", H1))
    words = 0
    for t, title, _, narration, _ in SCENES:
        words += len(narration.split())
        story.append(P(f"<b>{t}</b>  {narration}", BODY))
        story.append(Spacer(1, 3 * mm))
    story.append(P(f"About {words} words. At a calm pace of 2.5 words per second this fills about 3 minutes, "
                   "with time for the screen actions in between.", SMALL))

    # ---- fallback
    story.append(P("7. If something goes wrong", H1))
    story += bullets([
        "<b>Email is slow or lands in Spam:</b> show the saved email screenshot from the samples folder "
        "(backend/templates/samples/email-approved.html opened in a browser).",
        "<b>The chat is slow:</b> cut to the already-finished chat, then continue from the requirements card.",
        "<b>The site is offline:</b> use the recording you made in the practice run, and say it is a recorded demo.",
        "<b>A step fails on camera:</b> stop, restart that scene, and keep the good take.",
    ], BODY)
    story.append(Spacer(1, 4 * mm))
    story.append(P("Prepared from the current OnePath build. Demo data only: offices, fees, appointments and "
                   "government connectors are simulated.", SMALL))

    doc.build(story)


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("OnePath-Demo-Video-Script.pdf")
    target.parent.mkdir(parents=True, exist_ok=True)
    build(target)
    print("written:", target.resolve())
