import io
import time
from typing import Any

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

from .model import ModelService


ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MAX_IMAGE_BYTES = 15 * 1024 * 1024


class InvalidImageError(ValueError):
    pass


def decode_image(contents: bytes, extension: str) -> np.ndarray:
    if not contents:
        raise InvalidImageError("The uploaded image is empty.")
    if len(contents) > MAX_IMAGE_BYTES:
        raise InvalidImageError("Image exceeds the 15 MB upload limit.")
    try:
        with Image.open(io.BytesIO(contents)) as image:
            if image.format not in ALLOWED_FORMATS:
                raise InvalidImageError("Upload a JPG, JPEG, PNG, or WEBP image.")
            expected_extensions = {
                "JPEG": {".jpg", ".jpeg"},
                "PNG": {".png"},
                "WEBP": {".webp"},
            }
            if extension not in expected_extensions[image.format]:
                raise InvalidImageError("The file extension does not match the image format.")
            if image.width * image.height > 25_000_000:
                raise InvalidImageError("Image dimensions exceed the 25-megapixel limit.")
            image.load()
            rgb_image = image.convert("RGB")
            return cv2.cvtColor(np.asarray(rgb_image), cv2.COLOR_RGB2BGR)
    except (UnidentifiedImageError, OSError) as error:
        raise InvalidImageError("The uploaded file is not a valid image.") from error


def predict_image(model: ModelService, image: np.ndarray, confidence: float) -> dict[str, Any]:
    started = time.perf_counter()
    result = model.predict(image, confidence)
    inference_time_ms = (time.perf_counter() - started) * 1000
    detections: list[dict[str, Any]] = []

    if result.boxes is not None:
        for box in result.boxes:
            class_id = int(box.cls[0].item())
            detections.append(
                {
                    "class_id": class_id,
                    "class_name": result.names[class_id],
                    "confidence": float(box.conf[0].item()),
                    "bbox": [float(value) for value in box.xyxy[0].tolist()],
                }
            )

    annotated = result.plot()
    success, encoded = cv2.imencode(".jpg", annotated)
    if not success:
        raise RuntimeError("Could not encode the annotated image.")

    return {
        "detections": detections,
        "inference_time_ms": round(inference_time_ms, 2),
        "annotated_bytes": encoded.tobytes(),
    }
