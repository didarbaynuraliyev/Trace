import pytest

from backend import Backend
from load_balancer import LoadBalancer
from picks import take

A = Backend("a")
B = Backend("b")
C = Backend("c")


class TestStage1RoundRobin:
    """Stage 1: round robin"""

    def test_hands_out_in_list_order(self):
        """hands out backends in list order and wraps around"""
        balancer = LoadBalancer([A, B, C])

        assert take(balancer, 7) == ["a", "b", "c", "a", "b", "c", "a"]

    def test_hands_out_a_single_backend(self):
        """keeps handing out a single backend"""
        balancer = LoadBalancer([A])

        assert take(balancer, 3) == ["a", "a", "a"]

    def test_rejects_an_empty_list(self):
        """rejects an empty list"""
        with pytest.raises(ValueError):
            LoadBalancer([])

    def test_rejects_duplicate_ids(self):
        """rejects two backends with the same id"""
        with pytest.raises(ValueError):
            LoadBalancer([A, Backend("a")])

    def test_copies_the_list(self):
        """ignores later changes to the list it was given"""
        backends = [A, B]
        balancer = LoadBalancer(backends)
        backends.append(C)

        assert take(balancer, 4) == ["a", "b", "a", "b"]
