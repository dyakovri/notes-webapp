from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.models import RefreshToken, User
from app.services.auth import (
    build_authorization_url,
    create_access_token,
    exchange_code_for_user_info,
    generate_opaque_token,
    hash_token,
)

router = APIRouter(prefix="/auth", tags=["auth"])

# In-memory PKCE state store (dev only — acceptable for single-instance personal use)
_pending_states: dict[str, str] = {}  # state -> code_verifier


@router.get("/login")
async def login():
    url, state, code_verifier = build_authorization_url()
    _pending_states[state] = code_verifier
    return RedirectResponse(url)


@router.get("/callback")
async def callback(
    code: str,
    state: str,
    db: AsyncSession = Depends(get_db),
):
    code_verifier = _pending_states.pop(state, None)
    if code_verifier is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid state")

    try:
        sub, email = await exchange_code_for_user_info(code, state, code_verifier)
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="OIDC exchange failed")

    # Upsert user
    result = await db.execute(select(User).where(User.authentik_sub == sub))
    user = result.scalar_one_or_none()
    if user is None:
        user = User(authentik_sub=sub, email=email)
        db.add(user)
        await db.commit()
        await db.refresh(user)

    # Issue tokens
    access_token = create_access_token(user.id)
    raw_refresh = generate_opaque_token()
    refresh_token = RefreshToken(
        user_id=user.id,
        token_hash=hash_token(raw_refresh),
        expires_at=datetime.now(timezone.utc) + timedelta(seconds=settings.refresh_token_ttl),
    )
    db.add(refresh_token)
    await db.commit()

    # Redirect to frontend with access token in fragment
    redirect_url = f"{settings.frontend_url}/#access_token={access_token}&expires_in={settings.access_token_ttl}"
    redirect = RedirectResponse(redirect_url)
    redirect.set_cookie(
        "refresh_token",
        raw_refresh,
        httponly=True,
        samesite="strict",
        max_age=settings.refresh_token_ttl,
        secure=False,  # set True in production
    )
    return redirect


@router.post("/refresh")
async def refresh(
    response: Response,
    refresh_token: str | None = Cookie(default=None),
    db: AsyncSession = Depends(get_db),
):
    if not refresh_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)

    token_hash = hash_token(refresh_token)
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revoked.is_(False),
            RefreshToken.expires_at > datetime.now(timezone.utc),
        )
    )
    db_token = result.scalar_one_or_none()
    if db_token is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    access_token = create_access_token(db_token.user_id)
    return {"access_token": access_token, "expires_in": settings.access_token_ttl}


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    response: Response,
    refresh_token: str | None = Cookie(default=None),
    db: AsyncSession = Depends(get_db),
):
    if refresh_token:
        token_hash = hash_token(refresh_token)
        result = await db.execute(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        )
        db_token = result.scalar_one_or_none()
        if db_token:
            db_token.revoked = True
            await db.commit()
    response.delete_cookie("refresh_token")
