"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText } from "lucide-react";

export default function SummarySection({ summary }: { summary: string }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
        Summary
      </h3>
      <Card className="animate-in fade-in slide-in-from-bottom-3 duration-500">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-500" />
            Research Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="prose prose-sm max-w-none text-sm leading-relaxed text-foreground/90">
            {summary.split("\n").map((paragraph, i) => {
              if (!paragraph.trim()) return null;

              // Handle markdown bold
              const parts = paragraph.split(/(\*\*.*?\*\*)/g);
              return (
                <p key={i} className="mb-3 last:mb-0">
                  {parts.map((part, j) => {
                    if (part.startsWith("**") && part.endsWith("**")) {
                      return (
                        <strong key={j}>{part.slice(2, -2)}</strong>
                      );
                    }
                    return part;
                  })}
                </p>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
