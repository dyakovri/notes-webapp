from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.deps import get_current_user
from app.models import ApiToken, User
from app.schemas.token import ApiTokenCreate, ApiTokenCreated, ApiTokenResponse
from app.services.auth import generate_opaque_token, hash_token

router = APIRouter(prefix="/tokens", tags=["tokens"])


@router.get("", response_model=list[ApiTokenResponse])
async def list_tokens(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ApiToken).where(ApiToken.user_id == current_user.id).order_by(ApiToken.created_at.desc())
    )
    return list(result.scalars())


@router.post("", response_model=ApiTokenCreated, status_code=status.HTTP_201_CREATED)
async def create_token(
    body: ApiTokenCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    raw = generate_opaque_token()
    api_token = ApiToken(
        user_id=current_user.id,
        name=body.name,
        token_hash=hash_token(raw),
        expires_at=body.expires_at,
    )
    db.add(api_token)
    await db.commit()
    await db.refresh(api_token)
    return ApiTokenCreated(
        id=api_token.id,
        name=api_token.name,
        created_at=api_token.created_at,
        last_used_at=api_token.last_used_at,
        expires_at=api_token.expires_at,
        token=raw,
    )


@router.delete("/{token_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_token(
    token_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ApiToken).where(
            ApiToken.id == token_id, ApiToken.user_id == current_user.id
        )
    )
    api_token = result.scalar_one_or_none()
    if api_token is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND)
    await db.delete(api_token)
    await db.commit()
