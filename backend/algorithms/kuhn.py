"""
DFS Augmenting-Path Bipartite Matching (Kuhn's Method)
=======================================================
Finds maximum-cardinality matching in a bipartite graph using Unit-I DFS augmentation.

Time Complexity: O(V × E) where V = |U| (left partition), E = number of edges
Space Complexity: O(V + E)
"""

from typing import Any


def kuhn_matching(
    left_nodes: list[str],
    right_nodes: list[str],
    edges: list[tuple[str, str]],
    record_trace: bool = True,
) -> dict[str, Any]:
    """
    Kuhn's algorithm for maximum bipartite matching.

    Args:
        left_nodes: List of left partition node labels.
        right_nodes: List of right partition node labels.
        edges: List of (u, v) edges where u ∈ left_nodes, v ∈ right_nodes.

    Returns:
        Dict with matching, matching_size, unmatched_left, unmatched_right,
        execution_trace, operation_counts.
    """
    # Validation
    left_set = set(left_nodes)
    right_set = set(right_nodes)

    if left_set & right_set:
        raise ValueError("Left and right partitions must be disjoint.")

    for u, v in edges:
        if u not in left_set:
            raise ValueError(f"Edge endpoint '{u}' not in left partition.")
        if v not in right_set:
            raise ValueError(f"Edge endpoint '{v}' not in right partition.")

    # Build adjacency for left nodes
    adj: dict[str, list[str]] = {u: [] for u in left_nodes}
    for u, v in edges:
        adj[u].append(v)

    # match_right[v] = u means v is matched to u, or None
    match_right: dict[str, str | None] = {v: None for v in right_nodes}
    # match_left[u] = v or None
    match_left: dict[str, str | None] = {u: None for u in left_nodes}

    execution_trace: list[dict[str, Any]] = []
    op_counts = {"dfs_calls": 0, "augmentations": 0, "total_tries": 0}
    step = 0
    matching_size = 0

    if record_trace:
        execution_trace.append({
            "step": step,
            "operation": "initialize",
            "description": (
                f"Initialize Kuhn's Algorithm. "
                f"Left nodes: {left_nodes}. Right nodes: {right_nodes}. "
                f"Edges: {edges}."
            ),
            "current_matching": {},
            "matching_size": 0,
            "active_path": [],
            "active_node": None,
            "node_states": _node_states(left_nodes, right_nodes, match_left, match_right),
            "edge_states": _edge_states(edges, match_left, match_right),
        })
        step += 1

    for u in left_nodes:
        op_counts["total_tries"] += 1
        visited_right: set[str] = set()

        if record_trace:
            execution_trace.append({
                "step": step,
                "operation": "try_match",
                "description": f"Try to find augmenting path starting from left node '{u}'.",
                "current_matching": {k: v for k, v in match_left.items() if v is not None},
                "matching_size": matching_size,
                "active_path": [u],
                "active_node": u,
                "node_states": _node_states(left_nodes, right_nodes, match_left, match_right, active=u),
                "edge_states": _edge_states(edges, match_left, match_right),
            })
            step += 1

        aug_path: list[str] = []
        found = _dfs_augment(u, adj, match_right, match_left, visited_right, op_counts, aug_path)
        if found:
            aug_path.reverse()

        if found:
            matching_size += 1
            op_counts["augmentations"] += 1
            if record_trace:
                execution_trace.append({
                    "step": step,
                    "operation": "augmented",
                    "description": (
                        f"Augmenting path found for '{u}'. "
                        f"Path: {' → '.join(aug_path)}. "
                        f"Matching size: {matching_size}."
                    ),
                    "current_matching": {k: v for k, v in match_left.items() if v is not None},
                    "matching_size": matching_size,
                    "active_path": aug_path,
                    "active_node": u,
                    "node_states": _node_states(left_nodes, right_nodes, match_left, match_right, active=u),
                    "edge_states": _edge_states(edges, match_left, match_right),
                })
                step += 1
        elif record_trace:
            execution_trace.append({
                "step": step,
                "operation": "no_augment",
                "description": f"No augmenting path found for '{u}'. Skip.",
                "current_matching": {k: v for k, v in match_left.items() if v is not None},
                "matching_size": matching_size,
                "active_path": [u],
                "active_node": u,
                "node_states": _node_states(left_nodes, right_nodes, match_left, match_right, active=u),
                "edge_states": _edge_states(edges, match_left, match_right),
            })
            step += 1

    # Final matching pairs
    matching_pairs = [(u, v) for u, v in match_left.items() if v is not None]
    unmatched_left = [u for u in left_nodes if match_left[u] is None]
    unmatched_right = [v for v in right_nodes if match_right[v] is None]

    if record_trace:
        execution_trace.append({
            "step": step,
            "operation": "complete",
            "description": (
                f"Kuhn's Algorithm complete. Maximum matching size: {matching_size}. "
                f"Matched pairs: {matching_pairs}."
            ),
            "current_matching": {u: v for u, v in matching_pairs},
            "matching_size": matching_size,
            "active_path": [],
            "active_node": None,
            "node_states": _node_states(left_nodes, right_nodes, match_left, match_right),
            "edge_states": _edge_states(edges, match_left, match_right),
        })

    return {
        "matching": {u: v for u, v in matching_pairs},
        "matching_pairs": matching_pairs,
        "matching_size": matching_size,
        "unmatched_left": unmatched_left,
        "unmatched_right": unmatched_right,
        "execution_trace": execution_trace,
        "operation_counts": op_counts,
        "algorithm": "Kuhn's Algorithm (DFS)",
        "complexity": "O(V × E)",
    }


def _dfs_augment(
    u: str,
    adj: dict[str, list[str]],
    match_right: dict[str, str | None],
    match_left: dict[str, str | None],
    visited: set[str],
    op_counts: dict[str, int],
    path: list[str],
) -> bool:
    """DFS to find augmenting path from left node u."""
    op_counts["dfs_calls"] += 1
    for v in sorted(adj[u]):
        if v not in visited:
            visited.add(v)
            current_match = match_right[v]
            if current_match is None or _dfs_augment(
                current_match, adj, match_right, match_left, visited, op_counts, path
            ):
                match_right[v] = u
                match_left[u] = v
                path.append(v)
                path.append(u)
                return True
    return False


def _node_states(
    left_nodes: list[str],
    right_nodes: list[str],
    match_left: dict[str, str | None],
    match_right: dict[str, str | None],
    active: str | None = None,
) -> dict[str, str]:
    states: dict[str, str] = {}
    for u in left_nodes:
        if u == active:
            states[u] = "active"
        elif match_left.get(u):
            states[u] = "matched"
        else:
            states[u] = "unmatched"
    for v in right_nodes:
        if match_right.get(v):
            states[v] = "matched"
        else:
            states[v] = "unmatched"
    return states


def _edge_states(
    edges: list[tuple[str, str]],
    match_left: dict[str, str | None],
    match_right: dict[str, str | None],
) -> list[dict[str, str]]:
    result = []
    for u, v in edges:
        is_matched = match_left.get(u) == v and match_right.get(v) == u
        result.append({"from": u, "to": v, "state": "matched" if is_matched else "unmatched"})
    return result
