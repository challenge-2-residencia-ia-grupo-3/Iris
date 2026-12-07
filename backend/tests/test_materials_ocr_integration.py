"""Testes de integração do OCR e Análise Visual ao Pipeline de Materiais (História 1.1.3 - Etapa 4.B3).

Valida os 12 cenários obrigatórios de integração:
1. Upload de PNG com análise visual, OCR e retorno de OcrMaterialResponse;
2. Upload de JPG e JPEG com análise visual e OCR;
3. PDF exclusivamente textual com preservação do limite de 10 MB e retorno de MaterialResponse;
4. PDF escaneado (sem texto nativo) com renderização e OCR de página inteira;
5. PDF misto com preservação de texto nativo e OCR sobre regiões de imagem;
6. PDF multipágina preservando estritamente a ordem das páginas;
7. PDF misto sem duplicação de texto nativo;
8. Sanitização local de PII e separação entre raw_text (HITL) e raw_content.text (IA);
9. Controle diferenciado de limites de tamanho (10 MB textual vs 25 MB multimodal/OCR);
10. Tratamento defensivo de página corrompida, ilegível ou sem texto reconhecível;
11. Tratamento de timeout de OCR com identificação explícita da página afetada;
12. Regressão completa dos fluxos legados (.txt, .docx, .pdf textual e formatos não suportados);
13. Teste de integração real com binário Tesseract caso disponível no host.
"""
from __future__ import annotations

import asyncio
import io
import sys
import threading
import time
import unittest
from pathlib import Path
from types import MappingProxyType
from unittest import mock

BACKEND_DIR = Path(__file__).resolve().parent.parent
SRC_DIR = BACKEND_DIR / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import fitz
from PIL import Image, ImageDraw

from iris.api.routes.materials import (
    OcrServiceUnavailableError,
    _is_text_redundant,
    decompose_material_service,
    process_material_file_service,
)
from iris.parsers.document_extractor import (
    DocumentParsingError,
    UnsupportedFileFormatError,
)
from iris.parsers.ocr_extractor import (
    OcrConfig,
    OcrEngineNotFoundError,
    OcrError,
    OcrLanguageError,
    OcrPageResult,
    OcrTimeoutError,
    check_ocr_environment,
)
from iris.parsers.pdf_processor import (
    MAX_RENDER_PIXELS,
    PdfPageInfo,
    PdfPageType,
    PdfRenderPixelLimitError,
)
from iris.schemas.materials import (
    MAX_FILE_SIZE_BYTES,
    MAX_OCR_FILE_SIZE_BYTES,
    MaterialResponse,
    MaterialSourceType,
    MaterialValidationError,
    OcrMaterialResponse,
    RawContent,
    VisualAnalysisReport,
)


