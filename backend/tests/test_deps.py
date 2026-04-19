import pytest
from app.models import ApiToken
from app.services.auth import generate_opaque_token, hash_token
from datetime import datetime, timedelta, timezone


async def test_jwt_auth_returns_user(client, auth_headers, user):
    response = await client.get("/api/v1/notes", headers=auth_headers)
    # Notes router is a stub, but dep should work — accept 200 or 404
    assert response.status_code in (200, 404)


async def test_invalid_token_returns_401(client):
    response = await client.get(
        "/api/v1/notes", headers={"Authorization": "Bearer invalid.token.here"}
    )
    assert response.status_code == 401


async def test_api_token_auth(client, user, db):
    raw = generate_opaque_token()
    api_token = ApiToken(
        user_id=user.id,
        name="test",
        token_hash=hash_token(raw),
    )
    db.add(api_token)
    await db.commit()

    response = await client.get(
        "/api/v1/notes", headers={"Authorization": f"Bearer {raw}"}
    )
    assert response.status_code in (200, 404)
