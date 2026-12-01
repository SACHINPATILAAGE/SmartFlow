"""
Ford-Fulkerson Algorithm (DFS-based)
=====================================
Finds the maximum flow in a directed network using DFS to find augmenting paths.

Time Complexity: O(E * F) where E = edges, F = max flow value (for integer capacities)
Space Complexity: O(V + E) for the residual graph
"""

from typing import Any
from ._flow_common import (
    EPS,
    build_residual_graph,
    compute_flow_outputs,
    make_flow_node_states,
    snapshot_residual,
    validate_flow_inputs,
)


def ford_fulkerson(
    graph: dict[str, dict[str, float]],
    source: str,
    sink: str,
    record_trace: bool = True,
) -> dict[str, Any]:
    """
    Ford-Fulkerson algorithm using DFS augmenting paths.

    Args:
        graph: Adjacency dict {u: {v: capacity}} for directed edges.
        source: Source node label.
        sink: Sink node label.
        record_trace: Whether to record per-step snapshots in execution_trace.

    Returns:
        Dictionary with max_flow, edge_flows, residual_graph, execution_trace,
        min_cut, and operation_counts.
    """
    nodes = validate_flow_inputs(graph, source, sink)
    residual = build_residual_graph(graph, nodes)

    max_flow: float = 0.0
    execution_trace: list[dict[str, Any]] = []
    operation_counts = {"dfs_calls": 0, "augmentations": 0, "path_searches": 0}
    step = 0

    if record_trace:
        execution_trace.append({
            "step": step,
            "operation": "initialize",
            "description": f"Initialize Ford-Fulkerson. Source: {source}, Sink: {sink}. Build residual graph.",
            "current_flow": 0.0,
            "augmenting_path": [],
            "bottleneck": 0.0,
            "residual_snapshot": snapshot_residual(residual, graph),
            "highlighted_edges": [],
            "node_states": make_flow_node_states(nodes, source, sink),
        })
        step += 1

    # Main loop: find augmenting paths via DFS
    while True:
        operation_counts["path_searches"] += 1
        path, bottleneck = _dfs_augmenting_path(residual, source, sink, operation_counts)

        if not path:
            if record_trace:
                execution_trace.append({
                    "step": step,
                    "operation": "complete",
                    "description": f"No augmenting path found from {source} to {sink}. Algorithm complete. Maximum flow = {max_flow}.",
                    "current_flow": max_flow,
                    "augmenting_path": [],
                    "bottleneck": 0.0,
                    "residual_snapshot": snapshot_residual(residual, graph),
                    "highlighted_edges": [],
                    "node_states": make_flow_node_states(nodes, source, sink),
                })
            break

        operation_counts["augmentations"] += 1

        if record_trace:
            path_edges = [{"from": path[i], "to": path[i + 1]} for i in range(len(path) - 1)]
            step_node_states = make_flow_node_states(nodes, source, sink, path)
            execution_trace.append({
                "step": step,
                "operation": "path_found",
                "description": (
                    f"DFS found augmenting path: {' → '.join(path)}. "
                    f"Bottleneck capacity = {bottleneck}."
                ),
                "current_flow": max_flow,
                "augmenting_path": path,
                "bottleneck": bottleneck,
                "residual_snapshot": snapshot_residual(residual, graph),
                "highlighted_edges": path_edges,
                "node_states": step_node_states,
            })
            step += 1

        for i in range(len(path) - 1):
            u, v = path[i], path[i + 1]
            residual[u][v] -= bottleneck
            residual[v][u] += bottleneck

        max_flow += bottleneck

        if record_trace:
            execution_trace.append({
                "step": step,
                "operation": "update_residual",
                "description": (
                    f"Update residual graph: send {bottleneck} units along path. "
                    f"Total flow so far: {max_flow}."
                ),
                "current_flow": max_flow,
                "augmenting_path": path,
                "bottleneck": bottleneck,
                "residual_snapshot": snapshot_residual(residual, graph),
                "highlighted_edges": path_edges,
                "node_states": step_node_states,
            })
            step += 1

    edge_flows, min_cut = compute_flow_outputs(graph, residual, nodes, source)

    return {
        "max_flow": max_flow,
        "edge_flows": edge_flows,
        "residual_graph": {u: dict(v_caps) for u, v_caps in residual.items()},
        "min_cut": min_cut,
        "execution_trace": execution_trace,
        "operation_counts": operation_counts,
        "algorithm": "Ford-Fulkerson (DFS)",
        "complexity": "O(E × F)",
    }


def _dfs_augmenting_path(
    residual: dict[str, dict[str, float]],
    source: str,
    sink: str,
    operation_counts: dict[str, int],
) -> tuple[list[str], float]:
    """DFS to find an augmenting path. Returns (path, bottleneck) or ([], 0)."""
    visited: set[str] = set()
    parent: dict[str, str | None] = {source: None}
    stack = [source]

    while stack:
        operation_counts["dfs_calls"] += 1
        u = stack.pop()
        if u in visited:
            continue
        visited.add(u)

        if u == sink:
            path = []
            node: str | None = sink
            while node is not None:
                path.append(node)
                node = parent.get(node)
            path.reverse()

            bottleneck = float("inf")
            for i in range(len(path) - 1):
                bottleneck = min(bottleneck, residual[path[i]][path[i + 1]])

            return path, bottleneck

        # Sort neighbors for deterministic output
        for v in sorted(residual[u].keys()):
            if v not in visited and residual[u][v] > EPS:
                parent[v] = u
                stack.append(v)

    return [], 0.0
