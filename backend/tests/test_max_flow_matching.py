"""Tests for Unit-V Max-Flow Reduction Bipartite Matching."""
import pytest
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

from backend.algorithms.max_flow_matching import max_flow_bipartite_matching
from backend.algorithms.kuhn import kuhn_matching


def test_empty_edges():
    res = max_flow_bipartite_matching(["U1", "U2"], ["V1", "V2"], [])
    assert res["matching_size"] == 0


def test_perfect_matching():
    res = max_flow_bipartite_matching(
        ["U1", "U2", "U3"],
        ["V1", "V2", "V3"],
        [("U1", "V1"), ("U2", "V2"), ("U3", "V3")],
    )
    assert res["matching_size"] == 3


def test_example_bipartite_matches_kuhn():
    left = ["U1", "U2", "U3", "U4"]
    right = ["V1", "V2", "V3", "V4"]
    edges = [
        ("U1", "V1"), ("U1", "V4"),
        ("U2", "V1"), ("U2", "V2"),
        ("U3", "V2"), ("U3", "V3"),
        ("U4", "V3"),
    ]
    mf = max_flow_bipartite_matching(left, right, edges)
    kh = kuhn_matching(left, right, edges)
    assert mf["matching_size"] == kh["matching_size"] == 4


def test_handles_s_and_t_node_names_safely():
    res = max_flow_bipartite_matching(["S", "U2"], ["T", "V2"], [("S", "T"), ("U2", "V2")])
    assert res["matching_size"] == 2


def test_disjoint_partitions_required():
    with pytest.raises(ValueError, match="disjoint"):
        max_flow_bipartite_matching(["A"], ["A"], [])


def test_trace_contains_flow_network_build():
    res = max_flow_bipartite_matching(["U1"], ["V1"], [("U1", "V1")])
    ops = [s["operation"] for s in res["execution_trace"]]
    assert "build_flow_network" in ops
    assert "complete" in ops
