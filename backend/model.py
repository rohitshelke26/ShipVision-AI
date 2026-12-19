import os
from pathlib import Path
from typing import Any


DEFAULT_MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "best.pt"


class ModelService:
    def __init__(self) -> None:
        self.model: Any | None = None
        self.path = Path(os.getenv("MODEL_PATH", str(DEFAULT_MODEL_PATH))).expanduser()
        self.device = "cpu"
        self.error: str | None = None

    @property
    def loaded(self) -> bool:
        return self.model is not None

    @property
    def name(self) -> str:
        return self.path.name

    @property
    def classes(self) -> list[str]:
        if not self.model:
            return []
        names = self.model.names
        if isinstance(names, dict):
            return [str(names[index]) for index in sorted(names)]
        return [str(name) for name in names]

    def load(self) -> None:
        if not self.path.is_file():
            self.error = (
                f"Model file not found at {self.path}. Place best.pt in the project "
                "models/ directory or configure MODEL_PATH in backend/.env."
            )
            return

        try:
            import torch
            from ultralytics import YOLO

            self.device = "cuda:0" if torch.cuda.is_available() else "cpu"
            self.model = YOLO(str(self.path))
            self.error = None
        except (ImportError, OSError, RuntimeError, ValueError) as error:
            self.model = None
            self.error = f"Could not load model {self.path}: {error}"

    def predict(self, image: Any, confidence: float) -> Any:
        if not self.model:
            raise RuntimeError(self.error or "The YOLO model is not loaded.")
        return self.model.predict(
            source=image,
            conf=confidence,
            device=self.device,
            verbose=False,
        )[0]
