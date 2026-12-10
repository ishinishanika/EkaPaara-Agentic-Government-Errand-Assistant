# Government and Citizen-Service Chatbots and Agents: Deployed Systems, Architectures, Outcomes, Failures, Sri Lanka Specifics (as of Dec 2026)

Method note: findings come from web-search summaries plus full-page fetches of a few primary pages (GOV.UK blog, GovInsider, Apolitical, FT.lk, WilmerHale). Several primary PDFs (the PDPA Act text, DPA Circular 01/2026) could not be parsed. Items marked UNVERIFIED rest on search snippets or secondary reporting only.

## Q1. Which government assistants are rule/NLU-based, LLM/RAG-based, or hybrid, and what results are reported?

### Takeaway
The trend is clear: rule-based or NLU FAQ bots (Singapore Ask Jamie, early Estonian bots) are being replaced by LLM+RAG systems grounded in official content (GOV.UK Chat, Bürokratt's roadmap, Singapore VICA). Ukraine's Diia.AI goes further with transactional agent behaviour. Published outcome data is thin and mostly self-reported. GOV.UK Chat is the best-documented, with 90% expert-assessed accuracy after iteration.

### Cited Findings

**UK: GOV.UK Chat (LLM/RAG, strongest evidence base)**
- Two public pilots over 18 months; 10,000+ users asked 26,000 questions. Web pilot: 10,136 users, 23,838 questions. App pilot (iOS TestFlight): 641 users, 2,670 questions in 4 weeks, 1,338 in-scope answers reviewed. — [GDS blog, 16 Mar 2026](https://insidegovuk.blog.gov.uk/2026/03/16/5-things-we-learned-testing-gov-uk-chat-an-ai-assistant-for-government)
- Accuracy rose from 76% (earliest benchmark) to 90% (latest, all topics). An answer counts as accurate only if it "meets all the standards of published content". Assessed by subject-matter experts plus automated evaluation. Answer rate for in-scope questions is 88%. Most inaccuracies are partial answers. — [GDS blog](https://insidegovuk.blog.gov.uk/2026/03/16/5-things-we-learned-testing-gov-uk-chat-an-ai-assistant-for-government)
- 73% of app users found it useful, 64% were satisfied. Average response time was 10.7 seconds. — [GDS blog](https://insidegovuk.blog.gov.uk/2026/03/16/5-things-we-learned-testing-gov-uk-chat-an-ai-assistant-for-government)
- Guardrails: answers drawn only from published GOV.UK guidance (out of scope otherwise); 508 jailbreak attempts were all prevented; accuracy warnings and source links; clarifying questions on ambiguous queries. — [GDS blog](https://insidegovuk.blog.gov.uk/2026/03/16/5-things-we-learned-testing-gov-uk-chat-an-ai-assistant-for-government)
- Stack: Amazon Bedrock with Anthropic Claude models, designed so models can be swapped. Smaller models are used in the data pipeline where possible. — [GDS blog](https://insidegovuk.blog.gov.uk/2026/03/16/5-things-we-learned-testing-gov-uk-chat-an-ai-assistant-for-government)
- A May 2026 GDS post describes it as a conversational retrieval-augmented generation (RAG) system combining semantic search with generative AI. — [GDS blog, 15 May 2026](https://insidegovuk.blog.gov.uk/2026/05/15/developing-gov-uk-chat-our-data-science-and-ai-engineering-journey/) (title and description from search snippet; page not fetched)
- Escalation gap: Chat cannot connect users to advisers who can access personal information. Hand-off to departmental support is only planned. Rollout is first in the GOV.UK app, with web testing later in 2026. — [GDS blog](https://insidegovuk.blog.gov.uk/2026/03/16/5-things-we-learned-testing-gov-uk-chat-an-ai-assistant-for-government)
- Earlier (Jan 2024) experiment used gpt-3.5-turbo-16k grounded on GOV.UK content. Answers did not reach the accuracy standard needed for GOV.UK, which prompted iteration. — [GDS blog, Jan 2024](https://insidegovuk.blog.gov.uk/2024/01/18/the-findings-of-our-first-generative-ai-experiment-gov-uk-chat/) (from search snippet)
- The Register reported the speed/accuracy trade-off: "accuracy is the most important thing", so responses are slower. — [The Register](https://www.theregister.com/2026/03/19/govuk_chatbot_accuracy/) (snippet only)

**Singapore: Ask Jamie, VICA, Pair**
- Ask Jamie was rule-based: staff wrote 10 to 15 phrasings per question. VICA moves chatbots to LLM engines that store Q&A pairs as vectors and match them to citizen questions, including Singlish. Ask Jamie appears on 70+ websites. GovTech runs 88 chatbots across websites, WhatsApp, Telegram and internal portals. 21 of 88 had moved to LLM engines at the time of the article, with a target of the remaining 67 by end-2023. Humans review content before it enters knowledge bases. SCDF reported more accurate responses from its upgraded bot; no other quantitative results were given. — [GovInsider](https://govinsider.asia/intl-en/article/is-it-time-to-say-goodbye-to-ask-jamie-inside-govtechs-refresh-of-government-chatbots)
- Planned VICA features: LLM Q&A generator, answer scoring, clustering of unanswerable questions, transaction bots for forms and bookings. — [GovInsider](https://govinsider.asia/intl-en/article/is-it-time-to-say-goodbye-to-ask-jamie-inside-govtechs-refresh-of-government-chatbots)
- Pair is an LLM assistant for public officers (drafting, research, policy analysis in a compliant government environment). GovTech separates audiences: Pair for officers, VICA for citizens. — [GovTech Pair page](https://www.tech.gov.sg/products-and-services/for-government-agencies/productivity-and-marketing/pair/) (search snippet; page fetch failed)

**Estonia: Bürokratt**
- The original assistant used NLP and machine learning, hosted in the national State Cloud, with authentication via the state authentication service. Earlier agency chatbots used fixed, hand-maintained Q&A sets. — [Apolitical](https://apolitical.co/en/navigator/case-studies/burokratt-estonia-s-single-network-of-ai-assistants-replacing-dozens-of-separate-agency-chatbots)
- Direction of travel: LLMs that pull answers from institution-defined sources, RAG over specific databases, a shared knowledge module, and a central classifier that routes queries between assistants. Future per-institution agents could file applications or make bookings. — [Apolitical](https://apolitical.co/en/navigator/case-studies/burokratt-estonia-s-single-network-of-ai-assistants-replacing-dozens-of-separate-agency-chatbots)
- Human handoff: transfers to a human customer service agent when the assistant cannot help. — [Apolitical](https://apolitical.co/en/navigator/case-studies/burokratt-estonia-s-single-network-of-ai-assistants-replacing-dozens-of-separate-agency-chatbots)
- 18 organisations by Oct 2025. Hosting cost about EUR 150 per institution per month, plus extra when LLMs are used. The LLM version at id.ee gives better answers with less upkeep, per RIA (agency claim, not independently measured). — [Apolitical](https://apolitical.co/en/navigator/case-studies/burokratt-estonia-s-single-network-of-ai-assistants-replacing-dozens-of-separate-agency-chatbots)
- Lessons: a single entry point beats many bots; the hardest part is coordinating organisations; low entry cost does not remove data-preparation work; reusing national cloud and authentication helps. — [Apolitical](https://apolitical.co/en/navigator/case-studies/burokratt-estonia-s-single-network-of-ai-assistants-replacing-dozens-of-separate-agency-chatbots)
- Software is free and open source (onboarding repo on GitHub). The EU page does not name the licence; a 2022 EU case study says the prototype was under the MIT Licence. — [Interoperable Europe](https://interoperable-europe.ec.europa.eu/collection/open-source-observatory-osor/government-virtual-assistant-burokratt) and the same Apolitical page. Licence claim is from a search snippet; check the repo.

**Ukraine: Diia.AI**
- Launched 1 September 2025 on the Diia portal. Described by the government as the world's first national AI agent that completes services in chat. First service was the income certificate. Reported as running on Google Gemini 2.0 Flash. — [Ukrainska Pravda](https://www.pravda.com.ua/eng/news/2025/09/01/7528804/), [GovInsider](https://govinsider.asia/intl-en/article/ukraine-launches-worlds-first-government-ai-agent), [KMU](https://www.kmu.gov.ua/en/news/ukraina-vstanovyla-svitovyi-rekord-diiaai-vyznaly-pershym-natsionalnym-shi-asystentom-iz-derzhavnykh-posluh) (snippets)
- The "first" claim is government-originated, and the search turned up no independent verification of usage or outcomes. A Ukrainian-language URL slug suggests "35 thousand users" ([digitalstate.gov.ua](https://digitalstate.gov.ua/news/tech/diiaai-pratsiuye-na-tekhnolohiyi-gemini-35-tysiach-ukrayintsiv-vze-skorystalysia-novym-derzavnym-ai-servisom)); UNVERIFIED, page not read.

**India**
- Kisan e-Mitra (PM-KISAN chatbot, voice and text) reportedly handles 49 query categories in 11 languages using Bhashini's IndicTrans2 model, built with Wadhwani AI. — [Apolitical](https://apolitical.co/en/navigator/case-studies/kisan-e-mitra-indias-voice-enabled-ai-support-for-farmers) (search summary; not read in full)
- Kisan Sarathi combines call centres, CSCs, web, WhatsApp and mobile app, and lists BHASHINI among its integrations. — [PIB](https://pib.gov.in/FactsheetDetails.aspx?Id=150641) (snippet)

**Sri Lanka**
- GIC 1919 is a staffed multilingual call centre (Sinhala, Tamil, English) run by ICTA via an operator, Dialog. — [ICTA](https://www.icta.lk/media/news/icta-signs-agreement-with-dialog-networks-pvt-ltd-to-operate-and-manage-government-information-centre-gic1919), [ICTA GIC page](https://icta.lk/projects/digital-government/government-information-centre)
- A Ministry of Digital Economy project list mentions modernising GIC and 1919 with AI-enabled, multilingual, multiplatform delivery. No source confirms it has launched. — [MODE project list](https://mode.gov.lk/ta/assets/files/Ongoing%20Projects%20and%20Programs%20Implemented%20by%20Ministry%20of%20Digital%20Economy%20-e7756f135e260cf72567462a9d0b810b.pdf) (snippet)

### Inferences
- Classification (my reading): Ask Jamie legacy = rule/FAQ-matching; early Bürokratt = NLU/ML intent bot; VICA, Bürokratt-LLM, GOV.UK Chat = LLM+RAG over curated official content; Diia.AI = LLM agent with tool/service execution. GOV.UK Chat and Bürokratt are effectively hybrids because they add retrieval scoping, guardrails, classifiers and human handoff around an LLM.
- Best-supported design for a document/errand agent: LLM+RAG over official sources, a narrow transactional layer with deterministic steps for actions, and human escalation. GOV.UK's 90% accuracy shows a ceiling around 1 in 10 imperfect answers even with heavy engineering, so high-stakes actions need confirmation steps.

### Gaps
- No primary source retrieved for Pair's user counts or safeguards (page fetch failed).
- No Bürokratt published accuracy or deflection metrics found.
- No independent evaluation of Diia.AI; status of the Gemini claim comes from secondary reports.
- "GovGPT" and UMANG chatbot: search returned nothing usable; not covered. No UMANG-Bhashini source found.
- "Lanka Government Cloud (LGC)": see Q4 for what was found.

## Q2. What WhatsApp-based citizen services exist, and what policies/limits apply?

### Takeaway
India's MyGov Helpdesk on WhatsApp (including DigiLocker document retrieval) is the most mature government WhatsApp channel. Singapore also deploys government bots on WhatsApp and Telegram. Sri Lanka has had a narrow WhatsApp support line (Fuel Pass). Meta's WhatsApp Business terms (effective 15 Jan 2026) ban general-purpose AI assistants but allow task-specific business bots, which favours a scoped government errand agent.

### Cited Findings
- MyGov Helpdesk runs on WhatsApp (+91 9013151515); users start with "Namaste", "Hi" or "Digilocker". Launched March 2020 as the MyGov Corona Helpdesk. — [Entrepreneur India](https://india.entrepreneur.com/news-and-trends/digilocker-services-now-accessible-on-the-mygov-helpdesk-on/428078), [Business Today](https://www.businesstoday.in/amp/latest/economy/story/digilocker-can-now-be-accessed-on-whatsapp-check-details-here-334677-2022-05-23) (search summary)
- DigiLocker via WhatsApp (May 2022): existing accounts are verified with a 12-digit Aadhaar number plus OTP sent to the linked phone. Documents include PAN card, driving licence, CBSE Class X certificate/marksheet, vehicle RC, two-wheeler insurance; later Class XII marksheet and insurance policies. — [Business Today](https://www.businesstoday.in/amp/latest/economy/story/digilocker-can-now-be-accessed-on-whatsapp-check-details-here-334677-2022-05-23), [Entrepreneur India](https://india.entrepreneur.com/news-and-trends/digilocker-services-now-accessible-on-the-mygov-helpdesk-on/428078)
- Singapore GovTech chatbots span websites, WhatsApp, Telegram and internal portals. — [GovInsider](https://govinsider.asia/intl-en/article/is-it-time-to-say-goodbye-to-ask-jamie-inside-govtechs-refresh-of-government-chatbots)
- Kisan Sarathi includes WhatsApp as a channel. — [PIB](https://pib.gov.in/FactsheetDetails.aspx?Id=150641) (snippet)
- Early-2024 reports said Bhashini was testing a ChatGPT-based WhatsApp voice-note bot for farmers. Launch unconfirmed. — [Hans India](https://www.thehansindia.com/technology/tech-news/meity-to-merge-chatgpt-with-whatsapp-to-help-farmers-know-govt-schemes-782654) (snippet; UNVERIFIED)
- Sri Lanka: GIC 1919 introduced a WhatsApp support line for National Fuel Pass registration (users message a vehicle number). Whether it was automated is not stated. — [Daily Mirror](https://www.dailymirror.lk/breaking-news/WhatsApp-support-introduced-for-National-Fuel-Pass-registration/108-335679) (snippet)
- Meta policy: WhatsApp Business Solution terms bar developers of LLMs, generative AI platforms or general-purpose AI assistants. New API users from 15 Oct 2025, all existing users from 15 Jan 2026. Customer-support, sales and notification bots remain allowed. Italy and Brazil have a carve-out. — [TechCrunch](https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform), [respond.io](https://respond.io/blog/whatsapp-chatbot-policy-2026) (search summary)

### Inferences
- A WhatsApp errand agent must be framed as a task-specific service bot (document retrieval, status, forms), not an open-ended assistant, to stay inside Meta's terms. This is my reading of the policy summary; confirm against the current WhatsApp Business Solution Terms.
- India's pattern (Aadhaar-OTP style verification inside the chat, then fetch from a government repository) is the transferable model for document retrieval. A Sri Lankan equivalent would depend on SL-UDI, which is not yet live (Q4).

### Gaps
- No usage or satisfaction statistics found for MyGov Helpdesk/DigiLocker WhatsApp.
- Current (2026) status of these services not confirmed; sources are from 2022.
- No UMANG chatbot source found.
- Did not read WhatsApp's primary terms; the policy is sourced from news and vendor blogs.
- Data-handling limits on WhatsApp (message data held by Meta) were not researched.

## Q3. Failure cases that demand "answer only from official sources + cite + escalate to human"

### Takeaway
Two landmark failures show that ungrounded or unscoped LLM answers cause legal liability (Air Canada) and illegal advice (NYC MyCity). NYC's bot was shut down in Feb 2026. Disclaimers did not protect Air Canada, and the tribunal found the company responsible.

### Cited Findings
- NYC MyCity (Microsoft-powered, launched under the Adams administration): The Markup found it told businesses they could take a cut of workers' tips, that landlords need not accept housing vouchers (illegal source-of-income discrimination), and that businesses could refuse cash. Answers were inconsistent across repeated identical questions. The city kept the bot online and added disclaimers. — [The Markup, 29 Mar 2024](https://themarkup.org/news/2024/03/29/nycs-ai-chatbot-tells-businesses-to-break-the-law), [The Markup follow-up, 2 Apr 2024](https://themarkup.org/news/2024/04/02/malfunctioning-nyc-ai-chatbot-still-active-despite-widespread-evidence-its-encouraging-illegal-behavior) (search summaries)
- Outcome: Mayor Mamdani announced removal in late Jan 2026 as a budget cut, calling it "functionally unusable" and citing about half a million dollars in cost. The page now says the "beta test has ended" (4 Feb 2026). Reported costs differ (about $600,000 for infrastructure). — [The Markup, 30 Jan 2026](https://themarkup.org/artificial-intelligence/2026/01/30/mamdani-to-kill-the-nyc-ai-chatbot-we-caught-telling-businesses-to-break-the-law), [Route Fifty](https://www.route-fifty.com/artificial-intelligence/2026/02/mamdani-kill-nyc-ai-chatbot-was-caught-telling-businesses-break-law/411116/), [The Register](https://www.theregister.com/2026/01/30/nyc_bot_fugazi_doom/) (snippets)
- Moffatt v. Air Canada, 2024 BCCRT 149 (14 Feb 2024): the chatbot said a bereavement fare could be claimed retroactively, contrary to policy. Air Canada argued it was not responsible for chatbot output and that the bot was a separate legal entity; the tribunal rejected both, found negligent misrepresentation, and awarded the fare difference (small claims cap CAD 5,000). — [Tribunal decision](https://decisions.civilresolutionbc.ca/crt/crtd/en/525448/1/document.do), [ABA Business Law Today](https://www.americanbar.org/groups/business_law/resources/business-law-today/2024-february/bc-tribunal-confirms-companies-remain-liable-information-provided-ai-chatbot/), [McCarthy Tetrault](https://www.mccarthy.ca/en/insights/blogs/techlex/moffatt-v-air-canada-misrepresentation-ai-chatbot) (search summaries)
- Commentators note that the lack of any disclaimer or statement that written policy takes precedence was a factor. — [ABA/McCarthy summaries above](https://www.mccarthy.ca/en/insights/blogs/techlex/moffatt-v-air-canada-misrepresentation-ai-chatbot)
- Mitigations demonstrated in GOV.UK Chat: scope-limited to published content, source links, accuracy warnings, clarifying questions, jailbreak testing (508 attempts blocked), and human review. — [GDS blog](https://insidegovuk.blog.gov.uk/2026/03/16/5-things-we-learned-testing-gov-uk-chat-an-ai-assistant-for-government)
- Singapore VICA adds human review of knowledge-base content and clustering of unanswerable questions. — [GovInsider](https://govinsider.asia/intl-en/article/is-it-time-to-say-goodbye-to-ask-jamie-inside-govtechs-refresh-of-government-chatbots)
- Bürokratt hands off to a human agent when the bot cannot help. — [Apolitical](https://apolitical.co/en/navigator/case-studies/burokratt-estonia-s-single-network-of-ai-assistants-replacing-dozens-of-separate-agency-chatbots)

### Inferences
- Safety requirements implied by the failures: (1) closed-corpus retrieval with refusal when no source supports an answer; (2) citation of the official page/regulation with each claim; (3) deterministic handling of fees, eligibility and deadlines rather than free generation; (4) consistent answers (NYC's variance was itself a defect), so test with repeated queries; (5) escalate to human for personal-account, legal-interpretation and low-confidence cases; (6) log and audit answers, since the operator is liable even for generated output.
- Disclaimers alone are insufficient (NYC kept the bot online with disclaimers and still faced removal).

### Gaps
- Did not fetch the full CRT decision or the Markup articles; details come from search summaries of those and secondary sources.
- Other incidents (e.g. Australian Robodebt-style automation, other government bot failures) not researched.

## Q4. Sri Lanka specifics: digital government landscape and PDPA No. 9 of 2022

### Takeaway
Sri Lanka has digital building blocks (GIC 1919, GovPay, government cloud, the upcoming MOSIP-based SL-UDI) but I found no deployed Sinhala/Tamil government LLM chatbot. The PDPA's controller provisions (Part I and Part III) commence on 1 January 2027, which will apply to a citizen-document agent launched around then.

### Cited Findings

**PDPA No. 9 of 2022**
- Commencement: Extraordinary Gazette No. 2498/16 (22 July 2026) appoints 1 January 2027 for Sections 2 and 3, Part I (processing) and Part III (controllers and processors: DPOs, breach notification, DPIAs, controller-processor contracts, cross-border transfers). — [FT.lk](https://www.ft.lk/front-page/Data-protection-compliance-regime-takes-effect-on-1-Jan-2027/44-795776)
- One analysis says Part II (data subject rights) is not in that order and Part VII (penalties) was not brought into force. Part IV status is described inconsistently. — [Daily Mirror](https://www.dailymirror.lk/breaking-news/Legal-experts-flag-unique-compliance-landscape-in-staggered-PDPA-rollout/108-346685) (search summary; UNVERIFIED). A different snippet claimed Parts I, II, III and VII took effect on 18 Sep 2025; this conflicts with the FT.lk report and is not accepted here.
- Amendment Act No. 22 of 2025 changes section 1 so the remaining provisions commence on Minister-appointed dates, and it defines "public authority". — [Amendment Act](https://dpa.gov.lk/acts/22-2025_E_251104_201549.pdf) (search summary; not read)
- Controller obligations: specified, explicit and legitimate purpose; data adequate, relevant and limited; accuracy; limited retention; technical and organisational integrity/security measures (encryption, pseudonymisation, access controls); transparency; accountability via a Data Protection Management Programme with processing records; breach reporting to the DPA and affected data subjects. — [WilmerHale](https://www.wilmerhale.com/en/insights/blogs/wilmerhale-privacy-and-cybersecurity-law/20220330-sri-lanka-becomes-the-first-south-asian-country-to-pass-comprehensive-privacy-legislation)
- Data subject rights: access, rectification, erasure, withdrawal of consent and objection; controllers have 21 business days to respond; appeals go to the DPA (draft regulation). — [WilmerHale](https://www.wilmerhale.com/en/insights/blogs/wilmerhale-privacy-and-cybersecurity-law/20220330-sri-lanka-becomes-the-first-south-asian-country-to-pass-comprehensive-privacy-legislation), [DPA draft appeals regulation](https://dpa.gov.lk/guid/DPA%20-%20Draft_Appeals%20Regulation.pdf) (snippet)
- DPO required under certain conditions; Sri Lankan public authority controllers may transfer data abroad only under an Adequacy Analysis, while private controllers have additional exceptions (consent, contract). — [WilmerHale](https://www.wilmerhale.com/en/insights/blogs/wilmerhale-privacy-and-cybersecurity-law/20220330-sri-lanka-becomes-the-first-south-asian-country-to-pass-comprehensive-privacy-legislation)
- Penalty up to LKR 10 million per non-compliance (per WilmerHale; later amendments may change this). — [WilmerHale](https://www.wilmerhale.com/en/insights/blogs/wilmerhale-privacy-and-cybersecurity-law/20220330-sri-lanka-becomes-the-first-south-asian-country-to-pass-comprehensive-privacy-legislation)
- Scope: processing wholly or partly in Sri Lanka, or by controllers/processors domiciled or resident there. — [DLA Piper](https://dlapiperdataprotection.com/index.html?c=LK&t=law) (snippet)
- The DPA issued Circular 01/2026 (7 Aug 2026) for public-sector institutions on governance/DPO matters. Contents could not be read. — [DPA circular](https://dpa.gov.lk/media/DPA_Circular_012026_E.pdf)

**Digital government context**
- GovPay: launched Feb 2025; one industry report cites 260,773 digital payments, 277 institutions, 4,067 citizen services. — [ACCA AB Magazine](https://abmagazine.accaglobal.com/content/abmagazine/global/articles/2026/may/public/sri-lanka-s-govpay-reaps-rewards.html), [ICTA GovPay](https://icta.lk/projects/digitalizing-government/government-digital-payment-platform-govpay) (snippet; figures UNVERIFIED)
- SL-UDI: MOSIP-based national digital ID, Indian-grant funded. Targets slipped from early 2026 to Q3/Q4 2026; September 2026 reporting says a phased pilot starting with government employees, with a funding gap for full rollout. Production launch not confirmed. Hosted on government cloud secured via the "LGC 2.5" procurement completed Oct 2025. Existing NICs remain valid for 3 to 5 years. — [Biometric Update](https://www.biometricupdate.com/202609/sri-lanka-targets-year-end-digital-id-pilot-as-funding-talks-with-india-continue), [Sunday Times](https://www.sundaytimes.lk/260208/business-times/new-id-to-reach-citizens-by-q3-2026-powering-digital-economy-630600.html), [ICTA SLUDI](https://www.icta.lk/projects/digital-government/sludi) (snippets)
- ICTA reported a planned "Super App" for public services. — [FT.lk](https://www.ft.lk/front-page/ICTA-to-launch-digital-Super-App-to-revolutionise-access-to-public-services/44-779011) (snippet; contents unread)

### Inferences
- A citizen-document agent processing NIC numbers, certificates or tax data falls under Part I and Part III from 1 Jan 2027: it needs a defined purpose, minimisation, a DPO (if conditions are met), DPIA, breach-notification process, processor contracts, and an Adequacy Analysis check before sending data to foreign LLM providers (a public authority controller restriction). This implies hosting in-country or on the government cloud, or using only approved jurisdictions. This is my legal reading, not legal advice; verify with the Act text.
- Automated decision-making and special-category provisions could not be verified from retrieved text; treat as open questions.
- Because SL-UDI is not yet live, strong in-chat identity verification (comparable to India's Aadhaar-OTP) is unavailable. Interim designs would need other verification methods.

### Gaps
- Could not read the Act text (documents.gov.lk URL returned 404 on fetch) or DPA Circular 01/2026 (PDF unparsed). Section numbers for rights, DPIA triggers, special categories and automated decisions are therefore not given.
- No source found on a Sinhala/Tamil government chatbot or Sri Lankan government LLM deployment. ICTA/GovTech Sri Lanka chatbot projects not found.
- "LGC" found only as "LGC 2.5" government cloud procurement (Oct 2025), via a Biometric Update summary; no primary ICTA source retrieved. No separate "Colombo Government Cloud" source found.
- Conflicting dates for PDPA part commencement across sources; the FT.lk report of the Gazette (22 Jul 2026) is the most authoritative retrieved, but the Gazette itself was not read.
