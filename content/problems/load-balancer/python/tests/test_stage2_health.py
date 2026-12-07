import pytest

from backend import Backend, NoBackendAvailableError
from load_balancer import LoadBalancer
from picks import take


@pytest.fixture
def balancer():
    return LoadBalancer([Backend("a"), Backend("b"), Backend("c")])


class TestStage2Health:
    """Stage 2: health checks"""

    def test_skips_a_backend_that_is_down(self, balancer):
        """skips a backend that is down"""
        balancer.mark_down("b")

        assert take(balancer, 4) == ["a", "c", "a", "c"]

    def test_starts_over_when_health_changes(self, balancer):
        """starts the rotation over when health changes"""
        assert take(balancer, 2) == ["a", "b"]

        balancer.mark_down("c")

        assert take(balancer, 3) == ["a", "b", "a"]

    def test_puts_a_backend_back(self, balancer):
        """puts a backend back with mark_up"""
        balancer.mark_down("b")
        assert take(balancer, 2) == ["a", "c"]

        balancer.mark_up("b")

        assert take(balancer, 3) == ["a", "b", "c"]

    def test_ignores_a_repeated_mark(self, balancer):
        """treats a repeated mark as no change"""
        balancer.mark_down("b")
        assert take(balancer, 1) == ["a"]

        balancer.mark_down("b")
        balancer.mark_up("a")

        assert take(balancer, 2) == ["c", "a"]

    def test_fails_when_every_backend_is_down(self, balancer):
        """fails when every backend is down"""
        balancer.mark_down("a")
        balancer.mark_down("b")
        balancer.mark_down("c")

        with pytest.raises(NoBackendAvailableError):
            balancer.next()

    def test_rejects_an_unknown_id(self, balancer):
        """rejects an id it does not know"""
        with pytest.raises(ValueError):
            balancer.mark_down("z")
        with pytest.raises(ValueError):
            balancer.mark_up("z")
