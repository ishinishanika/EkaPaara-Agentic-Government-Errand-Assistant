# WhatsApp Hackathon Errand-Assistant: Practical Architecture and Constraints (as of Dec 2026)

Research note: developers.facebook.com and several other hosts were unreachable by direct fetch in this session (network errors: ENOTFOUND/ECONNRESET). Meta, Twilio, Supabase, Render and Vercel facts below therefore come from search-result snippets of the official pages plus some third-party sources, and are flagged as such. Gemini facts come from direct fetches of aistudio.google.com docs pages. I did not research Claude API free access, Hugging Face or Ollama (see Gaps).

## 1. What are the steps and limits to get a WhatsApp Cloud API demo ready in hours, and what needs business verification?

### Takeaway
A Meta developer app with the WhatsApp product gives a free test business number that can message up to 5 allow-listed recipients, which is enough for a demo with no business verification. Verification is not required for a demo, but unverified business portfolios start with a 250 unique-users/24h limit for business-initiated messages (replies in a user-initiated window do not count against it).

### Cited Findings
- Meta's get-started guide: the test business number lets you send free messages to up to 5 recipient phone numbers; the sandbox number can only exchange messages/calls with numbers on its recipient list; keep the test phone number ID and WhatsApp Business Account ID. (Search-result snippet of official page.) — [Meta Get Started](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started)
- The initial token generated in the dashboard is temporary; a 2022 Meta blog says it expires in under 24 hours; current guide only says it expires quickly and points to a system-user token for a permanent one. — [Meta auth tokens blog](https://developers.facebook.com/blog/post/2022/12/05/auth-tokens); [Meta Get Started](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started)
- A third-party WooCommerce guide says test numbers send free for 90 days; not confirmed by Meta. — [WooCommerce guide](https://woocommerce.com/document/registration-login-with-mobile-phone-number/whatsapp-meta-otp-setup-guide/)
- Webhook verification (GET): Meta sends `hub.mode`, `hub.challenge`, `hub.verify_token`; if the token matches, return the challenge with HTTP 200 as plain text; mismatch should return 403. — [Meta: create webhook endpoint](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/create-webhook-endpoint); [Hookdeck](https://hookdeck.com/webhooks/whatsapp/verify.md)
- Webhook authenticity (POST): `X-Hub-Signature-256` = `sha256=` + HMAC-SHA256 of the raw request body keyed with the app secret. Hash the raw bytes (not re-serialized JSON) and compare in constant time; the verify token does not sign anything. — [Hookdeck](https://hookdeck.com/webhooks/whatsapp/verify); [hexdocs WhatsApp SDK](https://hexdocs.pm/whatsapp_sdk/WhatsApp.Webhook.md)
- Pitfall: a signature validator applied to the GET handshake (no body) will reject Meta's verification. — [elizaos issue](https://github.com/elizaos/eliza/issues/17823)
- Messaging limits: new business portfolios start at 250 unique WhatsApp users per moving 24h for messages sent outside a customer service window; replies to user-initiated conversations do not count. Limits moved to the portfolio level from Oct 7, 2025. Scaling to 2,000 via verification, and automatic scaling to 10,000. — [Meta messaging limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits); [Meta upcoming changes](https://developers.facebook.com/documentation/business-messaging/whatsapp/upcoming-messaging-limits-changes.md)
- Business verification is no longer mandatory to raise the messaging limit (since Nov 2023 per one source); sources conflict on the volume threshold for auto-upgrade (2,000 per 30 days per Bloomreach vs 1,000 per Wati). — [SendPulse](https://sendpulse.com/knowledge-base/chatbot/whatsapp/limits); [Bloomreach](https://documentation.bloomreach.com/engagement/docs/whatsapp-messaging-limits.md); [Wati](https://support.wati.io/en/articles/11463212-is-facebook-business-verification-required)
- Voice note / media flow: the webhook gives a media ID; GET the media ID (with bearer token) to obtain a URL; then GET that URL with the same bearer token. URLs expire after 5 minutes; on 404, re-fetch the URL then retry; if still failing, renew the token. Voice notes arrive as `audio/ogg; codecs=opus`. — [Meta media docs](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/media); [Meta media download API](https://developers.facebook.com/documentation/business-messaging/whatsapp/reference/media/media-download-api); [Meta audio messages](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/audio-messages.md)
- Community report of media download 404 with a correct token (code 100, subcode 33), so a retry path is warranted. — [Make community](https://community.make.com/t/whatsapp-cloud-api-media-download-fails-code-100-subcode-33-despite-correct-token-and-permissions/113293)
- 24-hour customer-service window: opens when the user messages you and lasts 24h from the most recent user message; inside it you can send free-form text/media; outside it only approved templates. (Stated for Twilio; same Meta rule.) — [Twilio key concepts](https://www.twilio.com/docs/whatsapp/key-concepts)

### Inferences
- For a demo, stay inside user-initiated windows (the judge/tester messages first), so templates and verification are never needed; pre-add each demo phone to the 5-number allow-list.
- Use a system-user permanent token (or re-generate before the demo) since the temporary token can die mid-demo.
- Download voice-note media immediately in the webhook handler and persist it; do not store the URL.

### Gaps
- Could not open Meta's pages directly, so exact click-path (App type "Business", add WhatsApp product, template approval timing) and the exact current token lifetime are unverified.
- No source found on whether adding a real (non-test) number requires business verification; assume it needs a Meta business portfolio, and verification for display-name approval/limit increases (unconfirmed).
- Webhook retry behavior and ack timing not retrieved (build handler to return 200 fast and process async).

## 2. WhatsApp pricing as of 2025-2026 and Sri Lanka availability

### Takeaway
Pricing has been per delivered template message since July 1, 2025. Demo cost is effectively zero if you only reply within user-initiated windows. Pricing is changing: sources say Oct 1, 2026 made utility templates in-window and service messages billable and re-rated Sri Lanka; verify on Meta's live rate card.

### Cited Findings
- From July 1, 2025 WhatsApp bills per delivered template message instead of per 24h conversation; Meta did not charge for utility templates sent in response to users within an open window (older/deprecated page). — [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing); [Zoho](https://help.zoho.com/portal/es/community/topic/whatsapp-pricing-changes-pay-per-message-starting-july-1-2025)
- Utility templates sent outside a window are billable per message; volume discounts exist for utility/authentication. — [Meta pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- CONFLICT/CHANGE: WATI says utility templates inside the window were free July 2025 through Sept 2026 and become billable Oct 1, 2026; Respond.io says Meta now charges for service messages and in-window utility templates. I could not confirm in Meta's own text. — [WATI](https://support.wati.io/en/articles/16954666-whatsapp-business-platform-api-pricing-changes-service-messages-and-click-to-message-ads); [Respond.io](https://respond.io/whatsapp-pricing-calculator.md)
- Sri Lanka: Meta's Oct 1, 2026 update separated Sri Lanka from "Rest of Asia Pacific"; Gupshup lists utility/authentication falling from $0.0113 to $0.002 per message; a new higher authentication-international rate (~$0.144) applies. Marketing per third-party tracker ~$0.0732 (older sources show ~$0.084). — [Gupshup changelog Oct 2026](https://partner-docs.gupshup.io/changelog/october-2026); [Invent Sri Lanka](https://www.useinvent.com/whatsapp-pricing/sri-lanka); [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- Meta publishes a Sri Lanka-specific rate, which implies the market is supported for billing; I found no explicit "available in Sri Lanka" statement from Meta.

### Inferences
- Budget zero for the demo; if you must send proactive status updates later, expect utility template pricing of roughly $0.002 per message in Sri Lanka (third-party figure, verify).

### Gaps
- Meta's authoritative rate card and the exact Oct 2026 service-message billing change were not retrievable. Sri Lanka availability and local payment-method requirements (card for Meta billing) not confirmed from an official source.

## 3. Twilio WhatsApp sandbox alternative and interactive buttons for human approval

### Takeaway
Twilio sandbox is a fast fallback (join code, no Meta setup) but each tester must opt in, sandbox joins expire, and button support in the sandbox is unclear. Meta Cloud API reply buttons (max 3) are the right approval mechanism, with the tap returned as `interactive.button_reply`.

### Cited Findings
- Twilio sandbox: each user sends `join <sandbox code>` to the sandbox number; a session starts and the 24h window rules apply. One (older regional) Twilio page says the sandbox join expires after 3 days and must be rejoined. — [Twilio sandbox](https://www.twilio.com/docs/whatsapp/sandbox); [Twilio sandbox (pt-br)](https://www.twilio.com/pt-br/docs/whatsapp/sandbox)
- Twilio key-concepts table lists buttons, lists, coupons, carousels as rich features tied to templates; sandbox behavior for interactive messages not settled by results. — [Twilio key concepts](https://www.twilio.com/docs/whatsapp/key-concepts)
- Meta reply buttons: up to 3 buttons, title max 20 characters, button ID up to 256 characters; tap arrives as `messages` webhook with `type: "interactive"` and `interactive.button_reply.{id,title}`. Template quick-reply buttons arrive in a different shape, so the parser must handle both. — [Meta reply buttons](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/interactive-reply-buttons-messages); [Meta interactive webhook](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/interactive)
- Community report of error 131000 on button replies only from WhatsApp Web. — [Meta community thread](https://developers.facebook.com/community/threads/3423432361161832/?locale=de_DE)

### Inferences
- Approval pattern: send a summary ("Submit passport renewal for Nimal, fee LKR X?") with buttons [Approve] [Edit] [Cancel] whose IDs embed `action_id` (e.g. `approve:<uuid>`); look up the pending action server-side, make it idempotent and expiring, and only execute on the Approve ID. Keep demo on phones, not WhatsApp Web.

### Gaps
- Whether Twilio sandbox supports freeform interactive buttons was not confirmed; the 3-day sandbox expiry comes from one older page.

## 4. Free-tier LLM options, rate limits, and data-use caveats

### Takeaway
Gemini free tier has many Flash/Flash-Lite models, with audio and image input, but free-tier content is used to improve Google products and may be human-reviewed, so NIC/personal documents must not go through it. Per-model free limits are not published in the docs table I could read; check AI Studio.

### Cited Findings
- Models listed with free input/output (as read from the pricing page on Dec 2026): Gemini 3.8 Flash, 3.6 Flash, 3.5 Flash-Lite, 3.1 Flash-Lite, 3 Flash Preview, 2.5 Flash-Lite, plus Transcribe/Live/TTS variants; Pro-class and image models are not free. — [Gemini pricing](https://aistudio.google.com/docs/pricing)
- Free-tier content is used to improve products ("Yes"); paid-tier is "No". — [Gemini pricing](https://aistudio.google.com/docs/pricing)
- Terms: Unpaid Services - Google uses prompts and responses to improve products; human reviewers may read/annotate them (disconnected from account/key/project first); "Do not submit sensitive, confidential, or personal information to the Unpaid Services." Paid Services: no training; limited logging for abuse/legal. In EEA/UK/Switzerland paid-service data terms apply even to free usage, and only Paid Services may serve end users in those regions. — [Gemini terms](https://aistudio.google.com/docs/terms)
- Audio input is supported on Flash/Flash-Lite models (paid audio token price is higher than text; e.g. 3.1 Flash-Lite audio $0.50 vs $0.25 per 1M); dedicated Transcribe models exist. — [Gemini pricing](https://aistudio.google.com/docs/pricing)
- Rate limits: measured on RPM, TPM, RPD; applied per project (not per key); RPD resets midnight Pacific; limits "not guaranteed"; per-model free values are viewable in AI Studio (the fetched page did not list them for Flash models). Tier 1 requires billing plus $5 prepay. — [Gemini rate limits](https://aistudio.google.com/docs/rate-limits)
- Third-party only: ~500 RPD and 10 RPM for 3.5/3.1 Flash-Lite free; a forum thread title claims Gemini 3.8 Flash free tier is just 20 RPD. Treat as unverified. — [Script By AI](https://www.scriptbyai.com/gemini-api-free-tier-limits/); [Google AI forum](https://discuss.ai.google.dev/t/gemini-3-8-flash-free-tier-20-rpd-is-too-limited-for-practical-evaluation/180609) (title seen in search only)

### Inferences
- Use the free tier only with synthetic/dummy documents and fake NIC numbers in the demo; for real citizen data use paid tier (no training) or a local open-weight model, and redact NIC before any call. Per-project limits mean tiny demo traffic is fine but a live-judging crowd on one key could hit RPD; add a fallback model and a canned-response fallback.
- Function calling support on the Flash models was not directly verified here.

### Gaps
- Not researched: Claude API free credits/pricing, Hugging Face Inference free limits, Ollama local models (sizes, Sinhala/Tamil quality). Gemini function-calling limits per model and exact free RPM/RPD values not confirmed from official source.

## 5. Free hosting, pgvector RAG, and demo-reliability

### Takeaway
Render free web services sleep after 15 min (about 1 min cold start, which can break a webhook demo); Supabase free gives 500 MB Postgres with pgvector but pauses after about a week of inactivity; Vercel Hobby is non-commercial only.

### Cited Findings
- Render free web service spins down after 15 minutes without inbound traffic and takes about a minute to wake; 750 free instance hours per month pool; exhausting it suspends free services. — [Render free docs](https://render.com/docs/free); [Render free tier blog](https://render.com/blog/free-tier)
- Supabase free: 500 MB database per project, 2 active projects (pricing page), projects paused after about a week of low activity (warning email ~1 week before); paid plans never pause. — [Supabase pricing](https://supabase.com/pricing.md); [Supabase pausing docs](https://supabase.com/docs/guides/platform/free-project-pausing.md); [Supabase changelog](https://supabase.com/changelog/33121-relaxing-database-size-limit-on-free-plan-0-5-gb-database-size-per-project)
- pgvector: Supabase recommends HNSW indexes over IVFFlat; pgvector 0.8 adds iterative index scans (`hnsw.iterative_scan`, default off); high-dimension example uses `halfvec(3072)`; max-dimension claims conflict between sources. — [Supabase HNSW docs](https://supabase.com/docs/guides/ai/vector-indexes/hnsw-indexes)
- Vercel Hobby: non-commercial personal use only; function max duration appears to be 300s on Hobby now (older material said 10-60s). — [Vercel Hobby plan](https://vercel.com/docs/plans/hobby.md); [Vercel function limits](https://vercel.com/docs/functions/limits)

### Inferences
- Recommended minimal architecture: WhatsApp Cloud API -> single webhook service (FastAPI or Node on Render/Vercel) -> verify signature, ack 200 immediately, enqueue -> deterministic workflow engine (state machine per errand: collect docs, validate, fee, confirm, submit) with LLM used only for intent extraction, Sinhala/Tamil/English phrasing and document field extraction -> Supabase Postgres (state, audit log, pgvector for government-procedure RAG, chunked small corpus with 768-dim embeddings to stay under 500 MB) -> mock government APIs. Human approval via reply buttons before any side-effect.
- Demo reliability: keep-warm ping (UptimeRobot-style) or pre-warm 5 min before; ping Supabase daily; record fixtures of webhook payloads and LLM outputs and replay them via a `/demo/replay` endpoint; mock government APIs behind an interface with a `MOCK=1` flag; provide an offline fallback of canned replies if the LLM or network fails; keep a screen recording as the last resort; pre-register every demo phone on the 5-number list.
- ~1 week build order: (1) Meta app, test number, webhook verify+signature, echo bot (day 1); (2) button approval loop and state store (day 2); (3) workflow engine with 1-2 errands and mock APIs (days 3-4); (4) LLM intent + voice-note transcription + document OCR with redacted data (day 4-5); (5) pgvector RAG over procedure docs (day 5-6); (6) fixtures, fallbacks, rehearsal, recorded backup (day 6-7).

### Gaps
- Render free Postgres expiry terms, Vercel Hobby request limits, and Supabase free edge-function/egress figures not retrieved. Local-network/tunnel options (ngrok/cloudflared) not researched. No official source found for Twilio or Meta availability specifically in Sri Lanka.
