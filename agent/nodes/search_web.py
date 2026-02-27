"""Search web node — runs Tavily search for each sub-query."""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from tools.tavily_search import search_tavily


async def search_web(state: dict) -> dict:
    """Search the web for each sub-query and collect sources."""
    sub_queries = state.get("sub_queries", [])
    all_sources = []
    seen_urls = set()

    for i, query in enumerate(sub_queries):
        try:
            results = search_tavily(query, max_results=3)
            for result in results:
                if result["url"] not in seen_urls:
                    seen_urls.add(result["url"])
                    all_sources.append(result)
        except Exception:
            pass  # Skip failed queries gracefully

    progress = 25 + int((len(all_sources) / max(len(sub_queries) * 3, 1)) * 20)

    return {
        "sources": all_sources,
        "progress": min(progress, 45),
        "current_step": f"Found {len(all_sources)} unique sources",
        "status": "searching",
    }
