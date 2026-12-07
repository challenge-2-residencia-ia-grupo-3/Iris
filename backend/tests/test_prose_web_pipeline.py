"""Testes ponta-a-ponta do backend para Textos Corridos (ProseStructure) no fluxo web (Issue #152)."""
from __future__ import annotations

import io
import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
SRC_DIR = BACKEND_DIR / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from iris.agents.orchestrator import (
    MultiAgentMaterialRequest,
    PROSE_BLOCK_MAX_CHARS,
    run_multiagent_adaptation,
)
from iris.api.routes.materials import organize_prose_service
from iris.eval.escopo import ID_COMANDOS_MULTIPLOS
from iris.rag import garantir_chunks_locais
from iris.sessao.revisao import MAX_ENUNCIADO, RepositorioSessoes


TEXTO_CORRIDO_SEM_NUMERACAO = (
    "O Ciclo da Água na Natureza\n\n"
    "Introdução\n"
    "A água circula continuamente entre os oceanos, a atmosfera e os continentes por meio de processos físicos fundamentais.\n\n"
    "Etapas Principais\n"
    "O movimento contínuo da água envolve três transformações essenciais:\n"
    "- Evaporação da água líquida aquecida pela radiação solar\n"
    "- Condensação do vapor em gotículas que formam nuvens\n"
    "- Precipitação em forma de chuva, granizo ou neve\n\n"
    "Conclusão\n"
    "Esse ciclo renova os mananciais de água doce, regula o clima regional e sustenta os ecossistemas terrestres."
)

TEXTO_CORRIDO_SECOES_NUMERADAS = (
    "O Ciclo da Água na Natureza\n\n"
    "1. Introdução\n"
    "A água circula continuamente entre os oceanos, a atmosfera e os continentes por meio de processos físicos fundamentais.\n\n"
    "2. Etapas Principais\n"
    "O movimento contínuo da água envolve três transformações essenciais:\n"
    "- Evaporação da água líquida aquecida pela radiação solar\n"
    "- Condensação do vapor em gotículas que formam nuvens\n"
    "- Precipitação em forma de chuva, granizo ou neve\n\n"
    "3. Importância Ecológica\n"
    "Esse ciclo renova os mananciais de água doce, regula o clima regional e sustenta os ecossistemas terrestres."
)


