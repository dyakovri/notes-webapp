from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tag import Tag


async def list_tags(db: AsyncSession, user_id: int) -> list[Tag]:
    result = await db.execute(
        select(Tag).where(Tag.user_id == user_id).order_by(Tag.created_at)
    )
    return list(result.scalars())


async def get_tag(db: AsyncSession, user_id: int, tag_id: int) -> Tag | None:
    result = await db.execute(
        select(Tag).where(Tag.id == tag_id, Tag.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def create_tag(db: AsyncSession, user_id: int, label: str, color: str) -> Tag:
    tag = Tag(user_id=user_id, label=label, color=color)
    db.add(tag)
    await db.commit()
    await db.refresh(tag)
    return tag


async def update_tag(db: AsyncSession, tag: Tag, label: str | None, color: str | None) -> Tag:
    if label is not None:
        tag.label = label
    if color is not None:
        tag.color = color
    await db.commit()
    await db.refresh(tag)
    return tag


async def delete_tag(db: AsyncSession, tag: Tag) -> None:
    await db.delete(tag)
    await db.commit()