class TestMaterialsOcrIntegration(unittest.TestCase):
    """Bateria de testes de integração para a Etapa 4.B3."""

    def _create_synthetic_image(
        self,
        format_name: str = "PNG",
        size: tuple[int, int] = (600, 300),
        text: str = "Avaliação de Geografia do 7º Ano sobre Relevo e Clima do Brasil.",
    ) -> bytes:
        """Gera bytes de imagem válida em memória contendo texto escolar renderizado."""
        img = Image.new("RGB", size, color="white")
        draw = ImageDraw.Draw(img)
        draw.text((20, 50), text, fill="black")
        buf = io.BytesIO()
        img.save(buf, format=format_name)
        return buf.getvalue()

    def _create_synthetic_pdf(
        self,
        pages_content: list[tuple[str, bool]],  # (texto_nativo, incluir_imagem)
        width: float = 595.0,
        height: float = 842.0,
    ) -> bytes:
        """Gera um PDF sintético em memória com páginas textuais, escaneadas ou mistas."""
        doc = fitz.open()
        sample_img_bytes = self._create_synthetic_image("PNG", size=(300, 150), text="Figura Pedagógica")

        for text, has_img in pages_content:
            page = doc.new_page(width=width, height=height)
            if text:
                page.insert_text((50, 80), text, fontsize=12)
            if has_img:
                # Insere imagem em um retângulo central delimitado
                rect = fitz.Rect(50, 200, 450, 400)
                page.insert_image(rect, stream=sample_img_bytes)

        pdf_bytes = doc.tobytes()
        doc.close()
        return pdf_bytes

    # ==========================================================================
    # 1. Upload de PNG
    # ==========================================================================

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_01_upload_png_sucesso(self, mock_ocr: mock.MagicMock) -> None:
        """Cenário 1: Upload de imagem PNG deve executar análise visual, OCR e retornar OcrMaterialResponse."""
        texto_ocr = (
            "Avaliação Bimestral de História.\n"
            "Questão 1: Descreva as principais características da sociedade feudal europeia."
        )
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text=texto_ocr,
            confidence=92.5,
            word_count=15,
            valid_confidence_count=15,
            low_confidence_word_count=0,
            has_text=True,
        )

        png_bytes = self._create_synthetic_image("PNG")
        response = process_material_file_service("prova_historia.png", png_bytes)

        self.assertIsInstance(response, OcrMaterialResponse)
        self.assertEqual(response.status, "success")
        self.assertEqual(response.metadata.source_type, "png")
        self.assertEqual(response.metadata.filename, "prova_historia.png")
        self.assertIn("sociedade feudal", response.raw_text)

        # Contrato canônico RawContent
        self.assertIsInstance(response.raw_content, RawContent)
        self.assertEqual(response.raw_content.source_type, MaterialSourceType.PNG)
        self.assertTrue(response.raw_content.pii_sanitized)

        # Relatório de análise visual
        self.assertIsInstance(response.visual_analysis, VisualAnalysisReport)
        self.assertEqual(response.visual_analysis.total_pages_analyzed, 1)
        self.assertEqual(len(response.visual_analysis.pages), 1)

    # ==========================================================================
    # 2. Upload de JPG e JPEG
    # ==========================================================================

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_02_upload_jpeg_jpg_sucesso(self, mock_ocr: mock.MagicMock) -> None:
        """Cenário 2: Upload de imagens JPG e JPEG deve ser suportado com contrato OcrMaterialResponse."""
        texto_ocr = (
            "Atividade Prática de Ciências Naturais.\n"
            "Questão 2: Explique o ciclo hidrológico e sua relevância para o ecossistema."
        )
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text=texto_ocr,
            confidence=88.0,
            word_count=14,
            valid_confidence_count=14,
            low_confidence_word_count=1,
            has_text=True,
        )

        for filename, fmt in [("diagrama.jpg", "JPEG"), ("exercicio.jpeg", "JPEG")]:
            with self.subTest(filename=filename):
                img_bytes = self._create_synthetic_image(fmt)
                response = process_material_file_service(filename, img_bytes)

                self.assertIsInstance(response, OcrMaterialResponse)
                self.assertIn(response.metadata.source_type, ("jpg", "jpeg"))
                self.assertEqual(response.metadata.filename, filename)
                self.assertIn("ciclo hidrológico", response.raw_text)

    # ==========================================================================
    # 3. PDF exclusivamente textual
    # ==========================================================================

    def test_03_pdf_exclusivamente_textual(self) -> None:
        """Cenário 3: PDF 100% textual deve usar extração nativa direta e retornar MaterialResponse."""
        conteudo_texto = (
            "Avaliação de Língua Portuguesa.\n"
            "Questão 1: Identifique a oração subordinada substantiva subjetiva no período composto.\n"
            "Questão 2: Diferencie adjunto adnominal de complemento nominal com exemplos práticos."
        )
        pdf_bytes = self._create_synthetic_pdf([(conteudo_texto, False)])

        with mock.patch("iris.api.routes.materials.extract_text_from_page_image") as mock_ocr:
            response = process_material_file_service("prova_portugues.pdf", pdf_bytes)

            # OCR não deve ser invocado em PDF 100% textual
            mock_ocr.assert_not_called()

        self.assertIsInstance(response, MaterialResponse)
        self.assertEqual(response.status, "success")
        self.assertEqual(response.metadata.source_type, "pdf")
        self.assertIn("oração subordinada", response.raw_text)

    # ==========================================================================
    # 4. PDF escaneado
    # ==========================================================================

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_04_pdf_escaneado(self, mock_ocr: mock.MagicMock) -> None:
        """Cenário 4: PDF escaneado (sem texto nativo) deve renderizar e executar OCR na página inteira."""
        texto_ocr = (
            "Prova Escaneada de Matemática - 9º Ano.\n"
            "Questão 1: Calcule as raízes da equação do segundo grau: 2x² - 8x + 6 = 0."
        )
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text=texto_ocr,
            confidence=91.0,
            word_count=17,
            valid_confidence_count=17,
            low_confidence_word_count=0,
            has_text=True,
        )

        # Página com texto nativo vazio e imagem presente (scanned)
        pdf_bytes = self._create_synthetic_pdf([("", True)])
        response = process_material_file_service("prova_digitalizada.pdf", pdf_bytes)

        self.assertIsInstance(response, OcrMaterialResponse)
        self.assertEqual(response.metadata.source_type, "scanned_pdf")
        self.assertIn("equação do segundo grau", response.raw_text)
        mock_ocr.assert_called_once()

    # ==========================================================================
    # 5. PDF misto
    # ==========================================================================

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_05_pdf_misto(self, mock_ocr: mock.MagicMock) -> None:
        """Cenário 5: PDF misto deve preservar texto nativo e processar regiões visuais via OCR."""
        texto_nativo = (
            "Avaliação Interdisciplinar de Ciências e Artes.\n"
            "Observe atentamente a ilustração abaixo para responder às questões 1 e 2:"
        )
        texto_ocr_regiao = "Texto contido na figura: Esquema anatômico do sistema respiratório humano."

        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text=texto_ocr_regiao,
            confidence=89.0,
            word_count=10,
            valid_confidence_count=10,
            low_confidence_word_count=0,
            has_text=True,
        )

        pdf_bytes = self._create_synthetic_pdf([(texto_nativo, True)])
        response = process_material_file_service("prova_mista.pdf", pdf_bytes)

        self.assertIsInstance(response, OcrMaterialResponse)
        self.assertEqual(response.metadata.source_type, "mixed_pdf")
        self.assertIn("Avaliação Interdisciplinar", response.raw_text)
        self.assertIn("sistema respiratório humano", response.raw_text)

    # ==========================================================================
    # 6. PDF multipágina com preservação da ordem
    # ==========================================================================

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_06_pdf_multipagina_preserva_ordem(self, mock_ocr: mock.MagicMock) -> None:
        """Cenário 6: Documento com 3 páginas heterogêneas deve preservar rigorosamente a ordem 1..N."""
        p1_nativo = "Página 1: Cabeçalho institucional e Questão 1 de Química Geral sobre tabela periódica."
        p2_ocr = "Página 2: Questão 2 digitalizada sobre modelos atômicos de Rutherford e Bohr."
        p3_nativo = "Página 3: Questão 3 sobre ligações químicas iônicas e covalentes."
        p3_ocr = "Figura da Página 3: Distribuição eletrônica em camadas."

        def ocr_side_effect(img, page_number):
            if page_number == 2:
                return OcrPageResult(page_number=2, raw_text=p2_ocr, confidence=90.0, word_count=12, valid_confidence_count=12, low_confidence_word_count=0, has_text=True)
            elif page_number == 3:
                return OcrPageResult(page_number=3, raw_text=p3_ocr, confidence=85.0, word_count=7, valid_confidence_count=7, low_confidence_word_count=0, has_text=True)
            return OcrPageResult(page_number=page_number, raw_text="", confidence=None, word_count=0, valid_confidence_count=0, low_confidence_word_count=0, has_text=False)

        mock_ocr.side_effect = ocr_side_effect

        pdf_bytes = self._create_synthetic_pdf([
            (p1_nativo, False),  # P1: Textual puro
            ("", True),          # P2: Scanned puro
            (p3_nativo, True),   # P3: Misto
        ])

        response = process_material_file_service("avaliacao_multipagina.pdf", pdf_bytes)

        self.assertIsInstance(response, OcrMaterialResponse)
        self.assertEqual(response.metadata.source_type, "mixed_pdf")
        self.assertEqual(response.visual_analysis.total_pages_analyzed, 3)

        # Verifica ordenação temporal estrita
        pos_p1 = response.raw_text.find("Página 1")
        pos_p2 = response.raw_text.find("Página 2")
        pos_p3 = response.raw_text.find("Página 3")

        self.assertNotEqual(pos_p1, -1)
        self.assertNotEqual(pos_p2, -1)
        self.assertNotEqual(pos_p3, -1)
        self.assertLess(pos_p1, pos_p2)
        self.assertLess(pos_p2, pos_p3)

    # ==========================================================================
    # 7. PDF misto sem duplicação de texto nativo
    # ==========================================================================

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    @mock.patch("iris.api.routes.materials.render_pdf_region_image")
    def test_07_pdf_misto_sem_duplicacao_texto_nativo(
        self,
        mock_render_region: mock.MagicMock,
        mock_ocr: mock.MagicMock,
    ) -> None:
        """Cenário 7: Em página mista, o OCR é executado estritamente sobre as bboxes de imagem, evitando duplicar texto nativo."""
        termo_exclusivo_nativo = "TermoUnicoExclusivoDaCamadaDeTextoNativoDaPagina"
        texto_nativo = (
            f"Avaliação de Biologia: {termo_exclusivo_nativo}.\n"
            "Descreva as funções do complexo de Golgi e retículo endoplasmático."
        )
        texto_ocr_recorte = "Legenda da Imagem recortada da organela celular."

        # Simula recorte de região renderizado com sucesso
        mock_render_region.return_value = Image.new("RGB", (200, 100), color="white")
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text=texto_ocr_recorte,
            confidence=95.0,
            word_count=8,
            valid_confidence_count=8,
            low_confidence_word_count=0,
            has_text=True,
        )

        pdf_bytes = self._create_synthetic_pdf([(texto_nativo, True)])
        response = process_material_file_service("prova_mista_sem_duplicacao.pdf", pdf_bytes)

        # Confirma que render_pdf_region_image foi chamada para recortar a região
        mock_render_region.assert_called_once()

        # O termo nativo deve ocorrer exatamente 1 vez no texto final (zero duplicação)
        self.assertEqual(response.raw_text.count(termo_exclusivo_nativo), 1)
        self.assertIn(texto_ocr_recorte, response.raw_text)

    # ==========================================================================
    # 8. Sanitização de PII (Zero-PII em raw_text e raw_content)
    # ==========================================================================

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_08_sanitizacao_pii_local_e_separacao_raw_text(self, mock_ocr: mock.MagicMock) -> None:
        """Cenário 8: Tanto raw_text quanto raw_content.text devem ser devolvidos sanitizados (Zero-PII / RNF-02)."""
        nome_aluno = "Beatriz Ferreira Lima"
        cpf_aluno = "123.456.789-00"
        texto_com_pii = (
            f"Colégio Estadual Tiradentes\n"
            f"Estudante: {nome_aluno} | CPF: {cpf_aluno}\n"
            f"Prova Bimestral de Sociologia sobre cidadania e direitos fundamentais no Brasil contemporâneo."
        )
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text=texto_com_pii,
            confidence=90.0,
            word_count=18,
            valid_confidence_count=18,
            low_confidence_word_count=0,
            has_text=True,
        )

        png_bytes = self._create_synthetic_image("PNG")
        response = process_material_file_service("prova_com_dados_pessoais.png", png_bytes)

        # 1. raw_text devolvido pela API NÃO pode expor PII original (proteção do sessionStorage no frontend)
        self.assertNotIn(nome_aluno, response.raw_text)
        self.assertNotIn(cpf_aluno, response.raw_text)
        self.assertIn("[ESTUDANTE]", response.raw_text)
        self.assertIn("[CPF]", response.raw_text)

        # 2. raw_content.text mantém o mesmo conteúdo sanitizado e metadados precisos
        self.assertEqual(response.raw_text, response.raw_content.text)
        self.assertTrue(response.raw_content.pii_sanitized)
        self.assertTrue(response.metadata.sanitized)
        self.assertGreaterEqual(response.metadata.pii_removed_count, 2)

        # 3. Transição segura para o StructuralDecomposer
        estrutura = decompose_material_service(response.sanitized_text)
        self.assertIsNotNone(estrutura)
        self.assertNotIn(nome_aluno, str(estrutura.model_dump()))

    # ==========================================================================
    # 9. Arquivos acima dos limites
    # ==========================================================================

    def test_09_arquivos_acima_dos_limites(self) -> None:
        """Cenário 9: Valida rejeição para arquivos que excedem os tetos (10 MB textual vs 25 MB OCR)."""
        # 1. Imagem > 25 MB
        conteudo_26mb = b"x" * (MAX_OCR_FILE_SIZE_BYTES + 1024)
        with self.assertRaises(MaterialValidationError) as ctx:
            process_material_file_service("foto_pesada.png", conteudo_26mb)
        self.assertEqual(ctx.exception.code, "OCR_FILE_TOO_LARGE")

        # 2. Arquivo TXT > 10 MB
        conteudo_11mb = b"x" * (MAX_FILE_SIZE_BYTES + 1024)
        with self.assertRaises(MaterialValidationError) as ctx:
            process_material_file_service("texto_gigante.txt", conteudo_11mb)
        self.assertEqual(ctx.exception.code, "FILE_TOO_LARGE")

        # 3. PDF textual > 10 MB
        pdf_10mb_bytes = self._create_synthetic_pdf([(("Texto do PDF " * 50), False)])
        with mock.patch("iris.api.routes.materials.validate_file_size_limit") as mock_val:
            mock_val.side_effect = MaterialValidationError("Arquivo excede 10 MB", code="FILE_TOO_LARGE", field="file")
            with self.assertRaises(MaterialValidationError) as ctx:
                process_material_file_service("prova_grande.pdf", pdf_10mb_bytes)
            self.assertEqual(ctx.exception.code, "FILE_TOO_LARGE")

    # ==========================================================================
    # 10. Página corrompida ou ilegível
    # ==========================================================================

    def test_10_pagina_corrompida_ou_ilegivel(self) -> None:
        """Cenário 10: Rejeição correta para dados corrompidos, vazios ou sem texto reconhecível."""
        # 1. Imagem com bytes corrompidos
        with self.assertRaises(DocumentParsingError) as ctx:
            process_material_file_service("corrompida.png", b"NOT_A_VALID_PNG_CONTENT")
        self.assertIn(ctx.exception.code, ("CORRUPTED_IMAGE", "UNSUPPORTED_IMAGE_FORMAT"))

        # 2. PDF com bytes corrompidos
        with self.assertRaises(DocumentParsingError) as ctx:
            process_material_file_service("corrompido.pdf", b"NOT_A_VALID_PDF_HEADER")
        self.assertEqual(ctx.exception.code, "CORRUPTED_PDF")

        # 3. Imagem em branco sem nenhum texto reconhecível
        img_vazia = self._create_synthetic_image("PNG")
        with mock.patch("iris.api.routes.materials.extract_text_from_page_image") as mock_ocr:
            mock_ocr.return_value = OcrPageResult(
                page_number=1,
                raw_text="   ",
                confidence=None,
                word_count=0,
                valid_confidence_count=0,
                low_confidence_word_count=0,
                has_text=False,
            )
            with self.assertRaises(DocumentParsingError) as ctx:
                process_material_file_service("desenho_sem_texto.png", img_vazia)
            self.assertEqual(ctx.exception.code, "NO_READABLE_TEXT")

    # ==========================================================================
    # 11. Timeout de OCR
    # ==========================================================================

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_11_timeout_ocr_identifica_pagina(self, mock_ocr: mock.MagicMock) -> None:
        """Cenário 11: Em caso de timeout no OCR, a falha identifica explicitamente a página afetada."""
        mock_ocr.side_effect = OcrTimeoutError("Processamento ultrapassou 30s")

        # 1. Timeout em imagem avulsa
        img_bytes = self._create_synthetic_image("PNG")
        with self.assertRaises(DocumentParsingError) as ctx:
            process_material_file_service("imagem_demorada.png", img_bytes)
        self.assertEqual(ctx.exception.code, "OCR_TIMEOUT")

        # 2. Timeout na página 2 de um PDF escaneado
        pdf_bytes = self._create_synthetic_pdf([("", True), ("", True)])
        with self.assertRaises(DocumentParsingError) as ctx:
            process_material_file_service("pdf_demorado.pdf", pdf_bytes)
        self.assertEqual(ctx.exception.code, "OCR_TIMEOUT")
        self.assertIn("página", ctx.exception.message.lower())

    # ==========================================================================
    # 12. Regressão dos fluxos TXT, DOCX e PDF textual
    # ==========================================================================

    def test_12_regressao_txt_docx_pdf_textual(self) -> None:
        """Cenário 12: Preservação estrita dos fluxos textuais legados e rejeição de formatos não suportados."""
        # 1. TXT legado
        conteudo_txt = (
            "Avaliação Bimestral de Filosofia.\n"
            "Questão 1: Diferencie o mito da razão na Grécia Antiga a partir do pensamento pré-socrático."
        ).encode("utf-8")
        resp_txt = process_material_file_service("filosofia.txt", conteudo_txt)
        self.assertIsInstance(resp_txt, MaterialResponse)
        self.assertEqual(resp_txt.metadata.source_type, "txt")
        self.assertIn("Grécia Antiga", resp_txt.raw_text)

        # 2. DOCX legado
        with mock.patch("iris.api.routes.materials.extract_text_from_file") as mock_extract:
            mock_extract.return_value = (
                "Avaliação de Literatura: Realismo e Naturalismo no Brasil.\n"
                "Questão 1: Analise a obra Dom Casmurro sob a ótica da dúvida de Bentinho.",
                "docx",
            )
            resp_docx = process_material_file_service("prova.docx", b"PK fake docx")
            self.assertIsInstance(resp_docx, MaterialResponse)
            self.assertEqual(resp_docx.metadata.source_type, "docx")
            self.assertIn("Dom Casmurro", resp_docx.raw_text)

        # 3. Formato não suportado (ex.: .exe, .xlsx)
        with self.assertRaises(UnsupportedFileFormatError) as ctx:
            process_material_file_service("planilha.xlsx", b"fake excel bytes")
        self.assertEqual(ctx.exception.code, "UNSUPPORTED_FORMAT")

    # ==========================================================================
    # 13. Teste de integração real com Tesseract (condicional)
    # ==========================================================================

    def test_13_integracao_real_tesseract_se_disponivel(self) -> None:
        """Cenário 13: Integração real de ponta a ponta quando o executável do Tesseract estiver disponível no host."""
        status = check_ocr_environment(OcrConfig(lang="por"))
        if not status.is_available:
            self.skipTest(f"Tesseract OCR ou idioma português indisponível no host: {status.issues}")

        # Gera imagem nítida com caracteres acentuados
        texto_real = (
            "Avaliação Oficial de Língua Portuguesa.\n"
            "Questão 1: Explique as regras de acentuação gráfica das palavras paroxítonas e proparoxítonas."
        )
        img_bytes = self._create_synthetic_image("PNG", size=(900, 300), text=texto_real)

        response = process_material_file_service("integracao_real.png", img_bytes)
        self.assertIsInstance(response, OcrMaterialResponse)
        self.assertEqual(response.status, "success")
        self.assertGreater(response.metadata.char_count, 40)
        self.assertTrue(
            "PORTUGUESA" in response.raw_text.upper() or "ACENTUAÇÃO" in response.raw_text.upper(),
            f"Texto reconhecido no teste real divergente: {response.raw_text}",
        )

    # ==========================================================================
    # 14–18. Correções da Revisão Técnica (PR #142)
    # ==========================================================================

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_14_zero_pii_no_raw_text_e_flag_sanitized_coerente(self, mock_ocr: mock.MagicMock) -> None:
        """Correção 1: PDFs escaneados, mistos e imagens nunca devolvem PII em raw_text; flag sanitized só é True quando houve remoção."""
        nome = "Mariana Duarte Costa"
        cpf = "987.654.321-10"
        email = "mariana@escola.edu.br"

        # 14.a PDF escaneado com PII
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text=f"Estudante: {nome}\nCPF: {cpf}\nE-mail: {email}\nProva de Biologia sobre genética básica.",
            confidence=90.0,
            word_count=15,
            valid_confidence_count=15,
            low_confidence_word_count=0,
            has_text=True,
        )
        pdf_scanned = self._create_synthetic_pdf([("", True)])
        resp_scanned = process_material_file_service("escaneado_pii.pdf", pdf_scanned)
        self.assertNotIn(nome, resp_scanned.raw_text)
        self.assertNotIn(cpf, resp_scanned.raw_text)
        self.assertNotIn(email, resp_scanned.raw_text)
        self.assertTrue(resp_scanned.metadata.sanitized)
        self.assertGreaterEqual(resp_scanned.metadata.pii_removed_count, 3)

        # 14.b PDF misto com PII tanto no texto nativo quanto na imagem
        nativo_pii = f"Aluno: {nome}. Leia o enunciado da questão 1 de Química Orgânica."
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text=f"Figura complementar com CPF {cpf}.",
            confidence=89.0,
            word_count=6,
            valid_confidence_count=6,
            low_confidence_word_count=0,
            has_text=True,
        )
        pdf_mixed = self._create_synthetic_pdf([(nativo_pii, True)])
        resp_mixed = process_material_file_service("misto_pii.pdf", pdf_mixed)
        self.assertNotIn(nome, resp_mixed.raw_text)
        self.assertNotIn(cpf, resp_mixed.raw_text)
        self.assertTrue(resp_mixed.metadata.sanitized)
        self.assertGreaterEqual(resp_mixed.metadata.pii_removed_count, 2)

        # 14.c Material sem PII -> metadata.sanitized deve ser False e pii_removed_count == 0
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text="Questão 1: Explique a diferença entre mitose e meiose em células eucarióticas.",
            confidence=94.0,
            word_count=12,
            valid_confidence_count=12,
            low_confidence_word_count=0,
            has_text=True,
        )
        png_clean = self._create_synthetic_image("PNG")
        resp_clean = process_material_file_service("sem_pii.png", png_clean)
        self.assertEqual(resp_clean.metadata.pii_removed_count, 0)
        self.assertFalse(resp_clean.metadata.sanitized)
        self.assertTrue(resp_clean.raw_content.pii_sanitized)

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_15_pdf_misto_sem_tesseract_degrada_e_escaneado_falha_503(
        self, mock_ocr: mock.MagicMock
    ) -> None:
        """Correção 2: PDF misto sem Tesseract preserva texto nativo com aviso; PDF escaneado levanta OcrServiceUnavailableError."""
        texto_nativo = (
            "Prova de Geografia Geral.\n"
            "Questão 1: Analise a distribuição das bacias hidrográficas brasileiras segundo o mapa."
        )
        pdf_misto = self._create_synthetic_pdf([(texto_nativo, True)])
        pdf_escaneado = self._create_synthetic_pdf([("", True)])

        for exc in (
            OcrEngineNotFoundError("O executável do Tesseract OCR não está instalado."),
            OcrLanguageError("O modelo de idioma 'por' não está instalado."),
        ):
            with self.subTest(exc=type(exc).__name__):
                mock_ocr.side_effect = exc

                # Misto deve suceder preservando o texto nativo e avisando claramente sobre OCR das imagens
                resp = process_material_file_service("misto_sem_ocr.pdf", pdf_misto)
                self.assertIsInstance(resp, OcrMaterialResponse)
                self.assertIn("bacias hidrográficas brasileiras", resp.raw_text)
                self.assertIsNotNone(resp.visual_analysis.notes)
                self.assertIn("OCR", resp.visual_analysis.notes or "")
                self.assertIn("parcialmente", resp.message.lower())
                self.assertEqual(resp.raw_content.metadata["ocr_unavailable_pages"], [1])

                # Puramente escaneado sem OCR não pode simular sucesso
                with self.assertRaises(OcrServiceUnavailableError):
                    process_material_file_service("escaneado_sem_ocr.pdf", pdf_escaneado)

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_16_pdf_misto_com_imagem_sangrada_fora_da_borda_aceito(
        self, mock_ocr: mock.MagicMock
    ) -> None:
        """Correção 3: PDF diagramado com figura sangrada além da borda não falha com INVALID_BBOX."""
        doc = fitz.open()
        page = doc.new_page(width=595, height=842)
        page.insert_text(
            (50, 72),
            "Avaliação de Artes Visuais: observe a composição gráfica estendida na margem da página.",
            fontsize=12,
        )
        img_bytes = self._create_synthetic_image("PNG", size=(400, 300), text="Ilustração Sangrada")
        page.insert_image(fitz.Rect(-30, -20, 620, 380), stream=img_bytes, keep_proportion=False)
        pdf_bleed = doc.tobytes()
        doc.close()

        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text="Legenda da figura sangrada",
            confidence=91.0,
            word_count=4,
            valid_confidence_count=4,
            low_confidence_word_count=0,
            has_text=True,
        )

        resp = process_material_file_service("prova_sangrada.pdf", pdf_bleed)
        self.assertIsInstance(resp, OcrMaterialResponse)
        self.assertIn("Artes Visuais", resp.raw_text)
        self.assertIn("Legenda da figura sangrada", resp.raw_text)

    def test_17_falhas_parciais_por_pagina_preservam_demais_e_identificam_afetadas(self) -> None:
        """Correção 5: falha em página individual não derruba páginas válidas e identifica páginas afetadas."""
        pdf_3_pags = self._create_synthetic_pdf(
            [
                ("Página 1 válida: Explique o funcionamento do sistema circulatório humano.", False),
                ("", True),
                ("Página 3 válida: Quais são os principais componentes do sangue arterial?", False),
            ]
        )

        # 17.a Timeout de OCR na página 2 preserva páginas 1 e 3 e informa página 2
        with mock.patch("iris.api.routes.materials.extract_text_from_page_image") as mock_ocr:
            mock_ocr.side_effect = OcrTimeoutError("Tempo limite excedido (30s)")
            resp_timeout = process_material_file_service("parcial_timeout.pdf", pdf_3_pags)
        self.assertIn("sistema circulatório", resp_timeout.raw_text)
        self.assertIn("sangue arterial", resp_timeout.raw_text)
        self.assertEqual(resp_timeout.raw_content.metadata["failed_pages"], [2])
        self.assertIn("Página 2", resp_timeout.visual_analysis.notes or "")
        self.assertIn("2", resp_timeout.message)

        # 17.b Página 2 escaneada sem texto legível (has_text=False) aparece registrada (nunca notes=None silencioso)
        with mock.patch("iris.api.routes.materials.extract_text_from_page_image") as mock_ocr:
            mock_ocr.return_value = OcrPageResult(
                page_number=2,
                raw_text="",
                confidence=None,
                word_count=0,
                valid_confidence_count=0,
                low_confidence_word_count=0,
                has_text=False,
            )
            resp_empty_page = process_material_file_service("parcial_sem_texto.pdf", pdf_3_pags)
        self.assertEqual(resp_empty_page.raw_content.metadata["unreadable_pages"], [2])
        self.assertIsNotNone(resp_empty_page.visual_analysis.notes)
        self.assertIn("Página 2", resp_empty_page.visual_analysis.notes or "")

        # 17.c Página 2 marcada como is_valid=False na inspeção
        with mock.patch("iris.api.routes.materials.inspect_and_classify_pdf") as mock_inspect:
            from iris.parsers.pdf_processor import PdfInspectionResult

            mock_inspect.return_value = PdfInspectionResult(
                doc_type=MaterialSourceType.MIXED_PDF,
                total_pages=3,
                textual_pages_count=2,
                scanned_pages_count=1,
                mixed_pages_count=0,
                pages=(
                    PdfPageInfo(1, PdfPageType.TEXTUAL, "Página 1 válida de Química sobre ligações iônicas.", 50, 8, 0, 0.0, (), 595.0, 842.0, True, None),
                    PdfPageInfo(2, PdfPageType.SCANNED, "", 0, 0, 0, 0.0, (), 0.0, 0.0, False, "Objeto de página corrompido"),
                    PdfPageInfo(3, PdfPageType.TEXTUAL, "Página 3 válida sobre propriedades periódicas.", 46, 6, 0, 0.0, (), 595.0, 842.0, True, None),
                ),
                total_bytes=1024,
                has_mixed_content=True,
                requires_visual_processing=True,
                consolidated_native_text="Página 1 válida de Química sobre ligações iônicas.\n\nPágina 3 válida sobre propriedades periódicas.",
            )
            with mock.patch(
                "iris.api.routes.materials.render_pdf_page_image",
                side_effect=lambda *args, **kwargs: Image.new("RGB", (300, 300), color="white"),
            ):
                resp_invalid = process_material_file_service("parcial_invalida.pdf", pdf_3_pags)
        self.assertIn("ligações iônicas", resp_invalid.raw_text)
        self.assertIn("propriedades periódicas", resp_invalid.raw_text)
        self.assertEqual(resp_invalid.raw_content.metadata["failed_pages"], [2])
        self.assertIn("Página 2", resp_invalid.visual_analysis.notes or "")

    def test_18_pdf_criptografado_mensagem_clara_ptbr(self) -> None:
        """PDF protegido por senha retorna código ENCRYPTED_PDF com mensagem clara em português."""
        doc = fitz.open()
        page = doc.new_page(width=595, height=842)
        page.insert_text((50, 72), "Atividade com senha para validação de erro claro.", fontsize=12)
        encrypted_pdf = doc.tobytes(
            encryption=fitz.PDF_ENCRYPT_AES_256,
            user_pw="1234",
            owner_pw="admin1234",
        )
        doc.close()

        with self.assertRaises(DocumentParsingError) as ctx:
            process_material_file_service("protegido.pdf", encrypted_pdf)
        self.assertEqual(ctx.exception.code, "ENCRYPTED_PDF")
        self.assertIn("senha", ctx.exception.message.lower())
        self.assertNotIn("document closed or encrypted", ctx.exception.message.lower())


