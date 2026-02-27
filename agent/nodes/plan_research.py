"""Plan research node — breaks the topic into sub-queries using Groq LLM."""

import json
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage
from langchain_core.runnables import RunnableConfig


async def plan_research(state: dict, config: RunnableConfig) -> dict:
    """Break the research topic into 3-5 focused sub-queries."""
    topic = (state.get("topic") or "").strip()

    # If no explicit topic set, extract from the last human message in the conversation
    if not topic:
        for msg in reversed(state.get("messages", [])):
            msg_type = getattr(msg, "type", None) or (msg.get("role") if isinstance(msg, dict) else None)
            if msg_type == "human":
                content = getattr(msg, "content", None) or (msg.get("content") if isinstance(msg, dict) else "")
                if isinstance(content, str):
                    topic = content.strip()
                elif isinstance(content, list):
                    for part in content:
                        if isinstance(part, dict) and part.get("type") == "text":
                            topic = part.get("text", "").strip()
                            break
                if topic:
                    break

    llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.3)
    # Suppress streaming so intermediate JSON output doesn't appear in chat
    response = await llm.with_config({"metadata": {"emit-messages": False}}).ainvoke([
        SystemMessage(content=(
            "You are a research planner. Given a topic, break it into 3-5 specific, "
            "diverse search queries that together cover the topic comprehensively. "
            "Return ONLY a JSON array of strings, no other text. "
            "Example: [\"query 1\", \"query 2\", \"query 3\"]"
        )),
        HumanMessage(content=f"Topic: {topic}"),
    ])

    try:
        content = response.content.strip()
        # Handle markdown code blocks
        if content.startswith("```"):
            content = content.split("\n", 1)[1].rsplit("```", 1)[0].strip()
        sub_queries = json.loads(content)
    except (json.JSONDecodeError, IndexError):
        # Fallback: create basic queries from the topic
        sub_queries = [
            f"{topic} overview",
            f"{topic} latest developments",
            f"{topic} key challenges",
        ]

    return {
        "sub_queries": sub_queries,
        "topic": topic,  # persist the resolved topic back into state
        "progress": 15,
        "current_step": f"Planned {len(sub_queries)} research queries",
        "status": "planning",
    }
