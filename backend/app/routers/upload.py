# routers/upload.py
# Image upload endpoint — saves files to /static/uploads/ and returns the public URL.

import os
import uuid
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import JSONResponse

from app.models.user import User
from app.utils.jwt_handler import require_admin

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "static", "uploads")
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB

router = APIRouter(tags=["Upload"])


@router.post("/upload/image")
async def upload_image(
    file: UploadFile = File(...),
    _admin: User = Depends(require_admin),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, WEBP, and GIF images are allowed.")

    contents = await file.read()
    if len(contents) > MAX_SIZE_BYTES:
        raise HTTPException(status_code=400, detail="File too large. Maximum size is 5 MB.")

    # Generate a unique filename preserving the extension
    ext = os.path.splitext(file.filename or "image.jpg")[1] or ".jpg"
    filename = f"{uuid.uuid4().hex}{ext}"

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    save_path = os.path.join(UPLOAD_DIR, filename)
    with open(save_path, "wb") as f:
        f.write(contents)

    url = f"/static/uploads/{filename}"
    return JSONResponse({"url": url})
