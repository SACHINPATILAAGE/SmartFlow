"""
Edmonds-Karp Algorithm (BFS-based max flow)
============================================
Maximum flow using BFS to always find the shortest augmenting path
(fewest edges). Guarantees polynomial termination.

Time Complexity: O(V * E^2)
Space Complexity: O(V + E)
"""

from collections import deque
from typing import Any
from ._flow_common import (
    EPS,
    build_residual_graph,
    compute_flow_outputs,
    make_flow_node_states,
    snapshot_residual,
    validate_flow_inputs,
)


def edmonds_karp(
    graph: dict[str, dict[str, float]],
    source: str,
    sink: str,
    record_trace: bool = True,
) -> dict[str, Any]:
    """
    Edmonds-Karp algorithm: BFS-based max flow.

    Args:
        graph: {u: {v: capacity}} directed adjacency dict.
        source: Source node.
        sink: Sink node.
        record_trace: Whether to record per-step snapshots in execution_trace.

    Returns:
        Dict with max_flow, edge_flows, residual_graph, min_cut,
        execution_trace, operation_counts.
    """
    nodes = validate_flow_inputs(graph, source, sink)
    residual = build_residual_graph(graph, nodes)

    max_flow = 0.0
    execution_trace: list[dict[str, Any]] = []
    op_counts = {"bfs_calls": 0, "augmentations": 0, "bfs_nodes_visited": 0}
    step = 0

    if record_trace:
        execution_trace.append({
            "step": step,
            "operation": "initialize",
            "description": (
                f"Initialize Edmonds-Karp. Source: {source}, Sink: {sink}. "
                "BFS will find shortest augmenting paths."
            ),
            "current_flow": 0.0,
            "augmenting_path": [],
            "bottleneck": 0.0,
            "bfs_layers": [],
            "residual_snapshot": snapshot_residual(residual, graph),
            "highlighted_edges": [],
            "node_states": make_flow_node_states(nodes, source, sink),
        })
        step += 1

    while True:
        op_counts["bfs_calls"] += 1
        path, bottleneck, bfs_visited = _bfs_path(residual, source, sink, op_counts)

        if not path:
            if record_trace:
                execution_trace.append({
                    "step": step,
                    "operation": "complete",
                    "description": f"BFS found no augmenting path. Maximum flow = {max_flow}.",
                    "current_flow": max_flow,
                    "augmenting_path": [],
                    "bottleneck": 0.0,
                    "bfs_layers": [],
                    "residual_snapshot": snapshot_residual(residual, graph),
                    "highlighted_edges": [],
                    "node_states": make_flow_node_states(nodes, source, sink),
                })
            break

        op_counts["augmentations"] += 1

        if record_trace:
            path_edges = [{"from": path[i], "to": path[i + 1]} for i in range(len(path) - 1)]
            step_node_states = make_flow_node_states(nodes, source, sink, path)
            execution_trace.append({
                "step": step,
                "operation": "path_found",
                "description": (
                    f"BFS found shortest augmenting path ({len(path)-1} edges): "
                    f"{' → '.join(path)}. Bottleneck = {bottleneck}."
                ),
                "current_flow": max_flow,
                "augmenting_path": path,
                "bottleneck": bottleneck,
                "bfs_layers": bfs_visited,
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
                    f"Augment {bottleneck} units along path. Total flow: {max_flow}. "
                    "Residual capacities updated (forward decreased, reverse increased)."
                ),
                "current_flow": max_flow,
                "augmenting_path": path,
                "bottleneck": bottleneck,
                "bfs_layers": bfs_visited,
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
        "operation_counts": op_counts,
        "algorithm": "Edmonds-Karp (BFS)",
        "complexity": "O(V × E²)",
    }


def _bfs_path(
    residual: dict[str, dict[str, float]],
    source: str,
    sink: str,
    op_counts: dict[str, int],
) -> tuple[list[str], float, list[str]]:
    """BFS to find shortest augmenting path. Returns (path, bottleneck, visited_order)."""
    parent: dict[str, str | None] = {source: None}
    visited_order: list[str] = []
    queue = deque([source])

    while queue:
        u = queue.popleft()
        op_counts["bfs_nodes_visited"] += 1
        visited_order.append(u)

        if u == sink:
            path = []
            node: str | None = sink
            while node is not None:
                path.append(node)
                node = parent.get(node)
            path.reverse()
            bottleneck = min(residual[path[i]][path[i + 1]] for i in range(len(path) - 1))
            return path, bottleneck, visited_order

        for v in sorted(residual[u].keys()):
            if v not in parent and residual[u][v] > EPS:
                parent[v] = u
                queue.append(v)

    return [], 0.0, visited_order
