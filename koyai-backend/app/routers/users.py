from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.auth import get_current_user

router = APIRouter(prefix="/api/users", tags=["users"])


class UpdateProfileRequest(BaseModel):
    display_name: Optional[str] = None
    bio: Optional[str] = None


@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        followers = db.execute(
            "SELECT COUNT(*) as c FROM follows WHERE following_id = ?",
            (current_user["id"],)
        ).fetchone()["c"]
        following = db.execute(
            "SELECT COUNT(*) as c FROM follows WHERE follower_id = ?",
            (current_user["id"],)
        ).fetchone()["c"]
        videos_count = db.execute(
            "SELECT COUNT(*) as c FROM videos WHERE user_id = ?",
            (current_user["id"],)
        ).fetchone()["c"]
        total_likes = db.execute(
            "SELECT COUNT(*) as c FROM likes l JOIN videos v ON l.video_id = v.id WHERE v.user_id = ?",
            (current_user["id"],)
        ).fetchone()["c"]

    return {
        "id": current_user["id"],
        "username": current_user["username"],
        "email": current_user["email"],
        "display_name": current_user["display_name"],
        "bio": current_user["bio"],
        "avatar_url": current_user["avatar_url"],
        "followers_count": followers,
        "following_count": following,
        "videos_count": videos_count,
        "total_likes": total_likes,
    }


@router.put("/me")
async def update_profile(req: UpdateProfileRequest, current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        if req.display_name is not None:
            db.execute("UPDATE users SET display_name = ? WHERE id = ?",
                       (req.display_name, current_user["id"]))
        if req.bio is not None:
            db.execute("UPDATE users SET bio = ? WHERE id = ?",
                       (req.bio, current_user["id"]))

    return {"message": "Profile updated"}


@router.get("/{user_id}")
async def get_user_profile(user_id: int, current_user: dict = Depends(get_current_user)):
    with get_db() as db:
        user = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        user_dict = dict(user)
        followers = db.execute(
            "SELECT COUNT(*) as c FROM follows WHERE following_id = ?", (user_id,)
        ).fetchone()["c"]
        following = db.execute(
            "SELECT COUNT(*) as c FROM follows WHERE follower_id = ?", (user_id,)
        ).fetchone()["c"]
        videos_count = db.execute(
            "SELECT COUNT(*) as c FROM videos WHERE user_id = ?", (user_id,)
        ).fetchone()["c"]
        total_likes = db.execute(
            "SELECT COUNT(*) as c FROM likes l JOIN videos v ON l.video_id = v.id WHERE v.user_id = ?",
            (user_id,)
        ).fetchone()["c"]
        is_following = db.execute(
            "SELECT COUNT(*) as c FROM follows WHERE follower_id = ? AND following_id = ?",
            (current_user["id"], user_id)
        ).fetchone()["c"]

    return {
        "id": user_dict["id"],
        "username": user_dict["username"],
        "display_name": user_dict["display_name"],
        "bio": user_dict["bio"],
        "avatar_url": user_dict["avatar_url"],
        "followers_count": followers,
        "following_count": following,
        "videos_count": videos_count,
        "total_likes": total_likes,
        "is_following": bool(is_following),
    }


@router.get("/{user_id}/videos")
async def get_user_videos(
    user_id: int,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=50),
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
            WHERE v.user_id = ?
            ORDER BY v.created_at DESC
            LIMIT ? OFFSET ?
        """, (current_user["id"], user_id, limit, offset)).fetchall()

        result = []
        for v in videos:
            vd = dict(v)
            vd["is_liked"] = bool(vd["is_liked"])
            result.append(vd)

    return {"videos": result}


@router.post("/{user_id}/follow")
async def toggle_follow(user_id: int, current_user: dict = Depends(get_current_user)):
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Cannot follow yourself")

    with get_db() as db:
        user = db.execute("SELECT id FROM users WHERE id = ?", (user_id,)).fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        existing = db.execute(
            "SELECT id FROM follows WHERE follower_id = ? AND following_id = ?",
            (current_user["id"], user_id)
        ).fetchone()

        if existing:
            db.execute("DELETE FROM follows WHERE follower_id = ? AND following_id = ?",
                       (current_user["id"], user_id))
            following = False
        else:
            db.execute("INSERT INTO follows (follower_id, following_id) VALUES (?, ?)",
                       (current_user["id"], user_id))
            following = True

        followers_count = db.execute(
            "SELECT COUNT(*) as c FROM follows WHERE following_id = ?", (user_id,)
        ).fetchone()["c"]

    return {"following": following, "followers_count": followers_count}
