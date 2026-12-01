"""
API routes for Network Flow algorithms (Unit-V).
"""

from fastapi import APIRouter, HTTPException
from ...schemas import FlowRequest, FlowResponse, MinCutInfo
from ...algorithms.ford_fulkerson import ford_fulkerson
from ...algorithms.edmonds_karp import edmonds_karp

router = APIRouter(prefix="/flow", tags=["Network Flow (Unit-V)"])


def _run_flow_algorithm(algo_fn, request: FlowRequest) -> FlowResponse:
    try:
        result = algo_fn(
            graph=request.graph,
            source=request.source,
            sink=request.sink,
        )
        return FlowResponse(
            max_flow=result["max_flow"],
            edge_flows=result["edge_flows"],
            residual_graph=result["residual_graph"],
            min_cut=MinCutInfo(**result["min_cut"]),
            execution_trace=result["execution_trace"],
            operation_counts=result["operation_counts"],
            algorithm=result["algorithm"],
            complexity=result["complexity"],
        )
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Algorithm error: {str(e)}")


@router.post("/ford-fulkerson", response_model=FlowResponse)
async def run_ford_fulkerson(request: FlowRequest):
    """Run Ford-Fulkerson (DFS) maximum flow algorithm (Unit-V)."""
    return _run_flow_algorithm(ford_fulkerson, request)


@router.post("/edmonds-karp", response_model=FlowResponse)
async def run_edmonds_karp(request: FlowRequest):
    """Run Edmonds-Karp (Ford-Fulkerson with BFS) maximum flow algorithm (Unit-V & Unit-I)."""
    return _run_flow_algorithm(edmonds_karp, request)
