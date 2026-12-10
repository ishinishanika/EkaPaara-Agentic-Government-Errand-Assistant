# Sinhala and Tamil language technology for a voice and text assistant

Research date: 2026-12-10. Coverage note: roughly 20 search/fetch calls. Several primary sources (Whisper paper appendix, Vistaar tables, MMS paper, Gemini audio docs, Bhashini pricing, IndicTrans2 tables) could not be extracted, so those numbers are listed under Gaps. Claims marked UNVERIFIED come from my background knowledge, not a fetched source.

## 1. Speech-to-text (ASR): realistic WER, free tiers, WhatsApp voice-note handling

### Takeaway
No source gave a clean, neutral WER for Whisper large-v3, Gemini, Chirp or MMS on Sinhala voice notes. Published Sinhala numbers are poor to moderate: zero-shot Whisper is roughly 35-45% WER on FLEURS-Sinhala, and fine-tuned models reach about 15-29%. Tamil is better served, and Google Chirp 2/3 and AI4Bharat IndicConformer both list Tamil. Treat any WER below 20% for Sinhala WhatsApp audio as unlikely without fine-tuning or a domain-limited vocabulary. Plan to measure on your own recordings.

### Cited Findings
- A 2026 critical review of Sinhala ASR puts zero-shot Whisper at roughly 35-45% WER on FLEURS-Sinhala depending on model size, and Whisper-medium fine-tuned on OpenSLR-52 at 15-25%. The review also says the fine-tune values are community-reported and not peer-reviewed. It says MMS more than halves Whisper's average WER on the 54 FLEURS languages both support, but warns against reading that as a Sinhala-specific result, and notes MMS training data is formal religious reading that may transfer poorly to conversational speech. I got these figures from a search summary, not the PDF text, so confirm them in the paper. — [arXiv 2610.05681](https://arxiv.org/pdf/2610.05681)
- The same review cites a best supervised Sinhala result of 23.38% WER. — [arXiv 2610.05681](https://arxiv.org/pdf/2610.05681)
- Community Whisper-medium Sinhala fine-tune: about 28.7% WER on its own eval split (not FLEURS). — [seniruk/whisper-medium-si](https://huggingface.co/seniruk/whisper-medium-si)
- Whisper-tiny Sinhala fine-tune: about 93% WER, so tiny is unusable. — [Ransaka/whisper-tiny-sinhala-20k](https://huggingface.co/Ransaka/whisper-tiny-sinhala-20k/raw/main/README.md)
- A Sinhala banking-domain thesis reports 22.39% WER after fine-tuning Whisper on a private dataset. — [UCSC thesis](https://dl.ucsc.cmb.ac.lk/jspui/bitstream/123456789/5012/1/2020%20MCS%20089.pdf)
- Older end-to-end Sinhala ASR (2021): 28.55% WER. — [ICON 2021](https://aclanthology.org/2021.icon-main.26)
- Tamil Whisper-large-v3 zero-shot on FLEURS Tamil (586 utterances): 48.58% WER, 13.75% CER. This comes from a competitor fine-tune's model card, so it is not neutral. — [tamilnlpSLIIT/whisper-ta](https://huggingface.co/tamilnlpSLIIT/whisper-ta)
- Another Tamil large-v3 fine-tune card reports a zero-shot large-v3 CER of 12.04% on FLEURS and 37.27% WER for its own model. These conflict with the 48.58% figure above, probably because of different normalization. — [BuzzASR/tamil](https://huggingface.co/BuzzASR/tamil)
- Fine-tuned Tamil Whisper: small model 15.0% WER and medium model 6.97% on FLEURS ta_in, per model cards (unverified quality, self-reported). — [steja/whisper-small-tamil](https://huggingface.co/steja/whisper-small-tamil/blob/main/README.md), [tamilnlpSLIIT/whisper-ta](https://huggingface.co/tamilnlpSLIIT/whisper-ta)
- Whisper's reported WER for Tamil and other South/Southeast Asian languages is flattered by its text normalizer, which breaks Indic words into consonant sequences. Deepgram estimates about 30% understatement. Compare numbers only with identical normalization. — [Deepgram](https://deepgram.com/learn/how-openai-s-text-normalization-hides-whisper-s-true-word-error-rate-for-south-asian-and-southeast-asian-languages)
- Google Cloud Speech-to-Text V2: Sinhala (si-LK) is supported only by `chirp` and `chirp_2` (regions asia-southeast1 and europe-west4). Tamil (ta-IN) is supported by `chirp`, `chirp_2`, `chirp_3`, and `long`/`short` (global). I did not find ta-LK in the first 100k characters of the page. — [Google Cloud language support](https://docs.cloud.google.com/speech-to-text/docs/speech-to-text-supported-languages)
- AI4Bharat IndicConformer (600M multilingual) lists Tamil but not Sinhala. License is MIT, input is 16 kHz mono, and it offers CTC and RNNT decoding. The card says Indic-Transcribe (25 languages) is recommended over it. The only WER on the card is 13.2 for Hindi on Vaani. Access needs a Hugging Face login and agreement. — [HF model card](https://huggingface.co/ai4bharat/indic-conformer-600m-multilingual)
- IndicWhisper is Whisper fine-tuned on Vistaar training data. It has the lowest WER on 39 of 59 Vistaar benchmarks across 12 Indian languages (Tamil among them), with an average 4.1 WER reduction versus baselines. Per-language Tamil numbers could not be extracted. Sinhala is not an Indian language and is not covered. — [Vistaar, arXiv 2305.15386](https://arxiv.org/abs/2305.15386)
- Gemini transcription: Google's own claims cover 85+ languages with 5.04% non-streaming WER on FLEURS for a set of top languages. Sinhala and Tamil are not named in the excerpts I saw, so those numbers do not apply to them. — [DeepMind Gemini audio](https://deepmind.google/models/gemini-audio/ai-transcription/)
- Commercial Indic ASR for reference: Sarvam lists ASR at Rs 1.25 to 1.5 per minute, and the two Sarvam pages disagree. Sarvam covers Indian languages (Tamil yes; Sinhala not seen). — [Sarvam pricing](https://docs.sarvam.ai/api-reference-docs/getting-started/pricing), [Sarvam STT](https://www.sarvam.ai/speech-to-text)

### Inferences
- For Sinhala voice notes, realistic expectations are about 25-45% WER zero-shot (Whisper-class) and possibly better with Chirp 2 or Gemini. That is an inference: I found no source that benchmarks Chirp or Gemini on Sinhala. Run a 50-100 clip local test before committing.
- WhatsApp voice notes are Opus-in-OGG, mono, usually 16-48 kHz with heavy compression and background noise. Expect extra degradation versus clean read-speech benchmarks. All the benchmark numbers above are from read or clean speech, so they are likely optimistic.
- For Tamil, IndicConformer (free, MIT, self-hostable) and Chirp 2/3 are the strongest candidates. For Sinhala, the choices are Chirp 2, Gemini audio, MMS-1b-all (UNVERIFIED that it lists Sinhala; I believe it covers 1,100+ languages), and fine-tuned community Whisper-medium.
- A sensible architecture is to convert OGG/Opus to 16 kHz mono WAV with ffmpeg, then send it to a primary ASR. Show the transcript back to the user for confirmation, which mitigates ASR error on a government-errand flow.
- Free-tier options: self-hosted Whisper, MMS and IndicConformer cost nothing but need a GPU or slow CPU. Gemini API has a free tier (UNVERIFIED for current limits; docs fetch failed). Google Cloud STT has a free monthly allowance (UNVERIFIED; check pricing page).

### Gaps
- No neutral, current Whisper large-v3/v2 FLEURS WER for Sinhala or Tamil (the Whisper paper appendix could not be extracted).
- No published Sinhala or Tamil WER for Gemini audio, Google Chirp 2/3, or Meta MMS-1b-all from a fetched primary source.
- No WER measured on WhatsApp Opus/OGG audio for any option.
- Gemini API audio format support (audio/ogg), file limits and free-tier limits: fetch failed (redirect to aistudio.google.com/docs/audio-understanding was not followed).
- Bhashini ASR pricing, rate limits, Sinhala coverage: not found. Bhashini focuses on 22 Indian languages, so Sinhala is unlikely (UNVERIFIED).
- Whether Chirp 3 supports si-LK: the page excerpt showed it only for Tamil.

## 2. Intent understanding without an LLM (classifiers, rules, data and effort)

### Takeaway
For a closed set of government errand intents, rules plus a small fine-tuned classifier are feasible and likely more reliable than a general LLM for Sinhala. Published Sinhala text classification baselines exist (SinBERT, XLM-R, SinLlama), but I found no public Sinhala or Tamil intent-detection dataset or accuracy, so you would need to collect your own examples.

### Cited Findings
- SinBERT (small and large RoBERTa-based Sinhala models) was evaluated on four classification tasks (sentiment, news category, 9-class news source, 4-class writing style), not intent. XLM-R was the best multilingual model that includes Sinhala. — [BERTifying Sinhala, arXiv 2208.07864](https://arxiv.org/abs/2208.07864)
- SinLlama (Llama-3-8B with Sinhala tokenizer, continual pretraining on 10.7M sentences / 304M tokens) F1 after fine-tuning: writing style 58.9, news category 86.4, sentiment 72.5. Without fine-tuning SinLlama scored below the Llama-3-8B base on all three tasks (e.g. news category 15.6 versus 19.0). Fine-tuned Llama-3-8B base reached 61.1 on news category and 59.4 on sentiment. — [SinLlama, arXiv 2508.09115](https://arxiv.org/html/2508.09115v3)
- SINHALA-GLUE, a nine-task Sinhala benchmark with new Sinhala transformers, appeared at ACL 2025 (I did not read its results). — [ACL 2025 long.422](https://preview.aclanthology.org/ingestion-acl-25/2025.acl-long.422.pdf)
- Earlier Sinhala chatbots used RASA NLU for intent identification (theses, no figures extracted). — [UCSC 2015 thesis](https://dl.ucsc.cmb.ac.lk/jspui/bitstream/123456789/4374/1/2015MCS042.pdf)

### Inferences
- Effort estimate (inference, not sourced): a keyword/regex layer over normalized text (including Sinhala and Tamil Unicode normalization plus a Romanized-variant lexicon) can cover the top intents in a day or two. A fine-tuned XLM-R or bge-m3 embedding + logistic regression/kNN classifier needs on the order of 30-100 labelled utterances per intent across Sinhala, Tamil and romanized variants. Low-count few-shot embedding matching is a cheap middle path.
- Rules degrade on ASR errors and agglutinative morphology (suffix variation), so match on stems or character n-grams and fall back to embedding similarity or an LLM when confidence is low.

### Gaps
- No Sinhala or Tamil intent-classification dataset with reported accuracy was found.
- No Tamil-specific classifier benchmark was fetched (Tamil models such as IndicBERT/MuRIL/IndicBART were not researched in this pass).

## 3. LLM ability and weaknesses in Sinhala and Tamil; mitigation

### Takeaway
Frontier closed models are usable for Sinhala but far from reliable: on SinhalaMMLU Claude 3.5 Sonnet scores 67.65% and GPT-4o 62.95%, falling to about 39% on culturally grounded questions, while open models are near chance. Romanized Sinhala is much harder for models than Unicode. I found no equivalent Tamil benchmark in this pass.

### Cited Findings
- SinhalaMMLU (7,000+ questions, zero-shot average accuracy): Claude-3.5-Sonnet 67.65, GPT-4o 62.95, Claude-3-haiku 42.14, Qwen2.5-72B-chat 41.18, most Llama/Mistral/aya models about 22-26 (near chance for four options). Gemini was not evaluated. — [SinhalaMMLU, arXiv 2509.03162](https://arxiv.org/html/2509.03162v1)
- On culturally grounded questions Claude 3.5 Sonnet fell to 39.43% and GPT-4o to 39.12%. Few-shot prompting was inconsistent, and negation lowered Claude's score (58.36 versus 67.66). — [SinhalaMMLU](https://arxiv.org/html/2509.03162v1)
- Unicode versus romanized Sinhala: perplexity is far higher for romanized text in nearly all models (e.g. Mistral-Nemo 2.19 versus 105.35). Among closed models rated on 50 completions by a single rater, Gemini 1.5 Pro and DeepSeek were best on Unicode, and Claude-3.5-Sonnet was best on romanized. Models often struggled with subject-verb agreement. — [arXiv 2601.14958](https://arxiv.org/html/2601.14958v1)
- Code-mixed romanized Sinhala: SinMix2Mono (EAMT 2026) provides a 2,549-sentence golden test set for code-mixed romanized Sinhala transliteration and translation, validated by three annotators. A related resource paper (Swa-bhasha Resource Hub) notes LLM transliteration was good overall but erred on complex code-mixed lexical patterns and named entities. — [EAMT 2026](https://aclanthology.org/2026.eamt-1.10/), [arXiv 2507.09245](https://arxiv.org/pdf/2507.09245)
- Singlish (Singapore English, not Sri Lankan) is unrelated to Sinhala code-mixing and appeared in results: ChatGPT reached up to 96% success generating it, while Flan-T5-XXL and BLOOMZ were near zero. Do not confuse it with Sri Lankan "Singlish" (romanized Sinhala). — [arXiv 2303.13592](https://arxiv.org/pdf/2303.13592)

### Inferences
- Mitigations that follow from the evidence: (1) keep a human-verified glossary of government terms (office names, form names, fees, document names) in Sinhala, Tamil and English and inject it into prompts; (2) ground answers in retrieved, human-verified official text rather than generated translations; (3) use templated, pre-translated response strings for high-stakes content (fees, deadlines, eligibility); (4) confirm extracted entities with the user in-channel; (5) normalize or transliterate romanized input to Unicode before intent matching; (6) test with native-speaker review.
- Claude and GPT-4o are the strongest Sinhala options measured; the benchmark is on older model generations (Claude 3.5), so current models may differ (UNVERIFIED).

### Gaps
- No 2026-generation (Claude 4.x/5, Gemini 2.5/3) Sinhala or Tamil benchmark was found.
- No Tamil LLM benchmark or Tanglish evaluation was found. Tamil-specific models (e.g. Tamil-Llama, IndicBERT) were not researched.
- Claude audio input: not verified (UNVERIFIED that the Claude API accepts audio; I did not check). Claude vision for Sinhala/Tamil script reading: no source found.

## 4. Translation

### Takeaway
Sinhala is supported by NLLB-200 (and reportedly IndicTrans2's family does not natively cover Sinhala as a core language, but one 2025 paper lists it). I could not extract comparable chrF++ numbers, so quality for Sinhala-Tamil-English translation remains unmeasured here.

### Cited Findings
- NLLB-200 was evaluated on FLORES-200, which includes Sinhala and Tamil. — [NLLB, arXiv 2207.04672](https://arxiv.org/pdf/2207.04672)
- IndicTrans2 targets the 22 scheduled Indian languages (Tamil included). A 2025 paper (CorIL) lists Sinhala among supported languages, which conflicts with my expectation that Sinhala is not one of the 22. Check before relying on it. — [IndicTrans2, arXiv 2305.16307](https://arxiv.org/pdf/2305.16307), [CorIL, arXiv 2509.19941](https://arxiv.org/pdf/2509.19941)
- Sinhala-Tamil chrF++ on Flores+ devtest is around 33-36 for XLM-R-based systems in one paper (not NLLB or IndicTrans2). — [arXiv 2501.05700](https://arxiv.org/pdf/2501.05700)

### Inferences
- Translation chrF++ of about 33-36 for Sinhala-Tamil is poor, which supports pivoting through English and using human-verified canned translations for official content.

### Gaps
- No NLLB versus IndicTrans2 versus LLM chrF++ comparison for si-en and ta-en. No Bhashini translation API terms.

## 5. OCR for Sinhala and Tamil scripts

### Takeaway
Google Cloud Vision / Document AI is best or near-best on Tamil, and Tesseract is acceptable for clean Sinhala but weak on Tamil and on real scans. Fine-tuned VLM-style OCR beat Document AI on real Sinhala.

### Cited Findings
- Synthetic, clean black-on-white text (Table 1): Sinhala CER/WER - Cloud Vision 0.0619/0.0767, Document AI 0.0610/0.0758, Tesseract 0.0702/0.1489, Subasa OCR 0.0761/0.1799, Surya 0.0076/0.0261, EasyOCR unsupported. Tamil CER/WER - Cloud Vision 0.0079/0.1204, Document AI 0.0078/0.1198, Tesseract 0.0780/0.6145, EasyOCR 0.1172/0.2876, Surya 0.1392/0.6500. Tesseract 5.5.0 LSTM was used. — [arXiv 2507.18264v2](https://arxiv.org/html/2507.18264v2) (RANLP 2025: [ACL](https://aclanthology.org/2025.ranlp-1.56))
- Real-world degraded Sinhala (202 samples): Document AI CER 2.06%, Tesseract v5 10.69%, fine-tuned LightOnOCR-2-1B 1.05%. The abstract-level numbers differ from the synthetic ones, and I only saw them in a search summary. — [arXiv 2606.29378](https://arxiv.org/pdf/2606.29378)

### Inferences
- For phone photos of Sri Lankan government forms, use Google Cloud Vision or Document AI (paid, with a free monthly allowance - UNVERIFIED) for Tamil, and Cloud Vision or a multimodal LLM for Sinhala. Tesseract (free, tessdata sin/tam) is a fallback only for clean scans. Photo quality (skew, shadows, stamps) will dominate error.

### Gaps
- No OCR numbers for Gemini, Claude or GPT vision on Sinhala or Tamil. No handwriting benchmarks.

## 6. Embeddings and RAG retrieval for Sinhala and Tamil

### Takeaway
No direct Sinhala or Tamil retrieval benchmark of bge-m3 versus multilingual-e5 was found. Indirect evidence favours bge-m3 for long Sinhala text, and it covers all 12 Indic languages in one benchmark.

### Cited Findings
- On 300 Sri Lankan parliamentary speeches (trilingual, topic modelling not retrieval), bge-m3 was selected and multilingual-e5-large was flagged as collapsed (anisotropy 0.909); the 512-token limit would truncate about 35-40% of speeches. — [arXiv 2608.20365](https://arxiv.org/pdf/2608.20365)
- On a 12-Indian-language persona/instruction retrieval benchmark, E5-Large-Instruct had the best monolingual score, bge-m3 led reverse retrieval, and both cover (almost) all languages. Tamil's inclusion is assumed, not confirmed. — [arXiv 2601.10205](https://arxiv.org/pdf/2601.10205)
- MMTEB retrieval aggregate: multilingual-e5-large-instruct 57.12, bge-m3 55.59 (cross-language averages, not Sinhala/Tamil). — [SEA-BED / MMTEB discussion, arXiv 2508.12243](https://arxiv.org/pdf/2508.12243)

### Inferences
- bge-m3 (8k context, dense plus sparse) is the safer default for chunked government documents. Build a small gold set of 50-100 real queries in Sinhala, Tamil and romanized form and measure recall@5 before trusting either model.

### Gaps
- No MIRACL/MTEB-style Sinhala or Tamil retrieval numbers; no tests on romanized queries.

## 7. Code-mixing (Singlish/Tanglish) and free/hackathon feasibility

### Takeaway
Romanized and code-mixed Sinhala is a real, measured weakness (perplexity roughly 30-50x worse), and I found no Tanglish benchmark. Best practice is to normalize or transliterate first and keep human-verified fallbacks.

### Cited Findings
- See Section 3 for romanized-Sinhala results and SinMix2Mono. — [arXiv 2601.14958](https://arxiv.org/html/2601.14958v1), [EAMT 2026](https://aclanthology.org/2026.eamt-1.10/)
- Sarvam lists a Tamil STT product (paid, per-minute). — [Sarvam Tamil](https://www.sarvam.ai/apis/speech-to-text/tamil)
- Bhashini hosts 300+ AI models and a Tamil ASR model is listed on AIKosh under CC BY 4.0. API terms and pricing were not found. — [Microsoft Bhashini page](https://www.microsoft.com/en-in/aifirstmovers/bhashini), [AIKosh](https://aikosh.indiaai.gov.in/home/models/details/spring_lab_tamil_streaming.html)

### Inferences
- Hackathon-cheap stack: ffmpeg (OGG/Opus to 16 kHz WAV) -> Chirp 2 or Gemini audio or self-hosted MMS/Whisper-medium fine-tune (Sinhala) and IndicConformer or Chirp 2/3 (Tamil) -> keyword rules + bge-m3 kNN -> LLM only for low-confidence cases and drafting, with glossary-grounded canned responses. Free tiers need verification of current limits.

### Gaps
- No Tanglish (Tamil-English) benchmark or Tamil-Sinhala code-mixing study found.
- Current free-tier limits for Gemini API, Google Cloud STT/Vision, and Bhashini were not verified.
