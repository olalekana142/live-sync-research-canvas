"use client";

import { Progress } from "@/components/ui/progress";
import { ResearchStatus } from "@/lib/types";

const STEPS: { key: ResearchStatus; label: string }[] = [
  { key: "planning", label: "Plan" },
  { key: "searching", label: "Search" },
  { key: "extracting", label: "Extract" },
  { key: "analyzing", label: "Analyze" },
  { key: "synthesizing", label: "Synthesize" },
];

const STEP_ORDER: Record<string, number> = {
  idle: -1,
  planning: 0,
  searching: 1,
  extracting: 2,
  analyzing: 3,
  synthesizing: 4,
  complete: 5,
};

interface ProgressTrackerProps {
  progress: number;
  step: string;
  status: ResearchStatus;
  compact?: boolean;
}

export default function ProgressTracker({
  progress,
  step,
  status,
  compact = false,
}: ProgressTrackerProps) {
  const currentIndex = STEP_ORDER[status] ?? -1;

  if (compact) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-blue-700">{step}</span>
          <span className="text-muted-foreground">{progress}%</span>
        </div>
        <Progress value={progress} className="h-1.5" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Step Pipeline */}
      <div className="flex items-center gap-1">
        {STEPS.map((s, i) => {
          const isActive = i === currentIndex;
          const isDone = i < currentIndex || status === "complete";
          return (
            <div key={s.key} className="flex items-center flex-1">
              <div
                className={`
                  flex-1 flex items-center justify-center py-2 px-2 rounded-md text-xs font-medium transition-all duration-300
                  ${isDone ? "bg-green-100 text-green-700" : ""}
                  ${isActive ? "bg-blue-100 text-blue-700 ring-2 ring-blue-300" : ""}
                  ${!isDone && !isActive ? "bg-muted text-muted-foreground" : ""}
                `}
              >
                {isDone ? (
                  <svg className="w-3.5 h-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : null}
                {s.label}
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={`w-4 h-0.5 mx-0.5 transition-colors duration-300 ${
                    isDone ? "bg-green-300" : "bg-muted"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{step}</span>
          <span className="font-medium">{progress}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>
    </div>
  );
}
