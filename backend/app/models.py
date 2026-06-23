# // chatterbox/backend/app/models.py
# // chatterbox/backend/app/models.py
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Enum, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base
import enum

class MessageType(enum.Enum):
    text = "text"
    image = "image"
    document = "document" # NEW: PDF, DOC, etc.
    spreadsheet = "spreadsheet" # NEW: XLS, CSV
    presentation = "presentation" # NEW: PPT
    archive = "archive" # NEW: ZIP, folders (zipped)
    video = "video" # NEW
    audio = "audio" # NEW
    other = "other" # NEW: Generic files

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False)
    password = Column(String(255), nullable=False)
    avatar_url = Column(String(500), nullable=True) # NEW: Avatar URL
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    sent_messages = relationship("Message", foreign_keys="Message.sender_id", back_populates="sender")
    received_messages = relationship("Message", foreign_keys="Message.receiver_id", back_populates="receiver")

class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    receiver_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(Text)
    message_type = Column(Enum(MessageType), default=MessageType.text)
    file_url = Column(Text)
    file_name = Column(String(255), nullable=True)  # FIXED: Explicit nullable=True
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    sender = relationship("User", foreign_keys=[sender_id], back_populates="sent_messages")
    receiver = relationship("User", foreign_keys=[receiver_id], back_populates="received_messages")
    __table_args__ = (
        Index('idx_sender_receiver_created', 'sender_id', 'receiver_id', 'created_at'),
    )

class UserConversation(Base):
    __tablename__ = "user_conversations"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user1_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    user2_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    last_message_at = Column(DateTime(timezone=True), server_default=func.now())
    user1 = relationship("User", foreign_keys=[user1_id])
    user2 = relationship("User", foreign_keys=[user2_id])