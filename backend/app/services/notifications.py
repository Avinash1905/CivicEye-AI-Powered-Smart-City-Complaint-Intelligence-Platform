"""Real-time WebSocket connection manager and persistent notification helper."""

import asyncio
from collections import defaultdict
import uuid
from typing import Any, Optional

from fastapi import WebSocket
from sqlalchemy.orm import Session

from app.models.intelligence import Notification


class NotificationManager:
    """Manages active WebSocket connections per user ID."""

    def __init__(self) -> None:
        self._connections: dict[str, list[WebSocket]] = defaultdict(list)

    async def connect(self, user_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections[user_id].append(websocket)

    def disconnect(self, user_id: str, websocket: WebSocket) -> None:
        conns = self._connections.get(user_id, [])
        if websocket in conns:
            conns.remove(websocket)
        if not conns and user_id in self._connections:
            del self._connections[user_id]

    async def send_to_user(self, user_id: str, payload: dict[str, Any]) -> None:
        for ws in list(self._connections.get(user_id, [])):
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect(user_id, ws)


notification_manager = NotificationManager()


def create_notification(
    db: Session,
    *,
    user_id: uuid.UUID,
    title: str,
    message: str,
    notification_type: str,
    complaint_id: Optional[uuid.UUID] = None,
) -> Notification:
    """Persist a notification and schedule WebSocket delivery if an event loop is running."""
    notif = Notification(
        user_id=user_id,
        complaint_id=complaint_id,
        notification_type=notification_type,
        title=title,
        message=message,
        is_read=False,
    )
    db.add(notif)
    db.flush()

    payload = {
        "id": str(notif.id),
        "title": title,
        "message": message,
        "notification_type": notification_type,
        "complaint_id": str(complaint_id) if complaint_id else None,
        "is_read": False,
    }
    try:
        loop = asyncio.get_running_loop()
        loop.create_task(notification_manager.send_to_user(str(user_id), payload))
    except RuntimeError:
        pass

    return notif
