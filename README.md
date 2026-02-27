# Live-Sync Research Canvas

An AI-powered research tool with a **live-updating dashboard**. Type any topic in the chat — a LangGraph agent automatically searches the web, extracts key findings, generates a chart, and writes a summary. The dashboard populates **in real time** as each step completes.

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js) ![Python](https://img.shields.io/badge/Python-3.11-blue?logo=python) ![LangGraph](https://img.shields.io/badge/LangGraph-latest-orange) ![CopilotKit](https://img.shields.io/badge/CopilotKit-1.51-purple)

---

## Features

- **Split-screen layout** — Chat on the left, live research dashboard on the right
- **5-stage AI pipeline** — Plan → Search → Extract → Analyze → Synthesize
- **Live state sync** — Dashboard updates field-by-field as the agent works, not just at the end
- **Real web sources** — Tavily Search finds 10–15 live web pages per query
- **Key findings** — LLM extracts 5–8 structured insights with source links
- **Auto-generated chart** — Bar or pie chart showing thematic importance of topics
- **Markdown summary** — 3–5 paragraph final report appears in both chat and dashboard
- **Inline progress tracker** — Step pipeline + progress bar visible in chat during research

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 + TypeScript + Tailwind CSS |
| UI Components | shadcn/ui + Recharts |
| AI Chat & State Sync | CopilotKit (AG-UI protocol) |
| Agent Orchestration | Python LangGraph |
| Backend Server | FastAPI + uvicorn |
| LLM | Groq — Llama 3.3 70B |
| Web Search | Tavily Search API |

---

## Project Structure

```
├── agent/                      # Python LangGraph backend
│   ├── main.py                 # FastAPI server + AG-UI endpoint
│   ├── graph.py                # LangGraph StateGraph definition
│   ├── state.py                # Shared ResearchState schema
│   ├── nodes/
│   │   ├── plan_research.py    # Topic → sub-queries (Groq LLM)
│   │   ├── search_web.py       # Tavily web search
│   │   ├── extract_info.py     # Sources → findings (Groq LLM)
│   │   ├── analyze.py          # Findings → chart data (Groq LLM)
│   │   └── synthesize.py       # Findings → summary + chat message
│   ├── tools/
│   │   └── tavily_search.py    # Tavily API wrapper
│   └── requirements.txt
│
└── src/
    ├── app/
    │   ├── layout.tsx           # CopilotKit provider wraps app
    │   ├── page.tsx
    │   ├── api/copilotkit/
    │   │   └── route.ts         # CopilotRuntime + HttpAgent bridge
    │   └── components/
    │       ├── research-app.tsx
    │       ├── research-dashboard.tsx
    │       ├── chat-panel.tsx
    │       ├── progress-tracker.tsx
    │       ├── source-cards.tsx
    │       ├── findings-list.tsx
    │       ├── research-chart.tsx
    │       ├── summary-section.tsx
    │       └── status-badge.tsx
    └── lib/
        ├── types.ts             # TypeScript ResearchState interfaces
        └── research-context.tsx # useCoAgent hook wrapped in context
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.11+
- A [Groq API key](https://console.groq.com) (free)
- A [Tavily API key](https://tavily.com) (free)
- An OpenAI API key (required by CopilotKit SDK — any valid key works)

### 1. Clone the repo

```bash
git clone https://github.com/olalekana142/live-sync-research-canvas.git
cd live-sync-research-canvas
```

### 2. Set up the Python backend

```bash
cd agent
python -m venv .venv

# Windows
.venv\Scripts\activate
# Mac/Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Create `agent/.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
TAVILY_API_KEY=your_tavily_api_key_here
```

### 3. Set up the Next.js frontend

```bash
cd ..   # back to project root
npm install
```

Create `.env.local`:

```env
OPENAI_API_KEY=your_openai_key_here
REMOTE_ACTION_URL=http://localhost:8000
```

### 4. Run both servers

**Terminal 1 — Python backend:**

```bash
cd agent
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # Mac/Linux
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Next.js frontend:**

```bash
npm run dev
```

Or run both with one command:

```bash
npm run dev:all
```

Open [http://localhost:3000](http://localhost:3000) and type a research topic to get started.

---

## How It Works

When you send a message, a 5-node LangGraph pipeline runs:

```
plan_research  →  search_web  →  extract_info  →  analyze  →  synthesize
     ↓                ↓               ↓               ↓            ↓
 Sub-queries      15 sources      8 findings      Chart data    Summary
  (Groq LLM)    (Tavily API)     (Groq LLM)     (Groq LLM)   (Groq LLM)
```

Each node sends a `STATE_SNAPSHOT` event via the **AG-UI protocol** — an open standard for streaming structured agent state to frontends. The React `useCoAgent` hook receives these snapshots and updates the dashboard components in real time, with no polling or manual refresh needed.

---

## Deployment

### Frontend → [Vercel](https://vercel.com) (free)

Set environment variables in Vercel dashboard:

```
OPENAI_API_KEY=...
REMOTE_ACTION_URL=https://your-render-app.onrender.com
```

### Backend → [Render](https://render.com) (free)

- Root directory: `agent`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

Set environment variables in Render dashboard:

```
GROQ_API_KEY=...
TAVILY_API_KEY=...
FRONTEND_URL=https://your-app.vercel.app
```

---

## License

MIT
