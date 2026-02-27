"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Source } from "@/lib/types";
import { ExternalLink, Globe } from "lucide-react";

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return url;
  }
}

function ScoreBar({ score }: { score: number }) {
  const percentage = Math.round(score * 100);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-blue-400 to-blue-600"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-[10px] text-muted-foreground w-8 text-right">
        {percentage}%
      </span>
    </div>
  );
}

export default function SourceCards({ sources }: { sources: Source[] }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
        Sources ({sources.length})
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {sources.map((source, i) => (
          <Card
            key={`${source.url}-${i}`}
            className="group hover:shadow-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-2"
            style={{ animationDelay: `${i * 80}ms`, animationFillMode: "both" }}
          >
            <CardHeader className="pb-2 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-sm leading-tight line-clamp-2">
                  {source.title}
                </CardTitle>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <CardDescription className="flex items-center gap-1 text-xs">
                <Globe className="w-3 h-3" />
                {getHostname(source.url)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-xs text-muted-foreground line-clamp-3">
                {source.content}
              </p>
              <ScoreBar score={source.score} />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
