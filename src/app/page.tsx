"use client";

import dynamic from "next/dynamic";

const ResearchApp = dynamic(() => import("./components/research-app"), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center space-y-3">
        <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-muted-foreground">
          Loading Research Canvas...
        </p>
      </div>
    </div>
  ),
});

export default function Home() {
  return <ResearchApp />;
}
