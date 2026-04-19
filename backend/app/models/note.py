import enum
from datetime import datetime, timezone

from sqlalchemy import DateTime, Enum, ForeignKey, Text, event, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class NoteStatus(str, enum.Enum):
    active = "active"
    archived = "archived"


class Note(Base):
    __tablename__ = "notes"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(Text, default="")
    content: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[NoteStatus] = mapped_column(
        Enum(NoteStatus), default=NoteStatus.active, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    tags: Mapped[list["Tag"]] = relationship(
        "Tag", secondary="note_tags", back_populates="notes", lazy="selectin"
    )


@event.listens_for(Note, "before_update")
def _set_updated_at(mapper, connection, target):
    target.updated_at = datetime.now(timezone.utc)
