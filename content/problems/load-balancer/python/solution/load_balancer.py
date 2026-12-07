import threading

from backend import Backend, NoBackendAvailableError


class LoadBalancer:
    def __init__(self, backends: list[Backend]):
        if not backends:
            raise ValueError("A load balancer needs at least one backend")
        self._backends = list(backends)
        self._positions = {}
        for i, backend in enumerate(self._backends):
            if backend.id in self._positions:
                raise ValueError(f"Two backends share the id {backend.id}")
            self._positions[backend.id] = i
        self._current = [0] * len(self._backends)
        self._down = [False] * len(self._backends)
        self._lock = threading.Lock()

    def next(self) -> Backend:
        with self._lock:
            total = 0
            best = -1
            for i, backend in enumerate(self._backends):
                if self._down[i]:
                    continue
                self._current[i] += backend.weight
                total += backend.weight
                if best < 0 or self._current[i] > self._current[best]:
                    best = i
            if best < 0:
                raise NoBackendAvailableError("Every backend is marked down")
            self._current[best] -= total
            return self._backends[best]

    def mark_down(self, backend_id: str) -> None:
        self._set_down(backend_id, True)

    def mark_up(self, backend_id: str) -> None:
        self._set_down(backend_id, False)

    def _set_down(self, backend_id: str, down: bool) -> None:
        with self._lock:
            position = self._positions.get(backend_id)
            if position is None:
                raise ValueError(f"No backend with id {backend_id}")
            if self._down[position] == down:
                return
            self._down[position] = down
            self._current = [0] * len(self._backends)
