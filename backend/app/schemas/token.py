from datetime import datetime
from pydantic import BaseModel


class ApiTokenCreate(BaseModel):
    name: str
    expires_at: datetime | None = None


class ApiTokenResponse(BaseModel):
    id: int
    name: str
    created_at: datetime
    last_used_at: datetime | None
    expires_at: datetime | None

    model_config = {"from_attributes": True}


class ApiTokenCreated(ApiTokenResponse):
    token: str  # plaintext — returned only once
