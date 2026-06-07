from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from contextlib import asynccontextmanager
import time

from camera_manager import CameraManager

manager = CameraManager()

@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    manager.is_running = False

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class CameraInput(BaseModel):
    source: str

@app.post("/api/cameras")
def create_camera(data: CameraInput):
    cam_id = manager.add_camera(data.source)
    return {"id": cam_id, "status": "loading"}

@app.get("/api/cameras")
def list_cameras():
    return manager.get_all_cameras()

@app.delete("/api/cameras/{cam_id}")
def delete_camera(cam_id: str):
    manager.remove_camera(cam_id)
    return {"status": "success"}

def stream_generator(cam_id: str):
    while manager.is_running and cam_id in manager.cameras:
        frame = manager.get_frame(cam_id)
        if frame is not None:
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')
            time.sleep(0.03)

@app.get("/api/stream/{cam_id}")
def get_stream(cam_id: str):
    if cam_id not in manager.cameras:
        raise HTTPException(status_code=404, detail="Camera not found")

    return StreamingResponse(
        stream_generator(cam_id),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@app.get("/api/frame/{cam_id}")
def get_single_frame(cam_id: str):
    if cam_id not in manager.cameras:
        raise HTTPException(status_code=404, detail="Camera not found")

    frame = manager.get_frame(cam_id)
    if frame is None:
        raise HTTPException(status_code=503, detail="Frame not ready")

    return Response(content=frame, media_type="image/jpeg")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)