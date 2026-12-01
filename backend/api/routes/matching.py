"""
API routes for Bipartite Matching algorithms (Unit-V & Project Topic #8).
"""

from fastapi import APIRouter, HTTPException
from ...schemas import MatchingRequest, MatchingResponse
from ...algorithms.kuhn import kuhn_matching
from ...algorithms.max_flow_matching import max_flow_bipartite_matching

router = APIRouter(prefix="/matching", tags=["Bipartite Matching (Unit-V)"])


def _run_matching(algo_fn, request: MatchingRequest) -> MatchingResponse:
    try:
        edges = [tuple(e) for e in request.edges]
        result = algo_fn(
            left_nodes=request.left_nodes,
            right_nodes=request.right_nodes,
            edges=edges,
        )
        return MatchingResponse(
            matching=result["matching"],
            matching_pairs=[[u, v] for u, v in result["matching_pairs"]],
            matching_size=result["matching_size"],
            unmatched_left=result["unmatched_left"],
            unmatched_right=result["unmatched_right"],
            execution_trace=result["execution_trace"],
            operation_counts=result["operation_counts"],
            algorithm=result["algorithm"],
            complexity=result["complexity"],
        )
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Algorithm error: {str(e)}")


@router.post("/max-flow", response_model=MatchingResponse)
async def run_max_flow_matching(request: MatchingRequest):
    """Run Bipartite Matching via Unit-V Ford-Fulkerson Max-Flow Reduction."""
    return _run_matching(max_flow_bipartite_matching, request)


@router.post("/kuhn", response_model=MatchingResponse)
async def run_kuhn(request: MatchingRequest):
    """Run DFS Augmenting-Path Matching (Kuhn's method) for maximum bipartite matching."""
    return _run_matching(kuhn_matching, request)
