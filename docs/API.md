# SmartFlow API Reference

Base URL: `http://localhost:8000/api` (interactive Swagger UI at `/docs`).

## General
- `GET /api/health` — Backend health status.
- `GET /api/algorithms` — Metadata and syllabus unit mapping for all 9 algorithms.

## Network Flow (Unit-V)
- `POST /api/flow/ford-fulkerson` — Ford–Fulkerson (DFS) + Min-Cut + trace.
- `POST /api/flow/edmonds-karp` — Edmonds–Karp (BFS Ford–Fulkerson) + Min-Cut + trace.

## Bipartite Matching (Unit-V & Topic #8)
- `POST /api/matching/max-flow` — Max-Flow Reduction (`S → U → V → T`).
- `POST /api/matching/kuhn` — DFS Augmenting-Path Matching.

## Graph Algorithms (Unit-I & Unit-IV)
- `POST /api/graph/bfs` — Breadth-First Search traversal.
- `POST /api/graph/dfs` — Depth-First Search traversal.
- `POST /api/graph/topological-sort` — Topological ordering of a DAG.
- `POST /api/graph/dijkstra` — Dijkstra's single-source shortest path.
- `POST /api/graph/kruskal` — Kruskal's Minimum Spanning Tree.

## Benchmarking
- `POST /api/benchmark/flow` — Benchmarks Ford–Fulkerson (DFS) vs. Edmonds–Karp (BFS).
- `POST /api/benchmark/matching` — Benchmarks Max-Flow Reduction vs. DFS Augmenting Paths.
