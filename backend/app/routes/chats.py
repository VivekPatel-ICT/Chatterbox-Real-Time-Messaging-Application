# // chatterbox/backend/app/routes/chats.py
# // chatterbox/backend/app/routes/chats.py
# // chatterbox/backend/app/routes/chats.py
import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, func, desc
from typing import List, Optional
from database import get_db
from models import User, Message, UserConversation, MessageType
from schemas import Message as MessageSchema, MessageCreate, Conversation, User as UserSchema
from auth import get_current_user
router = APIRouter(prefix="/chats", tags=["chats"])

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# NEW: MIME type to MessageType mapper
def get_message_type_from_mime(content_type: str) -> MessageType:
    if content_type.startswith('image/'):
        return MessageType.image
    elif content_type.startswith('video/'):
        return MessageType.video
    elif content_type.startswith('audio/'):
        return MessageType.audio
    elif content_type in ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']:
        return MessageType.document
    elif content_type in ['application/vnd.ms-excel', 'text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']:
        return MessageType.spreadsheet
    elif content_type in ['application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation']:
        return MessageType.presentation
    elif content_type == 'application/zip' or content_type.startswith('application/x-'):
        return MessageType.archive # ZIP/folders
    else:
        return MessageType.other # Generic

@router.get("/users", response_model=List[UserSchema])
async def get_users(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all users except current user"""
    users = db.query(User).filter(User.id != current_user.id).all()
    print(f"DEBUG: Fetched {len(users)} users for current_user.id={current_user.id}")  # NEW: Debug count
    return users

@router.get("/conversations", response_model=List[Conversation])
async def get_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all conversations for current user"""
    # Get all users who have exchanged messages with current user
    conversations_data = db.query(
        User,
        Message,
        func.count().label('unread_count')
    ).join(
        Message,
        or_(
            and_(Message.sender_id == User.id, Message.receiver_id == current_user.id),
            and_(Message.receiver_id == User.id, Message.sender_id == current_user.id)
        )
    ).filter(
        User.id != current_user.id
    ).group_by(User.id).all()
   
    conversations = []
    for user_data, last_msg, unread in conversations_data:
        # Get the actual last message
        last_message = db.query(Message).filter(
            or_(
                and_(Message.sender_id == current_user.id, Message.receiver_id == user_data.id),
                and_(Message.sender_id == user_data.id, Message.receiver_id == current_user.id)
            )
        ).order_by(desc(Message.created_at)).first()
       
        conversations.append(Conversation(
            user=user_data,
            last_message=last_message,
            unread_count=0 # Simplified for now
        ))
   
    return conversations

@router.get("/messages/{user_id}", response_model=List[MessageSchema])
async def get_messages(
    user_id: int,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get messages between current user and specified user"""
    messages = db.query(Message).filter(
        or_(
            and_(Message.sender_id == current_user.id, Message.receiver_id == user_id),
            and_(Message.sender_id == user_id, Message.receiver_id == current_user.id)
        )
    ).order_by(desc(Message.created_at)).offset(offset).limit(limit).all()
   
    # Reverse to get chronological order
    messages.reverse()
    return messages

@router.post("/messages", response_model=MessageSchema)
async def send_message(
    message_data: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Send a text message"""
    # Verify receiver exists
    receiver = db.query(User).filter(User.id == message_data.receiver_id).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="Receiver not found")
   
    # Create message
    db_message = Message(
        sender_id=current_user.id,
        receiver_id=message_data.receiver_id,
        content=message_data.content,
        message_type=message_data.message_type,
        file_name=None  # FIXED: Explicit None for text messages (avoids insert issues)
    )
   
    db.add(db_message)
    db.commit()
    db.refresh(db_message)
   
    return db_message

# FIXED/EXTENDED: Upload any file type, map to MessageType, add size limit (10MB), store file_name
@router.post("/upload", response_model=MessageSchema)
async def upload_file(
    receiver_id: int = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    receiver = db.query(User).filter(User.id == receiver_id).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="Receiver not found")
   
    # NEW: Size limit (10MB)
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")
   
    # NEW: Reject dangerous files (e.g., executables)
    dangerous_types = ['application/x-msdownload', 'application/x-executable']
    if any(file.content_type.startswith(t) for t in dangerous_types):
        raise HTTPException(status_code=400, detail="Executable files not allowed")
   
    # NEW: Map to MessageType
    message_type = get_message_type_from_mime(file.content_type)
   
    file_extension = file.filename.rsplit('.', 1)[-1].lower() if '.' in file.filename else ''
    unique_filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
   
    # Write file
    with open(file_path, "wb") as buffer:
        buffer.write(content)
   
    # CORRECT URL: /chats/files/filename
    file_url = f"/chats/files/{unique_filename}"
   
    # NEW: Dynamic content based on type
    type_label = {
        MessageType.image: "image",
        MessageType.video: "video",
        MessageType.audio: "audio",
        MessageType.document: "document",
        MessageType.spreadsheet: "spreadsheet",
        MessageType.presentation: "presentation",
        MessageType.archive: "archive (zipped folder/file)",
        MessageType.other: "file"
    }
    content = f"Shared a {type_label.get(message_type, 'file')}: {file.filename}"
   
    db_message = Message(
        sender_id=current_user.id,
        receiver_id=receiver_id,
        content=content,
        message_type=message_type,
        file_url=file_url,
        file_name=file.filename # NEW
    )
    db.add(db_message)
    db.commit()
    db.refresh(db_message)
    return db_message

@router.get("/files/{filename}")
async def get_file(filename: str):
    """Serve uploaded files"""
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
   
    return FileResponse(file_path)