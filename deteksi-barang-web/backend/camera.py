import threading
import time

import cv2

from config import MAX_RECONNECT_ATTEMPTS

# Connection and read timeout in milliseconds
CONNECT_TIMEOUT_MS = 10000
READ_TIMEOUT_MS = 5000


class CameraHandler:
    def __init__(self):
        self.cap = None
        self.source = None
        self.cam_type = "webcam"
        self.is_running = False
        self._lock = threading.Lock()
        self._reconnect_count = 0

    def start(self, source=0, cam_type: str = "webcam") -> bool:
        self.stop()
        self.source = source
        self.cam_type = cam_type
        self._reconnect_count = 0
        return self._connect()

    def _is_network_source(self) -> bool:
        if not isinstance(self.source, str):
            return False
        s = self.source.lower()
        return s.startswith("rtsp://") or s.startswith("rtsps://") or s.startswith("http://") or s.startswith("https://")

    def _connect(self) -> bool:
        if self.cap:
            self.cap.release()
            self.cap = None

        if self._is_network_source():
            # Force FFMPEG backend for all network streams (RTSP / HTTP MJPEG)
            self.cap = cv2.VideoCapture(self.source, cv2.CAP_FFMPEG)
            self.cap.set(cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, CONNECT_TIMEOUT_MS)
            self.cap.set(cv2.CAP_PROP_READ_TIMEOUT_MSEC, READ_TIMEOUT_MS)
            # Reduce buffering — critical for low-latency live streams
            self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
        else:
            # Local webcam (integer index)
            self.cap = cv2.VideoCapture(int(self.source) if isinstance(self.source, str) else self.source)
            self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

        if not self.cap.isOpened():
            self.cap = None
            return False

        self.is_running = True
        self._reconnect_count = 0
        return True

    def read_frame(self) -> tuple[bool, object]:
        if not self.is_running or self.cap is None:
            return False, None
        with self._lock:
            ret, frame = self.cap.read()
            if not ret and self._is_network_source():
                if self._reconnect_count < MAX_RECONNECT_ATTEMPTS:
                    self._reconnect_count += 1
                    time.sleep(1)
                    if self._connect():
                        ret, frame = self.cap.read()
        return ret, frame

    def stop(self):
        self.is_running = False
        if self.cap:
            self.cap.release()
            self.cap = None

    def is_active(self) -> bool:
        return self.is_running and self.cap is not None and self.cap.isOpened()

    def get_info(self) -> dict:
        if not self.is_active():
            return {"active": False}
        return {
            "active": True,
            "source": str(self.source),
            "type": self.cam_type,
            "width": int(self.cap.get(cv2.CAP_PROP_FRAME_WIDTH)),
            "height": int(self.cap.get(cv2.CAP_PROP_FRAME_HEIGHT)),
            "fps": round(self.cap.get(cv2.CAP_PROP_FPS), 1),
        }
