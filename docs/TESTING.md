# SmartFlow Testing Guide

## Automated Test Suite (`57` pytest checks)

Run from `smartflow/`:

```bash
python -m pytest backend/tests/ -v
```

### Test Files
| File | Focus |
|---|---|
| `test_ford_fulkerson.py` | DFS max-flow, residual rerouting, min-cut equality, input validation |
| `test_edmonds_karp.py` | BFS shortest augmenting paths, consistency with FF, min-cut |
| `test_max_flow_matching.py` | Unit-V flow reduction, `S`/`T` label safety, agreement with DFS matching |
| `test_kuhn.py` | DFS augmenting paths, disjoint partitions, reassignments |
| `test_graph_algorithms.py` | BFS levels, DFS reachability, DAG topological sort & cycle rejection, Dijkstra, Kruskal MST |
| `test_api.py` | Pydantic validation, route handlers, strict JSON (`allow_nan=False`) serialization |

## Smoke Test & Frontend Build

```bash
python smoke_test.py
cd frontend && npx tsc --noEmit && npm run build
```
