"""Analyze node — generates chart data from sources and findings."""

import json
from urllib.parse import urlparse
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage
from langchain_core.runnables import RunnableConfig


async def analyze(state: dict, config: RunnableConfig) -> dict:
    """Analyze sources and findings to generate chart data."""
    sources = state.get("sources", [])
    findings = state.get("findings", [])
    topic = state.get("topic", "")

    # Strategy 1: Source distribution by domain
    domain_counts: dict[str, int] = {}
    for src in sources:
        try:
            domain = urlparse(src["url"]).netloc.replace("www.", "")
            # Shorten long domains
            if len(domain) > 20:
                domain = domain[:17] + "..."
            domain_counts[domain] = domain_counts.get(domain, 0) + 1
        except Exception:
            pass

    if domain_counts:
        # Use domain distribution
        sorted_domains = sorted(domain_counts.items(), key=lambda x: x[1], reverse=True)[:8]
        chart_data = {
            "labels": [d[0] for d in sorted_domains],
            "values": [d[1] for d in sorted_domains],
            "chart_type": "bar",
        }
    else:
        chart_data = {"labels": [], "values": [], "chart_type": "bar"}

    # Strategy 2: Use LLM to create a topic-relevance chart if we have findings
    if findings:
        llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.2)
        # Suppress streaming so intermediate JSON output doesn't appear in chat
        response = await llm.with_config({"metadata": {"emit-messages": False}}).ainvoke([
            SystemMessage(content=(
                "Given these research findings, create a chart showing the relative importance "
                "or prevalence of different aspects/themes found in the research. "
                "Return ONLY a JSON object with: "
                '"labels" (array of 4-6 short theme names), '
                '"values" (array of numbers 1-100 representing importance/mentions), '
                '"chart_type" (either "bar" or "pie"). '
                'Example: {"labels": ["AI Safety", "Performance"], "values": [85, 72], "chart_type": "bar"}'
            )),
            HumanMessage(content=f"Topic: {topic}\n\nFindings: {json.dumps(findings)}"),
        ])

        try:
            content = response.content.strip()
            if content.startswith("```"):
                content = content.split("\n", 1)[1].rsplit("```", 1)[0].strip()
            llm_chart = json.loads(content)
            if "labels" in llm_chart and "values" in llm_chart:
                chart_data = llm_chart
        except (json.JSONDecodeError, KeyError):
            pass  # Keep the domain-based chart

    return {
        "chart_data": chart_data,
        "progress": 80,
        "current_step": "Analysis complete — generating visualizations",
        "status": "analyzing",
    }
