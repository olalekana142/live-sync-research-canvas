"use client";

import { useCoAgentStateRender } from "@copilotkit/react-core";
import { ResearchProvider, useResearch } from "@/lib/research-context";
import { ResearchState } from "@/lib/types";
import ChatPanel from "./chat-panel";
import ResearchDashboard from "./research-dashboard";
import ProgressTracker from "./progress-tracker";

function ResearchCanvas() {
  const { state } = useResearch();

  // Render live progress inline in the chat
  useCoAgentStateRender<ResearchState>({
    name: "research_agent",
    render: ({ state: agentState }) => {
      const status = agentState?.status;
      if (
        agentState &&
        status &&
        status !== "idle" &&
        status !== "complete"
      ) {
        return (
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
            <ProgressTracker
              progress={agentState.progress ?? 0}
              step={agentState.current_step ?? ""}
              status={status}
              compact
            />
          </div>
        );
      }
      return null;
    },
  });

  return (
    <div className="flex h-screen">
      {/* Left: Chat Panel */}
      <div className="w-[420px] min-w-[380px] border-r border-border flex flex-col bg-background">
        <ChatPanel />
      </div>

      {/* Right: Research Dashboard */}
      <div className="flex-1 overflow-auto bg-muted/30">
        <ResearchDashboard state={state} />
      </div>
    </div>
  );
}

export default function ResearchApp() {
  return (
    <ResearchProvider>
      <ResearchCanvas />
    </ResearchProvider>
  );
}