class TestTextRedundancyHeuristic(unittest.TestCase):
    """Testes unitários rigorosos da heurística _is_text_redundant para prevenção de falsos positivos."""

    def test_01_duplicacao_integral(self) -> None:
        """Cenário 1: Duplicação integral idêntica ao texto nativo é classificada como redundante."""
        texto = "A atividade apresenta três questões sobre o sistema respiratório."
        self.assertTrue(_is_text_redundant(texto, [texto]))

    def test_02_duplicacao_com_diferencas_espacos_e_quebras_linha(self) -> None:
        """Cenário 2: Duplicação com diferenças de espaçamento e quebras de linha é redundante."""
        nativo = "A atividade apresenta três questões sobre o sistema respiratório."
        ocr = "A   atividade\napresenta três questões\n\n sobre o sistema respiratório."
        self.assertTrue(_is_text_redundant(ocr, [nativo]))

    def test_03_ocr_repete_parte_mas_acrescenta_informacao(self) -> None:
        """Cenário 3: OCR que repete parte do texto nativo mas acrescenta conteúdo legítimo NÃO é redundante."""
        nativo = "A atividade apresenta três questões sobre o sistema respiratório."
        ocr = "três questões sobre o sistema respiratório e suas funções."
        self.assertFalse(
            _is_text_redundant(ocr, [nativo]),
            "OCR que acrescenta 'e suas funções' não deve ser descartado por falso positivo.",
        )

    def test_04_textos_curtos_com_palavras_comuns(self) -> None:
        """Cenário 4: Textos curtos com palavras compartilhadas comuns não são eliminados acidentalmente."""
        nativo = "O professor solicitou a leitura atenta do texto para todos os estudantes da turma."
        ocr_curto = "para todos os estudantes"
        self.assertFalse(
            _is_text_redundant(ocr_curto, [nativo]),
            "Trechos curtos não devem ser eliminados apenas por compartilhar termos com o texto nativo.",
        )
        self.assertFalse(_is_text_redundant("questão 1", [nativo]))
        self.assertFalse(_is_text_redundant("figura ilustrativa", [nativo]))

    def test_05_ocr_com_informacao_complementar_legitima(self) -> None:
        """Cenário 5: OCR que engloba o texto nativo e traz informação complementar legítima é preservado."""
        nativo = "Capítulo 1: Introdução à Biologia Celular."
        ocr = "Capítulo 1: Introdução à Biologia Celular. Questão 1: Defina o papel das mitocôndrias."
        self.assertFalse(
            _is_text_redundant(ocr, [nativo]),
            "OCR com questões adicionais não deve ser descartado como redundante.",
        )

    def test_06_candidato_longo_integralmente_contido(self) -> None:
        """Cenário 6: Bloco longo e contínuo já extraído nativamente no documento é marcado como redundante."""
        nativo = (
            "O processo de fotossíntese converte energia luminosa em energia química "
            "armazenada na glicose através de reações enzimáticas no cloroplasto."
        )
        ocr_subsequencia = "converte energia luminosa em energia química armazenada na glicose"
        self.assertTrue(
            _is_text_redundant(ocr_subsequencia, [nativo]),
            "Subsequência longa contínua sem nenhuma informação nova é redundante.",
        )

    def test_07_candidato_vazio_ou_somente_espacos(self) -> None:
        """Cenário 7: Candidato vazio ou composto apenas por espaços em branco é redundante."""
        self.assertTrue(_is_text_redundant("", ["Algum texto nativo"]))
        self.assertTrue(_is_text_redundant("   \n\t  ", ["Algum texto nativo"]))


