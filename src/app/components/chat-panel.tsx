"use client";

import { CopilotChat } from "@copilotkit/react-ui";

export default function ChatPanel() {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border bg-background">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
            <svg
              className="w-5 h-5 text-primary-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-semibold">Research Assistant</h2>
            <p className="text-xs text-muted-foreground">
              Powered by LangGraph + CopilotKit
            </p>
          </div>
        </div>
      </div>

      {/* Chat */}
      <CopilotChat
        className="flex-1"
        labels={{
          title: "Research Assistant",
          initial:
            "Hi! I'm your research assistant. Tell me a topic and I'll search the web, extract key findings, and build a live visual report for you.\n\nTry: \"Research the current state of quantum computing\"",
        }}
      />
    </div>
  );
}
