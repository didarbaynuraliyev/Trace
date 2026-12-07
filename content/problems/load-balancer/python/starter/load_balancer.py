from backend import Backend, NoBackendAvailableError


class LoadBalancer:
    def __init__(self, backends: list[Backend]):
        raise NotImplementedError("Stage 1: keep the backends and start the rotation")

    def next(self) -> Backend:
        raise NotImplementedError("Stage 1: hand out the next backend")

    def mark_down(self, backend_id: str) -> None:
        raise NotImplementedError("Stage 2: take a backend out of the rotation")

    def mark_up(self, backend_id: str) -> None:
        raise NotImplementedError("Stage 2: put a backend back into the rotation")