class TestProseWebPipeline(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        garantir_chunks_locais(verbose=False)

    def test_organize_prose_e_multiagentes_modo_auto_detectam_prosa_zero_loss(self) -> None:
        prose = organize_prose_service(TEXTO_CORRIDO_SEM_NUMERACAO)
        self.assertEqual(prose.title, "O Ciclo da Água na Natureza")
        self.assertGreaterEqual(prose.total_elements, 6)

        res = run_multiagent_adaptation(
            MultiAgentMaterialRequest(
                text=TEXTO_CORRIDO_SEM_NUMERACAO,
                selected_ids=[ID_COMANDOS_MULTIPLOS],
                nivel=2,
                provider="extractive",
            )
        )

        self.assertEqual(res.status, "success")
        self.assertEqual(res.content_mode, "prose")
        self.assertEqual(res.titulo, "O Ciclo da Água na Natureza")
        self.assertIsNotNone(res.prose_structure)
        self.assertGreaterEqual(res.total_questoes, 2)

        texto_reconstruido = "\n\n".join(t.original for t in res.questoes_trace)
        for termo in (
            "O Ciclo da Água na Natureza",
            "Introdução",
            "Evaporação",
            "Condensação",
            "Precipitação",
            "Conclusão",
        ):
            self.assertIn(termo, texto_reconstruido)

        entrada5 = res.etapa5_entrada
        self.assertEqual(entrada5["content_mode"], "prose")
        self.assertIn("prose_structure", entrada5)
        self.assertEqual(len(entrada5["questoes"]), res.total_questoes)
        for item, trace in zip(entrada5["questoes"], res.questoes_trace):
            self.assertIn(trace.tipo_unidade, ("secao", "bloco"))
            self.assertTrue(trace.rotulo_unidade)
            self.assertEqual(item["tipo_unidade"], trace.tipo_unidade)
            self.assertEqual(item["rotulo"], trace.rotulo_unidade)

    def test_content_mode_prose_explicito_preserva_secoes_numeradas_sem_tratar_como_questoes(self) -> None:
        res = run_multiagent_adaptation(
            MultiAgentMaterialRequest(
                text=TEXTO_CORRIDO_SECOES_NUMERADAS,
                content_mode="prose",
                selected_ids=[ID_COMANDOS_MULTIPLOS],
                nivel=2,
                provider="extractive",
            )
        )

        self.assertEqual(res.content_mode, "prose")
        self.assertEqual(res.titulo, "O Ciclo da Água na Natureza")
        self.assertIsNotNone(res.prose_structure)
        self.assertGreaterEqual(res.total_questoes, 3)
        self.assertTrue(all(t.tipo_unidade in ("secao", "bloco") for t in res.questoes_trace))
        texto_reconstruido = "\n\n".join(t.original for t in res.questoes_trace)
        self.assertIn("Importância Ecológica", texto_reconstruido)

    def test_texto_corrido_longo_acima_de_5000_chars_passa_etapa5_e_exportacao_pdf_docx(self) -> None:
        paragrafo_base = (
            "A fotossíntese converte energia luminosa em energia química armazenada em moléculas de glicose, "
            "utilizando dióxido de carbono atmosférico e água absorvida pelas raízes das plantas vasculares. "
        )
        secao_longa = "\n\n".join(f"Parágrafo {i}: {paragrafo_base * 3}" for i in range(1, 22))
        material_longo = f"Fisiologia Vegetal Aplicada\n\n1. Fundamentos Bioquímicos\n{secao_longa}"
        self.assertGreater(len(material_longo), MAX_ENUNCIADO)

        res = run_multiagent_adaptation(
            MultiAgentMaterialRequest(
                text=material_longo,
                content_mode="prose",
                selected_ids=["atencao_sustentada_textos_longos"],
                nivel=2,
                provider="extractive",
            )
        )

        self.assertEqual(res.content_mode, "prose")
        self.assertGreaterEqual(res.total_questoes, 2)
        for trace in res.questoes_trace:
            self.assertLessEqual(len(trace.original), PROSE_BLOCK_MAX_CHARS)
            self.assertLessEqual(len(trace.adaptado), MAX_ENUNCIADO)

        # Fluxo completo Etapa 5: criar sessão -> aprovar blocos -> homologar -> exportar PDF e DOCX
        repo = RepositorioSessoes()
        sessao = repo.criar(
            {
                "titulo": res.etapa5_entrada["titulo"],
                "questoes": [
                    {"id": q["id"], "original": q["original"], "adaptado": q["adaptado"]}
                    for q in res.etapa5_entrada["questoes"]
                ],
            }
        )
        sid = sessao["id"]
        repo.revisar(
            sid,
            {
                "questoes": [{"id": q["id"], "aprovada": True} for q in sessao["questoes"]],
                "homologar": True,
            },
        )

        pdf = repo.exportar(sid, "pdf")
        self.assertEqual(pdf.media_type, "application/pdf")
        self.assertTrue(pdf.conteudo.startswith(b"%PDF"))

        docx = repo.exportar(sid, "docx")
        self.assertEqual(
            docx.media_type,
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        )
        from docx import Document

        doc = Document(io.BytesIO(docx.conteudo))
        texto_docx = "\n".join(p.text for p in doc.paragraphs)
        self.assertIn("Fisiologia Vegetal Aplicada", texto_docx)
        self.assertIn("Parágrafo 21:", texto_docx)

    def test_material_misto_respeita_content_mode_explicito_sem_regressao_questoes(self) -> None:
        material_misto = (
            "Revolução Industrial\n\n"
            "Introdução\n"
            "A industrialização iniciou-se na Inglaterra no século XVIII com a mecanização têxtil.\n\n"
            "Questão 1: Explique como a máquina a vapor transformou a produção fabril."
        )

        res_questoes = run_multiagent_adaptation(
            MultiAgentMaterialRequest(
                text=material_misto,
                content_mode="questions",
                selected_ids=[ID_COMANDOS_MULTIPLOS],
                nivel=2,
                provider="extractive",
            )
        )
        self.assertEqual(res_questoes.content_mode, "questions")
        self.assertIsNone(res_questoes.prose_structure)
        self.assertEqual(res_questoes.total_questoes, 1)
        self.assertEqual(res_questoes.questoes_trace[0].tipo_unidade, "questao")

        res_prosa = run_multiagent_adaptation(
            MultiAgentMaterialRequest(
                text=material_misto,
                content_mode="prose",
                selected_ids=[ID_COMANDOS_MULTIPLOS],
                nivel=2,
                provider="extractive",
            )
        )
        self.assertEqual(res_prosa.content_mode, "prose")
        self.assertIsNotNone(res_prosa.prose_structure)
        self.assertGreaterEqual(res_prosa.total_questoes, 1)
        self.assertIn("mecanização têxtil", "\n".join(t.original for t in res_prosa.questoes_trace))

    def test_secao_longa_com_cauda_curta_mantem_minimo_15_chars_por_bloco(self) -> None:
        # Constrói seção logo acima de 4.000 chars terminando com parágrafo de 4 caracteres ("Fim.")
        bloco_3990 = "A água circula entre oceanos e nuvens. " * 102
        self.assertGreater(len(bloco_3990), 3900)
        self.assertLess(len(bloco_3990), PROSE_BLOCK_MAX_CHARS)
        material_borda = f"Ciclo Hidrológico\n\nIntrodução\n{bloco_3990.strip()}\n\nFim."
        self.assertGreater(len(material_borda), PROSE_BLOCK_MAX_CHARS)

        res = run_multiagent_adaptation(
            MultiAgentMaterialRequest(
                text=material_borda,
                content_mode="prose",
                selected_ids=["atencao_sustentada_textos_longos"],
                nivel=2,
                provider="extractive",
            )
        )

        self.assertEqual(res.status, "success")
        self.assertEqual(res.content_mode, "prose")
        for trace in res.questoes_trace:
            self.assertGreaterEqual(len(trace.original), 15)
            self.assertLessEqual(len(trace.adaptado), MAX_ENUNCIADO)
        self.assertIn("Fim.", "\n\n".join(t.original for t in res.questoes_trace))

    def test_heading_markdown_curto_15_chars_faz_fallback_sem_estourar_min_length(self) -> None:
        # 15 chars exatos: após remover "# ", sobram 13 chars (< MIN_ADAPTATION_CHARS)
        texto_curto = "# Título curto!"
        self.assertEqual(len(texto_curto), 15)

        res = run_multiagent_adaptation(
            MultiAgentMaterialRequest(
                text=texto_curto,
                content_mode="prose",
                selected_ids=[ID_COMANDOS_MULTIPLOS],
                nivel=1,
                provider="extractive",
            )
        )

        self.assertEqual(res.status, "success")
        self.assertEqual(res.content_mode, "prose")
        self.assertEqual(res.total_questoes, 1)
        self.assertGreaterEqual(len(res.questoes_trace[0].original), 15)

    def test_modo_auto_preserva_questao_sem_numero_com_alternativas_sem_fatiar(self) -> None:
        contexto_longo = (
            "Durante o século XIX, transformações econômicas e sociais alteraram as relações de trabalho "
            "e o cotidiano urbano em diferentes regiões do país. "
        ) * 28
        questao_mc_longa = (
            f"{contexto_longo.strip()}\n\n"
            "Com base no texto apresentado, assinale a alternativa correta:\n"
            "a) A urbanização reduziu integralmente as desigualdades regionais.\n"
            "b) As mudanças produtivas reorganizaram o trabalho e o espaço urbano.\n"
            "c) O setor industrial substituiu imediatamente toda a produção agrícola.\n"
            "d) As relações de trabalho permaneceram inalteradas durante o período.\n"
            "e) Não houve impacto social decorrente da expansão urbana."
        )
        self.assertGreater(len(questao_mc_longa), PROSE_BLOCK_MAX_CHARS)

        res = run_multiagent_adaptation(
            MultiAgentMaterialRequest(
                text=questao_mc_longa,
                content_mode="auto",
                selected_ids=[ID_COMANDOS_MULTIPLOS],
                nivel=2,
                provider="extractive",
            )
        )

        self.assertEqual(res.status, "success")
        self.assertEqual(res.content_mode, "questions")
        self.assertIsNone(res.prose_structure)
        self.assertEqual(res.total_questoes, 1)
        self.assertEqual(res.questoes_trace[0].tipo_unidade, "questao")
        self.assertIn("b) As mudanças produtivas", res.questoes_trace[0].original)

    def test_content_mode_invalido_dispara_erro_de_validacao(self) -> None:
        with self.assertRaises(ValueError):
            MultiAgentMaterialRequest(
                text=TEXTO_CORRIDO_SEM_NUMERACAO,
                content_mode="invalido",
            )


if __name__ == "__main__":
    unittest.main()
