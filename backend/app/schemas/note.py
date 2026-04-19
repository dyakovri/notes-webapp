from datetime import datetime
from app.models.note import NoteStatus
from app.schemas.tag import TagResponse
from pydantic import BaseModel


class NoteCreate(BaseModel):
    title: str = ""
    content: str = ""
    tag_ids: list[int] = []


class NoteUpdate(BaseModel):
    title: str | None = None
    content: str | None = None
    status: NoteStatus | None = None
    tag_ids: list[int] | None = None


class NoteResponse(BaseModel):
    id: int
    title: str
    content: str
    status: NoteStatus
    created_at: datetime
    updated_at: datetime
    tags: list[TagResponse] = []

    model_config = {"from_attributes": True}
