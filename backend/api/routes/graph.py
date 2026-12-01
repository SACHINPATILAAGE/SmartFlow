"""
API routes for Unit-I & Unit-IV Syllabus Graph Algorithms.
(BFS, DFS, Topological Sort, Dijkstra's Shortest Path, Kruskal's MST)
"""

from fastapi import APIRouter, HTTPException
from ...schemas import GraphAlgoRequest, GraphAlgoResponse
from ...algorithms.graph_algorithms import (
    bfs_traversal,
    dfs_traversal,
    topological_sort,
    dijkstra_shortest_path,
    kruskal_mst,
)

router = APIRouter(prefix="/graph", tags=["Graph Algorithms (Unit-I & IV)"])


def _first_node(graph: dict[str, dict[str, float]]) -> str:
    return sorted(graph.keys())[0]


def _wrap(res: dict) -> GraphAlgoResponse:
    return GraphAlgoResponse(**res)


@router.post("/bfs", response_model=GraphAlgoResponse)
async def run_bfs(request: GraphAlgoRequest):
    """Unit-I: Breadth-First Search traversal."""
    try:
        start = request.start or _first_node(request.graph)
        return _wrap(bfs_traversal(request.graph, start))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/dfs", response_model=GraphAlgoResponse)
async def run_dfs(request: GraphAlgoRequest):
    """Unit-I: Depth-First Search traversal."""
    try:
        start = request.start or _first_node(request.graph)
        return _wrap(dfs_traversal(request.graph, start))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/topological-sort", response_model=GraphAlgoResponse)
async def run_topological_sort(request: GraphAlgoRequest):
    """Unit-I: Topological Sorting of a Directed Acyclic Graph (DAG)."""
    try:
        return _wrap(topological_sort(request.graph))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/dijkstra", response_model=GraphAlgoResponse)
async def run_dijkstra(request: GraphAlgoRequest):
    """Unit-IV: Greedy Dijkstra's Single-Source Shortest Path."""
    try:
        start = request.start or _first_node(request.graph)
        return _wrap(dijkstra_shortest_path(request.graph, start))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/kruskal", response_model=GraphAlgoResponse)
async def run_kruskal(request: GraphAlgoRequest):
    """Unit-IV: Greedy Kruskal's Minimum Spanning Tree."""
    try:
        return _wrap(kruskal_mst(request.graph))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
