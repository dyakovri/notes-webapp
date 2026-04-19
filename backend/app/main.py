from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, notes, tags, tokens


def create_app() -> FastAPI:
    app = FastAPI(
        title="Notes API",
        version="0.1.0",
        openapi_url="/api/openapi.json",
        docs_url="/api/docs",
        redoc_url=None,
    )

    # app.add_middleware(
    #     CORSMiddleware,
    #     allow_origins=[settings.frontend_url],
    #     allow_credentials=True,
    #     allow_methods=["*"],
    #     allow_headers=["*"],
    # )

    app.include_router(auth.router, prefix="/api/v1")
    app.include_router(notes.router, prefix="/api/v1")
    app.include_router(tags.router, prefix="/api/v1")
    app.include_router(tokens.router, prefix="/api/v1")

    return app


app = create_app()
