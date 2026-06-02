import asyncio
import os
import sys
import time
from typing import Optional

import cv2
import numpy as np
import torch
from fastapi import FastAPI, File, Form, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from camera import CameraHandler
from config import CONFIDENCE_THRESHOLD, FRAME_SKIP, IOU_THRESHOLD, MODEL_PATH
from detector import Detector

app = FastAPI(title="Deteksi Barang API")
_start_time = time.time()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

detector: Optional[Detector] = None
camera = CameraHandler()


@app.on_event("startup")
async def startup():
    global detector
    if os.path.exists(MODEL_PATH):
        detector = Detector(MODEL_PATH)
        print(f"[OK] Model loaded: {MODEL_PATH} | classes={detector.num_classes}")
    else:
        print(f"[WARN] Model not found at {MODEL_PATH} — place best.pt in backend/models/")


@app.get("/")
async def root():
    return {
        "name": "Deteksi Barang API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health",
        "ping": "/ping",
    }


@app.get("/ping")
async def ping():
    return {"pong": True, "timestamp": int(time.time() * 1000)}


@app.get("/health")
async def health():
    uptime = round(time.time() - _start_time, 1)
    return {
        "status": "ok",
        "uptime_seconds": uptime,
        "model_loaded": detector is not None,
        "model_path": MODEL_PATH,
        "classes": detector.num_classes if detector else 0,
        "device": str(detector.model.device) if detector else "none",
        "camera_active": camera.is_active(),
        "config": {
            "confidence_threshold": CONFIDENCE_THRESHOLD,
            "iou_threshold": IOU_THRESHOLD,
            "frame_skip": FRAME_SKIP,
        },
        "runtime": {
            "python": sys.version.split()[0],
            "torch": torch.__version__,
            "opencv": cv2.__version__,
        },
    }


class CameraRequest(BaseModel):
    source: str
    type: str = "webcam"


@app.post("/camera/start")
async def camera_start(req: CameraRequest):
    source = 0 if req.type == "webcam" else req.source
    success = camera.start(source=source, cam_type=req.type)
    if success:
        return {"success": True, "message": "Camera started"}
    return JSONResponse(
        status_code=400,
        content={"success": False, "message": "Failed to open camera — check source/RTSP URL"},
    )


@app.post("/camera/stop")
async def camera_stop():
    camera.stop()
    return {"success": True, "message": "Camera stopped"}


@app.get("/camera/info")
async def camera_info():
    return camera.get_info()


@app.post("/camera/test")
async def camera_test(req: CameraRequest):
    """Try to open a camera source and immediately close it — for connection testing."""
    import asyncio
    source = 0 if req.type == "webcam" else req.source

    def _test():
        if req.type == "webcam":
            cap = cv2.VideoCapture(0)
        else:
            cap = cv2.VideoCapture(source, cv2.CAP_FFMPEG)
            cap.set(cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 8000)
            cap.set(cv2.CAP_PROP_READ_TIMEOUT_MSEC, 5000)

        opened = cap.isOpened()
        info = {}
        if opened:
            ret, _ = cap.read()
            info = {
                "width": int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)),
                "height": int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)),
                "fps": round(cap.get(cv2.CAP_PROP_FPS), 1),
                "frame_readable": ret,
            }
        cap.release()
        return opened, info

    try:
        opened, info = await asyncio.get_event_loop().run_in_executor(None, _test)
        if opened:
            return {"success": True, "message": "Koneksi berhasil", "info": info}
        return JSONResponse(
            status_code=400,
            content={"success": False, "message": "Tidak dapat membuka sumber kamera — periksa URL/IP dan pastikan kamera aktif"},
        )
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"success": False, "message": f"Error: {str(e)}"},
        )


@app.post("/detect/image")
async def detect_image(
    file: UploadFile = File(...),
    confidence: float = Form(default=0.15),
):
    if detector is None:
        return JSONResponse(status_code=503, content={"success": False, "error": "Model not loaded"})

    data = await file.read()
    arr = np.frombuffer(data, np.uint8)
    frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)

    if frame is None:
        return JSONResponse(status_code=400, content={"success": False, "error": "Invalid image file"})

    detections, annotated = detector.detect(frame)
    image_b64 = detector.encode_frame(annotated)

    return {
        "success": True,
        "detections": detections,
        "total_objects": len(detections),
        "image_base64": image_b64,
    }


@app.websocket("/ws/detection")
async def ws_detection(websocket: WebSocket):
    await websocket.accept()
    await websocket.send_json({"type": "status", "status": "connected", "message": "WebSocket connected"})

    frame_count = 0
    fps_start = time.time()
    fps = 0.0
    skip_counter = 0

    try:
        while True:
            # Non-blocking client message check
            try:
                msg = await asyncio.wait_for(websocket.receive_json(), timeout=0.005)
                if msg.get("action") == "ping":
                    await websocket.send_json({"type": "pong"})
            except (asyncio.TimeoutError, Exception):
                pass

            if not camera.is_active():
                await asyncio.sleep(0.05)
                continue

            # Frame skip: discard intermediate frames to reduce CPU load
            skip_counter += 1
            if skip_counter < FRAME_SKIP:
                camera.read_frame()
                await asyncio.sleep(0.005)
                continue
            skip_counter = 0

            ret, frame = camera.read_frame()
            if not ret or frame is None:
                await websocket.send_json({
                    "type": "status",
                    "status": "camera_error",
                    "message": "Cannot read frame from camera",
                })
                await asyncio.sleep(0.1)
                continue

            if detector is None:
                await websocket.send_json({
                    "type": "status",
                    "status": "model_error",
                    "message": "Model not loaded — place best.pt in backend/models/",
                })
                await asyncio.sleep(0.5)
                continue

            detections, annotated = detector.detect(frame)
            image_b64 = detector.encode_frame(annotated)

            frame_count += 1
            elapsed = time.time() - fps_start
            if elapsed >= 1.0:
                fps = frame_count / elapsed
                frame_count = 0
                fps_start = time.time()

            await websocket.send_json({
                "type": "frame",
                "timestamp": int(time.time() * 1000),
                "fps": round(fps, 1),
                "frame": image_b64,
                "detections": detections,
                "total_objects": len(detections),
            })

            await asyncio.sleep(0.001)

    except WebSocketDisconnect:
        pass
    except Exception as exc:
        print(f"[WS] error: {exc}")
