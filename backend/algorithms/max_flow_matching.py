"""
Maximum Bipartite Matching via Network Flow Reduction (Unit-V)
================================================================
Solves maximum bipartite matching by reducing the bipartite graph G = (U, V, E)
to a unit-capacity s-t flow network and running Ford-Fulkerson (BFS / Edmonds-Karp).

Syllabus Reference: Unit-V (Ford-Fulkerson Algorithm, Matchings in Bipartite Graphs)
Time Complexity: O(V * E)
Space Complexity: O(V + E)
"""

from typing import Any
from .edmonds_karp import edmonds_karp


def max_flow_bipartite_matching(
    left_nodes: list[str],
    right_nodes: list[str],
    edges: list[tuple[str, str]],
    record_trace: bool = True,
) -> dict[str, Any]:
    """
    Maximum bipartite matching via Unit-V reduction to Ford-Fulkerson Max-Flow.

    Constructs directed network:
      S -> u (cap 1) for u in left_nodes
      u -> v (cap 1) for (u, v) in edges
      v -> T (cap 1) for v in right_nodes
    """
    left_set = set(left_nodes)
    right_set = set(right_nodes)

    if left_set & right_set:
        raise ValueError("Left and right partitions must be disjoint.")

    for u, v in edges:
        if u not in left_set:
            raise ValueError(f"Edge endpoint '{u}' not in left partition.")
        if v not in right_set:
            raise ValueError(f"Edge endpoint '{v}' not in right partition.")

    # Choose unique super-source / super-sink names that cannot collide with user labels
    all_names = left_set | right_set
    src = "S" if "S" not in all_names else "__SOURCE__"
    snk = "T" if "T" not in all_names else "__SINK__"
    while src in all_names or src == snk:
        src = f"_{src}_"
    while snk in all_names or snk == src:
        snk = f"_{snk}_"

    flow_graph: dict[str, dict[str, float]] = {src: {}, snk: {}}
    for u in left_nodes:
        flow_graph[src][u] = 1.0
        flow_graph[u] = {}
    for v in right_nodes:
        flow_graph[v] = {snk: 1.0}

    for u, v in edges:
        flow_graph[u][v] = 1.0

    flow_res = edmonds_karp(flow_graph, src, snk, record_trace=record_trace)

    # Extract matched pairs from saturated u -> v edges
    match_left: dict[str, str | None] = {u: None for u in left_nodes}
    match_right: dict[str, str | None] = {v: None for v in right_nodes}

    for u in left_nodes:
        for v, fl in flow_res["edge_flows"].get(u, {}).items():
            if fl > 0.5 and v in right_set:
                match_left[u] = v
                match_right[v] = u

    matching_pairs = [(u, v) for u, v in match_left.items() if v is not None]
    unmatched_left = [u for u in left_nodes if match_left[u] is None]
    unmatched_right = [v for v in right_nodes if match_right[v] is None]

    # Translate flow execution trace into bipartite matching steps
    execution_trace: list[dict[str, Any]] = []
    if record_trace:
        running_left: dict[str, str | None] = {u: None for u in left_nodes}
        running_right: dict[str, str | None] = {v: None for v in right_nodes}

        execution_trace.append({
            "step": 0,
            "operation": "build_flow_network",
            "description": (
                f"Reduce bipartite graph to unit-capacity flow network: "
                f"add super-source {src} → U (cap 1), U → V (cap 1), and V → super-sink {snk} (cap 1)."
            ),
            "current_matching": {},
            "matching_size": 0,
            "active_path": [],
            "node_states": _node_states(left_nodes, right_nodes, running_left, running_right),
            "edge_states": _edge_states(edges, running_left, running_right),
        })

        step_idx = 1
        for fstep in flow_res["execution_trace"]:
            op = fstep["operation"]
            if op == "path_found":
                # Path looks like [src, u1, v1, ..., snk]
                inner = [n for n in fstep.get("augmenting_path", []) if n not in (src, snk)]
                execution_trace.append({
                    "step": step_idx,
                    "operation": "flow_path_found",
                    "description": (
                        f"BFS in residual flow network found augmenting path: "
                        f"{' → '.join(fstep['augmenting_path'])} (bottleneck = 1)."
                    ),
                    "current_matching": {k: v for k, v in running_left.items() if v is not None},
                    "matching_size": sum(1 for v in running_left.values() if v is not None),
                    "active_path": inner,
                    "node_states": _node_states(left_nodes, right_nodes, running_left, running_right),
                    "edge_states": _edge_states(edges, running_left, running_right),
                })
                step_idx += 1
            elif op == "update_residual":
                inner = [n for n in fstep.get("augmenting_path", []) if n not in (src, snk)]
                # Reconstruct current matching from residual snapshot at this step
                running_left = {u: None for u in left_nodes}
                running_right = {v: None for v in right_nodes}
                for e in fstep.get("residual_snapshot", []):
                    if (
                        e["is_original_edge"]
                        and e["from"] in left_set
                        and e["to"] in right_set
                        and e["residual_capacity"] < 0.5
                    ):
                        running_left[e["from"]] = e["to"]
                        running_right[e["to"]] = e["from"]
                m_size = sum(1 for v in running_left.values() if v is not None)
                execution_trace.append({
                    "step": step_idx,
                    "operation": "augment_matching",
                    "description": (
                        f"Pushed 1 unit of flow along {' → '.join(fstep['augmenting_path'])}. "
                        f"Current matching size = {m_size}."
                    ),
                    "current_matching": {k: v for k, v in running_left.items() if v is not None},
                    "matching_size": m_size,
                    "active_path": inner,
                    "node_states": _node_states(left_nodes, right_nodes, running_left, running_right),
                    "edge_states": _edge_states(edges, running_left, running_right),
                })
                step_idx += 1

        execution_trace.append({
            "step": step_idx,
            "operation": "complete",
            "description": (
                f"Max-Flow reduction complete. Max Flow = {int(flow_res['max_flow'])} "
                f"= Maximum Matching Size ({len(matching_pairs)})."
            ),
            "current_matching": {u: v for u, v in matching_pairs},
            "matching_size": len(matching_pairs),
            "active_path": [],
            "node_states": _node_states(left_nodes, right_nodes, match_left, match_right),
            "edge_states": _edge_states(edges, match_left, match_right),
        })

    return {
        "matching": {u: v for u, v in matching_pairs},
        "matching_pairs": matching_pairs,
        "matching_size": len(matching_pairs),
        "unmatched_left": unmatched_left,
        "unmatched_right": unmatched_right,
        "execution_trace": execution_trace,
        "operation_counts": {
            "bfs_calls": flow_res["operation_counts"]["bfs_calls"],
            "augmentations": flow_res["operation_counts"]["augmentations"],
            "bfs_nodes_visited": flow_res["operation_counts"]["bfs_nodes_visited"],
        },
        "algorithm": "Max-Flow Reduction (Ford-Fulkerson BFS)",
        "complexity": "O(V × E)",
    }


def _node_states(
    left_nodes: list[str],
    right_nodes: list[str],
    match_left: dict[str, str | None],
    match_right: dict[str, str | None],
) -> dict[str, str]:
    states: dict[str, str] = {}
    for u in left_nodes:
        states[u] = "matched" if match_left.get(u) else "unmatched"
    for v in right_nodes:
        states[v] = "matched" if match_right.get(v) else "unmatched"
    return states


def _edge_states(
    edges: list[tuple[str, str]],
    match_left: dict[str, str | None],
    match_right: dict[str, str | None],
) -> list[dict[str, str]]:
    return [
        {
            "from": u,
            "to": v,
            "state": "matched" if (match_left.get(u) == v and match_right.get(v) == u) else "unmatched",
        }
        for u, v in edges
    ]
