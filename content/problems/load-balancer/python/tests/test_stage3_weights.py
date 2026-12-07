from backend import Backend
from load_balancer import LoadBalancer
from picks import count, take


class TestStage3Weights:
    """Stage 3: weights"""

    def test_spreads_a_heavy_backend_out(self):
        """spreads a heavy backend out instead of sending it a burst"""
        balancer = LoadBalancer([Backend("a", 5), Backend("b", 1), Backend("c", 1)])

        assert take(balancer, 14) == ["a", "a", "b", "a", "c", "a", "a", "a", "a", "b", "a", "c", "a", "a"]

    def test_gives_each_backend_its_share(self):
        """gives each backend its share of the calls"""
        balancer = LoadBalancer([Backend("a", 3), Backend("b", 2), Backend("c", 1)])

        assert count(balancer, 600) == {"a": 300, "b": 200, "c": 100}

    def test_shares_among_backends_that_are_up(self):
        """shares the calls among the backends that are up"""
        balancer = LoadBalancer([Backend("a", 3), Backend("b", 2), Backend("c", 1)])

        balancer.mark_down("a")

        assert count(balancer, 300) == {"b": 200, "c": 100}

    def test_treats_equal_weights_as_round_robin(self):
        """treats equal weights as plain round robin"""
        balancer = LoadBalancer([Backend("a", 2), Backend("b", 2), Backend("c", 2)])

        assert take(balancer, 6) == ["a", "b", "c", "a", "b", "c"]
