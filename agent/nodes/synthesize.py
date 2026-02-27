"""Synthesize node — produces the final research summary."""

import uuid
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from langchain_core.callbacks.manager import adispatch_custom_event
from langchain_core.runnables import RunnableConfig


async def synthesize(state: dict, config: RunnableConfig) -> dict:
    """Create a comprehensive research summary from all collected data."""
    topic = state.get("topic", "")
    sources = state.get("sources", [])
    findings = state.get("findings", [])

    # Build context for the LLM
    findings_text = "\n".join(
        f"- **{f['key']}**: {f['detail']}" for f in findings
    )
    source_count = len(sources)

    llm = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.4)
    # Suppress natural streaming — we emit the final message explicitly via manually_emit_message
    response = await llm.with_config({"metadata": {"emit-messages": False}}).ainvoke([
        SystemMessage(content=(
            "You are a research synthesizer. Create a clear, well-structured summary "
            "of the research findings. The summary should be 3-5 paragraphs, covering: "
            "1) Overview of the topic, 2) Key findings and trends, 3) Notable insights, "
            "4) Conclusion. Use markdown formatting. Be concise but informative."
        )),
        HumanMessage(content=(
            f"Topic: {topic}\n\n"
            f"Number of sources analyzed: {source_count}\n\n"
            f"Key Findings:\n{findings_text}"
        )),
    ])

    summary = response.content

    # Emit the summary as a chat message so it appears in CopilotChat
    await adispatch_custom_event(
        "manually_emit_message",
        {"message_id": str(uuid.uuid4()), "message": summary},
        config=config,
    )

    return {
        "summary": summary,
        "progress": 100,
        "current_step": "Research complete",
        "status": "complete",
        "messages": [AIMessage(content=summary)],
    }
