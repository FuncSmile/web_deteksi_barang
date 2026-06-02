export interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Detection {
  class_id: number;
  class_name: string;
  confidence: number;
  bbox: BoundingBox;
}

export interface WebSocketFrame {
  type: "frame" | "status" | "pong";
  timestamp?: number;
  fps?: number;
  frame?: string;
  detections?: Detection[];
  total_objects?: number;
  status?: "connected" | "camera_error" | "model_error";
  message?: string;
}

export interface CameraConfig {
  source: string;
  type: "rtsp" | "webcam";
}

export interface ModelInfo {
  classes: number;
  confidence_threshold: number;
  iou_threshold: number;
  model_name: string;
  device: string;
}

export interface LogEntry {
  id: number;
  timestamp: string;
  classes: string[];
  total: number;
}
