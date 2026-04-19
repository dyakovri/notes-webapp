from datetime import datetime
from pydantic import BaseModel, Field


class TagCreate(BaseModel):
    label: str = Field(min_length=1, max_length=100)
    color: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")


class TagUpdate(BaseModel):
    label: str | None = Field(default=None, min_length=1, max_length=100)
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")


class TagResponse(BaseModel):
    id: int
    label: str
    color: str
    created_at: datetime

    model_config = {"from_attributes": True}
