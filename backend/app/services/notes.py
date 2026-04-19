from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.note import Note, NoteStatus
from app.models.tag import Tag


async def _resolve_tags(db: AsyncSession, user_id: int, tag_ids: list[int]) -> list[Tag]:
    if not tag_ids:
        return []
    result = await db.execute(
        select(Tag).where(Tag.id.in_(tag_ids), Tag.user_id == user_id)
    )
    return list(result.scalars())


async def list_notes(db: AsyncSession, user_id: int, status: NoteStatus) -> list[Note]:
    result = await db.execute(
        select(Note)
        .where(Note.user_id == user_id, Note.status == status)
        .order_by(Note.updated_at.desc())
    )
    return list(result.scalars())


async def get_note(db: AsyncSession, user_id: int, note_id: int) -> Note | None:
    result = await db.execute(
        select(Note).where(Note.id == note_id, Note.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def create_note(
    db: AsyncSession, user_id: int, title: str, content: str, tag_ids: list[int]
) -> Note:
    note = Note(user_id=user_id, title=title, content=content)
    note.tags = await _resolve_tags(db, user_id, tag_ids)
    db.add(note)
    await db.commit()
    await db.refresh(note)
    return note


async def update_note(
    db: AsyncSession,
    note: Note,
    title: str | None,
    content: str | None,
    status: NoteStatus | None,
    tag_ids: list[int] | None,
) -> Note:
    if title is not None:
        note.title = title
    if content is not None:
        note.content = content
    if status is not None:
        note.status = status
    if tag_ids is not None:
        note.tags = await _resolve_tags(db, note.user_id, tag_ids)
    await db.commit()
    await db.refresh(note)
    return note


async def delete_note(db: AsyncSession, note: Note) -> None:
    await db.delete(note)
    await db.commit()
