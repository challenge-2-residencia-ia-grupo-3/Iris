.PHONY: help up down logs db-up db-down test test-front check docs qualidade qualidade-painel

SHELL := /bin/bash
export PATH := $(shell echo "$$HOME/.local/bin:$$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$$PATH")

HOST ?= 127.0.0.1
DOCS_PORT ?= 8001
PYTHONPATH := $(CURDIR)/backend/src:$(CURDIR)/rag/iris-rag/pacote
VENV_PY := $(CURDIR)/.venv/bin/python3

PYTHON_RUN = PYTHONPATH="$(PYTHONPATH)" "$$(if [ -x "$(VENV_PY)" ]; then echo "$(VENV_PY)"; else echo "python3"; fi)"

help:
	@echo "=========================================================================================="
	@echo "  Íris — Comandos Essenciais (Docker-first)"
	@echo "=========================================================================================="
	@echo "  Aplicação via Docker:"
	@echo "    make up               Sobe PostgreSQL (pgvector) + Backend (:8000) + Frontend (:3000)"
	@echo "    make down             Encerra os containers da aplicação"
	@echo "    make logs             Acompanha os logs dos containers em tempo real"
	@echo "    make db-up            Sobe apenas o PostgreSQL + pgvector via Docker"
	@echo "    make db-down          Para o container do PostgreSQL + pgvector"
	@echo ""
	@echo "  Testes & Verificação:"
	@echo "    make test             Executa a suíte de testes do Backend (pytest backend/tests)"
	@echo "    make test-front       Executa os testes unitários do Frontend (Vitest)"
	@echo "    make check            Smoke-check de ambiente, catálogo, PII, API, RAG e Extrator"
	@echo ""
	@echo "  Documentação & Bancada:"
	@echo "    make docs             Sobe o portal MkDocs em http://$(HOST):$(DOCS_PORT)"
	@echo "    make qualidade        Roda as verificações de qualidade sem modelo (rag/iris-rag/pacote)"
	@echo "    make qualidade-painel Abre o painel de qualidade em http://127.0.0.1:8777"
	@echo "=========================================================================================="

# Sobe stack completa containerizada (PostgreSQL + Backend + Frontend)
up:
	docker compose --profile app up --build -d
	@echo ""
	@echo "=========================================================================================="
	@echo "  Íris online via Docker:"
	@echo "    • Frontend Web Docente : http://localhost:3000"
	@echo "    • Backend API          : http://localhost:8000"
	@echo "    • Swagger (OpenAPI)    : http://localhost:8000/docs"
	@echo "    • Logs                 : make logs"
	@echo "    • Encerrar             : make down"
	@echo "=========================================================================================="

down:
	docker compose --profile app down

logs:
	docker compose --profile app logs -f

# Banco Vetorial pgvector via Docker
db-up:
	docker compose up -d pgvector

db-down:
	docker compose stop pgvector

# Testes automatizados e smoke-check
test:
	@if [ -x "$(VENV_PY)" ]; then \
		$(PYTHON_RUN) -m pytest backend/tests; \
	else \
		PYTHONPATH="$(PYTHONPATH)" uv run --frozen pytest backend/tests; \
	fi

test-front:
	@cd frontend && npm test

check:
	@if [ -x "$(VENV_PY)" ]; then \
		$(PYTHON_RUN) scripts/smoke_check.py; \
	else \
		PYTHONPATH="$(PYTHONPATH)" uv run --frozen python scripts/smoke_check.py; \
	fi

# Documentação MkDocs
docs:
	@if $(PYTHON_RUN) -m mkdocs --version >/dev/null 2>&1; then \
		$(PYTHON_RUN) -m mkdocs serve -a $(HOST):$(DOCS_PORT); \
	else \
		uv run --group docs mkdocs serve -a $(HOST):$(DOCS_PORT); \
	fi

# Painel de qualidade (rag/iris-rag/bancada/README.md)
qualidade:
	@$(MAKE) -C rag/iris-rag/pacote verificar PYB="$(VENV_PY)" PY="$(VENV_PY)" GRUPO="$(CURDIR)"

qualidade-painel:
	@$(MAKE) -C rag/iris-rag/pacote painel PYB="$(VENV_PY)" PY="$(VENV_PY)" GRUPO="$(CURDIR)"
