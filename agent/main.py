"""FastAPI server for the research agent with AG-UI protocol."""

import os
import sys
from dotenv import load_dotenv

# Load environment variables before any other imports
load_dotenv()

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from ag_ui_langgraph import LangGraphAgent, add_langgraph_fastapi_endpoint
from graph import build_research_graph

app = FastAPI(title="Research Agent API")

# CORS — allow the Next.js frontend (localhost for dev, env var for production)
ALLOWED_ORIGINS = ["http://localhost:3000"]
frontend_url = os.getenv("FRONTEND_URL")
if frontend_url:
    ALLOWED_ORIGINS.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Build the LangGraph research graph
research_graph = build_research_graph()

# Create the AG-UI LangGraph agent
agent = LangGraphAgent(
    name="research_agent",
    description="A research agent that searches the web, extracts findings, analyzes data, and produces a comprehensive report with visualizations.",
    graph=research_graph,
)

# CopilotKit info endpoint — tells the frontend what agents are available
@app.get("/copilotkit")
@app.post("/copilotkit")
async def copilotkit_info(request: Request):
    """CopilotKit remote endpoint info — returns available agents."""
    return JSONResponse(content={
        "actions": [],
        "agents": [
            {
                "name": "research_agent",
                "description": "A research agent that searches the web, extracts findings, analyzes data, and produces a comprehensive report with visualizations.",
            }
        ],
    })

# Add the AG-UI streaming endpoint for the agent
# This handles POST /copilotkit/agent/research_agent
add_langgraph_fastapi_endpoint(app, agent, "/copilotkit/agent/research_agent")


@app.get("/health")
async def health():
    return {"status": "ok", "agent": "research_agent"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
