"""
Pydantic schemas for SmartFlow API request and response validation.
"""

import math
from pydantic import BaseModel, Field, model_validator
from typing import Any, Optional


def _validate_flow_inputs(graph: dict[str, dict[str, float]], source: str, sink: str) -> None:
    if not graph:
        raise ValueError("Graph must not be empty.")
    if source == sink:
        raise ValueError("Source and sink must be different nodes.")
    nodes = set(graph.keys())
    for u, neighbors in graph.items():
        for v, cap in neighbors.items():
            nodes.add(v)
            if not math.isfinite(cap):
                raise ValueError(f"Non-finite capacity on edge ({u}, {v}): {cap}")
            if cap < 0:
                raise ValueError(f"Negative capacity on edge ({u}, {v}): {cap}")
    if source not in nodes:
        raise ValueError(f"Source node '{source}' not found in graph.")
    if sink not in nodes:
        raise ValueError(f"Sink node '{sink}' not found in graph.")


def _validate_matching_inputs(
    left_nodes: list[str], right_nodes: list[str], edges: list[list[str]]
) -> None:
    if not left_nodes or not right_nodes:
        raise ValueError("Both left and right partitions must be non-empty.")
    left_set = set(left_nodes)
    right_set = set(right_nodes)
    if left_set & right_set:
        raise ValueError("Left and right partitions must be disjoint.")
    for edge in edges:
        if len(edge) != 2:
            raise ValueError(f"Each edge must have exactly 2 endpoints: {edge}")
        u, v = edge
        if u not in left_set:
            raise ValueError(f"Edge endpoint '{u}' not in left partition.")
        if v not in right_set:
            raise ValueError(f"Edge endpoint '{v}' not in right partition.")


# ─────────────────────────────────────────────
# Shared / common
# ─────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str = "ok"
    version: str
    message: str


class AlgorithmInfo(BaseModel):
    id: str
    name: str
    category: str
    syllabus_unit: str
    description: str
    complexity: str
    space_complexity: str


class AlgorithmsResponse(BaseModel):
    algorithms: list[AlgorithmInfo]


# ─────────────────────────────────────────────
# Network Flow (Unit-V)
# ─────────────────────────────────────────────

class FlowRequest(BaseModel):
    graph: dict[str, dict[str, float]] = Field(
        ...,
        description="Adjacency dict {source_node: {dest_node: capacity}}",
        json_schema_extra={"example": {"S": {"A": 10, "B": 8}, "A": {"T": 6}, "B": {"T": 10}}},
    )
    source: str = Field(..., description="Source node label")
    sink: str = Field(..., description="Sink node label")

    @model_validator(mode="after")
    def validate_graph(self) -> "FlowRequest":
        _validate_flow_inputs(self.graph, self.source, self.sink)
        return self


class MinCutInfo(BaseModel):
    source_side: list[str]
    sink_side: list[str]
    cut_edges: list[dict[str, Any]]
    cut_capacity: float


class FlowResponse(BaseModel):
    max_flow: float
    edge_flows: dict[str, dict[str, float]]
    residual_graph: dict[str, dict[str, float]]
    min_cut: MinCutInfo
    execution_trace: list[dict[str, Any]]
    operation_counts: dict[str, int]
    algorithm: str
    complexity: str


# ─────────────────────────────────────────────
# Bipartite Matching (Unit-V & Project Topic #8)
# ─────────────────────────────────────────────

class MatchingRequest(BaseModel):
    left_nodes: list[str] = Field(..., min_length=1, description="Left partition nodes")
    right_nodes: list[str] = Field(..., min_length=1, description="Right partition nodes")
    edges: list[list[str]] = Field(
        ...,
        description="List of [u, v] pairs connecting left to right nodes",
    )

    @model_validator(mode="after")
    def validate_bipartite(self) -> "MatchingRequest":
        _validate_matching_inputs(self.left_nodes, self.right_nodes, self.edges)
        return self


class MatchingResponse(BaseModel):
    matching: dict[str, str]
    matching_pairs: list[list[str]]
    matching_size: int
    unmatched_left: list[str]
    unmatched_right: list[str]
    execution_trace: list[dict[str, Any]]
    operation_counts: dict[str, int]
    algorithm: str
    complexity: str


# ─────────────────────────────────────────────
# Unit-I & Unit-IV Graph Algorithms
# ─────────────────────────────────────────────

class GraphAlgoRequest(BaseModel):
    graph: dict[str, dict[str, float]] = Field(
        ...,
        description="Adjacency dict {u: {v: weight}}",
        json_schema_extra={"example": {"A": {"B": 4, "C": 2}, "B": {"D": 3}, "C": {"D": 1}, "D": {}}},
    )
    start: Optional[str] = Field(None, description="Start node (for BFS, DFS, Dijkstra)")

    @model_validator(mode="after")
    def validate_graph(self) -> "GraphAlgoRequest":
        if not self.graph:
            raise ValueError("Graph must not be empty.")
        nodes = set(self.graph.keys())
        for u, nbrs in self.graph.items():
            for v, w in nbrs.items():
                nodes.add(v)
                if not math.isfinite(w):
                    raise ValueError(f"Non-finite weight on edge ({u}, {v}): {w}")
        if self.start is not None and self.start not in nodes:
            raise ValueError(f"Start node '{self.start}' not found in graph.")
        return self


class GraphAlgoResponse(BaseModel):
    algorithm: str
    unit: str
    complexity: str
    order: list[str]
    total_cost: Optional[float] = None
    distances: dict[str, Optional[float]]
    result_edges: list[dict[str, Any]]
    execution_trace: list[dict[str, Any]]
    operation_counts: dict[str, int]


# ─────────────────────────────────────────────
# Benchmarking
# ─────────────────────────────────────────────

class FlowBenchmarkRequest(BaseModel):
    graph: dict[str, dict[str, float]]
    source: str
    sink: str
    repeat: int = Field(default=5, ge=1, le=50)

    @model_validator(mode="after")
    def validate_graph(self) -> "FlowBenchmarkRequest":
        _validate_flow_inputs(self.graph, self.source, self.sink)
        return self


class MatchingBenchmarkRequest(BaseModel):
    left_nodes: list[str]
    right_nodes: list[str]
    edges: list[list[str]]
    repeat: int = Field(default=5, ge=1, le=50)

    @model_validator(mode="after")
    def validate_bipartite(self) -> "MatchingBenchmarkRequest":
        _validate_matching_inputs(self.left_nodes, self.right_nodes, self.edges)
        return self


class BenchmarkResult(BaseModel):
    algorithm: str
    complexity: str
    max_flow_or_matching: float
    mean_time_ms: float
    min_time_ms: float
    max_time_ms: float
    operation_counts: dict[str, int]
    correct: bool


class BenchmarkResponse(BaseModel):
    results: list[BenchmarkResult]
    note: str
    graph_nodes: int
    graph_edges: int