class TestMaterialsOcrHttpEndpoints(unittest.TestCase):
    """Testes HTTP reais utilizando TestClient da rota POST /api/v1/materials/upload (FastAPI)."""

    @classmethod
    def setUpClass(cls) -> None:
        try:
            from fastapi.testclient import TestClient
            from iris.main import create_app
            cls.client = TestClient(create_app())
            cls.has_fastapi = True
        except Exception:
            cls.has_fastapi = False

    def setUp(self) -> None:
        if not getattr(self, "has_fastapi", False):
            self.skipTest("FastAPI / TestClient não disponível no ambiente atual.")

    def _create_synthetic_image(self, format_name: str = "PNG", text: str = "Avaliação de Geografia") -> bytes:
        img = Image.new("RGB", (600, 200), color="white")
        draw = ImageDraw.Draw(img)
        draw.text((20, 50), text, fill="black")
        buf = io.BytesIO()
        img.save(buf, format=format_name)
        return buf.getvalue()

    def _create_synthetic_pdf(self, pages: list[tuple[str, bool]]) -> bytes:
        doc = fitz.open()
        sample_img = self._create_synthetic_image("PNG", text="Figura Teste")
        for txt, has_img in pages:
            p = doc.new_page(width=595.0, height=842.0)
            if txt:
                p.insert_text((50, 80), txt, fontsize=12)
            if has_img:
                p.insert_image(fitz.Rect(50, 200, 450, 400), stream=sample_img)
        data = doc.tobytes()
        doc.close()
        return data

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_http_01_upload_png(self, mock_ocr: mock.MagicMock) -> None:
        """HTTP 1: Upload real de PNG via multipart retorna 200 com OcrMaterialResponse serializado."""
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text="Avaliação Bimestral de História sobre o Renascimento Cultural e Científico.",
            confidence=95.0,
            word_count=10,
            valid_confidence_count=10,
            low_confidence_word_count=0,
            has_text=True,
        )
        png_bytes = self._create_synthetic_image("PNG")
        response = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("prova_renascimento.png", png_bytes, "image/png")},
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        # Validação estrita do modelo OcrMaterialResponse
        self.assertEqual(data["status"], "success")
        self.assertIn("message", data)
        self.assertIn("raw_text", data)
        self.assertIn("raw_content", data)
        self.assertIn("text", data["raw_content"])
        self.assertEqual(data["raw_content"]["source_type"], "png")
        self.assertIn("metadata", data["raw_content"])
        self.assertTrue(data["raw_content"]["pii_sanitized"])
        self.assertIn("metadata", data)
        self.assertEqual(data["metadata"]["source_type"], "png")
        self.assertIn("visual_analysis", data)
        self.assertEqual(data["visual_analysis"]["total_pages_analyzed"], 1)
        self.assertIn("pages", data["visual_analysis"])
        self.assertIn("overall_clutter_level", data["visual_analysis"])

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_http_02_upload_pdf_escaneado(self, mock_ocr: mock.MagicMock) -> None:
        """HTTP 2: Upload real de PDF escaneado via multipart retorna 200 com contrato OcrMaterialResponse."""
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text="Prova Escaneada de Matemática sobre equações exponenciais e logaritmos.",
            confidence=90.0,
            word_count=9,
            valid_confidence_count=9,
            low_confidence_word_count=0,
            has_text=True,
        )
        pdf_bytes = self._create_synthetic_pdf([("", True)])
        response = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("prova_scanner.pdf", pdf_bytes, "application/pdf")},
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["metadata"]["source_type"], "scanned_pdf")
        self.assertIn("raw_content", data)
        self.assertEqual(data["raw_content"]["source_type"], "scanned_pdf")
        self.assertTrue(data["raw_content"]["pii_sanitized"])
        self.assertIn("visual_analysis", data)
        self.assertEqual(data["visual_analysis"]["total_pages_analyzed"], 1)

    def test_http_03_upload_pdf_textual(self) -> None:
        """HTTP 3: Upload real de PDF textual via multipart retorna 200 com contrato MaterialResponse estrito."""
        texto = (
            "Avaliação Bimestral de Filosofia.\n"
            "Questão 1: Explique o conceito de imperativo categórico na ética kantiana."
        )
        pdf_bytes = self._create_synthetic_pdf([(texto, False)])
        response = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("filosofia_kant.pdf", pdf_bytes, "application/pdf")},
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        # Validação estrita do modelo legado MaterialResponse
        self.assertEqual(data["status"], "success")
        self.assertIn("message", data)
        self.assertIn("raw_text", data)
        self.assertEqual(data["metadata"]["source_type"], "pdf")
        self.assertIn("imperativo categórico", data["raw_text"])
        # Garante ausência de campos exclusivos do fluxo OCR em respostas textuais puras
        self.assertNotIn("raw_content", data)
        self.assertNotIn("visual_analysis", data)

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_http_04_upload_pdf_misto(self, mock_ocr: mock.MagicMock) -> None:
        """HTTP 4: Upload real de PDF misto via multipart retorna 200 com contrato OcrMaterialResponse."""
        texto_nativo = (
            "Avaliação Interdisciplinar de Biologia Celular.\n"
            "Observe a micrografia eletrônica para responder às questões seguintes:"
        )
        texto_ocr = "Legenda da Micrografia: Complexo de Golgi e vesículas secretoras."
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text=texto_ocr,
            confidence=92.0,
            word_count=8,
            valid_confidence_count=8,
            low_confidence_word_count=0,
            has_text=True,
        )
        pdf_bytes = self._create_synthetic_pdf([(texto_nativo, True)])
        response = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("prova_celula.pdf", pdf_bytes, "application/pdf")},
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["metadata"]["source_type"], "mixed_pdf")
        self.assertIn("Interdisciplinar", data["raw_text"])
        self.assertIn("Complexo de Golgi", data["raw_text"])
        self.assertIn("raw_content", data)
        self.assertEqual(data["raw_content"]["source_type"], "mixed_pdf")
        self.assertIn("visual_analysis", data)

    def test_http_05_upload_txt_legado(self) -> None:
        """HTTP 5: Upload real de TXT legado via multipart retorna 200 com contrato MaterialResponse estrito."""
        conteudo_txt = (
            "Avaliação de Sociologia: Cultura e Identidade Nacional no Brasil.\n"
            "Questão 1: Discuta a miscigenação cultural a partir da obra Casa-Grande e Senzala."
        ).encode("utf-8")
        response = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("sociologia.txt", conteudo_txt, "text/plain")},
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["metadata"]["source_type"], "txt")
        self.assertIn("Identidade Nacional", data["raw_text"])
        # Garante ausência de campos exclusivos do fluxo OCR em respostas textuais puras
        self.assertNotIn("raw_content", data)
        self.assertNotIn("visual_analysis", data)

    def test_http_06_formato_nao_suportado_retorna_400(self) -> None:
        """HTTP 6: Formato não suportado retorna 400 Bad Request com UNSUPPORTED_FORMAT."""
        response = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("relatorio.xlsx", b"fake excel bytes", "application/vnd.ms-excel")},
        )
        self.assertEqual(response.status_code, 400)
        data = response.json()
        self.assertEqual(data["detail"]["code"], "UNSUPPORTED_FORMAT")

    def test_http_07_arquivo_acima_limite_retorna_422(self) -> None:
        """HTTP 7: Arquivo acima de 25 MB retorna 422 Unprocessable Entity com OCR_FILE_TOO_LARGE."""
        excesso = b"x" * (MAX_OCR_FILE_SIZE_BYTES + 2048)
        response = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("imagem_gigante.png", excesso, "image/png")},
        )
        self.assertEqual(response.status_code, 422)
        data = response.json()
        self.assertEqual(data["detail"]["code"], "OCR_FILE_TOO_LARGE")

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_http_08_imagem_sem_texto_reconhecivel_retorna_422(self, mock_ocr: mock.MagicMock) -> None:
        """HTTP 8: Imagem sem texto legível retorna 422 com NO_READABLE_TEXT."""
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text="   ",
            confidence=None,
            word_count=0,
            valid_confidence_count=0,
            low_confidence_word_count=0,
            has_text=False,
        )
        png_bytes = self._create_synthetic_image("PNG")
        response = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("vazia.png", png_bytes, "image/png")},
        )
        self.assertEqual(response.status_code, 422)
        data = response.json()
        self.assertEqual(data["detail"]["code"], "NO_READABLE_TEXT")

    def test_http_09_openapi_contract_schema(self) -> None:
        """HTTP 9: Valida que a documentação OpenAPI reflete formalmente a união dos modelos estruturados."""
        openapi_schema = self.client.app.openapi()
        upload_post = openapi_schema["paths"]["/api/v1/materials/upload"]["post"]

        # Resposta 200 deve conter anyOf apontando para os dois modelos concretos
        res_200 = upload_post["responses"]["200"]["content"]["application/json"]["schema"]
        self.assertIn("anyOf", res_200)
        refs = [item["$ref"] for item in res_200["anyOf"]]
        self.assertTrue(any("OcrMaterialResponse" in r for r in refs))
        self.assertTrue(any("MaterialResponse" in r for r in refs))

        # Os schemas detalhados devem estar presentes na seção de componentes
        schemas = openapi_schema["components"]["schemas"]
        self.assertIn("OcrMaterialResponse", schemas)
        self.assertIn("MaterialResponse", schemas)
        self.assertIn("RawContent", schemas)
        self.assertIn("VisualAnalysisReport", schemas)

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_http_10_zero_pii_payload_http_sem_dados_originais(self, mock_ocr: mock.MagicMock) -> None:
        """HTTP 10 (Correção 1): JSON devolvido por /materials/upload não expõe CPF nem nome de estudante."""
        nome = "Lucas Andrade Pereira"
        cpf = "111.222.333-44"
        mock_ocr.return_value = OcrPageResult(
            page_number=1,
            raw_text=(
                f"Aluno: {nome} | CPF: {cpf}\n"
                "Questão 1: Descreva as transformações de estado físico da matéria."
            ),
            confidence=93.0,
            word_count=16,
            valid_confidence_count=16,
            low_confidence_word_count=0,
            has_text=True,
        )
        png_bytes = self._create_synthetic_image("PNG")
        res = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("prova_pii.png", png_bytes, "image/png")},
        )
        self.assertEqual(res.status_code, 200)
        body_text = res.text
        self.assertNotIn(nome, body_text)
        self.assertNotIn(cpf, body_text)
        data = res.json()
        self.assertTrue(data["metadata"]["sanitized"])
        self.assertGreaterEqual(data["metadata"]["pii_removed_count"], 2)

    @mock.patch("iris.api.routes.materials.extract_text_from_page_image")
    def test_http_11_pdf_misto_sem_tesseract_200_e_escaneado_503(self, mock_ocr: mock.MagicMock) -> None:
        """HTTP 11 (Correção 2): PDF misto sem Tesseract retorna 200 com aviso; escaneado/imagem retornam 503 em PT-BR."""
        mock_ocr.side_effect = OcrEngineNotFoundError(
            "O executável do Tesseract OCR não está instalado ou não foi localizado no PATH do ambiente."
        )

        pdf_misto = self._create_synthetic_pdf(
            [("Avaliação de Física: calcule a velocidade média a partir do gráfico abaixo.", True)]
        )
        res_mixed = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("fisica_mista.pdf", pdf_misto, "application/pdf")},
        )
        self.assertEqual(res_mixed.status_code, 200)
        mixed_json = res_mixed.json()
        self.assertIn("velocidade média", mixed_json["raw_text"])
        self.assertIn("OCR", mixed_json["visual_analysis"]["notes"])

        pdf_scanned = self._create_synthetic_pdf([("", True)])
        res_scanned = self.client.post(
            "/api/v1/materials/upload",
            files={"file": ("fisica_escaneada.pdf", pdf_scanned, "application/pdf")},
        )
        self.assertEqual(res_scanned.status_code, 503)
        detail = res_scanned.json()["detail"]["detail"]
        self.assertNotIn("See README", detail)
        self.assertIn("Tesseract", detail)

    def test_http_12_event_loop_nao_bloqueado_e_concorrencia_ocr_limitada(self) -> None:
        """HTTP 12 (Correção 4): upload pesado de OCR não bloqueia o event loop e respeita limite de concorrência."""
        import httpx

        lock = threading.Lock()
        state = {"active": 0, "max_active": 0}

        def slow_ocr(*args, **kwargs):
            with lock:
                state["active"] += 1
                if state["active"] > state["max_active"]:
                    state["max_active"] = state["active"]
            time.sleep(0.25)
            with lock:
                state["active"] -= 1
            return OcrPageResult(
                page_number=1,
                raw_text="Atividade de História sobre o Brasil Império e suas transformações econômicas.",
                confidence=90.0,
                word_count=11,
                valid_confidence_count=11,
                low_confidence_word_count=0,
                has_text=True,
            )

        png_bytes = self._create_synthetic_image("PNG")

        async def run_concurrent() -> tuple[list[int], float]:
            transport = httpx.ASGITransport(app=self.client.app)
            async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as async_client:
                uploads = [
                    async_client.post(
                        "/api/v1/materials/upload",
                        files={"file": (f"prova_{i}.png", png_bytes, "image/png")},
                    )
                    for i in range(4)
                ]

                async def measure_catalog_after_short_delay() -> tuple[int, float]:
                    await asyncio.sleep(0.05)
                    t0 = time.perf_counter()
                    r = await async_client.get("/api/v1/catalog")
                    return r.status_code, time.perf_counter() - t0

                results = await asyncio.gather(*uploads, measure_catalog_after_short_delay())
                upload_statuses = [r.status_code for r in results[:-1]]
                cat_status, cat_elapsed = results[-1]
                self.assertEqual(cat_status, 200)
                return upload_statuses, cat_elapsed

        with (
            mock.patch.dict("os.environ", {"IRIS_MAX_CONCURRENT_OCR": "2"}),
            mock.patch("iris.api.routes.materials.extract_text_from_page_image", side_effect=slow_ocr),
        ):
            statuses, catalog_latency = asyncio.run(run_concurrent())

        self.assertEqual(statuses, [200, 200, 200, 200])
        self.assertLessEqual(state["max_active"], 2)
        self.assertGreaterEqual(state["max_active"], 1)
        # Se o event loop estivesse bloqueado por 4 * 0.25s = 1.0s, essa chamada demoraria > 0.25s
        self.assertLess(catalog_latency, 0.20)

    def test_http_13_pdf_textual_nao_espera_fila_ocr(self) -> None:
        """Ressalva D: PDF puramente textual não aguarda o semáforo ocupado por envios digitalizados em OCR."""
        import httpx

        ocr_started = threading.Event()
        release_ocr = threading.Event()

        def blocking_ocr(*args, **kwargs):
            ocr_started.set()
            release_ocr.wait(timeout=5.0)
            return OcrPageResult(
                page_number=1,
                raw_text="Prova digitalizada de Ciências com conteúdo suficiente para validação mínima.",
                confidence=91.0,
                word_count=11,
                valid_confidence_count=11,
                low_confidence_word_count=0,
                has_text=True,
            )

        pdf_scanned = self._create_synthetic_pdf([("", True)])
        pdf_textual = self._create_synthetic_pdf(
            [
                (
                    "Atividade textual de Língua Portuguesa sobre coesão e coerência textual para o 7º ano.",
                    False,
                )
            ]
        )

        async def run_scenario() -> tuple[int, int]:
            transport = httpx.ASGITransport(app=self.client.app)
            async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as async_client:
                scanned_task = asyncio.create_task(
                    async_client.post(
                        "/api/v1/materials/upload",
                        files={"file": ("prova_escaneada.pdf", pdf_scanned, "application/pdf")},
                    )
                )
                for _ in range(100):
                    if ocr_started.is_set():
                        break
                    await asyncio.sleep(0.02)
                self.assertTrue(ocr_started.is_set(), "Upload digitalizado não entrou na fila/execução OCR a tempo.")

                # Enquanto o único slot do semáforo OCR está preso, um PDF só de texto deve responder sem bloquear
                textual_res = await asyncio.wait_for(
                    async_client.post(
                        "/api/v1/materials/upload",
                        files={"file": ("prova_textual.pdf", pdf_textual, "application/pdf")},
                    ),
                    timeout=1.5,
                )
                self.assertEqual(textual_res.status_code, 200)
                self.assertEqual(textual_res.json()["metadata"]["source_type"], "pdf")
                self.assertIn("coesão e coerência", textual_res.json()["raw_text"])

                release_ocr.set()
                scanned_res = await scanned_task
                return textual_res.status_code, scanned_res.status_code

        with (
            mock.patch.dict("os.environ", {"IRIS_MAX_CONCURRENT_OCR": "1"}),
            mock.patch("iris.api.routes.materials.extract_text_from_page_image", side_effect=blocking_ocr),
        ):
            textual_status, scanned_status = asyncio.run(run_scenario())

        self.assertEqual(textual_status, 200)
        self.assertEqual(scanned_status, 200)

    def test_http_14_falha_tesseract_todas_paginas_retorna_mensagem_ptbr(self) -> None:
        """Ressalva F: falha do Tesseract em todas as páginas devolve orientação em PT-BR sem erro bruto em inglês."""
        import pytesseract

        pdf_scanned = self._create_synthetic_pdf([("", True), ("", True)])
        with mock.patch(
            "iris.parsers.ocr_extractor.pytesseract.image_to_data",
            side_effect=pytesseract.TesseractError(1, "Error in fopenReadStream: file not found"),
        ):
            res = self.client.post(
                "/api/v1/materials/upload",
                files={"file": ("escaneado_erro.pdf", pdf_scanned, "application/pdf")},
            )

        self.assertEqual(res.status_code, 422)
        detail = res.json()["detail"]
        self.assertEqual(detail["code"], "OCR_EXECUTION_ERROR")
        msg = detail["detail"]
        self.assertIn("Não foi possível concluir a leitura", msg)
        self.assertNotIn("Error in fopenReadStream", msg)
        self.assertNotIn("file not found", msg)

    def test_http_15_intercalacao_ocr_figura_por_coordenada_y0_preserva_ordem_leitura(self) -> None:
        """Issue #153 (ponto 9 PR #142): texto OCR das figuras deve ser intercalado pela coordenada y0."""
        img_a_buf = io.BytesIO()
        Image.new("RGB", (200, 100), (220, 40, 40)).save(img_a_buf, format="PNG")
        img_b_buf = io.BytesIO()
        Image.new("RGB", (200, 100), (40, 90, 220)).save(img_b_buf, format="PNG")

        doc = fitz.open()
        page = doc.new_page(width=500, height=700)
        page.insert_text((40, 50), "Questão 1: Leia a tirinha abaixo com atenção.", fontsize=11)
        page.insert_image(fitz.Rect(60, 110, 320, 210), stream=img_a_buf.getvalue())
        page.insert_text((40, 280), "Questão 2: Analise o esquema seguinte antes de responder.", fontsize=11)
        page.insert_image(fitz.Rect(60, 340, 320, 440), stream=img_b_buf.getvalue())
        page.insert_text((40, 520), "Questão 3: Compare os dois processos apresentados nas figuras.", fontsize=11)
        pdf_mixed = doc.tobytes()
        doc.close()

        ocr_texts = [
            "Figura A: A fotossíntese converte energia luminosa em energia química.",
            "Figura B: A respiração celular libera energia a partir da glicose.",
        ]
        call_idx = {"n": 0}

        def sequential_ocr(image_input, page_number=1, config=None):
            text = ocr_texts[call_idx["n"]]
            call_idx["n"] += 1
            return OcrPageResult(
                page_number=page_number,
                raw_text=text,
                confidence=93.0,
                word_count=len(text.split()),
                valid_confidence_count=len(text.split()),
                low_confidence_word_count=0,
                has_text=True,
            )

        with mock.patch("iris.api.routes.materials.extract_text_from_page_image", side_effect=sequential_ocr):
            res = self.client.post(
                "/api/v1/materials/upload",
                files={"file": ("prova_mista_ordem_y0.pdf", pdf_mixed, "application/pdf")},
            )

        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["metadata"]["source_type"], "mixed_pdf")
        raw_text = body["raw_text"]
        self.assertEqual(raw_text, body["raw_content"]["text"])

        pos_q1 = raw_text.find("Questão 1:")
        pos_fa = raw_text.find("Figura A:")
        pos_q2 = raw_text.find("Questão 2:")
        pos_fb = raw_text.find("Figura B:")
        pos_q3 = raw_text.find("Questão 3:")
        self.assertNotIn(-1, (pos_q1, pos_fa, pos_q2, pos_fb, pos_q3))
        self.assertLess(pos_q1, pos_fa)
        self.assertLess(pos_fa, pos_q2)
        self.assertLess(pos_q2, pos_fb)
        self.assertLess(pos_fb, pos_q3)

    def test_http_16_intercalacao_y0_pagina_rotacionada_180_e_deduplicacao(self) -> None:
        """Issue #153: intercalação y0 em página rotacionada 180° preserva posição intermediária e evita duplicatas."""
        fig_buf = io.BytesIO()
        Image.new("RGB", (200, 100), (220, 40, 40)).save(fig_buf, format="PNG")
        fig_dup_buf = io.BytesIO()
        Image.new("RGB", (200, 100), (40, 160, 80)).save(fig_dup_buf, format="PNG")

        enunciado_sup = "Bloco Superior Original: Primeiro enunciado da atividade pedagógica."
        doc = fitz.open()
        page = doc.new_page(width=450, height=650)
        page.insert_text((40, 50), enunciado_sup, fontsize=11)
        page.insert_image(fitz.Rect(60, 150, 300, 260), stream=fig_buf.getvalue())
        page.insert_image(fitz.Rect(60, 270, 300, 340), stream=fig_dup_buf.getvalue())
        page.insert_text((40, 380), "Bloco Inferior Original: Segundo enunciado da atividade pedagógica.", fontsize=11)
        page.set_rotation(180)
        pdf_rot180 = doc.tobytes()
        doc.close()

        ocr_returns = [
            OcrPageResult(
                page_number=1,
                raw_text=enunciado_sup,  # redundante ao texto nativo -> deve ser deduplicado
                confidence=91.0,
                word_count=8,
                valid_confidence_count=8,
                low_confidence_word_count=0,
                has_text=True,
            ),
            OcrPageResult(
                page_number=1,
                raw_text="Texto da Figura Central: Gráfico de variação térmica diária.",
                confidence=90.0,
                word_count=9,
                valid_confidence_count=9,
                low_confidence_word_count=0,
                has_text=True,
            ),
        ]
        call_idx = {"n": 0}

        def next_ocr(*args, **kwargs):
            res = ocr_returns[call_idx["n"]]
            call_idx["n"] += 1
            return res

        with mock.patch("iris.api.routes.materials.extract_text_from_page_image", side_effect=next_ocr):
            res = self.client.post(
                "/api/v1/materials/upload",
                files={"file": ("prova_mista_180.pdf", pdf_rot180, "application/pdf")},
            )

        self.assertEqual(res.status_code, 200)
        raw_text = res.json()["raw_text"]
        self.assertEqual(raw_text.count(enunciado_sup), 1)
        pos_inf = raw_text.find("Bloco Inferior Original:")
        pos_fig = raw_text.find("Texto da Figura Central:")
        pos_sup = raw_text.find("Bloco Superior Original:")
        self.assertNotIn(-1, (pos_inf, pos_fig, pos_sup))
        # Em rotação 180°, o bloco originalmente inferior fica no topo visual (menor y0), seguido da figura e do bloco superior
        self.assertLess(pos_inf, pos_fig)
        self.assertLess(pos_fig, pos_sup)

    def test_http_17_pdf_textual_nao_adquire_semaforo_com_fila_ocr_saturada(self) -> None:
        """Issue #153: com o semáforo OCR saturado e outro OCR na fila, PDF 100% textual responde sem adquirir o semáforo."""
        import httpx
        from iris.api.routes import materials as materials_mod

        ocr_started = threading.Event()
        release_ocr = threading.Event()
        ocr_calls = {"count": 0}

        def blocking_ocr(*args, **kwargs):
            ocr_calls["count"] += 1
            ocr_started.set()
            release_ocr.wait(timeout=5.0)
            return OcrPageResult(
                page_number=1,
                raw_text="Prova digitalizada de História com conteúdo suficiente para aprovação mínima.",
                confidence=92.0,
                word_count=10,
                valid_confidence_count=10,
                low_confidence_word_count=0,
                has_text=True,
            )

        pdf_scanned = self._create_synthetic_pdf([("", True)])
        pdf_textual = self._create_synthetic_pdf(
            [
                (
                    "Atividade textual de Geografia sobre biomas brasileiros e clima tropical para o 6º ano.",
                    False,
                )
            ]
        )

        async def run_scenario() -> tuple[int, int, int, int]:
            sem_acquired_by_textual = {"acquired": False}
            original_get_sem = materials_mod._get_ocr_semaphore

            # Satura o semáforo com 1 OCR em execução e 1 OCR aguardando na fila
            transport = httpx.ASGITransport(app=self.client.app)
            async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as async_client:
                scanned_1 = asyncio.create_task(
                    async_client.post(
                        "/api/v1/materials/upload",
                        files={"file": ("escaneado_1.pdf", pdf_scanned, "application/pdf")},
                    )
                )
                for _ in range(100):
                    if ocr_started.is_set():
                        break
                    await asyncio.sleep(0.02)
                self.assertTrue(ocr_started.is_set())

                scanned_2 = asyncio.create_task(
                    async_client.post(
                        "/api/v1/materials/upload",
                        files={"file": ("escaneado_2.pdf", pdf_scanned, "application/pdf")},
                    )
                )
                await asyncio.sleep(0.05)

                # Espiona chamadas ao semáforo apenas durante o envio do PDF 100% textual
                def spy_get_sem():
                    sem_acquired_by_textual["acquired"] = True
                    return original_get_sem()

                with mock.patch.object(materials_mod, "_get_ocr_semaphore", side_effect=spy_get_sem):
                    textual_res = await asyncio.wait_for(
                        async_client.post(
                            "/api/v1/materials/upload",
                            files={"file": ("somente_texto.pdf", pdf_textual, "application/pdf")},
                        ),
                        timeout=1.5,
                    )

                self.assertFalse(sem_acquired_by_textual["acquired"])
                # O 2º OCR continua retido na fila enquanto o PDF textual já concluiu
                self.assertEqual(ocr_calls["count"], 1)

                release_ocr.set()
                res1, res2 = await asyncio.gather(scanned_1, scanned_2)
                return textual_res.status_code, res1.status_code, res2.status_code, ocr_calls["count"]

        with (
            mock.patch.dict("os.environ", {"IRIS_MAX_CONCURRENT_OCR": "1"}),
            mock.patch("iris.api.routes.materials.extract_text_from_page_image", side_effect=blocking_ocr),
        ):
            st_txt, st_s1, st_s2, total_ocr = asyncio.run(run_scenario())

        self.assertEqual((st_txt, st_s1, st_s2), (200, 200, 200))
        self.assertEqual(total_ocr, 2)


if __name__ == "__main__":
    unittest.main()
