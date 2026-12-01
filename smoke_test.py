"""
SmartFlow — Syllabus-Aligned Integration Smoke Test.
Run from the smartflow/ directory:
    python smoke_test.py
"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from backend.algorithms.ford_fulkerson import ford_fulkerson
from backend.algorithms.edmonds_karp import edmonds_karp
from backend.algorithms.kuhn import kuhn_matching
from backend.algorithms.max_flow_matching import max_flow_bipartite_matching
from backend.algorithms.graph_algorithms import (
    bfs_traversal, dfs_traversal, topological_sort, dijkstra_shortest_path, kruskal_mst
)

PASS = "\033[92m✓\033[0m"
FAIL = "\033[91m✗\033[0m"
errors = []


def check(name, got, expected):
    if got == expected:
        print(f"  {PASS} {name}: {got}")
    else:
        print(f"  {FAIL} {name}: got {got!r}, expected {expected!r}")
        errors.append(name)


print("── Unit-V: Network Flow ──────────────────────────")
g = {
    "S": {"A": 10, "B": 8},
    "A": {"B": 4, "T": 6},
    "B": {"T": 10},
    "T": {},
}
ff = ford_fulkerson(g, "S", "T")
ek = edmonds_karp(g, "S", "T")
check("Ford-Fulkerson (DFS) max_flow", ff["max_flow"], 16)
check("Edmonds-Karp (BFS)  max_flow", ek["max_flow"], 16)
check("Min-cut == max_flow (FF)", ff["min_cut"]["cut_capacity"], 16)

print()
print("── Unit-V: Bipartite Matching ────────────────────")
ln = ["u1", "u2", "u3"]
rn = ["v1", "v2", "v3"]
edges = [("u1", "v1"), ("u1", "v2"), ("u2", "v1"), ("u3", "v2"), ("u3", "v3")]
mf = max_flow_bipartite_matching(ln, rn, edges)
ku = kuhn_matching(ln, rn, edges)
check("Max-Flow Reduction matching_size", mf["matching_size"], 3)
check("DFS Augmenting Path matching_size", ku["matching_size"], 3)

print()
print("── Unit-I & Unit-IV: Graph Algorithms ────────────")
dag = {"A": {"B": 4, "C": 2}, "B": {"D": 3}, "C": {"B": 1, "D": 5}, "D": {}}
check("BFS start node", bfs_traversal(dag, "A")["order"][0], "A")
check("DFS visited count", len(dfs_traversal(dag, "A")["order"]), 4)
check("Topological Sort length", len(topological_sort(dag)["order"]), 4)
check("Dijkstra shortest A->B", dijkstra_shortest_path(dag, "A")["distances"]["B"], 3.0)
check("Kruskal MST total_cost", kruskal_mst(dag)["total_cost"], 6.0)

print()
print("── Module & Route Verification ───────────────────")
try:
    from backend.main import app
    api_paths = {r.path for r in app.routes if hasattr(r, "path") and r.path.startswith("/api/")}
    expected_paths = {
        "/api/health", "/api/algorithms",
        "/api/flow/ford-fulkerson", "/api/flow/edmonds-karp",
        "/api/matching/max-flow", "/api/matching/kuhn",
        "/api/graph/bfs", "/api/graph/dfs", "/api/graph/topological-sort",
        "/api/graph/dijkstra", "/api/graph/kruskal",
        "/api/benchmark/flow", "/api/benchmark/matching",
    }
    check("All 13 syllabus API endpoints mounted", expected_paths.issubset(api_paths), True)
    print(f"  Mounted API routes ({len(api_paths)}): {sorted(api_paths)}")
except Exception as exc:
    print(f"  {FAIL} Import error: {exc}")
    errors.append("imports")

print()
if errors:
    print(f"FAILED: {len(errors)} check(s) failed — {errors}")
    sys.exit(1)
else:
    print("=== ALL SYLLABUS SMOKE TESTS PASSED ===")
