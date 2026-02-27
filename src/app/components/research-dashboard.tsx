"use client";

import { ResearchState } from "@/lib/types";
import StatusBadge from "./status-badge";
import ProgressTracker from "./progress-tracker";
import SourceCards from "./source-cards";
import FindingsList from "./findings-list";
import ResearchChart from "./research-chart";
import SummarySection from "./summary-section";
import { Search } from "lucide-react";

export default function ResearchDashboard({
  state,
}: {
  state: ResearchState;
}) {
  const status = state?.status ?? "idle";
  const hasData = status !== "idle";
  const subQueries = state?.sub_queries ?? [];
  const sources = state?.sources ?? [];
  const findings = state?.findings ?? [];
  const chartLabels = state?.chart_data?.labels ?? [];
  const chartData = state?.chart_data ?? { labels: [], values: [], chart_type: "bar" as const };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Research Dashboard
          </h1>
          {state?.topic ? (
            <p className="text-muted-foreground mt-1">
              Topic:{" "}
              <span className="font-medium text-foreground">
                {state.topic}
              </span>
            </p>
          ) : (
            <p className="text-muted-foreground mt-1">
              Start a conversation to begin researching
            </p>
          )}
        </div>
        <StatusBadge status={status} />
      </div>

      {/* Separator */}
      <div className="h-px bg-border" />

      {!hasData ? (
        <EmptyState />
      ) : (
        <div className="space-y-6">
          {/* Progress */}
          <ProgressTracker
            progress={state?.progress ?? 0}
            step={state?.current_step ?? ""}
            status={status}
          />

          {/* Sub-queries */}
          {subQueries.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Research Queries
              </h3>
              <div className="flex flex-wrap gap-2">
                {subQueries.map((q, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-blue-50 text-blue-700 border border-blue-100 animate-in fade-in"
                    style={{
                      animationDelay: `${i * 60}ms`,
                      animationFillMode: "both",
                    }}
                  >
                    {q}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Sources */}
          {sources.length > 0 && (
            <SourceCards sources={sources} />
          )}

          {/* Chart + Findings side by side on large screens */}
          {(findings.length > 0 || chartLabels.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {chartLabels.length > 0 && (
                <ResearchChart data={chartData} />
              )}
              {findings.length > 0 && (
                <FindingsList findings={findings} />
              )}
            </div>
          )}

          {/* Summary */}
          {state?.summary && <SummarySection summary={state.summary} />}
        </div>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex items-center justify-center h-[60vh] text-center">
      <div className="space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto">
          <Search className="w-8 h-8 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            No research yet
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Start a conversation in the chat panel to begin researching any
            topic. The dashboard will update live as the agent works.
          </p>
        </div>
      </div>
    </div>
  );
}
