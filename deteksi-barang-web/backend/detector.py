import cv2
import numpy as np
import base64
from ultralytics import YOLO
from config import CONFIDENCE_THRESHOLD, IOU_THRESHOLD, IMAGE_SIZE, JPEG_QUALITY


class Detector:
    def __init__(self, model_path: str):
        self.model = YOLO(model_path)
        self.class_names = self.model.names
        self.num_classes = len(self.class_names)
        self.colors = self._generate_colors()

    def _generate_colors(self) -> dict:
        rng = np.random.default_rng(42)
        return {i: tuple(rng.integers(80, 255, 3).tolist()) for i in range(self.num_classes)}

    def detect(self, frame: np.ndarray) -> tuple[list, np.ndarray]:
        results = self.model(
            frame,
            conf=CONFIDENCE_THRESHOLD,
            iou=IOU_THRESHOLD,
            imgsz=IMAGE_SIZE,
            verbose=False,
        )

        detections = []
        annotated = frame.copy()

        for result in results:
            for box in result.boxes:
                x1, y1, x2, y2 = (int(v) for v in box.xyxy[0].tolist())
                conf = float(box.conf[0])
                cls_id = int(box.cls[0])
                cls_name = self.class_names[cls_id]

                detections.append({
                    "class_id": cls_id,
                    "class_name": cls_name,
                    "confidence": round(conf, 3),
                    "bbox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2},
                })

                color = self.colors.get(cls_id, (0, 255, 0))
                cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)

                label = f"{cls_name} {conf:.0%}"
                (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 1)
                cv2.rectangle(annotated, (x1, y1 - th - 8), (x1 + tw + 4, y1), color, -1)
                cv2.putText(annotated, label, (x1 + 2, y1 - 4),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 0, 0), 1)

        return detections, annotated

    def encode_frame(self, frame: np.ndarray) -> str:
        _, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, JPEG_QUALITY])
        return "data:image/jpeg;base64," + base64.b64encode(buf).decode()
