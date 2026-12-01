"""
API tests for SmartFlow syllabus-aligned endpoints, schemas, and strict JSON serialization.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

from backend.algorithms.ford_fulkerson import ford_fulkerson
from backend.algorithms.edmonds_karp import edmonds_karp
from backend.algorithms.kuhn import kuhn_matching
from backend.algorithms.max_flow_matching import max_flow_bipartite_matching
from backend.schemas import (
    FlowRequest, MatchingRequest, GraphAlgoRequest,
    FlowBenchmarkRequest, MatchingBenchmarkRequest
)
import pytest, copy, json


EXAMPLE_GRAPH = {"S": {"A": 10, "B": 8}, "A": {"B": 4, "T": 6}, "B": {"T": 10}}
EXAMPLE_MATCHING_L = ["U1", "U2", "U3"]
EXAMPLE_MATCHING_R = ["V1", "V2", "V3"]
EXAMPLE_MATCHING_E = [("U1", "V1"), ("U1", "V2"), ("U2", "V1"), ("U3", "V2"), ("U3", "V3")]
EXAMPLE_DAG = {"A": {"B": 4, "C": 2}, "B": {"D": 3}, "C": {"B": 1, "D": 5}, "D": {}}


def test_flow_request_valid():
    r = FlowRequest(graph=EXAMPLE_GRAPH, source="S", sink="T")
    assert r.source == "S"


def test_flow_request_same_source_sink():
    with pytest.raises(Exception):
        FlowRequest(graph=EXAMPLE_GRAPH, source="S", sink="S")


def test_flow_request_negative_capacity():
    with pytest.raises(Exception):
        FlowRequest(graph={"S": {"T": -1}}, source="S", sink="T")


def test_matching_request_valid():
    r = MatchingRequest(
        left_nodes=EXAMPLE_MATCHING_L,
        right_nodes=EXAMPLE_MATCHING_R,
        edges=[list(e) for e in EXAMPLE_MATCHING_E],
    )
    assert len(r.left_nodes) == 3


def test_matching_request_overlap():
    with pytest.raises(Exception):
        MatchingRequest(left_nodes=["A"], right_nodes=["A"], edges=[])


def test_graph_algo_request_valid():
    r = GraphAlgoRequest(graph=EXAMPLE_DAG, start="A")
    assert r.start == "A"


def test_graph_algo_request_invalid_start():
    with pytest.raises(Exception):
        GraphAlgoRequest(graph=EXAMPLE_DAG, start="Z")


def test_both_flow_agree():
    ff = ford_fulkerson(copy.deepcopy(EXAMPLE_GRAPH), "S", "T")["max_flow"]
    ek = edmonds_karp(copy.deepcopy(EXAMPLE_GRAPH), "S", "T")["max_flow"]
    assert ff == ek == 16


def test_both_matching_agree():
    mf = max_flow_bipartite_matching(EXAMPLE_MATCHING_L, EXAMPLE_MATCHING_R, EXAMPLE_MATCHING_E)["matching_size"]
    kn = kuhn_matching(EXAMPLE_MATCHING_L, EXAMPLE_MATCHING_R, EXAMPLE_MATCHING_E)["matching_size"]
    assert mf == kn == 3


def test_ford_fulkerson_invalid_source():
    with pytest.raises(ValueError, match="Source"):
        ford_fulkerson(EXAMPLE_GRAPH, "X", "T")


def test_edmonds_karp_invalid_sink():
    with pytest.raises(ValueError, match="Sink"):
        edmonds_karp(EXAMPLE_GRAPH, "S", "Z")


def test_min_cut_capacity_equals_max_flow():
    r = ford_fulkerson(copy.deepcopy(EXAMPLE_GRAPH), "S", "T")
    assert abs(r["min_cut"]["cut_capacity"] - r["max_flow"]) < 1e-9


def test_matching_augmenting_path_order():
    res_k = kuhn_matching(["U1", "U2"], ["V1", "V2"], [("U1", "V1"), ("U2", "V1"), ("U2", "V2")])
    aug_steps = [s for s in res_k["execution_trace"] if s["operation"] == "augmented"]
    for step in aug_steps:
        p = step["active_path"]
        assert p[0].startswith("U") and p[-1].startswith("V")


def test_route_handlers_and_strict_json_serialization():
    """Verify every syllabus route handler's Pydantic response and strict JSON serialization."""
    from backend.main import health_check, list_algorithms
    from backend.api.routes.flow import run_ford_fulkerson, run_edmonds_karp
    from backend.api.routes.matching import run_max_flow_matching, run_kuhn
    from backend.api.routes.graph import (
        run_bfs, run_dfs, run_topological_sort, run_dijkstra, run_kruskal
    )
    from backend.api.routes.benchmark import benchmark_flow, benchmark_matching

    def run_coro(coro):
        try:
            coro.send(None)
        except StopIteration as stop:
            return stop.value
        raise AssertionError("Expected coroutine to finish synchronously")

    health = run_coro(health_check())
    assert health.status == "ok"
    algos = run_coro(list_algorithms())
    assert len(algos.algorithms) == 9

    flow_req = FlowRequest(graph=EXAMPLE_GRAPH, source="S", sink="T")
    for handler in (run_ford_fulkerson, run_edmonds_karp):
        res = run_coro(handler(flow_req))
        assert res.max_flow == 16
        json.dumps(res.model_dump(), allow_nan=False)

    match_req = MatchingRequest(
        left_nodes=["U1", "U2", "U3", "U4"],
        right_nodes=["V1", "V2", "V3"],
        edges=[["U1", "V1"], ["U2", "V1"], ["U2", "V2"], ["U3", "V2"], ["U4", "V3"]],
    )
    for handler in (run_max_flow_matching, run_kuhn):
        res = run_coro(handler(match_req))
        assert res.matching_size == 3
        json.dumps(res.model_dump(), allow_nan=False)

    g_req = GraphAlgoRequest(graph=EXAMPLE_DAG, start="A")
    for handler in (run_bfs, run_dfs, run_topological_sort, run_dijkstra, run_kruskal):
        res = run_coro(handler(g_req))
        json.dumps(res.model_dump(), allow_nan=False)

    bf = run_coro(benchmark_flow(FlowBenchmarkRequest(graph=EXAMPLE_GRAPH, source="S", sink="T", repeat=2)))
    assert all(item.correct for item in bf.results)
    json.dumps(bf.model_dump(), allow_nan=False)

    bm = run_coro(benchmark_matching(MatchingBenchmarkRequest(
        left_nodes=match_req.left_nodes, right_nodes=match_req.right_nodes, edges=match_req.edges, repeat=2
    )))
    assert all(item.correct for item in bm.results)
    json.dumps(bm.model_dump(), allow_nan=False)

    with pytest.raises(Exception):
        FlowBenchmarkRequest(graph=EXAMPLE_GRAPH, source="S", sink="S", repeat=2)
    with pytest.raises(Exception):
        MatchingBenchmarkRequest(left_nodes=["A"], right_nodes=["A"], edges=[], repeat=2)


