from dataclasses import dataclass


@dataclass(frozen=True)
class Backend:
    id: str
    weight: int = 1

    def __post_init__(self):
        if not self.id or not self.id.strip():
            raise ValueError("A backend needs an id")
        if self.weight < 1:
            raise ValueError(f"Weight must be at least 1, got {self.weight}")


class NoBackendAvailableError(Exception):
    pass
