import pytest
from sqlalchemy import text
from app.database import async_session_factory, engine, Base
from app.models import User, Note, NoteStatus, RefreshToken, ApiToken


@pytest.fixture(autouse=True)
async def create_tables():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


async def test_db_connection():
    async with async_session_factory() as session:
        result = await session.execute(text("SELECT 1"))
        assert result.scalar() == 1


async def test_models_create_tables():
    async with engine.begin() as conn:
        tables = await conn.run_sync(
            lambda sync_conn: sync_conn.dialect.get_table_names(sync_conn)
        )
    assert "users" in tables
    assert "notes" in tables
    assert "refresh_tokens" in tables
    assert "api_tokens" in tables
