# EkaPaara-Agentic-Government-Errand-Assistant

**EkaPaara** (*"Done in one visit"* / *"එක ගමනින් වැඩේ ඉවරයි"* / *"ஒரே பயணத்தில் பணி முடியும்"*) is a responsive, multilingual frontend prototype of an agentic assistant designed to help residents in Sri Lanka complete government and university errands in a single, well-prepared visit.

> **Prototype & Simulation Notice:** All government offices, requirement circulars, readability checks, application submissions, fees, and appointment bookings are **simulated locally in the browser**. No backend, authentication, or real government integrations exist, and no personal data or uploaded files leave your device.

---

## Table of Contents

- [Product Goal & Target Users](#product-goal--target-users)
- [Project Structure](#project-structure)
- [Architecture & File Details](#architecture--file-details)
- [Screens & Navigation](#screens--navigation)
- [Core Interactive Flows & Recovery States](#core-interactive-flows--recovery-states)
- [Design System & Accessibility](#design-system--accessibility)
- [How to Run](#how-to-run)

---

## Product Goal & Target Users

- **Goal:** Let residents describe an errand in plain everyday language, get step-by-step guidance, check document readiness locally before traveling, review every detail before anything is submitted, and leave with an actionable **One-Trip Pass**.
- **Target Users:** Sri Lankan residents primarily on mobile phones, with varied levels of digital literacy and connectivity, across **සිංහල (`si`)**, **தமிழ் (`ta`)**, and **English (`en`)**.
- **Technical Choice:** Implemented as a zero-dependency standalone HTML/CSS/JavaScript single-page application (avoiding native bundler addons) so it runs reliably both over a local HTTP server and directly from `index.html` on `file://` URLs.

---

## Project Structure

### Repository Branches
- `main` — Full project overview and documentation (`README.md`)
- `Frontend` — Complete runnable frontend prototype (`index.html`, `styles/`, `scripts/`, `favicon.svg`)

```text
EkaPaara/
├── index.html             # Document entry, multilingual fonts, and script/style links
├── favicon.svg            # EkaPaara brand icon
├── README.md              # Project documentation and run instructions
├── styles/
│   ├── tokens.css         # Color, typography, spacing, radius, shadow, and layout tokens
│   ├── global.css         # Reset, focus rings, reduced-motion, and print styles
│   └── components.css     # Responsive shell, chat, progress, approval, and pass UI styles
└── scripts/
    ├── demo-data.js       # Translations (si/ta/en), office data, and conversation builders
    └── app.js             # State management, routing, speech input, file preview, and rendering
```

---

## Architecture & File Details

### `index.html`
- Loads `Inter`, `Noto Sans Sinhala`, and `Noto Sans Tamil` from Google Fonts with OS fallbacks (`Nirmala UI`, `Iskoola Pota`, `Latha`, `system-ui`).
- Loads `styles/tokens.css`, `styles/global.css`, and `styles/components.css`.
- Uses deferred classic scripts (`scripts/demo-data.js` followed by `scripts/app.js`) so the app works over both `http://localhost` and local `file://` without CORS module errors.
- Includes a `<noscript>` fallback message.

### `styles/tokens.css`
Defines all CSS custom properties under `:root`:
- **Palette:** Deep Teal (`#0B6B66`), Warm Saffron (`#E5A52E`), Soft Ivory (`#FAF8F2`), White (`#FFFFFF`), Deep Charcoal (`#202A2A`), Slate Gray (`#5F6B6A`), Leaf Green (`#2F7D4A`), and Terracotta (`#B94B3D`), along with soft surface/border variants.
- **Scales:** Font stack (`--font-sans`, `--font-mono`), type scale (`--text-xs` to `--text-2xl`), spacing (`--space-1` to `--space-8`), radii (`--radius-sm` to `--radius-full`), shadows (`--shadow-sm` to `--shadow-lg`), and touch/layout tokens (`--touch-min: 44px`, `--sidebar-width: 268px`, `--header-height: 64px`, `--mobile-nav-height: 64px`).

### `styles/global.css`
- Box-sizing reset, base typography, and `[hidden]` enforcement.
- High-visibility keyboard focus outline (`3px solid var(--color-saffron)`).
- `.sr-only` utility for screen-reader labels.
- `.ek-accent-bar` subtle Sri Lankan-inspired teal/saffron hairline divider.
- `.ek-typing-dots` animated working indicator, `@media (prefers-reduced-motion: reduce)` support, and `@media print` rules (`.no-print` hidden when printing the One-Trip Pass).

### `styles/components.css`
- **Mobile-first responsive layout:**
  - `< 960px`: Compact bottom navigation bar (`.ek-mobile-nav`) and `Chat` / `Progress` tab switcher (`.ek-mobile-switcher`) inside the active request workspace.
  - `>= 680px`: Two-column hero row inside the One-Trip Pass (`1fr 180px` alongside the decorative QR card).
  - `>= 960px`: Persistent desktop sidebar (`.ek-sidebar`, `268px`) with active errand summary card and side-by-side Chat + Progress workspace grid (`minmax(0, 1.55fr) minmax(300px, 1fr)`).
- Component classes for `.ek-proto-banner`, `.ek-header`, `.ek-lang`, `.ek-hero`, `.ek-shortcuts-grid`, `.ek-chat-panel`, `.ek-msg`, `.ek-quick-replies`, `.ek-composer`, `.ek-progress-card`, `.ek-doc-box`, `.ek-approval-card`, `.ek-pass`, `.ek-request-card`, and `.ek-modal`.

### `scripts/demo-data.js`
Exposes `window.EkaPaaraData` containing:
- `LANGUAGES`: `si` (`si-LK`), `ta` (`ta-LK`), `en` (`en-US`).
- `TRANSLATIONS`: Full UI copy across `si`, `ta`, and `en` for navigation, home screen, shortcuts, chat labels, 7-step progress titles/details/statuses, document check results, approval card, One-Trip Pass, requests list, and voice modal.
- `UNIVERSITY_OFFICES`: Simulated office records, addresses, circular codes, counter numbers, and LKR fee estimates for `University of Moratuwa`, `University of Peradeniya`, `University of Colombo`, and `University of Kelaniya` (plus a fallback template for custom university names).
- `STEP_KEYS`: `understand`, `requirements`, `documents`, `prepare`, `approve`, `book`, `ready`.
- `INITIAL_RECENT_REQUESTS`: Sample errands (`NIC Renewal (Address Update)` with a pre-built demo pass, and `Police Clearance Certificate` needing document attention).
- Localized response builders (`buildWelcomeMessage`, `buildQuestionUniversity`, `buildQuestionYear`, `buildRequirementsPayload`, `buildApprovalIntro`, `buildConfirmation`, `buildUnavailableMessage`, `buildUnclearMessage`, `buildSecondaryFlowReply`).

### `scripts/app.js`
Manages the entire single-page application lifecycle:
- **State & Rendering:** Central `state` object and declarative DOM builder (`h()`, `svgEl()`) that preserves input focus while typing, auto-scrolls the chat log, and updates `document.documentElement.lang` on language switch.
- **Intent & Stage Machine:** Detects request intents (`transcript`, `police`, `nic`, `utility`, or `unclear`) in English, Sinhala, or Tamil keywords and walks through `TRANSCRIPT_STAGES` (`idle` → `ask_university` → `ask_year` → `requirements_shown` → `awaiting_approval` → `completed`).
- **Voice Input (`startSpeech` / `stopSpeech`):** Uses browser `SpeechRecognition` / `webkitSpeechRecognition` configured to the active language (`si-LK`, `ta-LK`, or `en-US`) and displays a modal with clickable sample voice phrases if microphone access is denied or unsupported.
- **Local Document Checking:** Supports device file selection (`image/*`, `.pdf`, up to 10 MB) via `URL.createObjectURL` without uploading externally, plus one-click demo buttons for **Readable**, **Please retake** (simulated blurry/dim scan), and **Upload error** (>10 MB / unsupported format).
- **One-Trip Pass Export:** Renders a deterministic decorative 9×9 SVG QR-style matrix (`renderDecorativeQr`), interactive folder checklist checkboxes, `window.print()`, and local HTML pass download (`downloadPassHtml`) using a client-side `Blob`.

---

## Screens & Navigation

1. **Home (`home`):**
   - EkaPaara logo + tagline, visible `සිංහල` / `தமிழ்` / `English` selector, and `+ Start new request` reset button.
   - Plain-language prompt (`"What do you need help with?"`), prominent **Speak** voice button, and 4 common service shortcuts (**University transcript**, **Police clearance**, **ID renewal**, **Utility issue**).
   - Recent & active errands list with status badges and quick **Open** / **View pass** actions.
2. **Active Request (`chat`):**
   - Prominent chat thread with speaker labels, timestamps, simulated `"EkaPaara is checking…"` working state, quick-reply chips, expandable **View official source (demo)** reference panel, attachment button, and voice button.
   - Paired **Your progress** 7-step checklist (side-by-side on desktop; toggled via **Chat** / **Progress** tabs on mobile) where each step expands to show a plain-language explanation.
3. **One-Trip Pass (`pass`):**
   - Displays a helpful empty state if no pass is generated yet, or the complete visit pass with office name & address, appointment date & time, reference number, decorative QR graphic, interactive checklist, demo instructions & fee, **Save pass (HTML)**, **Print / Save PDF**, and **Back to request**.
4. **My Requests (`requests`):**
   - Lists the active session alongside saved/recent errands so users can resume a request or reopen an issued pass.

---

## Core Interactive Flows & Recovery States

### 1. University Transcript Journey (Core Demo Flow)
1. Click **University transcript** (or enter *"I need my university transcript for overseas studies"*).
2. Answer EkaPaara's one-at-a-time questions: choose a university (e.g., **University of Moratuwa**) and graduation year (e.g., **2023**).
3. Review the requirements and expand **View official source (demo)** (`UOM-EXAM-TR-2026`).
4. In the document card, select a real local file or test **Use clear sample (NIC / Degree copy)**, then click **Continue with this document →**.
5. Inspect the **Approval** summary card (**What will happen**, **Information & documents included**, **Who will receive this**, **Known fee & appointment slot**), then choose **Approve & submit (Demo)** (or **Go back & edit**).
6. View the simulated appointment confirmation (`EP-TR-2026-4819`) and open your **One-Trip Pass**.

### 2. Recovery & Secondary Flows
- **Blurry / Unreadable Document:** Click **Test blurry photo ("Please retake")** to preview the **Please retake** warning with lighting/focus tips.
- **Upload Error:** Click **Test upload error** (or select a file >10 MB / unsupported extension) to view the **Upload did not complete** recovery message.
- **Unavailable Service:** Click **Utility issue** to see the offline-connector notice with CEB (`1987`) / Water Board (`1939`) guidance and quick-reply paths back to supported flows.
- **Unclear Input:** Send an ambiguous message (e.g., `"help"`) to trigger plain-language clarification with suggested quick-reply topics.

---

## Design System & Accessibility

- **Color Contrast & Non-Color Indicators:** Every status badge (`.ek-badge`) pairs an inline SVG icon and plain-text label (`Done`, `In progress`, `Needs your attention`, `Waiting for your approval`, `Pending`).
- **Touch & Keyboard Ergonomics:** Minimum `44px` interactive controls (`--touch-min`), visible saffron focus outlines, `Escape` key support to close the voice modal, and `aria-live="polite"` regions for incoming messages and working status updates.
- **Reduced Motion & Low Bandwidth:** Honors `prefers-reduced-motion: reduce`, avoids heavy frameworks/images, and keeps all assets lightweight.

---

## How to Run

### Option 1: Open directly
Open `D:/My Projects/EkaPaara/index.html` directly in any modern desktop or mobile browser.

### Option 2: Run with a local static server (Node.js)
From `D:/My Projects/EkaPaara`, run:

```powershell
node -e "const http=require('http'),fs=require('fs'),path=require('path');const m={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml'};http.createServer((q,s)=>{const u=(q.url==='/'?'/index.html':q.url.split('?')[0]);const f=path.join(process.cwd(),u);fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);s.end('Not found');return;}s.writeHead(200,{'Content-Type':m[path.extname(f)]||'application/octet-stream'});s.end(d);});}).listen(5173,()=>console.log('EkaPaara running at http://localhost:5173'));"
```

Then open `http://localhost:5173` in your browser.


## Smart tools (Smart tools page in the app)

1. **Read my documents** (`POST /api/extract`): reads NIC, birth certificate and passport details from typed text or a photo. A photo is only transcribed by Gemini; every value is then produced by code (NIC number algorithm, passport check digits, labelled-line parsing), so a misread never shows as "Checked". The user reviews and confirms each field; confirmed details are saved in the browser (`localStorage`), never on the server, and pre-fill forms (`POST /api/profile/prefill`).
2. **Plan my trip** (`GET /api/offices`, `POST /api/trip/plan`): picks the nearest office per errand, finds the best visiting order, checks opening hours, lists transport hints and one merged "bring" list. Office locations, hours and transport are demo data and must be verified.

Sinhala and Tamil wording is a first draft: have native speakers review it before a pilot.
