export interface DetectionItem {
  class_id: number;
  class_name: string;
  confidence: number;
  bbox: number[];
}

export interface DetectionRecord {
  id: string;
  filename: string;
  created_at: string;
  detection_count: number;
  categories: string[];
  average_confidence: number;
  inference_time_ms: number;
  original_image_url: string;
  annotated_image_url: string;
  detections: DetectionItem[];
}

export interface Health {
  status: string;
  model_loaded: boolean;
  model_name: string;
  classes: string[];
  device: string | null;
  error: string | null;
}

export interface Stats {
  total_images: number;
  total_detections: number;
  average_confidence: number;
  most_detected_category: string | null;
  category_distribution: Record<string, number>;
  confidence_distribution: { range: string; count: number }[];
  activity: { date: string; count: number }[];
  recent_records: DetectionRecord[];
}
