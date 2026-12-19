import json
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

from .config import STORAGE_DIR


DB_PATH = STORAGE_DIR / "shipvision.db"


@contextmanager
def _connect() -> Iterator[sqlite3.Connection]:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except sqlite3.Error:
        connection.rollback()
        raise
    finally:
        connection.close()


def initialize_database() -> None:
    with _connect() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS detections (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                created_at TEXT NOT NULL,
                detection_count INTEGER NOT NULL,
                categories TEXT NOT NULL,
                average_confidence REAL NOT NULL,
                inference_time_ms REAL NOT NULL,
                original_path TEXT NOT NULL,
                annotated_path TEXT NOT NULL,
                detections TEXT NOT NULL
            )
            """
        )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS idx_detections_created_at ON detections(created_at)"
        )


def save_detection(record: dict[str, Any]) -> None:
    with _connect() as connection:
        connection.execute(
            """
            INSERT INTO detections (
                id, filename, created_at, detection_count, categories,
                average_confidence, inference_time_ms, original_path,
                annotated_path, detections
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                record["id"],
                record["filename"],
                record["created_at"],
                record["detection_count"],
                json.dumps(record["categories"]),
                record["average_confidence"],
                record["inference_time_ms"],
                record["original_path"],
                record["annotated_path"],
                json.dumps(record["detections"]),
            ),
        )


def get_history(limit: int = 100, offset: int = 0) -> list[dict[str, Any]]:
    with _connect() as connection:
        rows = connection.execute(
            "SELECT * FROM detections ORDER BY created_at DESC LIMIT ? OFFSET ?",
            (limit, offset),
        ).fetchall()
    return [_decode_row(row) for row in rows]


def get_record(record_id: str) -> dict[str, Any] | None:
    with _connect() as connection:
        row = connection.execute(
            "SELECT * FROM detections WHERE id = ?", (record_id,)
        ).fetchone()
    return _decode_row(row) if row else None


def get_statistics() -> dict[str, Any]:
    with _connect() as connection:
        rows = connection.execute(
            "SELECT * FROM detections ORDER BY created_at ASC"
        ).fetchall()

    records = [_decode_row(row) for row in rows]
    category_distribution: dict[str, int] = {}
    confidence_buckets = [
        {"range": "0–20%", "count": 0},
        {"range": "20–40%", "count": 0},
        {"range": "40–60%", "count": 0},
        {"range": "60–80%", "count": 0},
        {"range": "80–100%", "count": 0},
    ]
    activity_by_day: dict[str, int] = {}
    confidence_values: list[float] = []
    detection_total = 0

    for record in records:
        day = record["created_at"][:10]
        activity_by_day[day] = activity_by_day.get(day, 0) + record["detection_count"]
        for detection in record["detections"]:
            detection_total += 1
            confidence = detection["confidence"]
            confidence_values.append(confidence)
            category = detection["class_name"]
            category_distribution[category] = category_distribution.get(category, 0) + 1
            bucket_index = min(int(confidence * 5), 4)
            confidence_buckets[bucket_index]["count"] += 1

    most_detected = (
        max(category_distribution, key=category_distribution.get)
        if category_distribution
        else None
    )
    return {
        "total_images": len(records),
        "total_detections": detection_total,
        "average_confidence": (
            sum(confidence_values) / len(confidence_values) if confidence_values else 0
        ),
        "most_detected_category": most_detected,
        "category_distribution": category_distribution,
        "confidence_distribution": confidence_buckets,
        "activity": [
            {"date": date, "count": count}
            for date, count in sorted(activity_by_day.items())
        ],
        "recent_records": list(reversed(records[-5:])),
    }


def _decode_row(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "filename": row["filename"],
        "created_at": row["created_at"],
        "detection_count": row["detection_count"],
        "categories": json.loads(row["categories"]),
        "average_confidence": row["average_confidence"],
        "inference_time_ms": row["inference_time_ms"],
        "original_path": row["original_path"],
        "annotated_path": row["annotated_path"],
        "detections": json.loads(row["detections"]),
    }
