"""Shared state schema for the research agent."""

from typing import Annotated
from typing_extensions import TypedDict  # required for pydantic schema generation
from langgraph.graph.message import add_messages
from langchain_core.messages import AnyMessage
from typing import List


class Source(TypedDict):
    title: str
    url: str
    content: str
    score: float


class Finding(TypedDict):
    key: str
    detail: str
    source_url: str


class ChartData(TypedDict):
    labels: List[str]
    values: List[float]
    chart_type: str  # 'bar' | 'pie'


class ResearchState(TypedDict):
    messages: Annotated[List[AnyMessage], add_messages]
    topic: str
    sub_queries: List[str]
    sources: List[Source]
    findings: List[Finding]
    chart_data: ChartData
    summary: str
    progress: int  # 0-100
    current_step: str
    status: str  # idle|planning|searching|extracting|analyzing|synthesizing|complete
