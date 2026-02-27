export interface Source {
  title: string;
  url: string;
  content: string;
  score: number;
}

export interface Finding {
  key: string;
  detail: string;
  source_url: string;
}

export interface ChartData {
  labels: string[];
  values: number[];
  chart_type: "bar" | "pie";
}

export type ResearchStatus =
  | "idle"
  | "planning"
  | "searching"
  | "extracting"
  | "analyzing"
  | "synthesizing"
  | "complete";

export interface ResearchState {
  topic: string;
  sub_queries: string[];
  sources: Source[];
  findings: Finding[];
  chart_data: ChartData;
  summary: string;
  progress: number;
  current_step: string;
  status: ResearchStatus;
}
