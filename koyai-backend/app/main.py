from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import init_db
from app.routers import auth, videos, users

app = FastAPI(title="Agegnehu Tech API")

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

# Initialize database on startup
@app.on_event("startup")
def startup():
    init_db()

# Include routers
app.include_router(auth.router)
app.include_router(videos.router)
app.include_router(users.router)

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}
