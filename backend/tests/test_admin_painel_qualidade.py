"""Testes de acesso administrativo e modo somente leitura do Painel de Qualidade."""
from __future__ import annotations

import importlib.util
import os
import sys
import unittest
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from unittest.mock import patch

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BACKEND_DIR.parent
SRC_DIR = BACKEND_DIR / "src"
PACOTE_DIR = REPO_ROOT / "rag" / "iris-rag" / "pacote"
for p in (str(SRC_DIR), str(PACOTE_DIR)):
    if p not in sys.path:
        sys.path.insert(0, p)

from iris.auth.service import AuthService
from iris.config import IrisSettings, get_settings, is_admin_email, is_production_env
from iris.eval import verificacoes_qualidade as verificacoes
from iris.main import create_app, get_health_status
from iris.storage.repositories import StorageConflictError, TeacherRecord

FASTAPI_AVAILABLE = importlib.util.find_spec("fastapi") is not None
HTTPX_AVAILABLE = importlib.util.find_spec("httpx") is not None


class _InMemoryTeacherRepo:
    def __init__(self) -> None:
        self._by_id: dict[str, TeacherRecord] = {}
        self._by_email: dict[str, TeacherRecord] = {}

    def get_by_email(self, email: str) -> TeacherRecord | None:
        return self._by_email.get(email.strip().lower())

    def get_by_id(self, professor_id: str) -> TeacherRecord | None:
        return self._by_id.get(professor_id)

    def list_oauth_providers(self, professor_id: str) -> list[str]:
        return []

    def create_local_teacher(self, *, email: str, nome_exibicao: str, senha_hash: str) -> TeacherRecord:
        norm = email.strip().lower()
        if norm in self._by_email:
            raise StorageConflictError("Já existe uma conta cadastrada com este e-mail.", code="EMAIL_ALREADY_REGISTERED")
        now = datetime.now(timezone.utc)
        rec = TeacherRecord(
            id=str(uuid.uuid4()),
            email=norm,
            email_verificado=False,
            nome_exibicao=nome_exibicao,
            senha_hash=senha_hash,
            ativo=True,
            criado_em=now,
            atualizado_em=now,
        )
        self._by_id[rec.id] = rec
        self._by_email[norm] = rec
        return rec


class _InMemoryRefreshRepo:
    def __init__(self) -> None:
        self.tokens: dict[str, dict[str, Any]] = {}

    def store_token(self, *, professor_id: str, token_hash: str, expira_em: datetime) -> None:
        self.tokens[token_hash] = {"professor_id": professor_id, "expira_em": expira_em}


def _make_auth_service(settings: IrisSettings) -> AuthService:
    svc = AuthService(settings=settings)
    svc.teachers = _InMemoryTeacherRepo()  # type: ignore[assignment]
    svc.refresh_tokens = _InMemoryRefreshRepo()  # type: ignore[assignment]
    return svc


class TestAdminConfigAndEmbed(unittest.TestCase):
    """Valida leitura de IRIS_ADMIN_EMAILS, helpers de ambiente e ajuste de iframe Blob."""

    def test_parse_admin_emails_and_helpers(self) -> None:
        with (
            patch.dict(
                os.environ,
                {
                    "IRIS_ENV": "production",
                    "IRIS_ADMIN_EMAILS": " Admin@Iris.edu.br ; segundo@iris.edu.br, admin@iris.edu.br , ",
                },
                clear=False,
            ),
            patch("iris.config.load_dotenv_into_environ", return_value={}),
        ):
            cfg = get_settings()
            self.assertEqual(cfg.admin_emails, ("admin@iris.edu.br", "segundo@iris.edu.br"))
            self.assertTrue(is_production_env(cfg))
            self.assertTrue(is_admin_email("ADMIN@iris.edu.br", cfg))
            self.assertTrue(is_admin_email("segundo@iris.edu.br", cfg))
            self.assertFalse(is_admin_email("docente@iris.edu.br", cfg))
            self.assertFalse(is_admin_email("", cfg))

    def test_health_exposes_flags_without_leaking_admin_emails(self) -> None:
        with (
            patch.dict(
                os.environ,
                {
                    "IRIS_ENV": "production",
                    "IRIS_ADMIN_EMAILS": "segredo-admin@iris.edu.br",
                    "RAG_BANCO": "bm25",
                },
                clear=False,
            ),
            patch("iris.config.load_dotenv_into_environ", return_value={}),
        ):
            health = get_health_status()
            self.assertTrue(health["quality_panel_requires_admin"])
            self.assertTrue(health["quality_panel_readonly"])
            self.assertTrue(health["admin_configured"])
            self.assertNotIn("segredo-admin@iris.edu.br", str(health))

    def test_ajustar_para_embutir_compatibiliza_blob_e_preserva_dados(self) -> None:
        pagina = (
            "<style>@media (max-width:1180px){.a{x:1}}</style>"
            "<script>const DADOS={\"texto\":\"const EMB=new URLSearchParams(location.search).has('embutido');\"};</script>"
            "<script>const EMB=new URLSearchParams(location.search).has('embutido');"
            "let t=q.has('embutido')?'claro':'escuro';"
            "function ir(n){history.replaceState(null,'','#'+n);}</script>"
        )
        embutida = verificacoes.ajustar_para_embutir(pagina)
        self.assertIn("const EMB=true;", embutida)
        self.assertIn("let t='claro';", embutida)
        self.assertIn("try{history.replaceState(null,'','#'+n)}catch(_){}", embutida)
        self.assertIn(
            'const DADOS={"texto":"const EMB=new URLSearchParams(location.search).has(\'embutido\');"};',
            embutida,
        )


