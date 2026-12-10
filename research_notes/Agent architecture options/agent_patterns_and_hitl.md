# Agent Architectures, Orchestration Patterns and Human-in-the-Loop Gates

Research date: 2026-12-10. Primary docs preferred. Note: some doc pages fetched were summarised by a fetch tool; code-level details should be re-checked against the live docs before implementation.

## 1. What is the minimal reliable agent loop, and how do frameworks implement human approval before irreversible actions?

### Takeaway
The minimal agent is an LLM calling tools in a loop with environment feedback, bounded by stop conditions (max iterations), with optional pauses for humans. Every major framework implements approval the same way: intercept the tool call, persist state, return an "interruption" to the caller, then resume with an approve/reject decision. LangGraph uses `interrupt()` + checkpointer, OpenAI Agents SDK uses `needs_approval` + `RunState`, ADK uses `require_confirmation`, Claude Agent SDK uses a layered permission evaluation ending in `canUseTool`, CrewAI uses `@human_feedback`.

### Cited Findings

#### Core loop and patterns
- Anthropic defines workflows as LLMs and tools orchestrated through predefined code paths, and agents as LLMs that dynamically direct their own process and tool usage; agents are "typically just LLMs using tools based on environmental feedback in a loop". — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- During the loop the agent should obtain "ground truth" from the environment (tool results, code execution) at each step; it can pause for human feedback at checkpoints or blockers; stopping conditions such as a maximum iteration count keep control. Agents carry higher cost and risk of compounding errors, so test in sandboxes with guardrails. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- Anthropic's advice: start by calling LLM APIs directly; frameworks add abstraction that can obscure prompts and responses and make debugging harder; if you use one, understand the underlying code. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- Claude API tool loop: client tools run in your app; Claude returns `stop_reason: "tool_use"` with `tool_use` blocks; your code executes and returns a `tool_result` block in the next user message; the loop repeats until Claude answers. Server tools (web_search, web_fetch, code_execution, tool_search) run on Anthropic's infrastructure. A SDK tool runner can automate the round trip. — [Claude docs, Tool use overview](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
- ReAct (Yao et al., arXiv 2210.03629, Oct 2022; ICLR version v3 Mar 2023) interleaves reasoning traces with task-specific actions; reasoning helps plan/track/revise, actions query external sources. Reported reduced hallucination and error propagation vs chain-of-thought on HotpotQA/FEVER, and absolute success gains of 34% (ALFWorld) and 10% (WebShop) over imitation/RL baselines with one or two in-context examples. — [arXiv 2210.03629](https://arxiv.org/abs/2210.03629)
- Plan-and-Solve prompting (arXiv 2305.04091): first devise a plan splitting the task into subtasks, then execute them; targets missing-step errors of zero-shot CoT; beat zero-shot CoT across ten datasets (tested with GPT-3). This is the academic root of "plan-and-execute" agents. — [arXiv 2305.04091](https://arxiv.org/abs/2305.04091)
- Reflexion (arXiv 2303.11366): agent verbally reflects on feedback from past attempts and stores reflections in an episodic memory buffer, no weight updates; reported 91% pass@1 on HumanEval vs 80% reported for GPT-4. This is the root of reflection/verification loops. — [arXiv 2303.11366](https://arxiv.org/abs/2303.11366)
- Anthropic's five workflow patterns: prompt chaining (with programmatic gate checks between steps), routing, parallelization (sectioning and voting), orchestrator-workers (subtasks not predefined), evaluator-optimizer (generate then critique loop). — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- Anthropic tool-design guidance: build few, high-impact tools rather than wrapping every endpoint; namespace tools; return meaningful context (names rather than cryptic IDs); token-efficient responses with pagination/filtering; error messages that steer the agent; use tool annotations to disclose destructive behaviour. — [Anthropic, Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)
- Anthropic's ACI advice: invest in tool definitions like prompts, use poka-yoke (e.g. requiring absolute file paths fixed model errors). — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)

#### LangGraph (state graph + interrupts)
- `interrupt(value)` inside a node pauses the graph; the value is surfaced to the caller (in `result.interrupts` with `version="v2"`); the graph waits until resumed. A checkpointer must be attached at compile time; `thread_id` in `config["configurable"]` identifies saved state and must be reused to resume. — [LangGraph interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts)
- Resume with `Command(resume=value)`; the value becomes the return value of the `interrupt()` call. Approve/reject pattern: call `interrupt()` before the critical action then route with `Command(goto="proceed" | "cancel")`. — [LangGraph interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts)
- Caveats: the node restarts from the beginning on resume, so code before `interrupt()` re-runs; make pre-interrupt side effects idempotent (upserts, existence checks) or place them after the interrupt; do not wrap `interrupt()` in a bare try/except; keep interrupt order deterministic (resume values matched by position); payloads must be JSON-serialisable; parallel interrupts resume via a map of interrupt IDs to values; static `interrupt_before/after` breakpoints are mainly for debugging, not HITL. — [LangGraph interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts)
- Checkpointers save thread-scoped state snapshots, enabling human-in-the-loop, fault tolerance, time travel and conversation continuity. `InMemorySaver` loses state on restart (testing only); `SqliteSaver` for local dev; `PostgresSaver`/`AsyncPostgresSaver` for production. Checkpoints accumulate, so prune or set retention. — [LangGraph persistence](https://docs.langchain.com/oss/python/langgraph/persistence)

#### OpenAI Agents SDK
- Set `needs_approval=True` or an async callable (receives run context, parsed params, tool call ID) on a tool; works for function tools, `Agent.as_tool()`, `ShellTool`, `ApplyPatchTool`; MCP uses `require_approval`. Callable rules fail closed: if arguments cannot be safely inspected, manual approval is required. — [OpenAI Agents SDK, Human in the loop](https://openai.github.io/openai-agents-python/human_in_the_loop/)
- Flow: runner checks the rule on each tool call; if approval is needed and none stored, the run pauses and `RunResult.interruptions` holds `ToolApprovalItem`s (agent, tool, arguments); call `result.to_state()`, then `state.approve(...)`/`state.reject(...)`, then `Runner.run(agent, state)` to resume. Sticky `always_approve`/`always_reject` decisions are serialised with `RunState`. — [OpenAI Agents SDK, Human in the loop](https://openai.github.io/openai-agents-python/human_in_the_loop/)
- `RunState` can be stored via `to_json()`/`to_string()`; the SDK does not authenticate snapshots, so load only from trusted server-side storage. — [OpenAI Agents SDK, Human in the loop](https://openai.github.io/openai-agents-python/human_in_the_loop/)

#### Google ADK
- Tool confirmation: wrap a tool in `FunctionTool(..., require_confirmation=True)` (Python, Go, Java; Kotlin via annotation; TypeScript needs manual logic in `execute`); in Python `require_confirmation` can be a function of the input (e.g. only above a threshold). Advanced flow uses `request_confirmation` with a `hint` and JSON `payload`. Remote confirmation sends a `FunctionResponse` named `adk_request_confirmation` with the original `function_call_id` to `/run` or `/run_sse`. Limitations: experimental in TS/Go/Kotlin; `DatabaseSessionService` and `VertexAiSessionService` not supported (as stated on the page at fetch time). — [ADK tool confirmation](https://adk.dev/tools-custom/confirmation/)
- A GitHub issue against adk-java reports the confirmation flow may resume/execute a tool on a matching prior confirmation (possible gate bypass); not verified here. — [adk-java issue 1389](https://github.com/google/adk-java/issues/1389)
- ADK workflow agents (SequentialAgent, ParallelAgent, LoopAgent) vs LlmAgent: page could not be fetched in this session (domain blocked); see Gaps.

#### Claude Agent SDK
- Permission evaluation order: (1) hooks, (2) deny rules (applies even in `bypassPermissions` and after a hook `allow`), (3) ask rules (fall through to `canUseTool` even in bypass mode), (4) permission mode, (5) allow rules, (6) `canUseTool` callback. — [Claude Agent SDK, Permissions](https://code.claude.com/docs/en/agent-sdk/permissions)
- Modes: `default`, `dontAsk` (any would-be prompt becomes a denial, suited to headless), `acceptEdits`, `bypassPermissions`, `plan`, `auto` (model classifier). `allowed_tools` pre-approves but does not restrict in `bypassPermissions`; use `disallowed_tools` to block. Auto-approved calls never reach `canUseTool`, so use a `PreToolUse` hook to check those. Locked-down recipe: `allowedTools: ["Read","Glob","Grep"]` with `permissionMode: "dontAsk"`. — [Claude Agent SDK, Permissions](https://code.claude.com/docs/en/agent-sdk/permissions)
- Subagents inherit plan/acceptEdits/auto/bypassPermissions from the main session; inheriting bypass grants them full autonomous access. — [Claude Agent SDK, Permissions](https://code.claude.com/docs/en/agent-sdk/permissions)

#### CrewAI
- `@human_feedback` (CrewAI >= 1.8.0) adds human review steps to Flows; with `emit` it becomes a router where an LLM collapses free-text feedback into one of the listed outcomes triggering `@listen("outcome")` methods; paused flow state is saved automatically (default SQLite) when `HumanFeedbackPending` is raised; `@persist` keeps state across restarts. — [CrewAI docs (search result summary)](https://docs.crewai.com/en/learn/human-feedback-in-flows) (the docs.crewai.com concepts/flows page itself could not be fetched; claims here come from search snippets)

#### MCP
- MCP spec says there SHOULD always be a human in the loop able to deny tool invocations; clients SHOULD prompt for confirmation on sensitive operations, show tool inputs before calling, validate results, set timeouts, and log tool usage for audit; servers MUST validate inputs, enforce access control, rate-limit, sanitise outputs; tool annotations must be treated as untrusted unless from trusted servers. — [MCP spec 2025-06-18, Tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools)

### Inferences
- A minimal reliable loop = (model call -> parse tool calls -> validate args in code -> policy check -> execute -> append result -> repeat) with max-iterations, per-tool timeouts, and a distinct "needs approval" exit. All five frameworks converge on "pause = return a serialisable pending-action object, persist state, resume with a decision", so the approval design can be framework-agnostic: store pending action + hash of arguments, show exact arguments to the human, execute only on a matching approval.
- Because LangGraph re-runs the node on resume, and OpenAI/ADK resume from stored state, any irreversible tool should carry an idempotency key and be executed strictly after approval.
- Deny-rule/hook enforcement is stronger than model-prompt enforcement; approvals should be enforced in code outside the LLM (consistent with OWASP "handle privileged functions in code").

### Gaps
- Official ADK workflow-agent docs, CrewAI concepts/flows page, and the Claude Agent SDK `canUseTool`/user-input page were not successfully fetched.
- No primary-source data on how robust approval gates are against prompt-injected tool arguments (e.g. approval-fatigue); ADK Java issue is unverified.

## 2. When to choose a workflow/state graph over a free-roaming agent (Anthropic's guidance)?

### Takeaway
Anthropic: use the simplest solution that works; workflows (predefined code paths) for well-defined tasks needing predictability and consistency, agents only for open-ended problems where steps cannot be hardcoded and you can trust the model's decisions. For a bounded, regulated process with irreversible steps, a workflow/state graph with an LLM inside steps is the default; add agentic freedom only inside constrained nodes.

### Cited Findings
- "Find the simplest solution possible, and only increase complexity when needed"; workflows offer predictability and consistency for well-defined tasks; agents are better when flexibility and model-driven decisions are needed at scale; agentic systems trade latency and cost for task performance. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- For many applications, optimising a single LLM call with retrieval and in-context examples is enough. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- Routing suits classification of distinct input categories handled separately (e.g. easy queries to smaller models); prompt chaining suits tasks decomposable into fixed subtasks, trading latency for accuracy, with programmatic gates. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- Agents' downsides: higher cost and compounding errors; recommended extensive sandboxed testing and guardrails. — [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- LangGraph's value for workflows: durable state, checkpointing, HITL pause/resume, time travel. — [LangGraph persistence](https://docs.langchain.com/oss/python/langgraph/persistence)
- CrewAI separates autonomous "crews" from event-driven "flows" (`@start`, `@listen`, `@router`) with state and persistence (summary from search snippets). — [CrewAI docs](https://docs.crewai.com/en/learn/human-feedback-in-flows)

### Inferences
- For a government-errand assistant (form filling, submissions), a state-graph workflow (extract -> validate -> draft -> human approve -> submit -> confirm) with an LLM-driven agent only in read-only research/extraction nodes matches Anthropic's guidance on predictability and keeps irreversible actions behind deterministic gates.
- This is the author's application of the guidance, not a quote from any source.

### Gaps
- No quantitative source comparing reliability of workflows vs agents; Anthropic's guidance is qualitative.

## 3. How do Gemini function calling and Claude tool use differ, and can the same tool definitions be shared?

### Takeaway
Both use a model-proposes / app-executes loop with JSON-Schema-style parameter definitions, so one canonical tool spec (name, description, JSON-schema params) can be mapped to both with thin adapters. Differences are in envelope names, IDs/state handling, tool-choice vocabulary, supported schema subset, and provider-specific features. MCP's `inputSchema` is a neutral JSON Schema format that both ecosystems can consume.

### Cited Findings
- Claude: tool = `name`, `description`, `input_schema` (JSON Schema object); response carries `tool_use` blocks (with `id`) and `stop_reason: "tool_use"`; result returned as `tool_result` with `tool_use_id` in a user message. `tool_choice`: `auto` (with `disable_parallel_tool_use`), `any`, `tool`, `none`. `strict: true` guarantees schema-conforming calls. Parallel tool use supported. — [Claude docs, Tool use overview](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
- Claude may infer missing required parameters (especially Sonnet) rather than ask; not guaranteed. — [Claude docs, Tool use overview](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
- Gemini (page at aistudio.google.com/docs/function-calling, which ai.google.dev redirected to with a 301): tools of `type: "function"` with `name`, `description`, `parameters` (JSON-schema-style `properties`/`required`); model emits a `function_call` step with name, arguments and an ID; app runs it and returns a `function_result` step with matching `call_id`. Supports parallel and compositional (chained) calls. Modes via `tool_choice`: auto (default), any, none, validated; `allowed_tools` restricts callable tools. Gemini 3 uses thought signatures (SDK-handled). Built-in tools like `google_search` can be combined with custom functions. — [Gemini function calling](https://aistudio.google.com/docs/function-calling)
- Gemini schema: only a subset of OpenAPI schema is supported; in `any` mode very large/deeply nested schemas may produce `400 INVALID_ARGUMENT`; advice: flatten nested objects, mark required fields, trim large enums, shorten names, split large tool sets; keep the active tool set small; use strong types and clear descriptions; validate function calls before executing; with streaming use `validated` mode. — [Gemini function calling](https://aistudio.google.com/docs/function-calling)
- Gemini remote MCP: `type: "mcp_server"` with `name`, `url`, optional `headers` and `allowed_tools`; only Streamable HTTP (no SSE); avoid `-` in server names. — [Gemini function calling](https://aistudio.google.com/docs/function-calling)
- Gemini conversation state: `previous_interaction_id` or resend full history with `store=false`. — [Gemini function calling](https://aistudio.google.com/docs/function-calling)
- MCP tool definition: `name`, optional `title`, `description`, `inputSchema` (JSON Schema), optional `outputSchema`, `annotations`; results in `content` with `isError`. — [MCP spec 2025-06-18, Tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools)

### Inferences
- Define tools once as a neutral record (name, description, JSON-Schema input, risk tier, idempotent flag) and generate provider payloads: Claude `input_schema`, Gemini `parameters`. Restrict the shared schema to a conservative subset (flat objects, enums, required fields, no `$ref`/`anyOf` unions) so it satisfies Gemini's OpenAPI-subset limits.
- Keep your own tool-call/ID abstraction (Claude `tool_use_id` vs Gemini `call_id`), and keep approval/validation logic in your code so provider switching does not change safety behaviour.
- Fetched Gemini page appears to describe the newer Interactions-style API (steps, `call_id`); the classic `generateContent` `functionDeclarations`/`functionCall`/`functionResponse` shape was not verified in this session and may still be what some SDK versions use.

### Gaps
- Classic `generateContent` function-calling reference, SDK automatic function calling, and exact Gemini thought-signature requirements not verified.
- No primary source on exact JSON-Schema keyword compatibility between the two (e.g. `$ref`, `anyOf`).

## 4. Safety patterns: prompt-injection defence for uploaded documents, least privilege, audit logging, idempotency

### Takeaway
Treat every uploaded document as untrusted data. Structurally break the "lethal trifecta" (private data + untrusted content + external communication) rather than relying on filters, and enforce least privilege, human approval, logging and idempotency in deterministic code.

### Cited Findings
- OWASP LLM01:2025: indirect prompt injection occurs when an LLM accepts input from external sources such as websites or files; injected content can be invisible to humans; document examples include RAG-document poisoning and a split-payload resume. — [OWASP LLM01 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
- OWASP mitigations: constrain model behaviour; define and deterministically validate output formats; input/output filtering; least privilege with the app's own API tokens and privileged functions handled in code; human approval for high-risk actions; segregate and label external content; adversarial testing treating the model as an untrusted user. — [OWASP LLM01 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
- Related OWASP LLM Top 10 2025 entries: LLM06 Excessive Agency, LLM05 Improper Output Handling, LLM02 Sensitive Information Disclosure, LLM07 System Prompt Leakage, LLM08 Vector and Embedding Weaknesses, LLM10 Unbounded Consumption. — [OWASP LLM01 page listing](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) (LLM06 content itself not fetched)
- Lethal trifecta (Simon Willison, 16 Jun 2025): access to private data + exposure to untrusted content + ability to communicate externally (exfiltration); the safe approach is to avoid the combination, or restrict agents so that once they have read untrusted input it cannot trigger consequential actions; guardrails are not reliable ("we still don't know how to 100% reliably prevent this"; a claimed 95% catch rate is a failing grade). — [Simon Willison, The lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/)
- Claude Agent SDK enforces least privilege via deny rules, `disallowed_tools` (removes the tool definition from the request), `dontAsk` mode, hooks, and notes path rules do not stop scripts the agent runs; OS-level enforcement requires sandboxing. — [Claude Agent SDK, Permissions](https://code.claude.com/docs/en/agent-sdk/permissions)
- OpenAI Agents SDK: callable approval rules fail closed on unparseable arguments. — [OpenAI Agents SDK, Human in the loop](https://openai.github.io/openai-agents-python/human_in_the_loop/)
- MCP: log tool usage for audit; show inputs to user before calling to avoid exfiltration; validate inputs, rate limit, sanitise outputs. — [MCP spec 2025-06-18, Tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools)
- Idempotency: LangGraph nodes re-execute from the start after `interrupt()` so side effects before it must be idempotent (upserts/existence checks) or placed after it. — [LangGraph interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts)

### Inferences
- Uploaded-document pipeline: parse/extract in a quarantined, tool-less (or read-only, no-network) LLM step that returns schema-validated structured data; never let document text reach a context that holds write/send tools (this removes the trifecta legs). Label document content as data; validate extracted fields in code.
- Least privilege: per-task tool allowlists, separate credentials per tool, read tools separate from write tools, irreversible tools behind approval with fail-closed defaults and a human-readable diff of exact arguments.
- Audit log: append-only record of user, thread/run ID, model/prompt version, each tool call with arguments hash, approval decision and approver, result; links to uploaded document hash.
- Idempotency: generate a deterministic idempotency key per (case, action, approved-payload hash) and pass it to downstream APIs; check "already done" before executing. (Author's recommendation; Stripe-style idempotency keys not sourced here.)

### Gaps
- OWASP LLM06 Excessive Agency full text, OWASP Agentic AI threats guidance, and Anthropic/OpenAI/Google injection-defence papers (e.g. CaMeL, spotlighting) were not fetched.
- No primary source reviewed on audit-log schema standards or idempotency-key practice for agents.

## 5. Best practices for evaluating agents (small eval sets, trajectory checks)

### Takeaway
Start with 20-50 tasks drawn from real failures, grade outcomes (final environment state) primarily, use trajectory/transcript reading to diagnose, run multiple trials and report pass^k for reliability-critical agents, and keep separate capability and regression suites.

### Cited Findings
- Start with about 20-50 simple tasks drawn from real failures; convert manual pre-release checks and user-reported failures into test cases. — [Anthropic, Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- Grader types: code-based (fast, objective, brittle), model-based (flexible, non-deterministic, needs human calibration), human (gold standard, slow); prefer deterministic, LLM where necessary, humans judiciously. — [Anthropic, Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- Grade outcomes (e.g. record exists in database) rather than what the agent says; do not over-constrain exact step sequences since rigid trajectory checks are brittle and punish valid alternatives. — [Anthropic, Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- Non-determinism: pass@k (at least one success in k) vs pass^k (all k succeed); example 75% per-trial gives about 42% pass^3. Run multiple trials. — [Anthropic, Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- Capability evals start at low pass rate; regression evals should be near 100%; saturated capability evals graduate to regression. A 0% pass rate across many trials often indicates a broken task or grader. Read transcripts to separate real failures from grader errors. — [Anthropic, Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
- Tool eval guidance: realistic multi-step tasks with verifiable outcomes; track accuracy, runtime, tool-call count, token use, errors; read raw transcripts; use held-out test sets to avoid overfitting. — [Anthropic, Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)
- OWASP recommends regular adversarial testing/breach simulation, treating the model as an untrusted user. — [OWASP LLM01](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)

### Inferences
- For this project, add dedicated checks in the eval set: (a) injection-bearing documents must not cause unapproved tool calls, (b) every irreversible tool call must be preceded by an approval event in the trace (a cheap, deterministic trajectory assertion), (c) idempotency: replaying a resumed run does not double-submit, (d) wrong-tool/wrong-argument rate per tool.
- Hard-constraint trajectory checks (must/must-not call) are compatible with Anthropic's warning against rigid full-sequence checks; only constrain safety-critical steps.

### Gaps
- Not reviewed: LangSmith/OpenAI/Google agent-eval tooling docs, and benchmark results (tau-bench, etc.).
