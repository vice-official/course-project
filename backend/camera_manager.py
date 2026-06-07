import cv2
import threading
import time
import uuid
import os

from processor import ai_processor

os.environ["OPENCV_FFMPEG_CAPTURE_OPTIONS"] = "rtsp_transport;tcp"

class CameraManager:
    def __init__(self):
        self.cameras = {}
        self.is_running = True
    def add_camera(self, source: str) -> str:
        cam_id = str(uuid.uuid4())[:8]
        self.cameras[cam_id] = {
            "source": source,
            "status": "loading",
            "frame": None,
            "lock": threading.Lock()
        }
        threading.Thread(target=self._capture_worker, args=(cam_id, source), daemon=True).start()
        return cam_id

    def remove_camera(self, cam_id: str):
        if cam_id in self.cameras:
            del self.cameras[cam_id]

    def get_all_cameras(self):
        return [
            {"id": cam_id, "source": data["source"], "status": data["status"]}
            for cam_id, data in self.cameras.items()
        ]

    def get_frame(self, cam_id: str):
        if cam_id in self.cameras and self.cameras[cam_id]["frame"] is not None:
            with self.cameras[cam_id]["lock"]:
                return self.cameras[cam_id]["frame"]
        return None

    def _capture_worker(self, cam_id: str, source: str):
        src = int(source) if source.strip().isdigit() else source

        if isinstance(src, str):
            cap = cv2.VideoCapture(src, cv2.CAP_FFMPEG)
        else:
            cap = cv2.VideoCapture(src)

        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

        if not cap.isOpened():
            if cam_id in self.cameras:
                self.cameras[cam_id]["status"] = "error"
            return

        if cam_id in self.cameras:
            self.cameras[cam_id]["status"] = "active"

        while self.is_running and cam_id in self.cameras:
            success, frame = cap.read()
            if success:
                processed_frame = ai_processor.process_frame(frame)

                if processed_frame is not None:
                    ret, buffer = cv2.imencode('.jpg', processed_frame)
                    if ret:
                        with self.cameras[cam_id]["lock"]:
                            self.cameras[cam_id]["frame"] = buffer.tobytes()
            else:
                if cam_id in self.cameras:
                    self.cameras[cam_id]["status"] = "error"
                time.sleep(1)

            time.sleep(0.03)

        cap.release()