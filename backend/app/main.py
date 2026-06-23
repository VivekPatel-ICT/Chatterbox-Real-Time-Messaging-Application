# // chatterbox/backend/app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os
from database import create_tables
from routes import auth, chats, websockets

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
AVATAR_DIR = os.path.join(UPLOAD_DIR, "avatars")  # NEW
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(AVATAR_DIR, exist_ok=True)

app = FastAPI(title="ChatterBox API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/chats/files", StaticFiles(directory=UPLOAD_DIR), name="uploaded_files")
app.mount("/chats/files/avatars", StaticFiles(directory=AVATAR_DIR), name="avatars")  # NEW: Serve avatars

app.include_router(auth.router, prefix="/api")
app.include_router(chats.router, prefix="/api")
app.include_router(websockets.router)

@app.on_event("startup")
async def startup_event():
    create_tables()
    print("Database tables created successfully!")

@app.get("/")
async def root():
    return {"message": "ChatterBox API is running!"}

@app.get("/api/health")
async def health_check():
    return {"status": "healthy"}

    