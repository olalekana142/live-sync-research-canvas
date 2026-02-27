"use client";

import { Badge } from "@/components/ui/badge";
import { ResearchStatus } from "@/lib/types";

const statusConfig: Record<
  ResearchStatus,
  { label: string; className: string }
> = {
  idle: {
    label: "Idle",
    className: "bg-gray-100 text-gray-600 border-gray-200",
  },
  planning: {
    label: "Planning",
    className: "bg-blue-100 text-blue-700 border-blue-200 animate-pulse",
  },
  searching: {
    label: "Searching",
    className: "bg-amber-100 text-amber-700 border-amber-200 animate-pulse",
  },
  extracting: {
    label: "Extracting",
    className: "bg-orange-100 text-orange-700 border-orange-200 animate-pulse",
  },
  analyzing: {
    label: "Analyzing",
    className: "bg-purple-100 text-purple-700 border-purple-200 animate-pulse",
  },
  synthesizing: {
    label: "Synthesizing",
    className: "bg-indigo-100 text-indigo-700 border-indigo-200 animate-pulse",
  },
  complete: {
    label: "Complete",
    className: "bg-green-100 text-green-700 border-green-200",
  },
};

export default function StatusBadge({ status }: { status: ResearchStatus }) {
  const config = statusConfig[status] || statusConfig.idle;
  return (
    <Badge variant="outline" className={`text-xs px-3 py-1 ${config.className}`}>
      {config.label}
    </Badge>
  );
}
