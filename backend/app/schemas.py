# // chatterbox/backend/app/schemas.py
# // chatterbox/backend/app/schemas.py
# // chatterbox/backend/app/schemas.py
from pydantic import BaseModel, EmailStr, ConfigDict
from datetime import datetime
from typing import Optional, List
from models import MessageType  # Now extended

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

# NEW: Define UserUpdate (for future, but we'll use Form in endpoint)
class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = None

class User(BaseModel):
    id: int
    username: str
    email: str
    avatar_url: Optional[str] = None # From previous fix
    created_at: datetime
    model_config = ConfigDict(
        from_attributes=True,
        json_encoders={datetime: lambda v: v.isoformat() if v else None}
    )

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User
    model_config = ConfigDict(
        from_attributes=True,
        json_encoders={datetime: lambda v: v.isoformat() if v else None}
    )

class MessageCreate(BaseModel):
    receiver_id: int
    content: Optional[str] = None
    message_type: MessageType = MessageType.text

class Message(BaseModel):
    id: int
    sender_id: int
    receiver_id: int
    content: Optional[str]
    message_type: MessageType  # Extended
    file_url: Optional[str]
    file_name: Optional[str] = None  # NEW
    created_at: datetime
    sender: User # Sender now includes avatar_url
    model_config = ConfigDict(
        from_attributes=True,
        json_encoders={datetime: lambda v: v.isoformat() if v else None}
    )

class Conversation(BaseModel):
    user: User
    last_message: Optional[Message]
    unread_count: int = 0
    model_config = ConfigDict(
        from_attributes=True,
        json_encoders={datetime: lambda v: v.isoformat() if v else None}
    )