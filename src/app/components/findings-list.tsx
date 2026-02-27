"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Finding } from "@/lib/types";
import { Lightbulb, ExternalLink } from "lucide-react";

export default function FindingsList({ findings }: { findings: Finding[] }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
        Key Findings ({findings.length})
      </h3>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            Research Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {findings.map((finding, i) => (
              <div
                key={i}
                className="flex gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors animate-in fade-in slide-in-from-left-2"
                style={{
                  animationDelay: `${i * 100}ms`,
                  animationFillMode: "both",
                }}
              >
                <div className="shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                  {i + 1}
                </div>
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium">{finding.key}</p>
                  <p className="text-xs text-muted-foreground">
                    {finding.detail}
                  </p>
                  {finding.source_url && (
                    <a
                      href={finding.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] text-blue-600 hover:underline"
                    >
                      <ExternalLink className="w-2.5 h-2.5" />
                      Source
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
