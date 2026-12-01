"""
Syllabus Graph Algorithms (Unit-I & Unit-IV)
============================================
1. Breadth-First Search (BFS) - Unit-I
2. Depth-First Search (DFS) - Unit-I
3. Topological Sorting (Kahn's BFS) - Unit-I
4. Dijkstra's Shortest Path (Greedy) - Unit-IV
5. Kruskal's Minimum Spanning Tree (Greedy) - Unit-IV
"""

from collections import deque
import heapq
from typing import Any


def _collect_nodes(graph: dict[str, dict[str, float]]) -> list[str]:
    nodes = set(graph.keys())
    for nbrs in graph.values():
        nodes.update(nbrs.keys())
    return sorted(nodes)


def bfs_traversal(
    graph: dict[str, dict[str, float]],
    start: str,
) -> dict[str, Any]:
    """Unit-I: Breadth-First Search traversal from start node."""
    nodes = _collect_nodes(graph)
    if start not in nodes:
        raise ValueError(f"Start node '{start}' not found in graph.")

    visited: set[str] = {start}
    queue: deque[str] = deque([start])
    order: list[str] = []
    tree_edges: list[dict[str, str]] = []
    distances: dict[str, int | None] = {n: None for n in nodes}
    distances[start] = 0
    trace: list[dict[str, Any]] = []
    step = 0

    trace.append({
        "step": step,
        "operation": "initialize",
        "description": f"Initialize BFS queue with start node '{start}' (level 0).",
        "visited_order": [],
        "frontier": [start],
        "active_node": start,
        "highlighted_edges": [],
        "node_states": {n: ("active" if n == start else "unvisited") for n in nodes},
        "distances": dict(distances),
    })
    step += 1

    while queue:
        u = queue.popleft()
        order.append(u)
        newly_discovered = []
        for v in sorted(graph.get(u, {}).keys()):
            if v not in visited:
                visited.add(v)
                distances[v] = (distances[u] or 0) + 1
                queue.append(v)
                tree_edges.append({"from": u, "to": v})
                newly_discovered.append(v)

        trace.append({
            "step": step,
            "operation": "visit_node",
            "description": (
                f"Dequeue '{u}' (level {distances[u]}). "
                + (
                    f"Discovered neighbors: {', '.join(newly_discovered)}."
                    if newly_discovered
                    else "No new unvisited neighbors."
                )
            ),
            "visited_order": list(order),
            "frontier": list(queue),
            "active_node": u,
            "highlighted_edges": list(tree_edges),
            "node_states": {
                n: (
                    "active" if n == u
                    else "visited" if n in order
                    else "frontier" if n in visited
                    else "unvisited"
                )
                for n in nodes
            },
            "distances": dict(distances),
        })
        step += 1

    trace.append({
        "step": step,
        "operation": "complete",
        "description": f"BFS complete. Traversal order: {' → '.join(order)}.",
        "visited_order": list(order),
        "frontier": [],
        "active_node": None,
        "highlighted_edges": list(tree_edges),
        "node_states": {n: ("visited" if n in visited else "unvisited") for n in nodes},
        "distances": dict(distances),
    })

    return {
        "algorithm": "Breadth-First Search (BFS)",
        "unit": "Unit-I",
        "complexity": "O(V + E)",
        "order": order,
        "total_cost": None,
        "distances": distances,
        "result_edges": tree_edges,
        "execution_trace": trace,
        "operation_counts": {"nodes_visited": len(order), "tree_edges": len(tree_edges)},
    }


