"""Extract info node — uses Groq LLM to extract key findings from sources."""

import json
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage
from langchain_core.runnables import RunnableConfig


async def extract_info(state: dict, config: RunnableConfig) -> dict:
    """Extract key findings from the collected sources."""
    sources = state.get("sources", [])
    topic = state.get("topic", "")

    if not sources:
        return {
            "findings": [],
            "progress": 60,
            "current_step": "No sources to extract from",
            "status": "extracting",
        }

    # Prepare source summaries for the LLM
    source_text = ""
    for i, src in enumerate(sources[:10]):  # Limit to top 10 sources
        source_text += f"\n[Source {i+1}] {src['title']}\nURL: {src['url']}\nContent: {src['content'][:500]}\n"

    llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.2)
    # Suppress streaming so intermediate JSON output doesn't appear in chat
    response = await llm.with_config({"metadata": {"emit-messages": False}}).ainvoke([
        SystemMessage(content=(
            "You are a research analyst. Extract 5-8 key findings from the provided sources. "
            "Each finding should be a distinct insight related to the topic. "
            "Return ONLY a JSON array of objects with keys: "
            '"key" (short title, 3-6 words), "detail" (1-2 sentence explanation), '
            '"source_url" (the URL where this finding came from). '
            "Example: [{\"key\": \"Rising Adoption Rates\", \"detail\": \"The technology has seen 40% growth...\", \"source_url\": \"https://...\"}]"
        )),
        HumanMessage(content=f"Topic: {topic}\n\nSources:\n{source_text}"),
    ])

    try:
        content = response.content.strip()
        if content.startswith("```"):
            content = content.split("\n", 1)[1].rsplit("```", 1)[0].strip()
        findings = json.loads(content)
    except (json.JSONDecodeError, IndexError):
        findings = [
            {
                "key": "Research Summary",
                "detail": f"Found {len(sources)} sources related to {topic}.",
                "source_url": sources[0]["url"] if sources else "",
            }
        ]

    return {
        "findings": findings,
        "progress": 60,
        "current_step": f"Extracted {len(findings)} key findings",
        "status": "extracting",
    }
