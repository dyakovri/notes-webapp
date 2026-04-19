FROM python:3.12-slim AS builder
WORKDIR /app
RUN pip install uv
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev

FROM python:3.12-slim AS runner
WORKDIR /app
COPY --from=builder /app/.venv .venv
COPY backend/app ./app
COPY backend/alembic ./alembic
COPY backend/alembic.ini .
ENV PATH="/app/.venv/bin:$PATH"
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
