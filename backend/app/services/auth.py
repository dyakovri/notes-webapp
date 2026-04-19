import base64
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlencode

import httpx
from jose import ExpiredSignatureError, JWTError, jwt
from jose import jwt as jose_jwt

from app.config import settings


def create_access_token(user_id: int, ttl_seconds: int | None = None) -> str:
    ttl = ttl_seconds if ttl_seconds is not None else settings.access_token_ttl
    expire = datetime.now(timezone.utc) + timedelta(seconds=ttl)
    payload = {"sub": str(user_id), "exp": expire, "type": "access"}
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
    except ExpiredSignatureError:
        raise ValueError("Token expired")
    except JWTError as e:
        raise ValueError(f"Invalid token: {e}")
    if payload.get("type") != "access":
        raise ValueError("Wrong token type")
    return payload


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def generate_opaque_token() -> str:
    return secrets.token_urlsafe(48)


def _code_challenge(verifier: str) -> str:
    digest = hashlib.sha256(verifier.encode()).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode()


def build_authorization_url() -> tuple[str, str, str]:
    """Return (url, state, code_verifier)."""
    state = secrets.token_urlsafe(32)
    code_verifier = secrets.token_urlsafe(64)
    params = {
        "response_type": "code",
        "client_id": settings.authentik_client_id,
        "redirect_uri": f"{settings.backend_url.rstrip('/')}/api/v1/auth/callback",
        "scope": "openid email profile",
        "state": state,
        "code_challenge": _code_challenge(code_verifier),
        "code_challenge_method": "S256",
    }
    authorize_url = f"{settings.authentik_url.rstrip('/')}/application/o/authorize/"
    return f"{authorize_url}?{urlencode(params)}", state, code_verifier


def decode_id_token(id_token: str) -> dict:
    """Decode ID token without signature verification (verified by token endpoint)."""
    return jose_jwt.get_unverified_claims(id_token)


async def exchange_code_for_user_info(
    code: str, state: str, code_verifier: str
) -> tuple[str, str]:
    """Exchange auth code for (sub, email). Returns (authentik_sub, email)."""
    token_url = f"{settings.authentik_url.rstrip('/')}/application/o/token/"
    redirect_uri = f"{settings.backend_url.rstrip('/')}/api/v1/auth/callback"

    async with httpx.AsyncClient() as client:
        response = await client.post(
            token_url,
            data={
                "grant_type": "authorization_code",
                "code": code,
                "redirect_uri": redirect_uri,
                "client_id": settings.authentik_client_id,
                "client_secret": settings.authentik_client_secret,
                "code_verifier": code_verifier,
            },
        )
        response.raise_for_status()
        data = response.json()

    claims = decode_id_token(data["id_token"])
    return claims["sub"], claims["email"]
