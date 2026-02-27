# Live-Sync Research Canvas — Project Defense Study Guide

---

## 1. ELEVATOR PITCH (30 seconds)

> "This is a real-time research dashboard. You type a question in a chat window, and an AI agent automatically searches the web, extracts key findings, generates a chart, and writes a summary — all while you watch the dashboard populate live, field by field, as each step finishes. The interesting part is how it works: a Python LangGraph agent streams structured state to a React frontend via a protocol called AG-UI, so the UI updates aren't just text streaming — they're typed, schema-validated state objects driving real components."

---

## 2. ARCHITECTURE OVERVIEW

```
Browser (Next.js)
  └─ CopilotChat (left panel)
  └─ ResearchDashboard (right panel) ← live state updates
       ├── ProgressTracker
       ├── SourceCards
       ├── FindingsList
       ├── ResearchChart (Recharts)
       └── SummarySection
         │
         │ HTTP POST (SSE stream)
         ▼
/api/copilotkit (Next.js Route Handler)
  └─ CopilotRuntime + HttpAgent
         │
         │ HTTP POST (SSE stream, AG-UI protocol)
         ▼
Python FastAPI (port 8000)
  └─ LangGraphAgent (ag_ui_langgraph)
  └─ LangGraph StateGraph
       plan_research → search_web → extract_info → analyze → synthesize
```

**Key insight**: There are two SSE streams. The outer one (browser → Next.js) is CopilotKit's protocol. The inner one (Next.js → Python) is the AG-UI protocol. `CopilotRuntime` bridges them.

---

## 3. THE FIVE LANGGRAPH NODES

