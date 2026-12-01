"""Tests for Kuhn's bipartite matching algorithm."""
import pytest
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

from backend.algorithms.kuhn import kuhn_matching


def test_empty_edges():
    result = kuhn_matching(["U1", "U2"], ["V1", "V2"], [])
    assert result["matching_size"] == 0
    assert result["unmatched_left"] == ["U1", "U2"]


def test_perfect_matching():
    result = kuhn_matching(
        ["U1", "U2", "U3"],
        ["V1", "V2", "V3"],
        [("U1", "V1"), ("U2", "V2"), ("U3", "V3")],
    )
    assert result["matching_size"] == 3


def test_example_bipartite():
    """U1→V1,V2; U2→V1; U3→V2,V3 → max matching = 3."""
    result = kuhn_matching(
        ["U1", "U2", "U3"],
        ["V1", "V2", "V3"],
        [("U1", "V1"), ("U1", "V2"), ("U2", "V1"), ("U3", "V2"), ("U3", "V3")],
    )
    assert result["matching_size"] == 3


def test_unequal_partitions():
    result = kuhn_matching(
        ["U1", "U2"],
        ["V1", "V2", "V3"],
        [("U1", "V1"), ("U2", "V3")],
    )
    assert result["matching_size"] == 2


def test_no_augmenting_path():
    result = kuhn_matching(
        ["U1", "U2"],
        ["V1"],
        [("U1", "V1"), ("U2", "V1")],
    )
    assert result["matching_size"] == 1


def test_disjoint_partitions_required():
    with pytest.raises(ValueError, match="disjoint"):
        kuhn_matching(["A"], ["A"], [])


def test_edge_to_wrong_partition():
    with pytest.raises(ValueError):
        kuhn_matching(["U1"], ["V1"], [("U1", "U1")])  # U1 not in right


def test_trace_not_empty():
    result = kuhn_matching(["U1"], ["V1"], [("U1", "V1")])
    assert len(result["execution_trace"]) > 1


def test_reassignment_through_augmenting_path():
    """U1→V1; U2→V1,V2 → both can be matched via reassignment."""
    result = kuhn_matching(
        ["U1", "U2"],
        ["V1", "V2"],
        [("U1", "V1"), ("U2", "V1"), ("U2", "V2")],
    )
    assert result["matching_size"] == 2