def test_record_trace_false_matches_results():
    """Verify benchmark mode (record_trace=False) skips trace snapshots without changing results."""
    ff_full = ford_fulkerson(copy.deepcopy(EXAMPLE_GRAPH), "S", "T", record_trace=True)
    ff_fast = ford_fulkerson(copy.deepcopy(EXAMPLE_GRAPH), "S", "T", record_trace=False)
    assert ff_fast["execution_trace"] == []
    assert ff_fast["max_flow"] == ff_full["max_flow"]
    assert ff_fast["operation_counts"] == ff_full["operation_counts"]

    ek_full = edmonds_karp(copy.deepcopy(EXAMPLE_GRAPH), "S", "T", record_trace=True)
    ek_fast = edmonds_karp(copy.deepcopy(EXAMPLE_GRAPH), "S", "T", record_trace=False)
    assert ek_fast["execution_trace"] == []
    assert ek_fast["max_flow"] == ek_full["max_flow"]

    mf_full = max_flow_bipartite_matching(EXAMPLE_MATCHING_L, EXAMPLE_MATCHING_R, EXAMPLE_MATCHING_E, record_trace=True)
    mf_fast = max_flow_bipartite_matching(EXAMPLE_MATCHING_L, EXAMPLE_MATCHING_R, EXAMPLE_MATCHING_E, record_trace=False)
    assert mf_fast["execution_trace"] == []
    assert mf_fast["matching_size"] == mf_full["matching_size"]

    kn_full = kuhn_matching(EXAMPLE_MATCHING_L, EXAMPLE_MATCHING_R, EXAMPLE_MATCHING_E, record_trace=True)
    kn_fast = kuhn_matching(EXAMPLE_MATCHING_L, EXAMPLE_MATCHING_R, EXAMPLE_MATCHING_E, record_trace=False)
    assert kn_fast["execution_trace"] == []
    assert kn_fast["matching_size"] == kn_full["matching_size"]
