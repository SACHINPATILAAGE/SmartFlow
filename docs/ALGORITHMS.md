# SmartFlow — Syllabus Algorithms Reference

All 9 algorithms in SmartFlow are implemented from scratch (without NetworkX) and mapped directly to the **VIT DAA Syllabus (AY 2026–27)**.

## Unit-V — Network Flows Optimization

### 1. Ford–Fulkerson (DFS)
- **File:** `backend/algorithms/ford_fulkerson.py`
- **Complexity:** `O(E × F)` time, `O(V + E)` space
- **Details:** Uses DFS in the residual graph to discover augmenting paths, pushes bottleneck capacity, creates reverse residual edges, and computes the `s-t` Min-Cut upon termination.

### 2. Edmonds–Karp (BFS Ford–Fulkerson)
- **File:** `backend/algorithms/edmonds_karp.py`
- **Complexity:** `O(V × E²)` time, `O(V + E)` space
- **Details:** Combines Unit-I BFS with Unit-V Ford–Fulkerson so every augmentation picks a shortest augmenting path (fewest edges).

### 3. Maximum Bipartite Matching via Max-Flow Reduction
- **File:** `backend/algorithms/max_flow_matching.py`
- **Complexity:** `O(V × E)` time, `O(V + E)` space
- **Details:** Reduces `G = (U, V, E)` to a unit-capacity directed flow network `S → U → V → T` and solves via Ford–Fulkerson (BFS).

### 4. DFS Augmenting-Path Bipartite Matching
- **File:** `backend/algorithms/kuhn.py`
- **Complexity:** `O(V × E)` time, `O(V + E)` space
- **Details:** Finds alternating augmenting paths directly from unmatched vertices in `U` using Unit-I DFS.

## Unit-I & Unit-IV — Graph Algorithms

- **File:** `backend/algorithms/graph_algorithms.py`
- **BFS Traversal (Unit-I):** `O(V + E)` level-order traversal using a queue.
- **DFS Traversal (Unit-I):** `O(V + E)` recursive exploration.
- **Topological Sorting (Unit-I):** `O(V + E)` Kahn's in-degree BFS on a DAG (rejects cyclic graphs).
- **Dijkstra's Shortest Path (Unit-IV):** `O((V + E) log V)` greedy single-source shortest path (non-negative weights).
- **Kruskal's Minimum Spanning Tree (Unit-IV):** `O(E log E)` greedy MST with Union-Find (path compression + union by rank).
