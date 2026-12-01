"""Tests for Ford-Fulkerson algorithm."""
import pytest
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

from backend.algorithms.ford_fulkerson import ford_fulkerson


def test_single_edge():
    graph = {"S": {"T": 5}}
    result = ford_fulkerson(graph, "S", "T")
    assert result["max_flow"] == 5


def test_example_network():
    """S→A:10, S→B:8, A→B:4, A→T:6, B→T:10 → max flow = 16."""
    graph = {
        "S": {"A": 10, "B": 8},
        "A": {"B": 4, "T": 6},
        "B": {"T": 10},
    }
    result = ford_fulkerson(graph, "S", "T")
    assert result["max_flow"] == 16


def test_disconnected_sink():
    graph = {"S": {"A": 5}, "A": {}}
    result = ford_fulkerson(graph, "S", "T" if False else "A")
    # T doesn't exist but S→A is max 5
    graph2 = {"S": {"A": 5}, "A": {}, "T": {}}
    result2 = ford_fulkerson(graph2, "S", "T")
    assert result2["max_flow"] == 0


def test_zero_capacity_edge():
    graph = {"S": {"A": 0, "B": 5}, "A": {"T": 10}, "B": {"T": 5}}
    result = ford_fulkerson(graph, "S", "T")
    assert result["max_flow"] == 5


def test_residual_rerouting():
    """Classic residual rerouting: flow can be redirected via back-edges."""
    graph = {
        "S": {"A": 10, "B": 10},
        "A": {"C": 10},
        "B": {"C": 10},
        "C": {"T": 10},
    }
    result = ford_fulkerson(graph, "S", "T")
    assert result["max_flow"] == 10


def test_multiple_augmenting_paths():
    graph = {
        "S": {"A": 3, "B": 3},
        "A": {"T": 3},
        "B": {"T": 3},
    }
    result = ford_fulkerson(graph, "S", "T")
    assert result["max_flow"] == 6


def test_negative_capacity_rejected():
    graph = {"S": {"T": -5}}
    with pytest.raises(ValueError, match="Negative capacity"):
        ford_fulkerson(graph, "S", "T")


def test_invalid_source():
    graph = {"A": {"B": 5}}
    with pytest.raises(ValueError, match="Source"):
        ford_fulkerson(graph, "X", "B")


def test_same_source_sink():
    graph = {"S": {"T": 5}}
    with pytest.raises(ValueError, match="different"):
        ford_fulkerson(graph, "S", "S")


def test_min_cut_equals_max_flow():
    graph = {
        "S": {"A": 10, "B": 8},
        "A": {"B": 4, "T": 6},
        "B": {"T": 10},
    }
    result = ford_fulkerson(graph, "S", "T")
    assert abs(result["min_cut"]["cut_capacity"] - result["max_flow"]) < 1e-9


def test_execution_trace_not_empty():
    graph = {"S": {"A": 5}, "A": {"T": 5}}
    result = ford_fulkerson(graph, "S", "T")
    assert len(result["execution_trace"]) > 1
    assert result["execution_trace"][0]["operation"] == "initialize"


def test_large_capacity():
    graph = {"S": {"T": 1_000_000}}
    result = ford_fulkerson(graph, "S", "T")
    assert result["max_flow"] == 1_000_000
