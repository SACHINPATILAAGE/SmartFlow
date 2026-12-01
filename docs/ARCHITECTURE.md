# SmartFlow Architecture

SmartFlow is a full-stack client–server platform built with **FastAPI (Python 3.12)** and **React 18 + TypeScript + Vite + Tailwind CSS**.

## Backend (`backend/`)
- `algorithms/` — Pure Python implementations (no NetworkX) producing structured `execution_trace` snapshots for step-by-step playback:
  - `ford_fulkerson.py`, `edmonds_karp.py`
  - `max_flow_matching.py`, `kuhn.py`
  - `graph_algorithms.py`
- `schemas/` — Pydantic v2 validators ensuring valid directed networks, disjoint bipartite partitions, finite non-negative capacities, and strict JSON responses.
- `api/routes/` — Modular routers (`flow.py`, `matching.py`, `graph.py`, `benchmark.py`).

## Frontend (`frontend/src/`)
- Interactive custom SVG visualizers with node dragging (`NetworkFlowPage`, `GraphAlgorithmsPage`), click-to-connect bipartite edges (`BipartiteMatchingPage`), residual/min-cut overlays, Recharts benchmarking (`ComparisonPage`), syllabus Learning Center (`LearningCenterPage`), and `localStorage` + JSON/SVG export (`SavedGraphsPage`, `utils/storage.ts`).
