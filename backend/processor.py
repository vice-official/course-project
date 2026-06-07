import cv2
from ultralytics import YOLO

class VideoProcessor:
    def __init__(self):
        self.active_model = "yolov8"
        self.model = None
        self._init_model()

    def _init_model(self):
        if self.active_model == "yolov8":
            print("[AI] Загрузка модели YOLOv8...")
            self.model = YOLO('yolov8n.pt')

        elif self.active_model == "opencv_face":
            print("[AI] Загрузка каскадов OpenCV для лиц...")
            self.model = cv2.CascadeClassifier(
                cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
            )

    def process_frame(self, frame):
        if frame is None:
            return None

        if self.active_model == "yolov8" and self.model:
            results = self.model(frame, verbose=False)[0]
            return results.plot()

        elif self.active_model == "opencv_face" and self.model:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = self.model.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))

            for (x, y, w, h) in faces:
                cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)
                cv2.putText(frame, "Face Detected", (x, y - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
            return frame

        elif self.active_model == "custom":
            gray_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            return cv2.cvtColor(gray_frame, cv2.COLOR_GRAY2BGR)

        return frame

ai_processor = VideoProcessor()