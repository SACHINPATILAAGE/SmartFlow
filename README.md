# SmartFlow

**An Interactive VIT DAA Syllabus Platform for Network Flow Optimization, Maximum Bipartite Matching, and Core Graph Algorithms**

> A Design and Analysis of Algorithms (DAA) course project aligned **100% with the VIT Computer Engineering DAA Syllabus (AY 2026–27)** — specifically **Unit-I**, **Unit-IV**, **Unit-V**, and **Course Project Topic #8 (*Network flow optimization and maximum matching*)**.

---

## Syllabus Alignment

Every algorithm implemented in SmartFlow comes directly from the DAA syllabus:

### Unit-V — Network Flows Optimization & Project Topic #8
| Algorithm | Complexity | Syllabus Topic |
|-----------|-----------|----------------|
| **Ford–Fulkerson (DFS)** | O(E × F) | Unit-V: Ford–Fulkerson Algorithm, cuts in graph, Max-Flow Min-Cut |
| **Edmonds–Karp (BFS)** | O(V × E²) | Unit-V Ford–Fulkerson + Unit-I BFS shortest augmenting paths |
| **Max-Flow Bipartite Matching** | O(V × E) | Unit-V: Matchings in bipartite graphs via unit-capacity flow reduction |
| **DFS Augmenting-Path Matching** | O(V × E) | Unit-V bipartite matching via Unit-I DFS augmenting paths |

### Unit-I & Unit-IV — Graph Traversals, Topological Sort & Greedy Graph Algorithms
| Algorithm | Complexity | Syllabus Topic |
|-----------|-----------|----------------|
| **Breadth-First Search (BFS)** | O(V + E) | Unit-I: Graph traversals (BFS) |
| **Depth-First Search (DFS)** | O(V + E) | Unit-I: Graph traversals (DFS) |
| **Topological Sorting (DAG)** | O(V + E) | Unit-I: Topological sorting |
| **Dijkstra's Shortest Path** | O((V + E) log V) | Unit-IV: Greedy shortest path & Project Topic #4 |
| **Kruskal's Minimum Spanning Tree** | O(E log E) | Unit-IV: Greedy minimum spanning tree (Union-Find) |

---

## Key Features & Tools

- **Network Flow Visualizer (Unit-V)**: Drag-and-drop node editor, step-accurate Flow View vs. Residual Network View (showing reverse residual edges), Min-Cut overlay (`S`-side vs `T`-side), textbook presets, random layered network generator, and JSON/SVG export.
- **Bipartite Matching Visualizer (Unit-V)**: Compares the classic Unit-V **Max-Flow Reduction** against **DFS Augmenting Paths**, with click-to-connect SVG nodes, an interactive adjacency matrix grid, and random bipartite generator.
- **Graph Lab (Unit-I & IV)**: Interactive visualizer for BFS, DFS, Topological Sort (with cycle rejection), Dijkstra's Shortest Path, and Kruskal's MST.
- **Algorithm Comparison & Benchmarks**: Compare Ford–Fulkerson vs. Edmonds–Karp and Max-Flow Matching vs. DFS Matching on presets, random graphs, or saved library graphs — plus an automated **Scalability Sweep** line chart.
- **Learning Center**: Syllabus Unit tags, copyable pseudocode, complexity analysis, and interactive **Practice Viva Mode** flashcards.
- **Saved Graphs Library**: Persist graphs in `localStorage`, import/export `.json` files, and load directly into any visualizer.

---

## Project Structure

```
smartflow/
├── backend/
│   ├── algorithms/
│   │   ├── ford_fulkerson.py       # Unit-V: DFS max-flow + min-cut
│   │   ├── edmonds_karp.py         # Unit-V + I: BFS shortest-path max-flow
│   │   ├── max_flow_matching.py    # Unit-V: Bipartite matching via max-flow reduction
│   │   ├── kuhn.py                 # Unit-V + I: DFS augmenting-path matching
│   │   └── graph_algorithms.py     # Unit-I & IV: BFS, DFS, TopoSort, Dijkstra, Kruskal
│   ├── api/routes/                 # flow.py, matching.py, graph.py, benchmark.py
│   ├── schemas/                    # Pydantic v2 request/response schemas
│   ├── tests/                      # 57 automated pytest checks
│   └── main.py                     # FastAPI entry point
├── frontend/
│   ├── public/favicon.svg
│   └── src/
│       ├── pages/                  # Landing, Dashboard, NetworkFlow, BipartiteMatching,
│       │                           # GraphAlgorithms, Comparison, LearningCenter, SavedGraphs
│       ├── utils/                  # presets.ts, storage.ts
│       └── services/api.ts
├── docs/                           # ALGORITHMS.md, API.md, ARCHITECTURE.md, TESTING.md
└── smoke_test.py                   # End-to-end verification script
```

---

## Running the Application

### 1. Start the Backend
From `smartflow/`:
```bash
python -m uvicorn backend.main:app --reload --port 8000
```

### 2. Start the Frontend
From `smartflow/frontend/`:
```bash
npm run dev
```
Open **http://localhost:5173** in your browser (Swagger UI is at **http://localhost:8000/docs**).

---

## Running Tests

From `smartflow/`:
```bash
python -m pytest backend/tests/ -v
python smoke_test.py
```

Frontend verification from `smartflow/frontend/`:
```bash
npx tsc --noEmit
npm run build
```
