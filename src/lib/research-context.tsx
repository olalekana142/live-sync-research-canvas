"use client";

import { createContext, useContext, ReactNode } from "react";
import { useCoAgent } from "@copilotkit/react-core";
import { ResearchState } from "./types";

interface ResearchContextType {
  state: ResearchState;
  setState: (
    s:
      | ResearchState
      | ((prev: ResearchState | undefined) => ResearchState)
  ) => void;
  running: boolean;
}

const ResearchContext = createContext<ResearchContextType | undefined>(
  undefined
);

const DEFAULT_STATE: ResearchState = {
  topic: "",
  sub_queries: [],
  sources: [],
  findings: [],
  chart_data: { labels: [], values: [], chart_type: "bar" },
  summary: "",
  progress: 0,
  current_step: "Enter a topic to begin research",
  status: "idle",
};

export function ResearchProvider({ children }: { children: ReactNode }) {
  const { state, setState, running } = useCoAgent<ResearchState>({
    name: "research_agent",
    initialState: DEFAULT_STATE,
  });

  return (
    <ResearchContext.Provider
      value={{ state: state ?? DEFAULT_STATE, setState, running }}
    >
      {children}
    </ResearchContext.Provider>
  );
}

export function useResearch() {
  const ctx = useContext(ResearchContext);
  if (!ctx) throw new Error("useResearch must be inside ResearchProvider");
  return ctx;
}