def dfs_traversal(
    graph: dict[str, dict[str, float]],
    start: str,
) -> dict[str, Any]:
    """Unit-I: Depth-First Search traversal from start node."""
    nodes = _collect_nodes(graph)
    if start not in nodes:
        raise ValueError(f"Start node '{start}' not found in graph.")

    visited: set[str] = set()
    order: list[str] = []
    tree_edges: list[dict[str, str]] = []
    trace: list[dict[str, Any]] = []
    step = 0

    trace.append({
        "step": step,
        "operation": "initialize",
        "description": f"Initialize DFS starting at '{start}'.",
        "visited_order": [],
        "frontier": [start],
        "active_node": start,
        "highlighted_edges": [],
        "node_states": {n: ("active" if n == start else "unvisited") for n in nodes},
        "distances": {},
    })
    step += 1

    def dfs(u: str, parent: str | None) -> None:
        nonlocal step
        visited.add(u)
        order.append(u)
        if parent is not None:
            tree_edges.append({"from": parent, "to": u})

        trace.append({
            "step": step,
            "operation": "visit_node",
            "description": (
                f"Visit '{u}'"
                + (f" via edge {parent} → {u}." if parent else " (root).")
            ),
            "visited_order": list(order),
            "frontier": [],
            "active_node": u,
            "highlighted_edges": list(tree_edges),
            "node_states": {
                n: ("active" if n == u else "visited" if n in visited else "unvisited")
                for n in nodes
            },
            "distances": {},
        })
        step += 1

        for v in sorted(graph.get(u, {}).keys()):
            if v not in visited:
                dfs(v, u)

    dfs(start, None)

    trace.append({
        "step": step,
        "operation": "complete",
        "description": f"DFS complete. Traversal order: {' → '.join(order)}.",
        "visited_order": list(order),
        "frontier": [],
        "active_node": None,
        "highlighted_edges": list(tree_edges),
        "node_states": {n: ("visited" if n in visited else "unvisited") for n in nodes},
        "distances": {},
    })

    return {
        "algorithm": "Depth-First Search (DFS)",
        "unit": "Unit-I",
        "complexity": "O(V + E)",
        "order": order,
        "total_cost": None,
        "distances": {},
        "result_edges": tree_edges,
        "execution_trace": trace,
        "operation_counts": {"nodes_visited": len(order), "tree_edges": len(tree_edges)},
    }


def topological_sort(graph: dict[str, dict[str, float]]) -> dict[str, Any]:
    """Unit-I: Topological Sorting using Kahn's in-degree BFS on a DAG."""
    nodes = _collect_nodes(graph)
    if not nodes:
        raise ValueError("Graph must not be empty.")

    in_deg: dict[str, int] = {n: 0 for n in nodes}
    for u, nbrs in graph.items():
        for v in nbrs:
            if u == v:
                raise ValueError(f"Self-loop on '{u}' creates a cycle; DAG required.")
            in_deg[v] += 1

    queue = deque(sorted(n for n in nodes if in_deg[n] == 0))
    order: list[str] = []
    trace: list[dict[str, Any]] = []
    step = 0

    trace.append({
        "step": step,
        "operation": "initialize",
        "description": (
            f"Compute in-degrees. Zero in-degree nodes queued: {', '.join(queue) or 'None'}."
        ),
        "visited_order": [],
        "frontier": list(queue),
        "active_node": None,
        "highlighted_edges": [],
        "node_states": {n: ("frontier" if in_deg[n] == 0 else "unvisited") for n in nodes},
        "distances": dict(in_deg),
    })
    step += 1

    processed_edges: list[dict[str, str]] = []
    while queue:
        u = queue.popleft()
        order.append(u)
        unlocked: list[str] = []
        for v in sorted(graph.get(u, {}).keys()):
            in_deg[v] -= 1
            processed_edges.append({"from": u, "to": v})
            if in_deg[v] == 0:
                queue.append(v)
                unlocked.append(v)

        trace.append({
            "step": step,
            "operation": "emit_vertex",
            "description": (
                f"Output '{u}' in topological order."
                + (f" Unlocked zero in-degree: {', '.join(unlocked)}." if unlocked else "")
            ),
            "visited_order": list(order),
            "frontier": list(queue),
            "active_node": u,
            "highlighted_edges": list(processed_edges),
            "node_states": {
                n: (
                    "active" if n == u
                    else "visited" if n in order
                    else "frontier" if n in queue
                    else "unvisited"
                )
                for n in nodes
            },
            "distances": dict(in_deg),
        })
        step += 1

    if len(order) != len(nodes):
        raise ValueError("Graph contains a cycle; topological sorting requires a DAG.")

    trace.append({
        "step": step,
        "operation": "complete",
        "description": f"Topological Sort complete: {' → '.join(order)}.",
        "visited_order": list(order),
        "frontier": [],
        "active_node": None,
        "highlighted_edges": list(processed_edges),
        "node_states": {n: "visited" for n in nodes},
        "distances": dict(in_deg),
    })

    return {
        "algorithm": "Topological Sorting (DAG)",
        "unit": "Unit-I",
        "complexity": "O(V + E)",
        "order": order,
        "total_cost": None,
        "distances": {},
        "result_edges": processed_edges,
        "execution_trace": trace,
        "operation_counts": {"vertices_ordered": len(order), "edges_processed": len(processed_edges)},
    }