### 3.1 `plan_research` → `agent/nodes/plan_research.py`
- **Input**: `state["messages"]` (user's chat message)
- **What it does**: Calls Groq `llama-3.3-70b-versatile` to break the topic into 3–5 focused search queries
- **Output**: `sub_queries: List[str]`, `topic: str`, `progress: 15`, `status: "planning"`
- **Key detail**: Topic is extracted from `state["messages"]` because `useCoAgent` initializes `topic = ""` — the actual topic lives in the messages list

### 3.2 `search_web` → `agent/nodes/search_web.py`
- **Input**: `sub_queries`
- **What it does**: Calls Tavily Search API for each sub-query (max 3 results each), deduplicates by URL
- **Output**: `sources: List[Source]` (up to ~15 results), `progress: 45`, `status: "searching"`
- **Key detail**: Uses a `seen_urls` set to prevent duplicate sources across queries

### 3.3 `extract_info` → `agent/nodes/extract_info.py`
- **Input**: `sources`, `topic`
- **What it does**: Passes top 10 source snippets to the LLM, asks for 5–8 key findings as structured JSON
- **Output**: `findings: List[Finding]` where each finding has `{key, detail, source_url}`, `progress: 60`, `status: "extracting"`
- **Key detail**: LLM call is suppressed from appearing in chat via `.with_config({"metadata": {"emit-messages": False}})`

### 3.4 `analyze` → `agent/nodes/analyze.py`
- **Input**: `sources`, `findings`, `topic`
- **What it does**:
  1. Calculates source distribution by domain (bar chart fallback)
  2. Calls LLM to generate a thematic importance chart from findings
- **Output**: `chart_data: {labels, values, chart_type}`, `progress: 80`, `status: "analyzing"`

### 3.5 `synthesize` → `agent/nodes/synthesize.py`
- **Input**: `topic`, `sources`, `findings`
- **What it does**: Generates a 3–5 paragraph markdown summary, then explicitly dispatches it as a chat message
- **Output**: `summary: str`, `progress: 100`, `status: "complete"`
- **Key detail**: Uses `adispatch_custom_event("manually_emit_message", ...)` to make the summary appear in CopilotChat

---

## 4. SHARED STATE SCHEMA

### Python (`agent/state.py`)
```python
class ResearchState(TypedDict):  # typing_extensions.TypedDict !
    messages: Annotated[List[AnyMessage], add_messages]
    topic: str
    sub_queries: List[str]
    sources: List[Source]        # [{title, url, content, score}]
    findings: List[Finding]      # [{key, detail, source_url}]
    chart_data: ChartData        # {labels, values, chart_type}
    summary: str
    progress: int                # 0-100
    current_step: str
    status: str                  # idle|planning|searching|...
```

### TypeScript (`src/lib/types.ts`)
- Mirrors the Python schema exactly as TypeScript interfaces
- `useCoAgent<ResearchState>({ name: "research_agent" })` in `research-context.tsx` receives live updates

**Critical: Why `typing_extensions.TypedDict`?**
The `ag_ui_langgraph` library calls `graph.get_output_jsonschema()` to discover which state fields to include in `STATE_SNAPSHOT` events. This internally uses Pydantic, which on Python < 3.12 requires `typing_extensions.TypedDict`, not `typing.TypedDict`. Without this, the schema generation fails silently and only `["messages", "tools"]` are included in snapshots — meaning no dashboard updates ever occur.

---

## 5. THE AG-UI PROTOCOL

AG-UI is an open protocol for AI agent ↔ frontend communication. It streams Server-Sent Events (SSE) in a structured format.

### Event types used:
| Event | When | What it does |
|-------|------|-------------|
| `RUN_STARTED` | Graph execution begins | Tells frontend a run is active |
| `STEP_STARTED` / `STEP_FINISHED` | Each LangGraph node | Tracks which node is running |
| `STATE_SNAPSHOT` | After each node completes | Sends full state → `useCoAgent` updates React state |
| `STATE_DELTA` | (optional) incremental updates | Partial state changes |
| `TEXT_MESSAGE_START/CONTENT/END` | LLM streaming output | Appears as AI message in CopilotChat |
| `RUN_FINISHED` | Graph completes | Tells frontend agent is done |
| `RUN_ERROR` | Error occurred | Error in chat |

### How `STATE_SNAPSHOT` → React UI:
1. Python node returns updated dict (e.g., `{"sources": [...], "progress": 45}`)
2. LangGraph checkpoints the new state
3. `ag_ui_langgraph` converts the checkpoint into a `STATE_SNAPSHOT` event
4. CopilotKit forwards the event to the browser
5. `useCoAgent` hook receives it and calls React `setState`
6. Components re-render with the new data

### How TEXT_MESSAGE appears in chat:
- `synthesize.py` calls `adispatch_custom_event("manually_emit_message", {"message": summary})`
- `ag_ui_langgraph` converts this into `TEXT_MESSAGE_START` → `TEXT_MESSAGE_CONTENT` → `TEXT_MESSAGE_END`
- CopilotChat renders it as an AI message

---

## 6. KEY TECHNOLOGIES

### LangGraph
- A graph-based orchestration library built on LangChain
- Defines a `StateGraph` where nodes are Python async functions, edges define execution order
- Supports checkpointing (here: `MemorySaver` for in-memory state) — enables conversation history
- `astream_events(version="v2")` emits events for every LLM call within nodes

### CopilotKit
- React + backend library for adding AI assistants to apps
- `CopilotRuntime` (server) + `CopilotChat` + `useCoAgent` (client)
- `HttpAgent` proxies requests to external agent servers (our Python backend)
- `useCoAgent` = React hook that gives you live access to agent state

### Groq (LLM provider)
- Ultra-fast inference for Llama 3.3 70B model
- Used via `langchain_groq.ChatGroq`
- All LLM calls use `model="llama-3.3-70b-versatile", temperature=0.2–0.4`

### Tavily Search API
- Real-time web search optimized for RAG/AI use cases
- Returns `{title, url, content, score}` per result
- Used in `search_web` node for each sub-query

### Recharts
- React charting library built on D3
- `ResearchChart` renders as `BarChart` or `PieChart` based on `chart_data.chart_type`

---

## 7. CHALLENGING PROBLEMS SOLVED

### Problem 1: Dashboard never updated
**Symptom**: All STATE_SNAPSHOT events only contained `{messages, tools}`. `sources`, `findings`, `chart_data`, etc. were always empty in the UI.
**Root cause**: `ag_ui_langgraph` calls `graph.get_output_jsonschema()` to build a list of state keys to include in snapshots. This uses Pydantic internally, which raises `PydanticUserError` when `typing.TypedDict` is used (requires `typing_extensions.TypedDict` on Python < 3.12). The library catches this exception and falls back to only `['messages', 'tools']`.
**Fix**: Changed `state.py` to `from typing_extensions import TypedDict` instead of `from typing import TypedDict`.

### Problem 2: Empty `topic` in all nodes
**Symptom**: `plan_research` received `topic=""` so every search query was about "".
**Root cause**: `useCoAgent` initializes with `DEFAULT_STATE.topic = ""`. The user types in CopilotChat, which puts the message in `state["messages"]` — not in `state["topic"]`.
**Fix**: Added message extraction logic in `plan_research` to read the last human message from `state["messages"]` if `topic` is empty.

### Problem 3: Intermediate JSON appearing in chat
**Symptom**: Raw JSON arrays and objects from LLM calls (sub-queries, findings, chart data) were streaming into the CopilotChat window.
**Root cause**: LangGraph's `astream_events` intercepts every LLM call and emits `on_chat_model_stream` events, which `ag_ui_langgraph` converts to `TEXT_MESSAGE_*` chat events.
**Fix**: `.with_config({"metadata": {"emit-messages": False}})` on LLM calls, combined with `config: RunnableConfig` as a node function parameter (required for the metadata to propagate through LangGraph's event system).

### Problem 4: No AI response in chat ("terminated" error)
**Symptom**: CopilotChat showed "terminated" after the pipeline ran — the agent ran but produced no visible chat response.
**Root cause**: With all LLM calls suppressed, no `TEXT_MESSAGE_*` events were emitted, so the chat had no AI response to show.
**Fix**: In `synthesize.py`, explicitly dispatch the final summary via `adispatch_custom_event("manually_emit_message", {"message": summary}, config=config)`.

---

## 8. LIKELY DEFENSE QUESTIONS

### Q: "Why use LangGraph instead of a simple sequence of function calls?"
**A**: LangGraph gives you: (1) Checkpointing — state is persisted after each node, so if a node fails you can resume. (2) `astream_events` — deep observability into every LLM call inside any node, which `ag_ui_langgraph` uses to generate real-time UI events. (3) Thread-based conversation isolation — different `thread_id` values maintain separate research sessions. (4) Extensibility — you can add conditional edges, parallel branches, human-in-the-loop interrupts later without restructuring.

### Q: "Why not just use WebSockets instead of SSE?"
**A**: SSE is unidirectional (server → client) and that's all we need for streaming agent output. SSE is simpler — it's just HTTP chunked transfer encoding. WebSockets add bidirectional complexity and require different infrastructure. The CopilotKit/AG-UI protocol is built on SSE. The frontend sends a new HTTP POST for each message; the response streams SSE events back.

### Q: "What is the AG-UI protocol and why use it?"
**A**: AG-UI is an open standard (from CopilotKit) for streaming agent output to frontend apps. It defines a schema for typed events: STATE_SNAPSHOT carries structured JSON state, TEXT_MESSAGE carries chat text, STEP events carry execution metadata. Using a standard protocol means the `ag_ui_langgraph` library handles all the event conversion automatically — you just write LangGraph nodes and the frontend gets live updates. Without it, you'd have to define your own streaming format.

### Q: "How does `useCoAgent` work?"
**A**: It's a React hook from `@copilotkit/react-core`. It opens a persistent connection to `/api/copilotkit` and subscribes to a named agent (`"research_agent"`). When `STATE_SNAPSHOT` events arrive, the hook updates its internal React state. Components that call `useResearch()` (which wraps `useCoAgent`) re-render automatically. The `running` boolean is `true` while the agent is executing and `false` when `RUN_FINISHED` arrives.

### Q: "How does the system handle the LLM calling with structured output?"
**A**: Each node uses prompt engineering with explicit JSON format instructions. The LLM is asked to return "ONLY a JSON array/object" with a specific structure. The node then parses the response with `json.loads()`. Markdown code blocks are stripped if the model wraps output in triple backticks. A fallback is provided if parsing fails (e.g., basic sub-queries derived from the topic string).

### Q: "What's the role of Tavily vs the LLM?"
**A**: Tavily handles retrieval (finding relevant web pages). The LLM handles reasoning (understanding and extracting meaning from those pages). Tavily returns `{title, url, content, score}` for each result. The LLM in `extract_info` reads those content snippets and identifies the important insights. The LLM in `synthesize` reads the findings and writes a coherent narrative. This is the RAG (Retrieval-Augmented Generation) pattern.

### Q: "Why does the first node always emit one text message to chat even with suppression?"
**A**: This is a known quirk of LangGraph's `astream_events`. The first node in a graph processes its LLM call before the `emit-messages: False` metadata from `.with_config()` fully propagates through the event stream. The suppression works reliably for nodes 2–5 but not the first node. The workaround is to accept this one brief message (it shows the sub-queries JSON array) or route through a silent wrapper node first.

### Q: "How would you scale this to production?"
**A**: Replace `MemorySaver` with `PostgresSaver` or `RedisSaver` for persistent checkpoints. Use a proper message queue (Celery, RQ) for background research jobs. Add authentication to the CopilotKit endpoint. Move Tavily calls to `asyncio.gather()` for parallel search across sub-queries. Add rate limiting and cost controls. Cache common research topics. Deploy the Python backend on a container (Docker + Kubernetes or Railway/Render).

### Q: "What's the difference between `STATE_SNAPSHOT` and `STATE_DELTA`?"
**A**: `STATE_SNAPSHOT` sends the entire current state on every update. `STATE_DELTA` sends only the changed fields (JSON Patch format). Our implementation uses `STATE_SNAPSHOT` because `ag_ui_langgraph` generates full snapshots after each node. `STATE_DELTA` would be more efficient for large states with frequent small updates, but adds complexity in the client to merge patches.

---

## 9. DATA FLOW TRACE (what happens when you type a query)

```
1. User types "Research quantum computing" in CopilotChat
   → Browser sends POST /api/copilotkit with messages=[{role:"user", content:"Research quantum computing"}]

2. CopilotRuntime (Next.js) forwards to Python via HttpAgent
   → POST http://localhost:8000/copilotkit/agent/research_agent (SSE)
   → Payload includes: messages, state (with topic:""), thread_id

3. ag_ui_langgraph receives request
   → Emits: RUN_STARTED
   → Calls graph.astream_events() to execute the LangGraph pipeline

4. plan_research node runs
   → Extracts topic from messages: "Research quantum computing"
   → Calls Groq: generates ["quantum computing basics", "quantum supremacy 2024", "quantum error correction", ...]
   → Returns: {sub_queries: [...], topic: "Research quantum computing", progress: 15, status: "planning"}
   → ag_ui_langgraph emits: STEP_STARTED, STATE_SNAPSHOT (with all 10 fields!), STEP_FINISHED

5. search_web node runs
   → Calls Tavily for each sub-query → ~15 unique sources
   → Returns: {sources: [{title, url, content, score}, ...], progress: 45, status: "searching"}
   → ag_ui_langgraph emits: STEP_STARTED, STATE_SNAPSHOT, STEP_FINISHED

6. extract_info node runs
   → Calls Groq with source snippets → extracts 8 key findings as JSON
   → Returns: {findings: [{key, detail, source_url}, ...], progress: 60, status: "extracting"}
   → ag_ui_langgraph emits: STEP_STARTED, STATE_SNAPSHOT, STEP_FINISHED

7. analyze node runs
   → Calls Groq with findings → generates chart data {labels, values, chart_type}
   → Returns: {chart_data: {...}, progress: 80, status: "analyzing"}
   → ag_ui_langgraph emits: STEP_STARTED, STATE_SNAPSHOT, STEP_FINISHED

8. synthesize node runs
   → Calls Groq with topic + findings → generates markdown summary
   → Dispatches: adispatch_custom_event("manually_emit_message", {message: summary})
   → Returns: {summary: "...", progress: 100, status: "complete"}
   → ag_ui_langgraph emits: TEXT_MESSAGE_START, TEXT_MESSAGE_CONTENT, TEXT_MESSAGE_END
   →                        STEP_STARTED, STATE_SNAPSHOT (final), STEP_FINISHED

9. Graph completes
   → ag_ui_langgraph emits: RUN_FINISHED

10. React frontend (throughout steps 4-9):
    → Each STATE_SNAPSHOT → useCoAgent updates state → components re-render:
      - ProgressTracker: progress bar fills 15 → 45 → 60 → 80 → 100
      - StatusBadge: changes color idle → planning → searching → extracting → analyzing → complete
      - SourceCards: 15 cards appear at step 5
      - FindingsList: 8 bullets appear at step 6
      - ResearchChart: bar chart appears at step 7
      - SummarySection: markdown text appears at step 8
    → TEXT_MESSAGE events → CopilotChat shows the summary as AI response
```

---

## 10. FILE STRUCTURE QUICK REFERENCE

```
bb/
├── agent/                          Python backend
│   ├── main.py                     FastAPI server + AG-UI endpoint setup
│   ├── graph.py                    LangGraph StateGraph (5 nodes, linear)
│   ├── state.py                    ResearchState TypedDict (typing_extensions!)
│   ├── nodes/
│   │   ├── plan_research.py        Topic → sub-queries (Groq)
│   │   ├── search_web.py           Tavily search per sub-query
│   │   ├── extract_info.py         Sources → findings (Groq)
│   │   ├── analyze.py              Findings → chart data (Groq)
│   │   └── synthesize.py           Findings → summary + emit to chat (Groq)
│   └── tools/
│       └── tavily_search.py        Tavily API wrapper
│
└── src/
    ├── app/
    │   ├── layout.tsx              <CopilotKit> provider wraps entire app
    │   ├── page.tsx                Dynamically imports ResearchApp (no SSR)
    │   ├── api/copilotkit/
    │   │   └── route.ts            CopilotRuntime + HttpAgent bridge
    │   └── components/
    │       ├── research-app.tsx    Root component: layout + CopilotChat
    │       ├── research-dashboard.tsx  Assembles all dashboard components
    │       ├── progress-tracker.tsx    Step pipeline + progress bar
    │       ├── source-cards.tsx    Source cards grid
    │       ├── findings-list.tsx   Findings bullets
    │       ├── research-chart.tsx  Recharts bar/pie chart
    │       ├── summary-section.tsx Markdown summary display
    │       └── status-badge.tsx    Colored status pill
    └── lib/
        ├── types.ts                TypeScript mirror of ResearchState
        └── research-context.tsx    useCoAgent hook wrapped in React context
```

---

## 11. RUNNING THE PROJECT

```bash
# Terminal 1 — Python backend
cd agent
.venv/Scripts/activate       # Windows
source .venv/bin/activate    # Mac/Linux
uvicorn main:app --reload --port 8000

# Terminal 2 — Next.js frontend
npm run dev
# → http://localhost:3000
```

**Environment variables needed:**
- `agent/.env`: `GROQ_API_KEY=gsk_...` and `TAVILY_API_KEY=tvly-...`
- `.env.local` (root): `OPENAI_API_KEY=sk-...` (required by CopilotKit SDK even if unused)

---

## 12. DEPENDENCIES CHEAT SHEET

### Python
| Package | Version | Purpose |
|---------|---------|---------|
| `fastapi` | latest | HTTP server |
| `uvicorn` | latest | ASGI server |
| `langgraph` | latest | Graph orchestration |
| `langchain-groq` | latest | Groq LLM integration |
| `langchain-core` | latest | Base LangChain types |
| `ag_ui_langgraph` | 0.0.25 | LangGraph → AG-UI events |
| `tavily-python` | latest | Web search API |
| `python-dotenv` | latest | `.env` file loading |
| `typing_extensions` | latest | TypedDict for Pydantic compat |

### TypeScript / Next.js
| Package | Purpose |
|---------|---------|
| `@copilotkit/react-core` | `useCoAgent`, `CopilotKit` provider |
| `@copilotkit/react-ui` | `CopilotChat` component |
| `@copilotkit/runtime` | `CopilotRuntime`, `HttpAgent`, `OpenAIAdapter` |
| `@ag-ui/client` | `HttpAgent` for AG-UI protocol |
| `recharts` | Charts (BarChart, PieChart) |
| `lucide-react` | Icons |
| `shadcn/ui` | UI components (Card, Badge, Progress, etc.) |
