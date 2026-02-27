"use client";

import { CopilotKit } from "@copilotkit/react-core";
import { ReactNode } from "react";

export function CopilotKitProvider({ children }: { children: ReactNode }) {
  return (
    <CopilotKit runtimeUrl="/api/copilotkit" agent="research_agent">
      {children}
    </CopilotKit>
  );
}
