import pytest

from backend import Backend, NoBackendAvailableError
from load_balancer import LoadBalancer
from picks import take


class TestSubmitChecks:
    """Submit checks"""

    def test_never_hands_out_a_heavy_backend_that_is_down(self):
        """never hands out a heavy backend that is down"""
        balancer = LoadBalancer([Backend("a", 10), Backend("b", 1)])
        take(balancer, 5)

        balancer.mark_down("a")

        assert take(balancer, 3) == ["b", "b", "b"]

    def test_comes_back_after_the_only_backend_was_down(self):
        """comes back after the only backend was down"""
        balancer = LoadBalancer([Backend("a")])
        balancer.mark_down("a")
        with pytest.raises(NoBackendAvailableError):
            balancer.next()

        balancer.mark_up("a")

        assert take(balancer, 2) == ["a", "a"]

    def test_handles_huge_weights(self):
        """handles weights whose sum does not fit in 32 bits"""
        balancer = LoadBalancer([Backend("a", 1_500_000_000), Backend("b", 1_500_000_000)])

        assert take(balancer, 4) == ["a", "b", "a", "b"]

    def test_returns_the_given_backends(self):
        """returns the very Backend objects it was given"""
        a = Backend("a", 2)
        balancer = LoadBalancer([a, Backend("b")])

        assert balancer.next() is a

    def test_restarts_the_weighted_rotation(self):
        """restarts the weighted rotation when a backend comes back"""
        balancer = LoadBalancer([Backend("a", 5), Backend("b", 1), Backend("c", 1)])
        balancer.mark_down("b")
        take(balancer, 3)

        balancer.mark_up("b")

        assert take(balancer, 7) == ["a", "a", "b", "a", "c", "a", "a"]
