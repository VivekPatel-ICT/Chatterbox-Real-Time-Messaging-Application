# // chatterbox/backend/app/routes/websockets.py
import json
import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from auth import verify_token
from database import SessionLocal
from models import User

router = APIRouter()

class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[int, set[WebSocket]] = {}
        self.user_to_ws: dict[WebSocket, int] = {}

    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)
        self.user_to_ws[websocket] = user_id
        print(f"User {user_id} connected. Broadcasting online status.")  # Debug log
        await self.broadcast_status(user_id, "online")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.user_to_ws:
            user_id = self.user_to_ws[websocket]
            if user_id in self.active_connections:
                self.active_connections[user_id].discard(websocket)
                if not self.active_connections[user_id]:
                    del self.active_connections[user_id]
                    print(f"User {user_id} disconnected. Broadcasting offline status.")  # Debug log
                    asyncio.create_task(self.broadcast_status(user_id, "offline"))
            del self.user_to_ws[websocket]

    async def send_to_user(self, user_id: int, message: dict):
        if user_id in self.active_connections:
            disconnected = set()
            for ws in list(self.active_connections[user_id]):
                try:
                    await ws.send_text(json.dumps(message))
                except Exception:
                    disconnected.add(ws)
            for ws in disconnected:
                self.active_connections[user_id].discard(ws)

    # FIXED: Moved inside class as async method (correct indentation)
    async def broadcast_status(self, user_id: int, status: str):
        message = {
            "type": "user_status",
            "data": {"user_id": user_id, "status": status}
        }
        print(f"Broadcasting status {status} for user {user_id}")  # Debug log
        # Broadcast to ALL connected users
        for uid, connections in list(self.active_connections.items()):
            for ws in list(connections):
                try:
                    await ws.send_text(json.dumps(message))
                except Exception:
                    pass  # Connection already closed

    def get_online_users(self):
        return list(self.active_connections.keys())

manager = ConnectionManager()

@router.websocket("/ws/{token}")
async def websocket_endpoint(websocket: WebSocket, token: str):
    username = verify_token(token)
    if not username:
        await websocket.close(code=4001, reason="Invalid token")
        return
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.username == username).first()
        if not user:
            await websocket.close(code=4001, reason="User not found")
            return
    finally:
        db.close()
    await manager.connect(websocket, user.id)
    try:
        while True:
            data = await websocket.receive_text()
            msg = json.loads(data)
            if msg.get("type") == "new_message":
                receiver_id = msg["data"]["receiver_id"]
                await manager.send_to_user(receiver_id, msg)
            elif msg.get("type") == "typing":
                receiver_id = msg["data"]["receiver_id"]
                await manager.send_to_user(receiver_id, {
                    "type": "typing",
                    "data": {
                        "user_id": user.id,
                        "is_typing": msg["data"]["is_typing"]
                    }
                })
            elif msg.get("type") == "get_online_users":
                await websocket.send_text(json.dumps({
                    "type": "online_users",
                    "data": {"user_ids": manager.get_online_users()}
                }))
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"WS Error: {e}")
        manager.disconnect(websocket)