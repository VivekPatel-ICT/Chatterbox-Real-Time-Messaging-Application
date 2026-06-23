# // chatterbox/backend/app/routes/auth.py
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import or_
from database import get_db
from models import User
from schemas import UserCreate, UserLogin, Token, User as UserSchema  # Removed UserUpdate (using Form)
from auth import authenticate_user, create_access_token, get_password_hash, get_current_user, verify_password
import os
import uuid

router = APIRouter(prefix="/auth", tags=["authentication"])

AVATAR_DIR = os.path.join("uploads", "avatars")
os.makedirs(AVATAR_DIR, exist_ok=True)

@router.post("/register", response_model=Token)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(
        (User.username == user_data.username) | (User.email == user_data.email)
    ).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered"
        )
 
    db_user = User(
        username=user_data.username,
        email=user_data.email,
        password=get_password_hash(user_data.password)
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    access_token = create_access_token(data={"sub": db_user.username})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": UserSchema.from_orm(db_user)
    }

@router.post("/login", response_model=Token)
async def login(user_data: UserLogin, db: Session = Depends(get_db)):
    user = authenticate_user(db, user_data.username, user_data.password)
 
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
 
    access_token = create_access_token(data={"sub": user.username})
 
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": UserSchema.from_orm(user)
    }

# FIXED: Update profile endpoint - Use Form for all text fields (multipart compatible)
@router.patch("/profile", response_model=UserSchema)
async def update_profile(
    username: Optional[str] = Form(None),  # FIXED: Form for multipart
    email: Optional[str] = Form(None),
    password: Optional[str] = Form(None),
    avatar: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Handle username update
    if username and username.strip() and username != current_user.username:
        existing = db.query(User).filter(User.username == username, User.id != current_user.id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Username already taken")
        current_user.username = username.strip()

    # Handle email update
    if email and email.strip() and email != current_user.email:
        existing = db.query(User).filter(User.email == email, User.id != current_user.id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already taken")
        current_user.email = email.strip()

    # FIXED: Handle password update - Just hash if provided and non-empty (no verification against old)
    if password and password.strip():
        current_user.password = get_password_hash(password)

    # Handle avatar upload
    if avatar and avatar.filename:
        if not avatar.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="Only image files allowed")
        file_extension = avatar.filename.rsplit('.', 1)[-1].lower() if '.' in avatar.filename else 'jpg'
        unique_filename = f"{uuid.uuid4()}.{file_extension}"
        file_path = os.path.join(AVATAR_DIR, unique_filename)
        with open(file_path, "wb") as buffer:
            content = await avatar.read()
            buffer.write(content)
        current_user.avatar_url = f"/chats/files/avatars/{unique_filename}"

    db.commit()
    db.refresh(current_user)
    return UserSchema.from_orm(current_user)