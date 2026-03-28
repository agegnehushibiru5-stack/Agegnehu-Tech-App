import os
import uuid
import shutil
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends, Query
from fastapi.responses import FileResponse
from app.database import get_db
from app.auth import get_current_user

router = APIRouter(prefix="/api/videos", tags=["videos"])

UPLOAD_DIR = os.environ.get("UPLOAD_DIR", "/data/uploads") if os.path.exists("/data") else "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("/upload")
async def upload_video(
    file: UploadFile = File(...),
    caption: str = Form(""),
    current_user: dict = Depends(get_current_user),
):
    # Validate file type
    if not file.content_type or not file.content_type.startswith("video/"):
        raise HTTPException(status_code=400, detail="Only video files are allowed")

    # Generate unique filename
    ext = os.path.splitext(file.filename or "video.mp4")[1] or ".mp4"
    filename = f"{uuid.uuid4()}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    # Save file
    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)

    with get_db() as db:
        cursor = db.execute(
            "INSERT INTO videos (user_id, filename, caption) VALUES (?, ?, ?)",
            (current_user["id"], filename, caption)
        )
        video_id = cursor.lastrowid

    return {
        "id": video_id,
        "filename": filename,
        "caption": caption,
        "user_id": current_user["id"],
        "message": "Video uploaded successfully"
    }


@router.get("/feed")
async def get_feed(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=50),
    current_user: dict = Depends(get_current_user),
):
    offset = (page - 1) * limit
    with get_db() as db:
        videos = db.execute("""
            SELECT v.*, u.username, u.display_name, u.avatar_url,
                   (SELECT COUNT(*) FROM likes WHERE video_id = v.id) as likes_count,
                   (SELECT COUNT(*) FROM comments WHERE video_id = v.id) as comments_count,
                   (SELECT COUNT(*) FROM likes WHERE video_id = v.id AND user_id = ?) as is_liked
            FROM videos v
            JOIN users u ON v.user_id = u.id
            ORDER BY v.created_at DESC
            LIMIT ? OFFSET ?
        """, (current_user["id"], limit, offset)).fetchall()

        result = []
        for v in videos:
            vd = dict(v)
            vd["is_liked"] = bool(vd["is_liked"])
            result.append(vd)

    return {"videos": result, "page": page, "limit": limit}


@router.get("/stream/{filename}")
async def stream_video(filename: str):
    filepath = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="Video not found")
    return FileResponse(filepath, media_type="video/mp4")


@router.get("/{video_id}")
async def get_video(video_id: int, current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        video = db.execute("""
            SELECT v.*, u.username, u.display_name, u.avatar_url,
                   (SELECT COUNT(*) FROM likes WHERE video_id = v.id) as likes_count,
                   (SELECT COUNT(*) FROM comments WHERE video_id = v.id) as comments_count,
                   (SELECT COUNT(*) FROM likes WHERE video_id = v.id AND user_id = ?) as is_liked
            FROM videos v
            JOIN users u ON v.user_id = u.id
            WHERE v.id = ?
        """, (current_user["id"], video_id)).fetchone()
        if not video:
            raise HTTPException(status_code=404, detail="Video not found")
        vd = dict(video)
        vd["is_liked"] = bool(vd["is_liked"])
    return vd


@router.delete("/{video_id}")
async def delete_video(video_id: int, current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        video = db.execute("SELECT * FROM videos WHERE id = ?", (video_id,)).fetchone()
        if not video:
            raise HTTPException(status_code=404, detail="Video not found")
        if video["user_id"] != current_user["id"]:
            raise HTTPException(status_code=403, detail="Not authorized")

        # Delete file
        filepath = os.path.join(UPLOAD_DIR, video["filename"])
        if os.path.exists(filepath):
            os.remove(filepath)

        db.execute("DELETE FROM videos WHERE id = ?", (video_id,))

    return {"message": "Video deleted"}


@router.post("/{video_id}/like")
async def toggle_like(video_id: int, current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        video = db.execute("SELECT id FROM videos WHERE id = ?", (video_id,)).fetchone()
        if not video:
            raise HTTPException(status_code=404, detail="Video not found")

        existing = db.execute(
            "SELECT id FROM likes WHERE user_id = ? AND video_id = ?",
            (current_user["id"], video_id)
        ).fetchone()

        if existing:
            db.execute("DELETE FROM likes WHERE user_id = ? AND video_id = ?",
                       (current_user["id"], video_id))
            liked = False
        else:
            db.execute("INSERT INTO likes (user_id, video_id) VALUES (?, ?)",
                       (current_user["id"], video_id))
            liked = True

        count = db.execute("SELECT COUNT(*) as c FROM likes WHERE video_id = ?",
                           (video_id,)).fetchone()["c"]

    return {"liked": liked, "likes_count": count}


@router.get("/{video_id}/comments")
async def get_comments(
    video_id: int,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    offset = (page - 1) * limit
    with get_db() as db:
        comments = db.execute("""
            SELECT c.*, u.username, u.display_name, u.avatar_url
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.video_id = ?
            ORDER BY c.created_at DESC
            LIMIT ? OFFSET ?
        """, (video_id, limit, offset)).fetchall()

    return {"comments": [dict(c) for c in comments]}


@router.post("/{video_id}/comments")
async def add_comment(
    video_id: int,
    text: str = Form(...),
    current_user: dict = Depends(get_current_user),
):
    with get_db() as db:
        video = db.execute("SELECT id FROM videos WHERE id = ?", (video_id,)).fetchone()
        if not video:
            raise HTTPException(status_code=404, detail="Video not found")

        cursor = db.execute(
            "INSERT INTO comments (user_id, video_id, text) VALUES (?, ?, ?)",
            (current_user["id"], video_id, text)
        )
        comment_id = cursor.lastrowid
        count = db.execute("SELECT COUNT(*) as c FROM comments WHERE video_id = ?",
                           (video_id,)).fetchone()["c"]

    return {
        "id": comment_id,
        "text": text,
        "user_id": current_user["id"],
        "username": current_user["username"],
        "display_name": current_user["display_name"],
        "comments_count": count,
    }
