"""Tests for Edmonds-Karp algorithm."""
import pytest
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

from backend.algorithms.edmonds_karp import edmonds_karp


def test_single_edge():
    graph = {"S": {"T": 7}}
    result = edmonds_karp(graph, "S", "T")
    assert result["max_flow"] == 7


def test_example_network():
    graph = {
        "S": {"A": 10, "B": 8},
        "A": {"B": 4, "T": 6},
        "B": {"T": 10},
    }
    result = edmonds_karp(graph, "S", "T")
    assert result["max_flow"] == 16


def test_disconnected_sink():
    graph = {"S": {"A": 5}, "A": {}, "T": {}}
    result = edmonds_karp(graph, "S", "T")
    assert result["max_flow"] == 0


def test_zero_capacity():
    graph = {"S": {"A": 0}, "A": {"T": 5}}
    result = edmonds_karp(graph, "S", "T")
    assert result["max_flow"] == 0


def test_negative_capacity_rejected():
    graph = {"S": {"T": -1}}
    with pytest.raises(ValueError):
        edmonds_karp(graph, "S", "T")


def test_bfs_uses_shortest_path():
    """Edmonds-Karp finds shortest augmenting paths (fewest edges)."""
    graph = {
        "S": {"A": 100, "B": 1},
        "A": {"T": 1},
        "B": {"T": 100},
    }
    result = edmonds_karp(graph, "S", "T")
    assert result["max_flow"] == 2  # min of S→A and S→B capacities for individual paths


def test_consistency_with_ford_fulkerson():
    from backend.algorithms.ford_fulkerson import ford_fulkerson
    graph = {
        "S": {"A": 10, "B": 8},
        "A": {"B": 4, "T": 6},
        "B": {"T": 10},
    }
    ek_result = edmonds_karp(graph, "S", "T")
    ff_result = ford_fulkerson(graph, "S", "T")
    assert abs(ek_result["max_flow"] - ff_result["max_flow"]) < 1e-9


def test_min_cut_equals_max_flow():
    graph = {
        "S": {"A": 10, "B": 8},
        "A": {"B": 4, "T": 6},
        "B": {"T": 10},
    }
    result = edmonds_karp(graph, "S", "T")
    assert abs(result["min_cut"]["cut_capacity"] - result["max_flow"]) < 1e-9


def test_trace_has_bfs_operations():
    graph = {"S": {"A": 5}, "A": {"T": 5}}
    result = edmonds_karp(graph, "S", "T")
    ops = [s["operation"] for s in result["execution_trace"]]
    assert "initialize" in ops
    assert "path_found" in ops
