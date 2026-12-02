# syntax=docker/dockerfile:1.7
FROM python:3.12-slim

ARG INSTALL_VOZ=true
ARG INSTALL_RAG=false
ARG INSTALL_OCR=true

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_LINK_MODE=copy \
    UV_COMPILE_BYTECODE=1 \
    PYTHONPATH=/app/backend/src:/app/rag/iris-rag/pacote \
    IRIS_HOST=0.0.0.0 \
    IRIS_PORT=8000 \
    UV_NO_CACHE=1

COPY --from=ghcr.io/astral-sh/uv:0.12 /uv /uvx /bin/

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    && if [ "$INSTALL_OCR" = "true" ]; then \
        apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-por; \
    fi \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN groupadd --system --gid 1001 iris \
    && useradd --system --uid 1001 --gid 1001 --home /app --shell /sbin/nologin iris \
    && chown iris:iris /app

USER iris

COPY --chown=iris:iris pyproject.toml uv.lock README.md ./
COPY --chown=iris:iris backend/src ./backend/src
COPY --chown=iris:iris rag/catalogs ./rag/catalogs
COPY --chown=iris:iris rag/iris-rag/fontes*.json rag/iris-rag/textos_nao_distribuidos.txt ./rag/iris-rag/
COPY --chown=iris:iris rag/iris-rag/texto ./rag/iris-rag/texto
COPY --chown=iris:iris rag/iris-rag/pacote ./rag/iris-rag/pacote
COPY --chown=iris:iris rag/iris-rag/gabarito ./rag/iris-rag/gabarito
COPY --chown=iris:iris data/golden_benchmark.json ./data/golden_benchmark.json
COPY --chown=iris:iris data/benchmarks ./data/benchmarks
COPY --chown=iris:iris frontend/public/favicon.png ./frontend/public/favicon.png

RUN set -eux; \
    args="--frozen --no-group docs --no-group dev"; \
    if [ "$INSTALL_VOZ" != "true" ]; then args="$args --no-group voz"; fi; \
    if [ "$INSTALL_RAG" = "true" ]; then args="$args --group rag"; fi; \
    uv sync $args

RUN mkdir -p /app/reports \
    && /app/.venv/bin/python -c "from iris.rag.bridge import garantir_chunks_locais; garantir_chunks_locais(verbose=False)"

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD ["/app/.venv/bin/python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=3)"]

CMD ["/app/.venv/bin/uvicorn", "iris.main:app", "--app-dir", "backend/src", "--host", "0.0.0.0", "--port", "8000"]
