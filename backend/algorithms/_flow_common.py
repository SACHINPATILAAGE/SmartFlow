"""
Shared validation, residual-graph, min-cut, and trace snapshot helpers
for network flow algorithms (Ford-Fulkerson & Edmonds-Karp).
"""

from collections import defaultdict, deque
from typing import Any

EPS = 1e-9


def validate_flow_inputs(
    graph: dict[str, dict[str, float]],
    source: str,
    sink: str,
) -> set[str]:
    """Validate flow network inputs and return the full set of vertex labels."""
    nodes = set(graph.keys())
    for neighbors in graph.values():
        nodes.update(neighbors.keys())

    if source not in nodes:
        raise ValueError(f"Source node '{source}' not found in graph.")
    if sink not in nodes:
        raise ValueError(f"Sink node '{sink}' not found in graph.")
    if source == sink:
        raise ValueError("Source and sink must be different nodes.")

    for u, neighbors in graph.items():
        for v, cap in neighbors.items():
            if cap < 0:
                raise ValueError(f"Negative capacity on edge ({u}, {v}): {cap}")
    return nodes


def build_residual_graph(
    graph: dict[str, dict[str, float]],
    nodes: set[str],
) -> dict[str, dict[str, float]]:
    """Build initial residual capacity adjacency dictionary including 0-cap reverse edges."""
    residual: dict[str, dict[str, float]] = defaultdict(lambda: defaultdict(float))
    for u, neighbors in graph.items():
        for v, cap in neighbors.items():
            residual[u][v] += cap
            if u not in residual[v]:
                residual[v][u] += 0.0

    for node in nodes:
        if node not in residual:
            residual[node] = defaultdict(float)
    return residual


def bfs_reachable(
    residual: dict[str, dict[str, float]],
    source: str,
) -> set[str]:
    """Find all vertices reachable from source via positive residual edges."""
    visited = {source}
    queue = deque([source])
    while queue:
        u = queue.popleft()
        for v, cap in residual[u].items():
            if cap > EPS and v not in visited:
                visited.add(v)
                queue.append(v)
    return visited


def compute_flow_outputs(
    graph: dict[str, dict[str, float]],
    residual: dict[str, dict[str, float]],
    nodes: set[str],
    source: str,
) -> tuple[dict[str, dict[str, float]], dict[str, Any]]:
    """Compute final edge_flows and s-t min_cut metadata from the final residual graph."""
    edge_flows: dict[str, dict[str, float]] = {}
    for u, neighbors in graph.items():
        edge_flows[u] = {
            v: max(0.0, cap - residual[u][v])
            for v, cap in neighbors.items()
        }

    reachable = bfs_reachable(residual, source)
    cut_edges = [
        {"from": u, "to": v, "capacity": cap}
        for u, neighbors in graph.items()
        for v, cap in neighbors.items()
        if u in reachable and v not in reachable and cap > 0
    ]
    min_cut = {
        "source_side": list(reachable),
        "sink_side": [n for n in nodes if n not in reachable],
        "cut_edges": cut_edges,
        "cut_capacity": sum(e["capacity"] for e in cut_edges),
    }
    return edge_flows, min_cut


def snapshot_residual(
    residual: dict[str, dict[str, float]],
    original: dict[str, dict[str, float]],
) -> list[dict[str, Any]]:
    """Create a JSON-serializable snapshot of residual capacities for trace playback."""
    edges: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()
    for u, neighbors in residual.items():
        for v, cap in neighbors.items():
            if (u, v) in seen:
                continue
            seen.add((u, v))
            orig_neighbors = original.get(u)
            is_original = orig_neighbors is not None and v in orig_neighbors
            orig_cap = orig_neighbors.get(v, 0.0) if orig_neighbors else 0.0
            edges.append({
                "from": u,
                "to": v,
                "residual_capacity": cap,
                "is_original_edge": is_original,
                "original_capacity": orig_cap,
            })
    return edges


def make_flow_node_states(
    nodes: set[str],
    source: str,
    sink: str,
    path: list[str] | None = None,
) -> dict[str, str]:
    """Compute node visualization state map for a flow trace step."""
    if not path:
        return {n: "normal" for n in nodes}
    path_set = set(path)
    return {
        n: (
            "source" if n == source
            else "sink" if n == sink
            else "path" if n in path_set
            else "normal"
        )
        for n in nodes
    }

