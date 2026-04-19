async def test_login_redirects(client):
    response = await client.get("/api/v1/auth/login", follow_redirects=False)
    assert response.status_code in (302, 307)
    assert "authorize" in response.headers["location"]


async def test_refresh_without_cookie_returns_401(client):
    response = await client.post("/api/v1/auth/refresh")
    assert response.status_code == 401


async def test_logout_clears_cookie(client):
    response = await client.post("/api/v1/auth/logout")
    assert response.status_code == 204
    # Verify the cookie deletion header is present
    set_cookie = response.headers.get("set-cookie", "")
    assert "refresh_token" in set_cookie


async def test_callback_invalid_state_returns_400(client):
    response = await client.get(
        "/api/v1/auth/callback?code=abc&state=invalid-state",
        follow_redirects=False,
    )
    assert response.status_code == 400
