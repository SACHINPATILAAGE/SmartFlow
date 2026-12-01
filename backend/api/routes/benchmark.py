"""
Benchmark API routes - compare syllabus algorithm performance on equivalent inputs.
Runs algorithms with record_trace=False so timings reflect core execution speed
rather than per-step snapshot serialization overhead.
"""

import copy
import logging
import time
from fastapi import APIRouter
from ...schemas import (
    BenchmarkResponse,
    BenchmarkResult,
    FlowBenchmarkRequest,
    MatchingBenchmarkRequest,
)
from ...algorithms.edmonds_karp import edmonds_karp
from ...algorithms.ford_fulkerson import ford_fulkerson
from ...algorithms.kuhn import kuhn_matching
from ...algorithms.max_flow_matching import max_flow_bipartite_matching

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/benchmark", tags=["Benchmarking"])


def _failed_result(name: str, complexity: str) -> BenchmarkResult:
    return BenchmarkResult(
        algorithm=name,
        complexity=complexity,
        max_flow_or_matching=-1,
        mean_time_ms=-1,
        min_time_ms=-1,
        max_time_ms=-1,
        operation_counts={},
        correct=False,
    )


@router.post("/flow", response_model=BenchmarkResponse)
async def benchmark_flow(request: FlowBenchmarkRequest):
    """Benchmark Ford-Fulkerson (DFS) vs Edmonds-Karp (BFS) on the same network."""
    graph = request.graph
    source = request.source
    sink = request.sink
    repeat = request.repeat

    nodes = set(graph.keys())
    for nbrs in graph.values():
        nodes.update(nbrs.keys())
    edge_count = sum(len(nbrs) for nbrs in graph.values())

    algorithms = [
        ("Ford-Fulkerson (DFS)", "O(E × F)", ford_fulkerson),
        ("Edmonds-Karp (BFS)", "O(V × E²)", edmonds_karp),
    ]

    results: list[BenchmarkResult] = []
    reference_flow: float | None = None
    failures: list[str] = []

    for name, complexity, algo_fn in algorithms:
        times: list[float] = []
        last_result = None
        try:
            for _ in range(repeat):
                g_copy = copy.deepcopy(graph)
                t_start = time.perf_counter()
                last_result = algo_fn(g_copy, source, sink, record_trace=False)
                t_end = time.perf_counter()
                times.append((t_end - t_start) * 1000)

            flow_val = last_result["max_flow"]
            if reference_flow is None:
                reference_flow = flow_val
            correct = abs(flow_val - reference_flow) < 1e-9

            results.append(BenchmarkResult(
                algorithm=name,
                complexity=complexity,
                max_flow_or_matching=flow_val,
                mean_time_ms=sum(times) / len(times),
                min_time_ms=min(times),
                max_time_ms=max(times),
                operation_counts=last_result["operation_counts"],
                correct=correct,
            ))
        except Exception as exc:
            logger.exception("Flow benchmark failed for %s", name)
            failures.append(f"{name}: {exc}")
            results.append(_failed_result(name, complexity))

    note = (
        f"Each Unit-V flow algorithm ran {repeat} time(s) with trace recording disabled "
        "to measure core execution speed."
    )
    if failures:
        note = f"{note} Failures: {'; '.join(failures)}"

    return BenchmarkResponse(
        results=results,
        note=note,
        graph_nodes=len(nodes),
        graph_edges=edge_count,
    )


@router.post("/matching", response_model=BenchmarkResponse)
async def benchmark_matching(request: MatchingBenchmarkRequest):
    """Benchmark Max-Flow Reduction vs DFS Augmenting Paths on the same bipartite graph."""
    left_nodes = request.left_nodes
    right_nodes = request.right_nodes
    edges_raw = [tuple(e) for e in request.edges]
    repeat = request.repeat

    node_count = len(left_nodes) + len(right_nodes)

    algorithms = [
        ("Max-Flow Reduction (Unit-V)", "O(V × E)", max_flow_bipartite_matching),
        ("DFS Augmenting Paths (Kuhn)", "O(V × E)", kuhn_matching),
    ]

    results: list[BenchmarkResult] = []
    reference_matching: int | None = None
    failures: list[str] = []

    for name, complexity, algo_fn in algorithms:
        times: list[float] = []
        last_result = None
        try:
            for _ in range(repeat):
                t_start = time.perf_counter()
                last_result = algo_fn(
                    list(left_nodes),
                    list(right_nodes),
                    list(edges_raw),
                    record_trace=False,
                )
                t_end = time.perf_counter()
                times.append((t_end - t_start) * 1000)

            m_size = last_result["matching_size"]
            if reference_matching is None:
                reference_matching = m_size
            correct = m_size == reference_matching

            results.append(BenchmarkResult(
                algorithm=name,
                complexity=complexity,
                max_flow_or_matching=float(m_size),
                mean_time_ms=sum(times) / len(times),
                min_time_ms=min(times),
                max_time_ms=max(times),
                operation_counts=last_result["operation_counts"],
                correct=correct,
            ))
        except Exception as exc:
            logger.exception("Matching benchmark failed for %s", name)
            failures.append(f"{name}: {exc}")
            results.append(_failed_result(name, complexity))

    note = (
        f"Each bipartite matching algorithm ran {repeat} time(s) with trace recording disabled. "
        "Compares Unit-V Max-Flow Reduction against direct DFS augmenting paths."
    )
    if failures:
        note = f"{note} Failures: {'; '.join(failures)}"

    return BenchmarkResponse(
        results=results,
        note=note,
        graph_nodes=node_count,
        graph_edges=len(edges_raw),
    )