@unittest.skipUnless(FASTAPI_AVAILABLE and HTTPX_AVAILABLE, "FastAPI ou httpx não instalado")
class TestAdminQualityPanelAccess(unittest.TestCase):
    """Valida proteção administrativa em produção, modo somente leitura e fluxo em dev."""

    def _build_client(self, *, env: str, admin_emails: tuple[str, ...]):
        from fastapi.testclient import TestClient
        from iris.api.routes.auth import get_auth_service

        cfg = IrisSettings(
            env=env,
            jwt_secret="chave-secreta-admin-painel-iris-2026-32b",
            rag_banco="bm25",
            rag_metodo="bm25",
            admin_emails=admin_emails,
        )
        auth_svc = _make_auth_service(cfg)
        app = create_app()
        app.dependency_overrides[get_auth_service] = lambda: auth_svc
        client = TestClient(app, client=("127.0.0.1", 50000))
        return client, auth_svc

    def _register_token(self, client: Any, email: str, nome: str) -> dict[str, str]:
        resp = client.post(
            "/api/v1/auth/register",
            json={"email": email, "nome_exibicao": nome, "senha": "SenhaSegura123"},
        )
        self.assertEqual(resp.status_code, 201, resp.text)
        return {"Authorization": f"Bearer {resp.json()['access_token']}"}

    def test_admin_me_endpoint_permissions(self) -> None:
        client, _ = self._build_client(env="production", admin_emails=("admin@iris.edu.br",))
        admin_h = self._register_token(client, "admin@iris.edu.br", "Admin Iris")
        prof_h = self._register_token(client, "prof@iris.edu.br", "Prof Comum")

        self.assertEqual(client.get("/api/v1/auth/admin-me").status_code, 401)
        r_prof = client.get("/api/v1/auth/admin-me", headers=prof_h)
        self.assertEqual(r_prof.status_code, 403)
        self.assertEqual(r_prof.json()["detail"]["code"], "ADMIN_REQUIRED")

        r_admin = client.get("/api/v1/auth/admin-me", headers=admin_h)
        self.assertEqual(r_admin.status_code, 200)
        self.assertTrue(r_admin.json()["is_admin"])
        self.assertEqual(r_admin.json()["email"], "admin@iris.edu.br")

        client_empty, _ = self._build_client(env="production", admin_emails=())
        prof2_h = self._register_token(client_empty, "prof2@iris.edu.br", "Prof 2")
        r_empty = client_empty.get("/api/v1/auth/admin-me", headers=prof2_h)
        self.assertEqual(r_empty.status_code, 403)
        self.assertEqual(r_empty.json()["detail"]["code"], "ADMIN_NOT_CONFIGURED")

    def test_production_requires_admin_and_enforces_readonly(self) -> None:
        verificacoes.gerar_pagina()
        client, _ = self._build_client(env="production", admin_emails=("admin@iris.edu.br",))
        admin_h = self._register_token(client, "admin@iris.edu.br", "Admin Iris")
        prof_h = self._register_token(client, "prof@iris.edu.br", "Prof Comum")

        rotas_protegidas = (
            "/verificacoes/",
            "/api/v1/eval/verificacoes-qualidade",
            "/api/v1/eval/metrics",
            "/api/v1/eval/ops-summary",
            "/api/v1/benchmarks/escolar",
        )
        # Mesmo em 127.0.0.1, em produção exige JWT admin
        for rota in rotas_protegidas:
            self.assertEqual(client.get(rota).status_code, 401, rota)
            self.assertEqual(client.get(rota, headers=prof_h).status_code, 403, rota)

        self.assertEqual(client.post("/api/v1/rag/search", json={"pergunta": "TDAH", "metodo": "bm25"}).status_code, 401)
        self.assertEqual(
            client.post("/api/v1/rag/search", json={"pergunta": "TDAH", "metodo": "bm25"}, headers=prof_h).status_code,
            403,
        )

        # Admin autenticado (inclusive atrás de proxy) acessa leituras normalmente
        proxy_admin_h = {**admin_h, "X-Forwarded-For": "203.0.113.10"}
        self.assertEqual(client.get("/verificacoes/?embutido=1", headers=proxy_admin_h).status_code, 200)
        self.assertEqual(client.get("/api/v1/eval/verificacoes-qualidade", headers=proxy_admin_h).status_code, 200)
        self.assertEqual(client.get("/api/v1/eval/metrics", headers=proxy_admin_h).status_code, 200)
        self.assertEqual(client.get("/api/v1/eval/ops-summary", headers=proxy_admin_h).status_code, 200)
        self.assertEqual(client.get("/api/v1/benchmarks/escolar", headers=proxy_admin_h).status_code, 200)
        self.assertEqual(
            client.post(
                "/api/v1/rag/search",
                json={"pergunta": "TDAH comandos múltiplos", "metodo": "bm25"},
                headers=proxy_admin_h,
            ).status_code,
            200,
        )

        # Admin autenticado continua bloqueado em rotas mutáveis/pesadas (somente leitura)
        rotas_mutaveis = (
            "/api/v1/eval/verificacoes-qualidade/medir",
            "/api/v1/eval/verificacoes-qualidade/gerar",
            "/api/v1/eval/avaliacao-humana/rotulo",
            "/api/v1/rag/build",
            "/api/v1/eval/rag-escolar/run",
        )
        for rota in rotas_mutaveis:
            r = client.post(rota, json={}, headers=proxy_admin_h)
            self.assertEqual(r.status_code, 403, rota)
            self.assertEqual(r.json()["code"], "PRODUCTION_READ_ONLY", rota)

        # Rotas públicas/docentes e preflight CORS continuam funcionando
        for rota_pub in ("/", "/api/v1/health", "/api/v1/catalog", "/api/v1/catalogs/characteristics", "/api/v1/auth/providers"):
            self.assertEqual(client.get(rota_pub).status_code, 200, rota_pub)

        preflight = client.options(
            "/api/v1/eval/metrics",
            headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "GET"},
        )
        self.assertNotIn(preflight.status_code, (401, 403))

    def test_development_allows_local_without_auth_and_remote_admin_with_jwt(self) -> None:
        from fastapi.testclient import TestClient

        verificacoes.gerar_pagina()
        client, auth_svc = self._build_client(env="development", admin_emails=("admin@iris.edu.br",))
        admin_h = self._register_token(client, "admin@iris.edu.br", "Admin Iris")

        # Localhost em dev abre direto
        self.assertEqual(client.get("/verificacoes/").status_code, 200)
        self.assertEqual(client.get("/api/v1/eval/verificacoes-qualidade").status_code, 200)

        # Acesso remoto (ou via proxy) sem auth continua 403
        self.assertEqual(
            client.get("/api/v1/eval/verificacoes-qualidade", headers={"X-Forwarded-For": "203.0.113.5"}).status_code,
            403,
        )
        # Remoto com JWT admin funciona em dev também
        self.assertEqual(
            client.get(
                "/verificacoes/",
                headers={**admin_h, "X-Forwarded-For": "203.0.113.5"},
            ).status_code,
            200,
        )
        self.assertEqual(
            client.get(
                "/api/v1/eval/verificacoes-qualidade",
                headers={**admin_h, "X-Forwarded-For": "203.0.113.5"},
            ).status_code,
            200,
        )
        # Garante que IP remoto real sem proxy também funciona com JWT admin
        from iris.api.routes.auth import get_auth_service

        app_remote = create_app()
        app_remote.dependency_overrides[get_auth_service] = lambda: auth_svc
        remote_client = TestClient(app_remote, client=("203.0.113.5", 50000))
        self.assertEqual(remote_client.get("/verificacoes/").status_code, 403)
        self.assertEqual(remote_client.get("/verificacoes/", headers=admin_h).status_code, 200)


if __name__ == "__main__":
    unittest.main()
