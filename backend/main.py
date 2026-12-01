"""
SmartFlow FastAPI Backend
Main application entry point (100% VIT DAA Syllabus Aligned).
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .api.routes.flow import router as flow_router
from .api.routes.matching import router as matching_router
from .api.routes.graph import router as graph_router
from .api.routes.benchmark import router as benchmark_router
from .schemas import HealthResponse, AlgorithmsResponse, AlgorithmInfo

app = FastAPI(
    title="SmartFlow API",
    description=(
        "Backend API for SmartFlow: Interactive VIT DAA Syllabus Platform covering "
        "Unit-V Network Flow & Bipartite Matching plus Unit-I/IV Graph Algorithms."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(flow_router, prefix="/api")
app.include_router(matching_router, prefix="/api")
app.include_router(graph_router, prefix="/api")
app.include_router(benchmark_router, prefix="/api")


@app.get("/api/health", response_model=HealthResponse, tags=["General"])
async def health_check():
    """Backend health check endpoint."""
    return HealthResponse(
        status="ok",
        version="2.0.0",
        message="SmartFlow backend is running (Syllabus-Aligned Edition).",
    )


@app.get("/api/algorithms", response_model=AlgorithmsResponse, tags=["General"])
async def list_algorithms():
    """List all implemented VIT DAA syllabus algorithms with metadata."""
    return AlgorithmsResponse(algorithms=[
        AlgorithmInfo(
            id="ford-fulkerson",
            name="Ford–Fulkerson (DFS)",
            category="Network Flow",
            syllabus_unit="Unit-V",
            description="DFS-based maximum flow algorithm using augmenting paths and residual graphs.",
            complexity="O(E × F)",
            space_complexity="O(V + E)",
        ),
        AlgorithmInfo(
            id="edmonds-karp",
            name="Edmonds–Karp (BFS Ford–Fulkerson)",
            category="Network Flow",
            syllabus_unit="Unit-V & Unit-I",
            description="BFS-based Ford–Fulkerson finding shortest augmenting paths in polynomial time.",
            complexity="O(V × E²)",
            space_complexity="O(V + E)",
        ),
        AlgorithmInfo(
            id="max-flow-matching",
            name="Max-Flow Bipartite Matching",
            category="Bipartite Matching",
            syllabus_unit="Unit-V (Topic #8)",
            description="Reduces bipartite matching to a unit-capacity s-t network solved via Ford–Fulkerson.",
            complexity="O(V × E)",
            space_complexity="O(V + E)",
        ),
        AlgorithmInfo(
            id="kuhn",
            name="DFS Augmenting-Path Matching",
            category="Bipartite Matching",
            syllabus_unit="Unit-V & Unit-I",
            description="Finds maximum bipartite matching by running DFS augmenting paths from left vertices.",
            complexity="O(V × E)",
            space_complexity="O(V + E)",
        ),
        AlgorithmInfo(
            id="bfs",
            name="Breadth-First Search (BFS)",
            category="Graph Traversal",
            syllabus_unit="Unit-I",
            description="Level-order graph traversal computing shortest hop distances from a start vertex.",
            complexity="O(V + E)",
            space_complexity="O(V)",
        ),
        AlgorithmInfo(
            id="dfs",
            name="Depth-First Search (DFS)",
            category="Graph Traversal",
            syllabus_unit="Unit-I",
            description="Recursive depth-first graph exploration and spanning forest discovery.",
            complexity="O(V + E)",
            space_complexity="O(V)",
        ),
        AlgorithmInfo(
            id="topological-sort",
            name="Topological Sorting (DAG)",
            category="Graph Traversal",
            syllabus_unit="Unit-I",
            description="Linear ordering of vertices in a Directed Acyclic Graph using in-degree BFS.",
            complexity="O(V + E)",
            space_complexity="O(V + E)",
        ),
        AlgorithmInfo(
            id="dijkstra",
            name="Dijkstra's Shortest Path",
            category="Greedy Graph",
            syllabus_unit="Unit-IV (Topic #4)",
            description="Greedy single-source shortest path for directed/weighted graphs with non-negative weights.",
            complexity="O((V + E) log V)",
            space_complexity="O(V + E)",
        ),
        AlgorithmInfo(
            id="kruskal",
            name="Kruskal's Minimum Spanning Tree",
            category="Greedy Graph",
            syllabus_unit="Unit-IV",
            description="Greedy MST construction sorting edges by weight with Union-Find cycle detection.",
            complexity="O(E log E)",
            space_complexity="O(V + E)",
        ),
    ])