def dijkstra_shortest_path(
    graph: dict[str, dict[str, float]],
    start: str,
) -> dict[str, Any]:
    """Unit-IV: Greedy Dijkstra's Single-Source Shortest Path algorithm."""
    nodes = _collect_nodes(graph)
    if start not in nodes:
        raise ValueError(f"Start node '{start}' not found in graph.")

    for u, nbrs in graph.items():
        for v, w in nbrs.items():
            if w < 0:
                raise ValueError(f"Negative weight on edge ({u}, {v}): {w}. Dijkstra requires weights >= 0.")

    dist: dict[str, float] = {n: float("inf") for n in nodes}
    parent: dict[str, str | None] = {n: None for n in nodes}
    dist[start] = 0.0
    settled: set[str] = set()
    pq: list[tuple[float, str]] = [(0.0, start)]
    order: list[str] = []
    trace: list[dict[str, Any]] = []
    step = 0

    def safe_dists() -> dict[str, float | None]:
        return {k: (None if v == float("inf") else v) for k, v in dist.items()}

    def spt_edges() -> list[dict[str, str]]:
        return [{"from": p, "to": n} for n, p in parent.items() if p is not None]

    trace.append({
        "step": step,
        "operation": "initialize",
        "description": f"Initialize Dijkstra from '{start}': dist[{start}] = 0, all others = ∞.",
        "visited_order": [],
        "frontier": [start],
        "active_node": start,
        "highlighted_edges": [],
        "node_states": {n: ("active" if n == start else "unvisited") for n in nodes},
        "distances": safe_dists(),
    })
    step += 1

    relaxations = 0
    while pq:
        d, u = heapq.heappop(pq)
        if u in settled:
            continue
        settled.add(u)
        order.append(u)

        relaxed_notes: list[str] = []
        for v, w in sorted(graph.get(u, {}).items()):
            if v not in settled and d + w < dist[v]:
                dist[v] = d + w
                parent[v] = u
                heapq.heappush(pq, (dist[v], v))
                relaxations += 1
                relaxed_notes.append(f"{v}→{dist[v]:g}")

        trace.append({
            "step": step,
            "operation": "settle_and_relax",
            "description": (
                f"Extract min '{u}' (dist = {d:g}). "
                + (f"Relaxed: {', '.join(relaxed_notes)}." if relaxed_notes else "No shorter paths found.")
            ),
            "visited_order": list(order),
            "frontier": sorted({v for _, v in pq if v not in settled}),
            "active_node": u,
            "highlighted_edges": spt_edges(),
            "node_states": {
                n: ("active" if n == u else "visited" if n in settled else "unvisited")
                for n in nodes
            },
            "distances": safe_dists(),
        })
        step += 1

    final_edges = spt_edges()
    trace.append({
        "step": step,
        "operation": "complete",
        "description": f"Dijkstra complete. Settled {len(settled)}/{len(nodes)} reachable vertices.",
        "visited_order": list(order),
        "frontier": [],
        "active_node": None,
        "highlighted_edges": final_edges,
        "node_states": {n: ("visited" if n in settled else "unvisited") for n in nodes},
        "distances": safe_dists(),
    })

    return {
        "algorithm": "Dijkstra's Shortest Path",
        "unit": "Unit-IV",
        "complexity": "O((V + E) log V)",
        "order": order,
        "total_cost": None,
        "distances": safe_dists(),
        "result_edges": final_edges,
        "execution_trace": trace,
        "operation_counts": {"settled_nodes": len(settled), "relaxations": relaxations},
    }


