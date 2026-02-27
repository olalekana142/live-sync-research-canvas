import {
  CopilotRuntime,
  copilotRuntimeNextJSAppRouterEndpoint,
  OpenAIAdapter,
} from "@copilotkit/runtime";
import { NextRequest } from "next/server";
import { HttpAgent } from "@ag-ui/client";

const PYTHON_AGENT_URL =
  process.env.REMOTE_ACTION_URL || "http://localhost:8000";

// The research agent (HttpAgent) streams AG-UI events from the Python backend.
// The Python backend handles ALL LLM calls via Groq — no OpenAI key needed here.
const researchAgent = new HttpAgent({
  agentId: "research_agent",
  description:
    "A research agent that searches the web, extracts findings, analyzes data, and produces a comprehensive report with visualizations.",
  url: `${PYTHON_AGENT_URL}/copilotkit/agent/research_agent`,
});

// Provide agents explicitly so the BuiltInAgent is never created (no OpenAI key needed).
// "default" is required for CopilotChat, "research_agent" for useCoAgent — both route to Python.
const runtime = new CopilotRuntime({
  agents: {
    default: researchAgent as any,
    research_agent: researchAgent as any,
  },
});

// OpenAIAdapter is only needed to satisfy the endpoint setup — it won't make any LLM calls
// because we already provide agents (so no BuiltInAgent is auto-created).
const serviceAdapter = new OpenAIAdapter({ model: "unused" });

const { handleRequest } = copilotRuntimeNextJSAppRouterEndpoint({
  runtime,
  serviceAdapter,
  endpoint: "/api/copilotkit",
});

export const POST = async (req: NextRequest) => {
  return handleRequest(req);
};
