from pydantic import BaseModel


class DetectionItem(BaseModel):
    class_id: int
    class_name: str
    confidence: float
    bbox: list[float]


class DetectionRecord(BaseModel):
    id: str
    filename: str
    created_at: str
    detection_count: int
    categories: list[str]
    average_confidence: float
    inference_time_ms: float
    original_image_url: str
    annotated_image_url: str
    detections: list[DetectionItem]


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    model_name: str
    classes: list[str]
    device: str | None = None
    error: str | None = None


class StatsResponse(BaseModel):
    total_images: int
    total_detections: int
    average_confidence: float
    most_detected_category: str | None
    category_distribution: dict[str, int]
    confidence_distribution: list[dict[str, int | str]]
    activity: list[dict[str, int | str]]
    recent_records: list[DetectionRecord]