def kruskal_mst(graph: dict[str, dict[str, float]]) -> dict[str, Any]:
    """Unit-IV: Greedy Kruskal's Minimum Spanning Tree (using Union-Find)."""
    nodes = _collect_nodes(graph)
    if not nodes:
        raise ValueError("Graph must not be empty.")

    # Treat edges as undirected (deduplicating u-v / v-u by min weight)
    undirected: dict[tuple[str, str], float] = {}
    for u, nbrs in graph.items():
        for v, w in nbrs.items():
            if u == v:
                continue
            key = (u, v) if u < v else (v, u)
            if key not in undirected or w < undirected[key]:
                undirected[key] = w

    sorted_edges = sorted([(w, u, v) for (u, v), w in undirected.items()])

    uf_parent = {n: n for n in nodes}
    uf_rank = {n: 0 for n in nodes}

    def find(x: str) -> str:
        while uf_parent[x] != x:
            uf_parent[x] = uf_parent[uf_parent[x]]
            x = uf_parent[x]
        return x

    def union(a: str, b: str) -> bool:
        ra, rb = find(a), find(b)
        if ra == rb:
            return False
        if uf_rank[ra] < uf_rank[rb]:
            ra, rb = rb, ra
        uf_parent[rb] = ra
        if uf_rank[ra] == uf_rank[rb]:
            uf_rank[ra] += 1
        return True

    mst_edges: list[dict[str, Any]] = []
    mst_cost = 0.0
    trace: list[dict[str, Any]] = []
    step = 0

    trace.append({
        "step": step,
        "operation": "initialize",
        "description": f"Sort {len(sorted_edges)} undirected edges by weight. Initialize {len(nodes)} disjoint sets.",
        "visited_order": [],
        "frontier": [],
        "active_node": None,
        "highlighted_edges": [],
        "node_states": {n: "unvisited" for n in nodes},
        "distances": {},
    })
    step += 1

    in_mst_nodes: set[str] = set()
    rejected = 0
    for w, u, v in sorted_edges:
        accepted = union(u, v)
        if accepted:
            mst_edges.append({"from": u, "to": v, "weight": w})
            mst_cost += w
            in_mst_nodes.add(u)
            in_mst_nodes.add(v)
            desc = f"Edge ({u}, {v}) weight {w:g}: ACCEPTED into MST. Total MST cost = {mst_cost:g}."
            op = "accept_edge"
        else:
            rejected += 1
            desc = f"Edge ({u}, {v}) weight {w:g}: REJECTED (would form a cycle)."
            op = "reject_edge"

        trace.append({
            "step": step,
            "operation": op,
            "description": desc,
            "visited_order": [f"{e['from']}-{e['to']}" for e in mst_edges],
            "frontier": [],
            "active_node": u,
            "highlighted_edges": [{"from": e["from"], "to": e["to"]} for e in mst_edges],
            "node_states": {n: ("visited" if n in in_mst_nodes else "unvisited") for n in nodes},
            "distances": {},
        })
        step += 1
        if len(mst_edges) == len(nodes) - 1:
            break

    trace.append({
        "step": step,
        "operation": "complete",
        "description": (
            f"Kruskal's MST complete. Selected {len(mst_edges)} edges, total weight = {mst_cost:g}."
        ),
        "visited_order": [f"{e['from']}-{e['to']}({e['weight']:g})" for e in mst_edges],
        "frontier": [],
        "active_node": None,
        "highlighted_edges": [{"from": e["from"], "to": e["to"]} for e in mst_edges],
        "node_states": {n: ("visited" if n in in_mst_nodes else "unvisited") for n in nodes},
        "distances": {},
    })

    return {
        "algorithm": "Kruskal's Minimum Spanning Tree",
        "unit": "Unit-IV",
        "complexity": "O(E log E)",
        "order": [f"{e['from']}–{e['to']} ({e['weight']:g})" for e in mst_edges],
        "total_cost": mst_cost,
        "distances": {},
        "result_edges": mst_edges,
        "execution_trace": trace,
        "operation_counts": {"mst_edges": len(mst_edges), "cycles_avoided": rejected},
    }
