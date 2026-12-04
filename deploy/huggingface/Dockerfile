# syntax=docker/dockerfile:1.7
# Dockerfile raiz para deploy do Backend Íris no Hugging Face Spaces (CPU Basic — 2 vCPU / 16 GB RAM).
# Mantém paridade com `backend/Dockerfile`, habilitando RAG denso (PyTorch CPU), voz local e OCR na porta 7860.
FROM python:3.12-slim

ARG INSTALL_VOZ=true
ARG INSTALL_RAG=true
ARG INSTALL_TORCH_CPU=true
ARG INSTALL_OCR=true

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_LINK_MODE=copy \
    UV_COMPILE_BYTECODE=1 \
    PYTHONPATH=/app/backend/src:/app/rag/iris-rag/pacote \
    HOME=/app \
    HF_HOME=/app/.cache/huggingface \
    XDG_CACHE_HOME=/app/.cache \
    IRIS_HOST=0.0.0.0 \
    IRIS_PORT=7860 \
    PORT=7860 \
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

# Hugging Face Spaces executa containers com UID 1000 (non-root)
RUN groupadd --system --gid 1000 iris \
    && useradd --system --uid 1000 --gid 1000 --home /app --shell /sbin/nologin iris \
    && mkdir -p /app/.cache/huggingface /app/reports \
    && chown -R iris:iris /app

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
    if [ "$INSTALL_RAG" = "true" ] && [ "$INSTALL_TORCH_CPU" != "true" ]; then \
        args="$args --group rag"; \
    fi; \
    uv sync $args; \
    if [ "$INSTALL_RAG" = "true" ] && [ "$INSTALL_TORCH_CPU" = "true" ]; then \
        uv pip install --python /app/.venv/bin/python \
            --index-url https://download.pytorch.org/whl/cpu \
            "torch>=2.2.0"; \
        uv pip install --python /app/.venv/bin/python \
            "sentence-transformers>=2.7.0" \
            "pgvector>=0.2.5" \
            "huggingface-hub>=0.23.0" \
            "safetensors>=0.4.3"; \
    fi

RUN mkdir -p /app/reports /app/.cache/huggingface \
    && /app/.venv/bin/python -c "from iris.rag.bridge import garantir_chunks_locais; garantir_chunks_locais(verbose=False)"

EXPOSE 7860

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD ["sh", "-c", "/app/.venv/bin/python -c \"import os, urllib.request; p = os.environ.get('PORT') or os.environ.get('IRIS_PORT', '7860'); urllib.request.urlopen(f'http://127.0.0.1:{p}/api/v1/health', timeout=3)\""]

CMD ["sh", "-c", "exec /app/.venv/bin/uvicorn iris.main:app --app-dir backend/src --host 0.0.0.0 --port \"${PORT:-${IRIS_PORT:-7860}}\""]
