async def test_create_and_list_token(client, auth_headers):
    response = await client.post(
        "/api/v1/tokens", json={"name": "my-token"}, headers=auth_headers
    )
    assert response.status_code == 201
    data = response.json()
    assert "token" in data
    assert len(data["token"]) > 30
    assert data["name"] == "my-token"

    list_response = await client.get("/api/v1/tokens", headers=auth_headers)
    assert len(list_response.json()) == 1


async def test_use_api_token_for_auth(client, auth_headers):
    create = await client.post(
        "/api/v1/tokens", json={"name": "cli-token"}, headers=auth_headers
    )
    raw_token = create.json()["token"]

    response = await client.get(
        "/api/v1/notes",
        headers={"Authorization": f"Bearer {raw_token}"},
    )
    assert response.status_code == 200


async def test_revoke_token(client, auth_headers):
    create = await client.post(
        "/api/v1/tokens", json={"name": "to-revoke"}, headers=auth_headers
    )
    token_id = create.json()["id"]
    raw_token = create.json()["token"]

    revoke = await client.delete(f"/api/v1/tokens/{token_id}", headers=auth_headers)
    assert revoke.status_code == 204

    response = await client.get(
        "/api/v1/notes",
        headers={"Authorization": f"Bearer {raw_token}"},
    )
    assert response.status_code == 401


async def test_cannot_revoke_other_users_token(client, auth_headers, db):
    from app.models import User, ApiToken
    from app.services.auth import generate_opaque_token, hash_token

    other = User(authentik_sub="other-sub2", email="other2@example.com")
    db.add(other)
    await db.commit()
    await db.refresh(other)
    token = ApiToken(user_id=other.id, name="other", token_hash=hash_token(generate_opaque_token()))
    db.add(token)
    await db.commit()
    await db.refresh(token)

    response = await client.delete(f"/api/v1/tokens/{token.id}", headers=auth_headers)
    assert response.status_code == 404
