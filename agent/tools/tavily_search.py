"""Tavily web search tool wrapper."""

import os
from tavily import TavilyClient


def search_tavily(query: str, max_results: int = 5) -> list[dict]:
    """Search the web using Tavily and return structured results."""
    client = TavilyClient(api_key=os.getenv("TAVILY_API_KEY"))
    response = client.search(
        query=query,
        max_results=max_results,
        include_answer=False,
    )
    return [
        {
            "title": r.get("title", ""),
            "url": r.get("url", ""),
            "content": r.get("content", ""),
            "score": round(r.get("score", 0.0), 3),
        }
        for r in response.get("results", [])
    ]
