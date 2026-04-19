import pytest


async def test_list_notes_empty(client, auth_headers):
    response = await client.get("/api/v1/notes", headers=auth_headers)
    assert response.status_code == 200
    assert response.json() == []


async def test_create_note(client, auth_headers):
    response = await client.post(
        "/api/v1/notes",
        json={"title": "My Note", "content": "# Hello\n\nWorld"},
        headers=auth_headers,
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "My Note"
    assert data["status"] == "active"


async def test_get_note(client, auth_headers):
    create = await client.post(
        "/api/v1/notes",
        json={"title": "Note A", "content": "content"},
        headers=auth_headers,
    )
    note_id = create.json()["id"]
    response = await client.get(f"/api/v1/notes/{note_id}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["title"] == "Note A"


async def test_update_note_archive(client, auth_headers):
    create = await client.post(
        "/api/v1/notes", json={"title": "Note"}, headers=auth_headers
    )
    note_id = create.json()["id"]
    response = await client.patch(
        f"/api/v1/notes/{note_id}",
        json={"status": "archived"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    assert response.json()["status"] == "archived"


async def test_delete_note(client, auth_headers):
    create = await client.post(
        "/api/v1/notes", json={"title": "Note"}, headers=auth_headers
    )
    note_id = create.json()["id"]
    response = await client.delete(f"/api/v1/notes/{note_id}", headers=auth_headers)
    assert response.status_code == 204

    get = await client.get(f"/api/v1/notes/{note_id}", headers=auth_headers)
    assert get.status_code == 404


async def test_cannot_access_other_users_note(client, db, auth_headers):
    from app.models import User, Note

    other_user = User(authentik_sub="other-sub", email="other@example.com")
    db.add(other_user)
    await db.commit()
    await db.refresh(other_user)
    note = Note(user_id=other_user.id, title="Private")
    db.add(note)
    await db.commit()
    await db.refresh(note)

    response = await client.get(f"/api/v1/notes/{note.id}", headers=auth_headers)
    assert response.status_code == 404


async def test_list_archived_notes(client, auth_headers):
    await client.post("/api/v1/notes", json={"title": "Active"}, headers=auth_headers)
    create = await client.post(
        "/api/v1/notes", json={"title": "ToArchive"}, headers=auth_headers
    )
    note_id = create.json()["id"]
    await client.patch(
        f"/api/v1/notes/{note_id}", json={"status": "archived"}, headers=auth_headers
    )

    active = await client.get("/api/v1/notes?status=active", headers=auth_headers)
    archived = await client.get("/api/v1/notes?status=archived", headers=auth_headers)
    assert len(active.json()) == 1
    assert len(archived.json()) == 1
