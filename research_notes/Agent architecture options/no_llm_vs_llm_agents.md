# Goal-driven agents without an LLM vs with an LLM

## Q1. By the classic definition, is a rule-based/state-machine system with tools an "agent"? What would practitioners call it today?

### Takeaway
Yes under the classic literature (Russell & Norvig, Wooldridge & Jennings): "agent" is defined by perceiving/acting, autonomy, reactivity and pro-activeness, not by any LLM. In current industry usage, however, "agent"/"agentic AI" is increasingly defined as LLM-driven, and a rule/FSM system with tools is called a "workflow" (Anthropic) or "deterministic automation" (OpenAI), and analysts warn against relabelling it "agentic" ("agent washing").

### Cited Findings
- Russell & Norvig: an agent "perceives its environment through sensors and acts upon that environment through actuators"; a rational agent picks the action expected to maximise its performance measure. Their taxonomy: simple reflex (condition-action rules), model-based reflex, goal-based, utility-based, learning agents. A thermostat is the textbook simple reflex agent. (Secondary summary of AIMA; I did not fetch AIMA itself.) — [Wikipedia: Intelligent agent](https://en.wikipedia.org/wiki/Intelligent_agent)
- Wooldridge & Jennings (1995) "weak notion of agency": a hardware or (usually) software system with (1) autonomy (operates without direct human intervention, controls its own actions/state), (2) social ability (interacts with other agents/humans via an agent communication language), (3) reactivity (perceives environment and responds in a timely way), (4) pro-activeness (goal-directed, takes initiative). No learning or LLM required. — [Wooldridge, Intelligent Agents: Theory and Practice, section 3.1](https://www.cs.ox.ac.uk/people/michael.wooldridge/pubs/ker95/subsubsectionstar3_1_1_1.html); paper listing: [Cambridge KER](https://www.cambridge.org/core/journals/knowledge-engineering-review/article/abs/intelligent-agents-theory-and-practice/CF2A6AAEEA1DBD486EF019F6217F1597)
- BDI (Belief-Desire-Intention) is the canonical symbolic goal-driven agent architecture: beliefs = information about environment/self, goals/desires = states to achieve, intentions = commitments to goals; origin in Bratman's philosophy; languages/lineage PRS, AgentSpeak(L), Jason, 3APL. — [de Silva, Meneguzzi, Logan, BDI Agent Architectures: A Survey (IJCAI 2020)](https://www.ijcai.org/proceedings/2020/684); lineage per [AAMAS journal survey](https://link.springer.com/content/pdf/10.1007%2Fs10458-020-09453-y.pdf)
- A 2025 survey on ML in BDI agents notes many LLM-agent surveys neglect mentalistic abstractions like BDI, which it argues are essential for reliable, trustworthy agents; covers LLM+BDI integration. — [arXiv 2510.20641](https://arxiv.org/pdf/2510.20641)
- Anthropic's industry definitions: "Workflows are systems where LLMs and tools are orchestrated through predefined code paths. Agents ... are systems where LLMs dynamically direct their own processes and tool usage." (Both terms are explicitly about LLMs; a purely non-LLM system falls outside both and is just classical software.) — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- OpenAI: "Agents are systems that independently accomplish tasks on your behalf"; an agent "uses an LLM to manage workflow execution and make decisions" with tools within guardrails. "Otherwise, a deterministic solution may suffice." — [OpenAI, A practical guide to building agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/)
- Google Cloud: AI agents are "software systems that use AI to pursue goals and complete tasks on behalf of users", showing reasoning, planning, memory and a level of autonomy; agents contrasted with less-autonomous assistants. (Search-result paraphrase; page not fetched in full.) — [Google Cloud: What is an AI agent?](https://cloud.google.com/discover/what-are-ai-agents)
- Gartner "agent washing" (June 2025): vendors relabel assistants, RPA and chatbots as agentic; only ~130 of thousands of vendors judged real; >40% of agentic AI projects predicted cancelled by end of 2027 (costs, unclear value, risk controls). Analysts said simple rule-based automation is often mislabelled agentic. — [ITPro, citing Gartner](https://www.itpro.com/technology/artificial-intelligence/agentic-ai-tools-gartner-agent-washing); [Gartner May 2026 supply-chain release](https://gartner.com/en/newsroom/press-releases/2026-05-20-gartner-warns-of-agent-washing-risks-in-supply-chain-planning-technology-market) says agent washing relabels conventional automation as agentic and that traditional automation remains well suited to repetitive low-complexity tasks (via search summary; Gartner primary page for the 2025 release returned HTTP 403).

### Inferences
- A rule/FSM/BDI system that perceives user input, holds state, pursues a goal and calls tools meets the classical "agent" definition (a goal-based agent in R&N terms). Today a judge would more likely call it a "deterministic workflow/automation" or "rule-based chatbot", and might regard "agentic" labelling as agent washing. Safe wording for a deliverable: "goal-driven agent in the classical (AIMA/Wooldridge) sense; not an LLM agent".
- Under Anthropic's taxonomy, a non-LLM FSM is neither workflow nor agent; if an LLM is used only for language understanding inside fixed code paths, it is a "workflow".

### Gaps
- Did not read AIMA or Wooldridge's book directly; R&N content is via Wikipedia summary.
- Gartner 2025 primary press release not retrievable (403); relied on ITPro and search summaries.
- Google's exact "agentic AI" definition page not fetched in full.

## Q2. What do Rasa (CALM vs classic NLU+rules/stories), Dialogflow, Botpress etc. do, and how do they combine LLMs and deterministic flows?

### Takeaway
All major conversational platforms have converged on the same hybrid: deterministic flows own business logic, an LLM (optionally replaceable by classic NLU) interprets language and picks which flow/slot to act on. Rasa CALM is the clearest statement: "The LLM interprets what the user wants. The logic decides what happens next."

### Cited Findings
- Rasa classic: NLU components (e.g. DIET, a multi-task intent classifier + entity extractor) classify each message; separate dialogue policies (rules, stories, TED machine-learned policy) choose the next action; highest-confidence policy prediction wins. — [DIET docs](https://rasa.com/docs/rasa/reference/rasa/nlu/classifiers/diet_classifier); [policies (3.x legacy)](https://legacy-docs-oss.rasa.com/docs/rasa/policies/)
- Rasa CALM: three stages: dialogue understanding (LLM turns message + context into commands), dialogue management (deterministic execution of flows, patterns, custom actions, RAG), response rendering (templated by default; optional LLM rephraser). The LLM "doesn't guess your business logic". — [Rasa CALM concepts](https://rasa.com/docs/learn/concepts/calm)
- Commands include start flow, cancel flow, clarify, set/correct slot, chitchat, knowledge answer, human handoff; the LLM "cannot create new workflows or generate responses beyond what has already been designed". — [Rasa dialogue understanding](https://rasa.com/docs/learn/concepts/dialogue-understanding)
- Rasa flows are YAML step lists (`collect` steps for slot filling, `next`/`if`/`else` branching, `link`/`call`), business logic written by developers. — [Rasa flows reference](https://rasa.com/docs/reference/primitives/flows/)
- Rasa lets you use NLU instead of an LLM for understanding, or both, choosing per flow; NLU-only limits commands to `set slot` and `start flow` and loses conversation patterns; NLU suits teams that cannot use LLMs and offers lower cost/latency. — [Rasa dialogue understanding](https://rasa.com/docs/learn/concepts/dialogue-understanding)
- Rasa's comparison: NLU bots classify the last message alone, depend on big dialogue trees that break when users deviate, and accuracy falls as intents overlap; but are very cheap, low latency and easy to debug. CALM costs more than NLU but is designed to use smaller fine-tuned models. (Vendor framing.) — [Rasa CALM concepts](https://rasa.com/docs/learn/concepts/calm)
- Rasa criticises ReAct-style LLM agents for putting understanding and action in one LLM step so business logic in prompts yields inconsistent on-the-fly decisions; blog claims up to 77.8% cost reduction vs a LangGraph setup (vendor benchmark, unverified). — [Rasa docs](https://rasa.com/docs/rasa-pro/calm); [Rasa blog](https://rasa.com/blog/cutting-ai-assistant-costs-the-power-of-enhancing-llms-with-business)
- Rasa researchers' paper: LLM translates conversation into a domain-specific language executed deterministically; handles complex dialogues hard for NLU systems. — [arXiv 2402.12234](https://arxiv.org/pdf/2402.12234v1.pdf)
- Dialogflow CX / Conversational Agents: generative Playbooks (LLM prompt built per turn from playbook + runtime data) alongside deterministic Flows; playbooks can defer to flows and flows to playbooks; docs say flow-based design takes more design time but suits agents needing explicit control over responses. Playbooks do not support DTMF. — [Dialogflow CX playbooks](https://docs.cloud.google.com/dialogflow/cx/docs/concept/playbook); [search summary of flow vs generative](https://docs.cloud.google.com/dialogflow/cx/docs/concept/generative)
- Botpress: Standard Nodes run cards in fixed top-to-bottom order (deterministic); Autonomous Node uses LLM + instructions to decide actions (KB, web search, workflow transitions); guidance is to hand off from Autonomous Node to a structured workflow when full control of outputs is needed. — [Botpress nodes docs](https://botpress.com/docs/studio/concepts/nodes/introduction/); [Autonomous Node](https://botpress.com/docs/studio/concepts/nodes/autonomous-node/)

### Inferences
- A non-LLM EkaPaara-style assistant maps cleanly onto "Rasa classic" or "CALM with NLU-only": flows + slot filling + intent classifier, with understanding being the weak point.
- The recurring design: LLM as a constrained "command/slot extractor" whose output is validated against a fixed schema of flows.

### Gaps
- No independent (non-vendor) evaluation comparing CALM vs NLU accuracy or cost found.
- Multilingual support of Rasa/Dialogflow classic NLU for low-resource languages not verified.

## Q3. Where do non-LLM approaches break, and where do they beat LLMs?

### Takeaway
Non-LLM stacks break at open-ended language, context across turns, off-script questions, and unstructured documents, and they require heavy manual modelling. They win on determinism, cost/latency, auditability and verifiable correctness; the LLM literature itself says LLMs are unreliable at planning and policy-following without external verifiers.

### Cited Findings
- Where classic NLU/trees break: classify one message in isolation, struggle with messages that fit no intent, trees break when users deviate, intent overlap degrades accuracy with scale. — [Rasa CALM concepts](https://rasa.com/docs/learn/concepts/calm)
- Classic planners need formal domain models; hand-writing action models is "difficult, time-consuming, and error-prone", and state spaces explode combinatorially. PDDL/STRIPS and HTN are the standard languages; domain-independent planners solve any problem given a domain model. — [Wikipedia: Automated planning and scheduling](https://en.wikipedia.org/wiki/Automated_planning_and_scheduling)
- OpenAI says agents (LLM) fit tasks with nuanced judgment/exceptions, rule sets too hard to maintain, and heavy reliance on unstructured data such as documents and conversation; otherwise deterministic suffices. — [OpenAI guide](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/)
- Cheap classical NLU: fastText claims accuracy often on par with deep classifiers, trains on >1B words in under 10 minutes on a multicore CPU, classifies 500K sentences over 312K classes in under a minute (authors' claims). — [fastText, arXiv 1607.01759](https://arxiv.org/abs/1607.01759)
- Behaviour trees: hierarchical, modular, reactive control structure that makes synthesis and analysis easier for humans and algorithms; formal/control-theoretic analysis exists. — [Iovino et al. survey, arXiv 2005.05842](https://arxiv.org/abs/2005.05842v2); [Ögren & Sprague](https://ar5iv.labs.arxiv.org/html/2203.13083)
- LLM weaknesses: tau-bench (tool+policy conversational tasks): even strong function-calling agents such as gpt-4o succeed on under half the tasks and pass^8 is below 25% in retail (inconsistency across repeated trials; 2024 models). — [tau-bench, arXiv 2406.12045](https://arxiv.org/abs/2406.12045)
- PlanBench: LLM plan-generation performance "falls quite short, even with the SOTA models" on IPC-style domains (2022). Position paper argues LLMs cannot plan or self-verify and should be paired with external sound verifiers/critics/humans (LLM-Modulo). — [PlanBench arXiv 2206.10498](https://arxiv.org/abs/2206.10498); [Kambhampati et al. arXiv 2402.01817](https://arxiv.org/abs/2402.01817)
- Anthropic: agents cost more, can compound errors, need sandbox testing and guardrails; workflows give predictability and consistency; frameworks can obscure prompts and hinder debugging. — [Anthropic](https://www.anthropic.com/engineering/building-effective-agents)
- OpenAI: layered guardrails including rules-based checks, PII filters, tool risk ratings, output validation; human intervention on exceeded failure thresholds and for sensitive/irreversible/high-stakes actions (cancel orders, large refunds, payments). — [OpenAI guide](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/)
- Rasa: CALM execution is deterministic but the LLM's interpretation remains probabilistic; no quantitative reliability data in the docs (analyst reading of the page). — [Rasa CALM concepts](https://rasa.com/docs/learn/concepts/calm)

### Inferences
- Determinism/auditability: FSM/rules/BDI/planners give fully reproducible traces and can be formally tested; LLM stages yield stochastic traces needing logging of prompts/commands. (General reasoning; not a single cited claim.)
- Cost: rule/NLU path costs near zero per turn; LLM adds per-token cost and latency (Rasa itself concedes this).
- Breaking points for a government errand assistant: free-form multilingual speech (needs ASR + multilingual understanding), unexpected questions (need RAG/LLM or human handoff), document understanding (OCR/layout extraction; classic rules brittle). Plan verification and approval gates are cheap in deterministic code.

### Gaps
- No primary source found quantifying classic NLU performance on multilingual/low-resource or code-mixed input, or rule-based vs LLM document extraction accuracy; no 2026 benchmark updating tau-bench numbers (the cited results are for 2024-era models, so LLM reliability has likely improved).
- No cost-per-conversation figures from neutral sources.

## Q4. What do vendors recommend: workflows vs agents, and when are hybrids standard?

### Takeaway
Every vendor reviewed recommends the simplest solution first, deterministic workflows for well-defined tasks, LLM agents only where flexibility is needed, and hybrids (deterministic control and validation around LLM language handling) with human approval for risky actions.

### Cited Findings
- Anthropic: find "the simplest solution possible", increase complexity only when needed; workflows for well-defined tasks needing predictability; agents for open-ended problems where steps cannot be predicted; workflow patterns: prompt chaining (with programmatic checks), routing, parallelization, orchestrator-workers, evaluator-optimizer; agents pause for human feedback at checkpoints/blockers and use stop conditions such as max iterations. — [Anthropic](https://www.anthropic.com/engineering/building-effective-agents)
- OpenAI: validate that a use case needs an agent, else deterministic suffices; layered guardrails; human oversight for high-risk actions. — [OpenAI guide](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/)
- Rasa: CALM = LLM interpretation + deterministic logic; may mix NLU and LLM per flow. — [Rasa dialogue understanding](https://rasa.com/docs/learn/concepts/dialogue-understanding)
- Google Dialogflow CX: flows for explicit control, playbooks for generative behaviour, interoperable. — [Dialogflow CX playbooks](https://docs.cloud.google.com/dialogflow/cx/docs/concept/playbook)
- Botpress: Standard (deterministic) vs Autonomous (LLM) nodes, hand off to workflows for full control. — [Botpress](https://botpress.com/docs/studio/concepts/nodes/autonomous-node/)
- Research: LLM-Modulo (LLM proposes, external sound verifiers/humans critique) and BDI+LLM integration are the academic counterparts of the hybrid recommendation. — [arXiv 2402.01817](https://arxiv.org/abs/2402.01817); [arXiv 2510.20641](https://arxiv.org/pdf/2510.20641)

### Inferences
- Standard hybrid split: rules/code for exactness (eligibility rules, form schemas, fee math, validation, state machine, permission and approval gates, audit log); LLM for language (multilingual understanding, slot extraction, explanation, document reading), always emitting structured output validated by deterministic code.
- For a "judges" audience: describe a no-LLM build honestly as a classical goal-based agent (BDI/FSM + slot filling + human approval); an LLM-augmented build is best framed as a workflow with LLM understanding (Anthropic "workflow" / Rasa CALM pattern), not a fully autonomous agent.
- A no-LLM version is feasible for a fixed catalogue of errands with typed input; it is not credible for free-form multilingual speech or arbitrary document understanding without other ML components (ASR, OCR, classifiers), which are still non-LLM ML.

### Gaps
- Google's own workflows-vs-agents guidance (e.g., ADK docs, Google agent whitepaper) not retrieved.
- OpenAI guide read via its web page; the PDF was unreadable by the fetch tool.
- No source found specifically on government/public-sector agent deployments; no primary Dialogflow ES/CX intent-classifier docs retrieved for multilingual coverage.
