"""Tests for Unit-I & Unit-IV Syllabus Graph Algorithms."""
import pytest
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

from backend.algorithms.graph_algorithms import (
    bfs_traversal,
    dfs_traversal,
    topological_sort,
    dijkstra_shortest_path,
    kruskal_mst,
)


SAMPLE_DAG = {
    "A": {"B": 4, "C": 2},
    "B": {"D": 5, "E": 10},
    "C": {"B": 1, "D": 8},
    "D": {"E": 3},
    "E": {},
}


def test_bfs_traversal_levels():
    res = bfs_traversal(SAMPLE_DAG, "A")
    assert res["order"][0] == "A"
    assert res["distances"]["A"] == 0
    assert res["distances"]["B"] == 1
    assert res["distances"]["E"] == 2


def test_dfs_traversal_visits_all_reachable():
    res = dfs_traversal(SAMPLE_DAG, "A")
    assert set(res["order"]) == {"A", "B", "C", "D", "E"}


def test_topological_sort_valid_dag():
    res = topological_sort(SAMPLE_DAG)
    order = res["order"]
    pos = {n: i for i, n in enumerate(order)}
    for u, nbrs in SAMPLE_DAG.items():
        for v in nbrs:
            assert pos[u] < pos[v]


def test_topological_sort_rejects_cycle():
    cyclic = {"A": {"B": 1}, "B": {"A": 1}}
    with pytest.raises(ValueError, match="cycle"):
        topological_sort(cyclic)


def test_dijkstra_shortest_paths():
    res = dijkstra_shortest_path(SAMPLE_DAG, "A")
    # A->C(2)->B(1)->D(5)->E(3) vs A->C(2)->B(1) = 3, A->C(2)->B(1)->D(5)=8, D->E=11
    assert res["distances"]["A"] == 0
    assert res["distances"]["C"] == 2
    assert res["distances"]["B"] == 3
    assert res["distances"]["D"] == 8
    assert res["distances"]["E"] == 11


def test_dijkstra_rejects_negative_weight():
    with pytest.raises(ValueError, match="Negative weight"):
        dijkstra_shortest_path({"A": {"B": -2}, "B": {}}, "A")


def test_kruskal_mst_cost():
    undirected = {
        "A": {"B": 4, "C": 2},
        "B": {"C": 1, "D": 5},
        "C": {"D": 8, "E": 10},
        "D": {"E": 3},
        "E": {},
    }
    res = kruskal_mst(undirected)
    # Edges: B-C(1), A-C(2), D-E(3), B-D(5) => total = 11
    assert res["total_cost"] == 11
    assert len(res["result_edges"]) == 4
