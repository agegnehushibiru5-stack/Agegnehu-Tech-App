from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr
from app.database import get_db
from app.auth import get_password_hash, verify_password, create_access_token

router = APIRouter(prefix="/api/auth", tags=["auth"])


class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str
    display_name: str = ""


class LoginRequest(BaseModel):
    username: str
    password: str


@router.post("/register")
async def register(req: RegisterRequest):
    display_name = req.display_name or req.username
    with get_db() as db:
        # Check if username or email already exists
        existing = db.execute(
            "SELECT id FROM users WHERE username = ? OR email = ?",
            (req.username, req.email)
        ).fetchone()
        if existing:
            raise HTTPException(status_code=400, detail="Username or email already taken")

        password_hash = get_password_hash(req.password)
        cursor = db.execute(
            "INSERT INTO users (username, email, password_hash, display_name) VALUES (?, ?, ?, ?)",
            (req.username, req.email, password_hash, display_name)
        )
        user_id = cursor.lastrowid

    token = create_access_token({"sub": str(user_id)})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "username": req.username,
            "email": req.email,
            "display_name": display_name,
        }
    }


@router.post("/login")
async def login(req: LoginRequest):
    with get_db() as db:
        user = db.execute(
            "SELECT * FROM users WHERE username = ?", (req.username,)
        ).fetchone()
        if not user or not verify_password(req.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid username or password")

        user_dict = dict(user)

    token = create_access_token({"sub": str(user_dict["id"])})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_dict["id"],
            "username": user_dict["username"],
            "email": user_dict["email"],
            "display_name": user_dict["display_name"],
            "bio": user_dict["bio"],
            "avatar_url": user_dict["avatar_url"],
        }
    }
