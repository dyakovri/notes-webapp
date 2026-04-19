from datetime import datetime, timezone, timedelta
import pytest
from app.services.auth import (
    create_access_token,
    decode_access_token,
    hash_token,
    generate_opaque_token,
)


def test_create_and_decode_access_token():
    token = create_access_token(user_id=42)
    payload = decode_access_token(token)
    assert payload["sub"] == "42"
    assert "exp" in payload


def test_decode_expired_token():
    token = create_access_token(user_id=1, ttl_seconds=-1)
    with pytest.raises(Exception, match="expired"):
        decode_access_token(token)


def test_hash_token_is_deterministic():
    raw = "some-token-value"
    assert hash_token(raw) == hash_token(raw)


def test_hash_token_differs_from_input():
    raw = "some-token-value"
    assert hash_token(raw) != raw


def test_generate_opaque_token_is_unique():
    t1 = generate_opaque_token()
    t2 = generate_opaque_token()
    assert t1 != t2
    assert len(t1) >= 32


from unittest.mock import AsyncMock, patch, MagicMock
from app.services.auth import build_authorization_url, exchange_code_for_user_info, decode_id_token


def test_build_authorization_url_contains_required_params():
    url, state, code_verifier = build_authorization_url()
    assert "response_type=code" in url
    assert "client_id=" in url
    assert f"state={state}" in url
    assert "code_challenge=" in url
    assert "code_challenge_method=S256" in url


def test_decode_id_token_extracts_claims():
    # A real HS256 JWT with known claims — no signature verification needed
    from jose import jwt as jose_jwt
    token = jose_jwt.encode({"sub": "user42", "email": "u@example.com"}, "secret", algorithm="HS256")
    claims = decode_id_token(token)
    assert claims["sub"] == "user42"
    assert claims["email"] == "u@example.com"


@pytest.mark.asyncio
async def test_exchange_code_calls_token_endpoint():
    mock_response = MagicMock()
    mock_response.raise_for_status = MagicMock()
    mock_response.json = MagicMock(return_value={
        "access_token": "at",
        "id_token": "eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ1c2VyMSIsImVtYWlsIjoidUBleGFtcGxlLmNvbSJ9.sig",
    })
    with patch("app.services.auth.httpx.AsyncClient") as mock_client_cls:
        mock_client = AsyncMock()
        mock_client.__aenter__ = AsyncMock(return_value=mock_client)
        mock_client.__aexit__ = AsyncMock(return_value=False)
        mock_client.post = AsyncMock(return_value=mock_response)
        mock_client_cls.return_value = mock_client

        with patch("app.services.auth.decode_id_token") as mock_decode:
            mock_decode.return_value = {"sub": "user1", "email": "u@example.com"}
            sub, email = await exchange_code_for_user_info(
                code="auth-code", state="state", code_verifier="verifier"
            )
        assert sub == "user1"
        assert email == "u@example.com"
