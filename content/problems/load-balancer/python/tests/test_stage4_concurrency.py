import itertools
import threading
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor

from backend import Backend
from load_balancer import LoadBalancer
from picks import count

THREADS = 8
READS_PER_PAUSE = 64
READS = itertools.count()


class LookedUpBackend(Backend):
    """A backend whose weight is sometimes slow to read, so other threads get to run meanwhile."""

    def __getattribute__(self, name):
        if name == "weight" and next(READS) % READS_PER_PAUSE == 0:
            time.sleep(0)
        return super().__getattribute__(name)


def call_from_many_threads(balancer, calls_each):
    with ThreadPoolExecutor(THREADS) as pool:
        results = list(pool.map(lambda _: count(balancer, calls_each), range(THREADS)))
    total = Counter()
    for result in results:
        total.update(result)
    return dict(sorted(total.items()))


class TestStage4Concurrency:
    """Stage 4: many callers at once"""

    def test_shares_calls_exactly(self):
        """shares calls exactly when many threads call next"""
        balancer = LoadBalancer([LookedUpBackend("a"), LookedUpBackend("b"), LookedUpBackend("c"), LookedUpBackend("d")])

        counts = call_from_many_threads(balancer, 5_000)

        assert counts == {"a": 10_000, "b": 10_000, "c": 10_000, "d": 10_000}

    def test_keeps_weighted_shares_exact(self):
        """keeps weighted shares exact under load"""
        balancer = LoadBalancer([LookedUpBackend("a", 2), LookedUpBackend("b", 1)])

        counts = call_from_many_threads(balancer, 6_000)

        assert counts == {"a": 32_000, "b": 16_000}

    def test_keeps_working_during_health_changes(self):
        """keeps working while another thread changes health"""
        balancer = LoadBalancer([LookedUpBackend("a"), LookedUpBackend("b"), LookedUpBackend("c")])

        def flap():
            for i in range(20_000):
                if i % 2 == 0:
                    balancer.mark_down("b")
                else:
                    balancer.mark_up("b")

        flapper = threading.Thread(target=flap)
        flapper.start()
        counts = call_from_many_threads(balancer, 5_000)
        flapper.join()

        assert sum(counts.values()) == 40_000
