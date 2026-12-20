import os
import sqlite3
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from . import database
from .config import STORAGE_DIR
from .detection import MAX_IMAGE_BYTES, InvalidImageError, decode_image, predict_image
from .model import ModelService
from .schemas import DetectionRecord, HealthResponse, StatsResponse


IMAGE_DIR = STORAGE_DIR / "images"
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
model_service = ModelService()


@asynccontextmanager
async def lifespan(_: FastAPI):
    database.initialize_database()
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    model_service.load()
    yield


app = FastAPI(title="ShipVision AI API", version="1.0.0", lifespan=lifespan)
origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    frontend_index = FRONTEND_DIST / "index.html"
    if frontend_index.is_file():
        return FileResponse(frontend_index)
    return {
        "service": "ShipVision AI API",
        "health": "/api/health",
        "docs": "/docs",
    }


def _to_response(record: dict) -> dict:
    return {
        key: record[key]
        for key in (
            "id",
            "filename",
            "created_at",
            "detection_count",
            "categories",
            "average_confidence",
            "inference_time_ms",
            "detections",
        )
    } | {
        "original_image_url": f"/api/images/{record['id']}/original",
        "annotated_image_url": f"/api/images/{record['id']}/annotated",
    }


@app.get("/api/health", response_model=HealthResponse)
def health() -> dict:
    return {
        "status": "online",
        "model_loaded": model_service.loaded,
        "model_name": model_service.name,
        "classes": model_service.classes,
        "device": model_service.device if model_service.loaded else None,
        "error": model_service.error,
    }


@app.post("/api/detect", response_model=DetectionRecord)
async def detect(
    image: UploadFile = File(...),
    confidence: float = Form(0.25, ge=0.1, le=0.9),
) -> dict:
    if not model_service.loaded:
        raise HTTPException(
            status_code=503,
            detail=model_service.error or "The YOLO model is not loaded.",
        )
    extension = Path(image.filename or "").suffix.lower()
    if extension not in {".jpg", ".jpeg", ".png", ".webp"}:
        raise HTTPException(status_code=415, detail="Upload a JPG, JPEG, PNG, or WEBP image.")
    contents = await image.read(MAX_IMAGE_BYTES + 1)
    try:
        decoded = decode_image(contents, extension)
    except InvalidImageError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    finally:
        await image.close()

    try:
        prediction = predict_image(model_service, decoded, confidence)
    except RuntimeError as error:
        raise HTTPException(status_code=500, detail=f"Inference failed: {error}") from error

    record_id = str(uuid.uuid4())
    safe_extension = extension if extension != ".jpeg" else ".jpg"
    original_path = IMAGE_DIR / f"{record_id}{safe_extension}"
    annotated_path = IMAGE_DIR / f"{record_id}-annotated.jpg"
    detections = prediction["detections"]
    record = {
        "id": record_id,
        "filename": Path(image.filename or "upload").name,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "detection_count": len(detections),
        "categories": list(dict.fromkeys(item["class_name"] for item in detections)),
        "average_confidence": (
            sum(item["confidence"] for item in detections) / len(detections)
            if detections
            else 0
        ),
        "inference_time_ms": prediction["inference_time_ms"],
        "original_path": str(original_path),
        "annotated_path": str(annotated_path),
        "detections": detections,
    }
    try:
        original_path.write_bytes(contents)
        annotated_path.write_bytes(prediction["annotated_bytes"])
        database.save_detection(record)
    except (OSError, sqlite3.Error) as error:
        original_path.unlink(missing_ok=True)
        annotated_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail=f"Could not persist detection history: {error}",
        ) from error
    return _to_response(record)


@app.get("/api/history", response_model=list[DetectionRecord])
def history(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
) -> list[dict]:
    return [_to_response(record) for record in database.get_history(limit, offset)]


@app.get("/api/history/{record_id}", response_model=DetectionRecord)
def history_detail(record_id: str) -> dict:
    record = database.get_record(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Detection record not found.")
    return _to_response(record)


@app.get("/api/images/{record_id}/{kind}")
def detection_image(record_id: str, kind: str) -> FileResponse:
    if kind not in {"original", "annotated"}:
        raise HTTPException(status_code=404, detail="Image not found.")
    record = database.get_record(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Detection record not found.")
    path = Path(record[f"{kind}_path"])
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Stored image is missing.")
    return FileResponse(path, media_type="image/jpeg" if path.suffix == ".jpg" else None)


@app.get("/api/stats", response_model=StatsResponse)
def stats() -> dict:
    result = database.get_statistics()
    result["recent_records"] = [
        _to_response(record) for record in result["recent_records"]
    ]
    return result


if (FRONTEND_DIST / "assets").is_dir():
    app.mount(
        "/assets",
        StaticFiles(directory=FRONTEND_DIST / "assets"),
        name="frontend-assets",
    )


@app.get("/{frontend_path:path}", include_in_schema=False)
def frontend_route(frontend_path: str):
    if frontend_path == "api" or frontend_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not found.")

    frontend_index = FRONTEND_DIST / "index.html"
    if not frontend_index.is_file():
        raise HTTPException(status_code=404, detail="Not found.")

    requested_file = (FRONTEND_DIST / frontend_path).resolve()
    try:
        requested_file.relative_to(FRONTEND_DIST.resolve())
    except ValueError:
        raise HTTPException(status_code=404, detail="Not found.") from None
    if requested_file.is_file():
        return FileResponse(requested_file)
    return FileResponse(frontend_index)
