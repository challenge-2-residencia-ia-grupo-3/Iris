"""Testes das configurações de deploy em nuvem (CORS, healthcheck remoto, porta e Dockerfiles)."""
from __future__ import annotations

import os
import sys
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BACKEND_DIR.parent
SRC_DIR = BACKEND_DIR / "src"
PACOTE_DIR = REPO_ROOT / "rag" / "iris-rag" / "pacote"
for p in (str(SRC_DIR), str(PACOTE_DIR)):
    if p not in sys.path:
        sys.path.insert(0, p)

from iris.config import get_settings
from iris.main import (
    _build_cors_origins,
    _get_cors_origin_regex,
    _is_local_pg_host,
    _is_pgvector_online,
    _pg_health_timeout_seconds,
)


class TestCloudDeployConfig(unittest.TestCase):
    """Valida leitura de variáveis de ambiente e defaults seguros para deploy em nuvem."""

    def test_port_falls_back_to_paas_port_when_iris_port_absent(self) -> None:
        with patch.dict(os.environ, {"PORT": "7860", "IRIS_PORT": ""}, clear=False):
            with patch("iris.config.load_dotenv_into_environ", return_value={}):
                cfg = get_settings()
                self.assertEqual(cfg.port, 7860)

        with patch.dict(os.environ, {"PORT": "7860", "IRIS_PORT": "9000"}, clear=False):
            with patch("iris.config.load_dotenv_into_environ", return_value={}):
                cfg = get_settings()
                self.assertEqual(cfg.port, 9000)

    def test_pg_health_timeout_uses_fast_local_and_tolerant_remote_defaults(self) -> None:
        with patch.dict(os.environ, {"IRIS_PG_HEALTH_TIMEOUT": ""}, clear=False):
            self.assertTrue(_is_local_pg_host("127.0.0.1"))
            self.assertTrue(_is_local_pg_host("pgvector"))
            self.assertFalse(_is_local_pg_host("aws-0-sa-east-1.pooler.supabase.com"))
            self.assertAlmostEqual(_pg_health_timeout_seconds("127.0.0.1"), 0.25)
            self.assertAlmostEqual(_pg_health_timeout_seconds("aws-0-sa-east-1.pooler.supabase.com"), 2.0)

        with patch.dict(os.environ, {"IRIS_PG_HEALTH_TIMEOUT": "3.5"}, clear=False):
            self.assertAlmostEqual(_pg_health_timeout_seconds("127.0.0.1"), 3.5)

    def test_is_pgvector_online_passes_remote_timeout_to_socket(self) -> None:
        dsn = "postgresql://postgres.ref:secret@aws-0-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require"
        mock_conn = MagicMock()
        mock_conn.__enter__.return_value = mock_conn
        with (
            patch.dict(os.environ, {"IRIS_PG_HEALTH_TIMEOUT": ""}, clear=False),
            patch("iris.main.socket.create_connection", return_value=mock_conn) as mock_create,
        ):
            self.assertTrue(_is_pgvector_online(dsn))
            mock_create.assert_called_once_with(("aws-0-sa-east-1.pooler.supabase.com", 5432), timeout=2.0)

    def test_cors_origins_and_optional_regex(self) -> None:
        with (
            patch.dict(
                os.environ,
                {
                    "IRIS_FRONTEND_URL": "https://iris-app.vercel.app/",
                    "IRIS_CORS_ORIGINS": "https://iris.escola.edu.br/, invalid-origin",
                    "IRIS_CORS_ORIGIN_REGEX": r"^https://iris-[a-z0-9-]+\.vercel\.app$",
                },
                clear=False,
            ),
            patch("iris.config.load_dotenv_into_environ", return_value={}),
        ):
            origins = _build_cors_origins()
            self.assertIn("https://iris-app.vercel.app", origins)
            self.assertIn("https://iris.escola.edu.br", origins)
            self.assertNotIn("invalid-origin", origins)
            self.assertEqual(_get_cors_origin_regex(), r"^https://iris-[a-z0-9-]+\.vercel\.app$")

        with patch.dict(os.environ, {"IRIS_CORS_ORIGIN_REGEX": ""}, clear=False):
            self.assertIsNone(_get_cors_origin_regex())

    def test_banco_pg_resolver_dsn_and_preinstalled_vector_extension(self) -> None:
        import banco_pg  # type: ignore[import-not-found]

        fake_con = MagicMock()
        fake_con.execute.return_value.fetchone.return_value = (1,)

        with (
            patch.dict(os.environ, {"RAG_PG_DSN": "postgresql://u:p@pooler.supabase.com:5432/postgres"}, clear=False),
            patch.object(banco_pg, "DSN", banco_pg._INITIAL_DSN),
        ):
            self.assertEqual(banco_pg.resolver_dsn(), "postgresql://u:p@pooler.supabase.com:5432/postgres")
            self.assertEqual(banco_pg.resolver_dsn("postgresql://custom/db"), "postgresql://custom/db")

            with (
                patch.dict(
                    sys.modules,
                    {
                        "psycopg": MagicMock(connect=MagicMock(return_value=fake_con)),
                        "pgvector": MagicMock(),
                        "pgvector.psycopg": MagicMock(register_vector=MagicMock()),
                    },
                ),
            ):
                con = banco_pg.conectar()
                self.assertIs(con, fake_con)
                # Quando `vector` já está instalado (ex.: Supabase), não executa CREATE EXTENSION
                executed_sql = [call.args[0] for call in fake_con.execute.call_args_list]
                self.assertEqual(len(executed_sql), 1)
                self.assertIn("pg_extension", executed_sql[0])

    def test_dockerfiles_are_hf_spaces_compatible(self) -> None:
        for rel_path in ("backend/Dockerfile", "deploy/huggingface/Dockerfile"):
            content = (REPO_ROOT / rel_path).read_text(encoding="utf-8")
            self.assertIn("--uid 1000", content, f"{rel_path} deve usar UID 1000 (padrão HF Spaces)")
            self.assertIn("USER iris", content, f"{rel_path} deve executar como usuário non-root")
            self.assertIn("HF_HOME=/app/.cache/huggingface", content, f"{rel_path} deve definir HF_HOME gravável")
            self.assertIn("${PORT:-${IRIS_PORT:-", content, f"{rel_path} deve respeitar PORT/IRIS_PORT dinamicamente")
            self.assertIn("https://download.pytorch.org/whl/cpu", content, f"{rel_path} deve suportar wheel CPU do PyTorch")

        hf_readme = (REPO_ROOT / "deploy" / "huggingface" / "README.md").read_text(encoding="utf-8")
        self.assertIn("sdk: docker", hf_readme)
        self.assertIn("app_port: 7860", hf_readme)


if __name__ == "__main__":
    unittest.main()
