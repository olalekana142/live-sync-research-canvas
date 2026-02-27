"""LangGraph research graph definition."""

from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import MemorySaver
from state import ResearchState
from nodes.plan_research import plan_research
from nodes.search_web import search_web
from nodes.extract_info import extract_info
from nodes.analyze import analyze
from nodes.synthesize import synthesize


def build_research_graph():
    """Build and compile the research agent graph.

    Flow: plan_research -> search_web -> extract_info -> analyze -> synthesize
    """
    workflow = StateGraph(ResearchState)

    # Add nodes
    workflow.add_node("plan_research", plan_research)
    workflow.add_node("search_web", search_web)
    workflow.add_node("extract_info", extract_info)
    workflow.add_node("analyze", analyze)
    workflow.add_node("synthesize", synthesize)

    # Define edges (linear pipeline)
    workflow.add_edge(START, "plan_research")
    workflow.add_edge("plan_research", "search_web")
    workflow.add_edge("search_web", "extract_info")
    workflow.add_edge("extract_info", "analyze")
    workflow.add_edge("analyze", "synthesize")
    workflow.add_edge("synthesize", END)

    return workflow.compile(checkpointer=MemorySaver())
