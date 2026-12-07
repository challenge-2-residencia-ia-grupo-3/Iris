#!/usr/bin/env python3
"""Gera o relatório técnico oficial em PDF da Aplicação Funcional End-to-End (Plataforma Íris).

Padrão editorial de engenharia:
- Folha de rosto limpa sobre fundo branco com marca vetorial da Íris;
- Geração em duas passagens com Sumário e Lista de Figuras automáticos;
- Paginação fluida contínua, margens generosas, corpo 9.8pt e tabelas estilo booktabs;
- Sumário navegável (PDF Outline / bookmarks) e metadados completos.

Uso:
    .venv/bin/python scripts/gerar_pdf_aplicacao_e2e.py
"""
from __future__ import annotations

import tempfile
from pathlib import Path

import pymupdf

REPO_ROOT = Path(__file__).resolve().parent.parent
FIG_DIR = REPO_ROOT / "docs" / "figuras"
BRAND_DIR = REPO_ROOT / "assets" / "iris"
OUT_DIR = REPO_ROOT / "docs" / "entregas"
OUT_PDF = OUT_DIR / "semana6_aplicacao_e2e.pdf"

MARGIN_X = 60.0
MARGIN_TOP = 60.0
MARGIN_BOTTOM = 56.0


def _build_archive_and_font_css() -> tuple[pymupdf.Archive, str]:
    archive = pymupdf.Archive(str(FIG_DIR))
    if BRAND_DIR.exists():
        archive.add(str(BRAND_DIR))

    font_rules: list[str] = []
    supp_fonts = Path("/System/Library/Fonts/Supplemental")
    sys_fonts = Path("/System/Library/Fonts")

    if (supp_fonts / "Arial.ttf").exists():
        archive.add(str(supp_fonts))
        font_rules.append(
            '@font-face { font-family: "ReportSans"; src: url("Arial.ttf"); font-weight: normal; font-style: normal; }'
        )
        if (supp_fonts / "Arial Bold.ttf").exists():
            font_rules.append(
                '@font-face { font-family: "ReportSans"; src: url("Arial Bold.ttf"); font-weight: bold; font-style: normal; }'
            )
        if (supp_fonts / "Arial Italic.ttf").exists():
            font_rules.append(
                '@font-face { font-family: "ReportSans"; src: url("Arial Italic.ttf"); font-weight: normal; font-style: italic; }'
            )
        if (supp_fonts / "Arial Bold Italic.ttf").exists():
            font_rules.append(
                '@font-face { font-family: "ReportSans"; src: url("Arial Bold Italic.ttf"); font-weight: bold; font-style: italic; }'
            )

    if (sys_fonts / "Menlo.ttc").exists():
        archive.add(str(sys_fonts))
        font_rules.append(
            '@font-face { font-family: "ReportMono"; src: url("Menlo.ttc"); font-weight: normal; font-style: normal; }'
        )

    return archive, "\n".join(font_rules)


BASE_CSS = """
body {
    font-family: "ReportSans", Helvetica, Arial, sans-serif;
    font-size: 9.6pt;
    line-height: 1.46;
    color: #1c2426;
}

/* Capa / Folha de Rosto */
.cover-header {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 18pt;
}
.cover-header td {
    border: none;
    padding: 0;
    vertical-align: middle;
}
.cover-inst {
    font-size: 7.8pt;
    letter-spacing: 0.4pt;
    color: #526266;
    text-transform: uppercase;
    margin: 0 0 2pt 0;
}
.cover-prog {
    font-size: 8.6pt;
    color: #143d40;
    font-weight: bold;
    margin: 0;
}
.cover-rule {
    border: none;
    border-top: 1.2pt solid #143d40;
    margin: 0 0 22pt 0;
}
.cover-kicker {
    font-size: 8.5pt;
    color: #526266;
    letter-spacing: 0.6pt;
    text-transform: uppercase;
    margin: 0 0 6pt 0;
}
.cover-title {
    font-size: 21pt;
    font-weight: bold;
    color: #143d40;
    line-height: 1.18;
    margin: 0 0 6pt 0;
}
.cover-subtitle {
    font-size: 11.5pt;
    color: #364549;
    line-height: 1.38;
    margin: 0 0 20pt 0;
}
.abstract-label {
    font-size: 8.2pt;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.5pt;
    color: #143d40;
    margin: 0 0 5pt 0;
}
.abstract-text {
    font-size: 9.4pt;
    line-height: 1.48;
    color: #253235;
    margin: 0 0 18pt 0;
    text-align: justify;
}
.meta-grid {
    width: 100%;
    border-collapse: collapse;
    border-top: 0.8pt solid #143d40;
    border-bottom: 0.8pt solid #143d40;
    margin: 6pt 0 16pt 0;
    font-size: 8.4pt;
    line-height: 1.36;
}
.meta-grid td {
    border: none;
    border-bottom: 0.4pt solid #e1e8ea;
    padding: 4.5pt 4pt;
    vertical-align: top;
}
.meta-grid tr:last-child td {
    border-bottom: none;
}
.meta-key {
    width: 24%;
    font-weight: bold;
    color: #143d40;
}
.meta-val {
    width: 76%;
    color: #1c2426;
}

/* Sumário (Índice) */
.toc-title {
    font-size: 14pt;
    font-weight: bold;
    color: #143d40;
    border-bottom: 0.9pt solid #143d40;
    padding-bottom: 4pt;
    margin: 0 0 12pt 0;
}
.toc-subtitle {
    font-size: 10.5pt;
    font-weight: bold;
    color: #143d40;
    border-bottom: 0.5pt solid #cfd8dc;
    padding-bottom: 3pt;
    margin: 16pt 0 8pt 0;
}
.toc-table {
    width: 100%;
    border-collapse: collapse;
    margin: 0 0 8pt 0;
    font-size: 9pt;
    line-height: 1.42;
}
.toc-table td {
    border: none;
    border-bottom: 0.35pt solid #e8eef0;
    padding: 3.2pt 2pt;
    vertical-align: baseline;
}
.toc-h1 {
    font-weight: bold;
    color: #1c2426;
}
.toc-h2 {
    padding-left: 14pt;
    color: #46575b;
    font-size: 8.6pt;
}
.toc-fig {
    color: #364549;
    font-size: 8.4pt;
}
.toc-pg {
    width: 34pt;
    text-align: right;
    color: #526266;
    font-size: 8.6pt;
}

/* Títulos e Prosa do Corpo */
h1 {
    font-size: 13pt;
    font-weight: bold;
    color: #143d40;
    border-bottom: 0.8pt solid #143d40;
    padding-bottom: 3pt;
    margin: 16pt 0 8pt 0;
    page-break-after: avoid;
}
h1.first-section {
    margin-top: 0;
}
h1.new-page {
    margin-top: 0;
    page-break-before: always;
}
h2 {
    font-size: 10.4pt;
    font-weight: bold;
    color: #1e4b4f;
    margin: 12pt 0 5pt 0;
    page-break-after: avoid;
}
p {
    margin: 0 0 6.5pt 0;
    text-align: left;
}
ul, ol {
    margin: 2pt 0 8pt 16pt;
    padding: 0;
}
li {
    margin-bottom: 3.5pt;
}

/* Código inline limpo (sem fundo cinza que polui a leitura) */
code {
    font-family: "ReportMono", Courier, monospace;
    font-size: 8.1pt;
    color: #1f3c40;
}

/* Blocos de código e logs sóbrios */
pre {
    font-family: "ReportMono", Courier, monospace;
    font-size: 7.4pt;
    line-height: 1.38;
    background-color: #f7f9f9;
    border: 0.5pt solid #d5dfe2;
    padding: 7pt 9pt;
    margin: 5pt 0 10pt 0;
    white-space: pre-wrap;
    color: #1c2426;
    page-break-inside: avoid;
}

/* Tabelas estilo Booktabs puro (padrão técnico/científico, fundo branco) */
.tbl-cap {
    font-size: 8.6pt;
    color: #364549;
    margin: 10pt 0 4pt 0;
    page-break-after: avoid;
}
.tbl-cap b {
    color: #143d40;
}
table.booktabs {
    width: 100%;
    border-collapse: collapse;
    border-top: 1.1pt solid #143d40;
    border-bottom: 1.1pt solid #143d40;
    margin: 0 0 11pt 0;
    font-size: 8.3pt;
    line-height: 1.34;
}
table.booktabs th {
    color: #143d40;
    font-weight: bold;
    text-align: left;
    padding: 5pt 5pt;
    border: none;
    border-bottom: 0.75pt solid #143d40;
    vertical-align: bottom;
}
table.booktabs td {
    padding: 4.5pt 5pt;
    border: none;
    border-bottom: 0.35pt solid #e3eaec;
    vertical-align: top;
}
table.booktabs tr:last-child td {
    border-bottom: none;
}

/* Figuras com moldura hairline e legenda técnica abaixo */
.figure {
    margin: 8pt 0 11pt 0;
    page-break-inside: avoid;
}
.figure.new-page {
    margin-top: 0;
    page-break-before: always;
}
.fig-frame {
    text-align: center;
    border: 0.5pt solid #d4dde0;
    padding: 4pt;
    background-color: #ffffff;
}
.fig-cap {
    font-size: 8.3pt;
    color: #46575b;
    line-height: 1.35;
    margin: 4.5pt 0 0 0;
}
.fig-cap b {
    color: #143d40;
}

/* Nota técnica discreta (sem bordas grossas coloridas) */
.tech-note {
    border-top: 0.6pt solid #cfd8dc;
    border-bottom: 0.6pt solid #cfd8dc;
    padding: 7pt 9pt;
    margin: 8pt 0 10pt 0;
    font-size: 8.8pt;
    line-height: 1.42;
    color: #253235;
    page-break-inside: avoid;
}
"""


def _wrap_html(body: str) -> str:
    return f"<html><head><meta charset='utf-8'></head><body>{body}</body></html>"


FIG_REGISTRY: dict[int, str] = {}


def _figure_block(
    fig_num: int,
    title: str,
    img_name: str,
    analysis: str,
    width: int = 440,
    new_page: bool = False,
) -> str:
    FIG_REGISTRY[fig_num] = f"Figura {fig_num} — {title}"
    cls = "figure new-page" if new_page else "figure"
    return f"""
  <div class="{cls}">
    <div class="fig-frame">
      <img src="{img_name}" width="{width}" />
    </div>
    <p class="fig-cap"><b>Figura {fig_num} — {title}.</b> {analysis}</p>
  </div>
"""


def _build_cover_html() -> str:
    return _wrap_html("""
  <table class="cover-header">
    <tr>
      <td style="width: 46pt;">
        <img src="iris-master.svg" width="38" />
      </td>
      <td>
        <p class="cover-inst">Universidade de Brasília (UnB) &bull; Lab Livre &bull; Instituto Eldorado &bull; Softex &bull; MCTI</p>
        <p class="cover-prog">Residência em Inteligência Artificial &mdash; Challenge 2 (Turma 1)</p>
      </td>
    </tr>
  </table>

  <hr class="cover-rule" />

  <p class="cover-kicker">Relatório Técnico &bull; Entrega da Aplicação Funcional End-to-End</p>
  <div class="cover-title">Plataforma Íris</div>
  <div class="cover-subtitle">Arquitetura de Alto Nível, Implantação em Nuvem, Observabilidade e Demonstração Ponta a Ponta</div>

  <p class="abstract-label">Resumo</p>
  <p class="abstract-text">
    Este relatório documenta a consolidação da primeira aplicação funcional ponta a ponta da Plataforma Íris,
    desenvolvida pelo Grupo 3 para apoiar professores da educação básica e especialistas em Atendimento
    Educacional Especializado (AEE) na adaptação cirúrgica de atividades escolares para estudantes com TDAH.
    A solução integra interface web acessível (WCAG 2.1 AA), ingestão multimodal com sanitização local de dados
    pessoais, recuperação científica baseada em 1.881 trechos curados (DUA, MEC e literatura de funções executivas),
    banco vetorial PostgreSQL com pgvector, orquestração sequencial de quatro agentes com auditoria fail-closed,
    logs operacionais sem retenção de PII e tratamento estruturado de erros. Toda a jornada docente foi validada
    em ambiente de produção em nuvem e verificada por 2.017 testes automatizados e auditoria estática Zero-Database.
  </p>

  <table class="meta-grid">
    <tr>
      <td class="meta-key">Equipe (Grupo 3)</td>
      <td class="meta-val">
        Ian Costa Guimarães (<code>@iancostag</code>) &mdash; Cliente híbrido LLM, Agente Extrator Curricular, CI/CD, Docker e deploy.<br/>
        Maria Eduarda (<code>@Madu030</code>) &mdash; Agente Auditor (TRCC), segurança Zero-PII/Zero-Database, voz, Perfil Portátil e Etapa 5.<br/>
        Matheus Rosa (<code>@matheushpr94</code>) &mdash; Corpus científico (1.881 chunks), banco vetorial pgvector, RAG e estudo LLM &times; RAG.<br/>
        Samantha Yumi (<code>@ySamantha</code>) &mdash; Interface docente (Next.js 14 / WCAG 2.1 AA), fluxo em 5 etapas e catálogo de barreiras.<br/>
        Sarah Gleice (<code>@sarahgleice</code>) &mdash; Ingestão multimodal (texto/PDF/DOCX/OCR), decomposição estrutural, PII e Etapa 1.
      </td>
    </tr>
    <tr>
      <td class="meta-key">Aplicação em Produção</td>
      <td class="meta-val">
        Interface Web (Vercel): <code>https://iris-two-tan.vercel.app</code><br/>
        API REST e Healthcheck (Render): <code>https://iris-95ee.onrender.com/api/v1/health</code>
      </td>
    </tr>
    <tr>
      <td class="meta-key">Repositório</td>
      <td class="meta-val"><code>https://github.com/challenge-2-residencia-ia-grupo-3/Iris</code></td>
    </tr>
    <tr>
      <td class="meta-key">Artefatos no Teams</td>
      <td class="meta-val">
        Canal <code>4_Second Challenge</code>: este relatório técnico (<code>semana6_aplicacao_e2e.pdf</code>),
        vídeo demonstrativo HD (<code>demo_aplicacao_e2e.mp4</code>, 1 min 22 s, 1280&times;720) e documentação viva em <code>docs/aplicacao_e2e.md</code>.
      </td>
    </tr>
    <tr>
      <td class="meta-key">Data e Versão</td>
      <td class="meta-val">Dezembro de 2026 &mdash; Release End-to-End (Semanas 1 a 6 integradas)</td>
    </tr>
  </table>
""")


def _build_body_html() -> str:
    sections: list[str] = []

    # SEÇÃO 1
    sections.append("""
  <h1 class="first-section">1. Visão Geral e Cobertura dos Componentes Obrigatórios</h1>
  <p>
    Professores da educação básica dispõem de pouco tempo hábil para adaptar avaliações e listas de exercícios para
    estudantes neurodivergentes. Quando recorrem a modelos de linguagem genéricos sem governança pedagógica,
    surgem dois riscos recorrentes: a simplificação excessiva ou entrega indireta da resposta (fenômeno conhecido
    como <i>efeito muleta</i>) e o envio de dados pessoais de menores a serviços externos em desacordo com a LGPD.
  </p>
  <p>
    A Plataforma Íris endereça esse problema por meio de um fluxo guiado em cinco etapas. O docente informa o
    material escolar, escolhe apenas as barreiras funcionais efetivamente observadas em sala, calibra o nível de
    andaime cognitivo (Níveis 1, 2 ou 3) e revisa lado a lado a sugestão gerada pelo sistema antes de exportar o
    arquivo final. A Tabela 1 resume como cada componente obrigatório desta entrega foi implementado e integrado.
  </p>

  <p class="tbl-cap"><b>Tabela 1</b> &mdash; Mapeamento dos sete componentes obrigatórios na aplicação Íris.</p>
  <table class="booktabs">
    <tr>
      <th style="width: 19%;">Componente</th>
      <th style="width: 57%;">Implementação Integrada (Produção e Ambiente Local)</th>
      <th style="width: 24%;">Módulos / Endpoints</th>
    </tr>
    <tr>
      <td>1. Interface</td>
      <td>Aplicação web Next.js 14 (12 rotas compiladas, App Router, WCAG 2.1 AA validada com axe-core, Alto Contraste e Tema Escuro) com jornada de cinco etapas, revisão lado a lado, exportação PDF/DOCX, Perfil Portátil e histórico docente opcional.</td>
      <td><code>frontend/src/</code><br/><code>iris-two-tan.vercel.app</code></td>
    </tr>
    <tr>
      <td>2. Pipeline RAG</td>
      <td>Recuperação ancorada em 1.881 trechos científicos curados (DUA/CAST, MEC/BNCC e Funções Executivas no TDAH) com filtro estrito por barreira funcional. Opera com Qwen3-Embedding-0.6B e reranker mminilm no Docker (&ge; 4 GB RAM) e BM25 em memória no Render Free (512 MB RAM).</td>
      <td><code>rag/iris-rag/pacote/</code><br/><code>POST /api/v1/rag/search</code></td>
    </tr>
    <tr>
      <td>3. Banco Vetorial</td>
      <td>PostgreSQL 17 com extensão pgvector no Supabase (sa-east-1) em produção e pgvector:pg16 no Docker Compose. Armazena public.iris_trechos (vetores HNSW 768d e 1024d; índice GIN em barreiras) e docente.* sob RLS, mantendo zero tabelas de estudantes.</td>
      <td><code>banco_pg.py</code><br/><code>backend/src/iris/storage/</code></td>
    </tr>
    <tr>
      <td>4. Integração LLM</td>
      <td>Cliente híbrido unificado governado pela ADR-11 (opt-in explícito e sanitização prévia de PII): Anthropic Claude (claude-haiku-5-5 com esforço low e fallback claude-sonnet-5-5), Ollama local (llama3.1:8b), Groq opcional e fallback determinístico fail-closed.</td>
      <td><code>core/llm_client.py</code><br/><code>config.py</code></td>
    </tr>
    <tr>
      <td>5. Multiagente Multimodal</td>
      <td>Ingestão de texto, PDF, DOCX, imagens/scans via Tesseract OCR (por) com métricas de poluição visual e observação docente por voz via faster-whisper em memória. Orquestração sequencial (ADR-12): Extrator &rarr; Estrategista RAG &rarr; Adaptador &harr; Auditor (max_retries = 2).</td>
      <td><code>agents/</code>, <code>parsers/</code>,<br/><code>audio/</code>,<br/><code>POST /api/v1/agents/adapt</code></td>
    </tr>
    <tr>
      <td>6. Logs de Monitoramento</td>
      <td>Logger JSON estruturado Zero-PII e Zero-Retention (iris.operational) em memória com correlação por X-Trace-Id, latência por rota e agente, tokens, TRCC, provedores efetivos e endpoint GET /api/v1/health.</td>
      <td><code>operational_logger.py</code><br/><code>GET /api/v1/health</code></td>
    </tr>
    <tr>
      <td>7. Tratamento de Erros</td>
      <td>Validação preventiva na interface (&lt; 50 caracteres e trava HITL pré-exportação), contratos HTTP estruturados (400, 403, 404, 422 TEXT_TOO_SHORT, 503), bloqueio de termos clínicos (RNF-03), mascaramento de PII e circuit breaker fail-closed sem erro 500.</td>
      <td><code>api/routes/</code><br/><code>privacy_gate.py</code><br/><code>orchestrator.py</code></td>
    </tr>
  </table>
""")

    # SEÇÃO 2
    sections.append("""
  <h1>2. Arquitetura de Alto Nível e Decisões Técnicas</h1>
  <p>
    A solução adota arquitetura desacoplada e <i>stateless</i> em relação a dados de estudantes. A interface
    hospedada na Vercel comunica-se exclusivamente via HTTPS REST (com política CORS restrita) com a API FastAPI
    em execução no Render (ou container Docker local), que coordena o pré-processamento multimodal, o gateway de
    privacidade, o pipeline multiagente, o mecanismo RAG e a persistência restrita no Supabase. A Figura 1 apresenta
    a visão consolidada desses fluxos e a forma como cada marco anterior do desafio se encaixa na arquitetura atual.
  </p>
"""
        + _figure_block(
            1,
            "Arquitetura de alto nível ponta a ponta da Plataforma Íris",
            "e2e_arquitetura_producao.svg",
            "Integração entre interface web (Vercel), API FastAPI com ingestão multimodal e pipeline multiagente (Render/Docker), inferência LLM (Anthropic/Ollama), recuperação científica RAG e banco vetorial PostgreSQL + pgvector (Supabase).",
            width=428,
        )
        + """
  <h2>2.1. Princípios Arquiteturais Consolidados (ADR-01 a ADR-13)</h2>
  <p>
    Quatro decisões estruturantes regem a implementação e são verificadas automaticamente em integração contínua:
  </p>
  <ol>
    <li>
      <b>Zero-Database de estudantes (ADR-01, ADR-10, RNF-01):</b> o backend não utiliza ORM nem mantém tabelas
      para cadastro, nome, CPF ou laudo de alunos. A auditoria estática AST (<code>scripts/audit_zero_database.py</code>)
      confirma no CI que a persistência SQL restringe-se ao corpus científico (<code>public.iris_trechos</code>)
      e ao schema docente opcional (<code>docente.*</code>), validado pelo filtro <code>privacy_gate.py</code>.
    </li>
    <li>
      <b>Privacy by Default em LLMs externos (ADR-11):</b> a variável <code>IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM</code>
      nasce desabilitada no código. Quando habilitada em produção, nenhum enunciado deixa o servidor antes de passar
      por <code>sanitize_pii()</code>, que substitui nomes, CPFs, telefones, e-mails e escolas por marcadores neutros.
    </li>
    <li>
      <b>Orquestração sequencial determinística (ADR-12):</b> em produção, o <code>MultiAgentOrchestrator</code>
      encadeia Extrator Curricular, Estrategista RAG, Adaptador e Auditor com ciclo de auto-correção limitado a
      duas retentativas (<code>max_retries = 2</code>), garantindo previsibilidade de latência e rastreabilidade por questão.
    </li>
    <li>
      <b>Topologia híbrida de produção (ADR-13):</b> para operar com custo zero de infraestrutura no Render Free
      (limite de 512 MB de RAM, insuficiente para carregar PyTorch e modelos de embedding de ~2–3 GB), a API usa
      índice lexical <code>BM25</code> em memória a partir de <code>chunks.jsonl</code>, enquanto o Supabase mantém
      <code>public.iris_trechos</code> com vetores HNSW prontos para ambientes com 4 GB ou mais de RAM (Docker local
      ou Cloud Run) que ativam busca densa <code>Qwen3 + mminilm</code>.
    </li>
  </ol>
""")

    # SEÇÃO 3
    sections.append("""
  <h1>3. Stack Tecnológica</h1>
  <p>
    A escolha das bibliotecas priorizou reprodutibilidade de ambiente (travamento de dependências com <code>uv.lock</code>,
    requisito RNF-11), aderência a padrões de acessibilidade no frontend e compatibilidade tanto com execução local
    containerizada quanto com serviços gerenciados em nuvem. A Tabela 2 consolida as tecnologias por camada.
  </p>

  <p class="tbl-cap"><b>Tabela 2</b> &mdash; Stack tecnológica utilizada na Plataforma Íris.</p>
  <table class="booktabs">
    <tr>
      <th style="width: 21%;">Camada</th>
      <th style="width: 42%;">Tecnologias e Bibliotecas</th>
      <th style="width: 37%;">Papel na Solução</th>
    </tr>
    <tr>
      <td>Frontend e Acessibilidade</td>
      <td>Next.js 14 (App Router), React 18, TypeScript 5.5, Tailwind CSS 3.4, Lucide Icons, axe-core</td>
      <td>Interface docente em cinco etapas e rota <code>/historico</code>, conformidade WCAG 2.1 AA, Alto Contraste e estado em <code>sessionStorage</code>.</td>
    </tr>
    <tr>
      <td>Backend e API</td>
      <td>Python 3.12, FastAPI, Uvicorn, Pydantic v2, uv (<code>pyproject.toml</code> e <code>uv.lock</code>)</td>
      <td>Rotas REST <code>/api/v1/*</code>, cabeçalhos <code>Cache-Control: no-store</code> e <code>X-Trace-Id</code>, CORS restrito e gestão determinística de pacotes.</td>
    </tr>
    <tr>
      <td>Multiagentes e LLMs</td>
      <td><code>MultiAgentOrchestrator</code>, Anthropic Messages API (<code>claude-haiku-5-5</code> / <code>sonnet</code>), Ollama (<code>llama3.1:8b</code>), Groq, fallback fail-closed</td>
      <td>Coordenação de Extrator, Estrategista RAG, Adaptador e Auditor com preservação curricular (TRCC &ge; 95%) e prevenção de efeito muleta.</td>
    </tr>
    <tr>
      <td>RAG e Banco Vetorial</td>
      <td>PostgreSQL 17 + pgvector (Supabase e Docker), psycopg, Qwen3-Embedding-0.6B, mmarco-mMiniLMv2 (mminilm), rank-bm25</td>
      <td>Indexação e consulta de 1.881 chunks científicos (HNSW 768d/1024d em ambientes &ge; 4 GB RAM e BM25 leve em 512 MB RAM).</td>
    </tr>
    <tr>
      <td>Multimodalidade e Exportação</td>
      <td>PyMuPDF, python-docx, pytesseract + Tesseract OCR (por), Pillow, faster-whisper (em memória)</td>
      <td>Ingestão de PDF, DOCX e imagens digitalizadas, análise de poluição visual, transcrição de voz docente e exportação de PDF, DOCX e Perfil Portátil.</td>
    </tr>
    <tr>
      <td>Observabilidade, Segurança e Testes</td>
      <td><code>operational_logger.py</code>, <code>pii_scrubber.py</code>, <code>privacy_gate.py</code>, pytest, Vitest, Testing Library, Playwright, MkDocs Material</td>
      <td>Telemetria Zero-PII, auditoria AST Zero-Database, 2.017 testes automatizados (backend e frontend/WCAG) e portal de documentação.</td>
    </tr>
    <tr>
      <td>Infraestrutura e CI/CD</td>
      <td>Vercel (Hobby), Render (Free Python 3 + uv), Supabase (Free sa-east-1), Docker Compose, GitHub Actions, GitHub Pages</td>
      <td>Deploy contínuo a partir de <code>main</code>, previews em PRs e bloqueio de promoção direta via <code>enforce-pr-source.yml</code> (<code>dev &rarr; main</code>).</td>
    </tr>
  </table>
""")

    # SEÇÃO 4
    sections.append("""
  <h1>4. Observabilidade, Logs Zero-PII e Tratamento de Erros</h1>
  <p>
    Em sistemas educacionais que lidam com materiais escolares, observabilidade exige equilíbrio entre rastreabilidade
    técnica e privacidade estrita. Por essa razão, todo tráfego em <code>/api/v1/*</code> recebe um identificador de
    correlação (<code>X-Trace-Id</code>) e registra eventos JSON exclusivamente em memória no logger
    <code>iris.operational</code>, sem gravar arquivos em disco e filtrando por código qualquer chave de texto,
    nome, CPF ou termo clínico definida em <code>SENSITIVE_PAYLOAD_KEYS</code>.
  </p>

  <h2>4.1. Telemetria Real e Endpoint de Saúde em Produção</h2>
  <p>
    Os trechos abaixo reproduzem a resposta real do healthcheck em produção e eventos emitidos pelo middleware HTTP
    e pelo orquestrador multiagente durante a validação da release:
  </p>
  <pre># Resposta real: GET https://iris-95ee.onrender.com/api/v1/health (X-Trace-Id: 88c126aea736)
{
  "status": "ok",
  "environment": "production",
  "zero_student_database": true,
  "llm_provider": "anthropic",
  "llm_model": "claude-haiku-5-5",
  "external_adaptation_allowed": true,
  "rag_backend": "bm25",
  "total_chunks": 1881
}

# Eventos operacionais (iris.operational — 0 bytes de PII retidos)
{"event": "http_request", "trace_id": "c0d3e10d5b26", "method": "POST",
 "path": "/api/v1/materials/text", "status_code": 200, "latency_ms": 2.3}
{"event": "http_request", "trace_id": "141da053e528", "method": "POST",
 "path": "/api/v1/materials/text", "status_code": 422, "latency_ms": 3.18}
{"event": "agent_execution", "trace_id": "46da3df539e7", "status_code": 200,
 "nivel": 2, "total_questoes": 1, "trcc_mean": 1.0, "aprovadas_auditor": 1,
 "rag_backend": "bm25", "rerank_top1_score": 54.8346, "latency_ms": 330.73}</pre>

  <h2>4.2. Camadas de Tratamento de Erros</h2>
  <p>
    O tratamento de falhas foi estruturado em quatro camadas complementares, da validação preventiva no navegador
    até a degradação controlada no pipeline multiagente (Tabela 3).
  </p>

  <p class="tbl-cap"><b>Tabela 3</b> &mdash; Estratégia de tratamento de erros e contratos de resposta da aplicação.</p>
  <table class="booktabs">
    <tr>
      <th style="width: 24%;">Camada</th>
      <th style="width: 24%;">Contrato / Mecanismo</th>
      <th style="width: 52%;">Comportamento Esperado</th>
    </tr>
    <tr>
      <td>1. Validação na Interface</td>
      <td>Contador de caracteres e trava HITL</td>
      <td>Impede o envio de textos com menos de 50 caracteres na Etapa 1 e bloqueia a exportação PDF/DOCX na Etapa 5 até aprovação docente de todas as questões.</td>
    </tr>
    <tr>
      <td>2. Validação na API</td>
      <td>HTTP 400, 403, 404, 422 e 503 estruturados</td>
      <td>Retorna JSON padronizado com <code>detail</code>, <code>code</code> e <code>field</code> correlacionados por <code>X-Trace-Id</code> (ex.: código <code>TEXT_TOO_SHORT</code> em HTTP 422).</td>
    </tr>
    <tr>
      <td>3. Privacidade e Clínico</td>
      <td><code>sanitize_pii()</code> e <code>privacy_gate.py</code></td>
      <td>Mascara identificadores pessoais na Etapa 1 com pausa de conferência docente e recusa termos diagnósticos ou clínicos no Perfil Portátil e no histórico (RNF-03).</td>
    </tr>
    <tr>
      <td>4. Falha Externa ou Auditoria</td>
      <td>Circuit breaker fail-closed (HTTP 200 + alerta)</td>
      <td>Diante de indisponibilidade de LLM externo ou reprovação recorrente no Auditor, entrega saída determinística com travas intactas e exige revisão humana (<code>requer_revisao_humana: true</code>).</td>
    </tr>
  </table>

  <p>
    Exemplo de rejeição estruturada capturada em produção ao enviar 21 caracteres para <code>POST /api/v1/materials/text</code>
    (<code>X-Trace-Id: 798aaf375923</code>):
  </p>
  <pre>HTTP 422 Unprocessable Content
{
  "detail": {
    "detail": "O material deve conter no mínimo 50 caracteres para permitir a análise pedagógica. Quantidade atual: 21 caracteres.",
    "code": "TEXT_TOO_SHORT",
    "field": "text"
  }
}</pre>

  <h2>4.3. Evidência de Tolerância a Falhas em Produção</h2>
  <div class="tech-note">
    Durante a gravação ao vivo da demonstração em produção (<code>X-Trace-Id: 73c2798f4f29</code>), a API externa
    Anthropic retornou erro de autenticação (<code>HTTP 401: Unauthorized</code>). Em vez de interromper o atendimento
    com <code>HTTP 500</code>, o orquestrador acionou automaticamente o modo de reserva determinístico <i>fail-closed</i>:
    preservou integralmente os invariantes curriculares (verbo BNCC <code>explicar</code> e termos intocáveis),
    recuperou e citou nove fontes reais do RAG (<code>[T1]..[T9]</code>), gerou o exercício em checklist numerada e
    sinalizou revisão docente obrigatória na Etapa 5 antes de liberar a exportação do PDF final.
  </div>
""")

    # SEÇÃO 5
    sections.append("""
  <h1 class="new-page">5. Instruções de Execução e Implantação</h1>
  <p>
    A aplicação pode ser executada integralmente em ambiente local via Docker Compose (incluindo banco vetorial
    <code>pgvector</code>, Tesseract OCR e transcrição por voz), em modo desenvolvimento com <code>uv</code> e
    <code>npm</code>, ou implantada continuamente em nuvem segundo a topologia de produção da ADR-13.
  </p>

  <h2>5.1. Execução Local Completa via Docker Compose (Recomendado)</h2>
  <p>Pré-requisito: Docker com plugin Docker Compose v2.</p>
  <pre>git clone https://github.com/challenge-2-residencia-ia-grupo-3/Iris.git
cd Iris
cp .env.example .env

# Sobe PostgreSQL 16 + pgvector, Backend FastAPI (:8000, com OCR e Voz) e Frontend Next.js (:3000)
make up
make logs    # Acompanha logs operacionais em tempo real
make down    # Encerra os containers com segurança</pre>

  <h2>5.2. Execução Local de Desenvolvimento (uv + npm)</h2>
  <p>Pré-requisitos: Python 3.11+, <code>uv</code> e Node.js 20+.</p>
  <pre># 1. Sincronizar dependências Python travadas (adicione --group rag para Qwen3 + pgvector)
uv sync --frozen

# 2. Iniciar o backend FastAPI na porta 8000
PYTHONPATH=backend/src:rag/iris-rag/pacote uv run --frozen uvicorn iris.main:app \
  --app-dir backend/src --host 127.0.0.1 --port 8000

# 3. Em outro terminal, iniciar o frontend Next.js na porta 3000
cd frontend &amp;&amp; npm ci &amp;&amp; NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000 npm run dev</pre>

  <h2>5.3. Comandos de Verificação Automatizada</h2>
  <pre>uv lock --check                                              # Determinismo de pacotes (RNF-11)
uv run --frozen python scripts/audit_zero_database.py        # Auditoria AST Zero-Database
uv run --frozen python scripts/smoke_check.py --skip-api     # Smoke-check de rotas e métricas
PYTHONPATH=backend/src uv run --frozen pytest backend/tests  # Suíte de testes de backend
cd frontend &amp;&amp; npx tsc --noEmit &amp;&amp; npm test &amp;&amp; npm run build # Tipos, testes WCAG e build Next.js
uv run --frozen mkdocs build --strict                        # Compilação da documentação</pre>

  <h2 style="page-break-before: always; margin-top: 0;">5.4. Implantação Contínua em Nuvem (Topologia de Produção)</h2>
  <p>
    O deploy em produção é disparado automaticamente a cada promoção controlada <code>dev &rarr; main</code>
    (validada pelo workflow <code>enforce-pr-source.yml</code>). A Tabela 4 detalha a configuração de cada camada
    (guia operacional completo em <code>docs/deploy_nuvem.md</code>).
  </p>

  <p class="tbl-cap"><b>Tabela 4</b> &mdash; Configuração dos serviços de produção em nuvem (ADR-13).</p>
  <table class="booktabs">
    <tr>
      <th style="width: 19%;">Serviço</th>
      <th style="width: 43%;">Build e Runtime</th>
      <th style="width: 38%;">Variáveis e Restrições Críticas</th>
    </tr>
    <tr>
      <td>Supabase Free<br/>(<code>sa-east-1</code>)</td>
      <td>PostgreSQL 17 com extensão <code>vector</code>; carga de 1.881 chunks e vetores HNSW via <code>banco_pg.py</code>; RLS habilitado em todas as 5 tabelas sem policies públicas.</td>
      <td>Usar exclusivamente Session Pooler IPv4 (porta 5432) com <code>?sslmode=require</code> em <code>RAG_PG_DSN</code> e <code>IRIS_APP_PG_DSN</code>.</td>
    </tr>
    <tr>
      <td>Render Free<br/>(Backend)</td>
      <td>Branch <code>main</code>, runtime Python 3 + <code>uv</code> (ou <code>./backend/Dockerfile</code> para OCR e voz); pré-geração de <code>chunks.jsonl</code> no build; healthcheck em <code>/api/v1/health</code>.</td>
      <td><code>IRIS_ENV=production</code>, <code>IRIS_LLM_PROVIDER=anthropic</code>, <code>IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true</code>, <code>RAG_BANCO=bm25</code> e CORS restrito ao domínio Vercel.</td>
    </tr>
    <tr>
      <td>Vercel Hobby<br/>(Frontend)</td>
      <td>Branch <code>main</code>, <code>Root Directory: frontend</code>, framework Next.js; previews isolados gerados automaticamente em Pull Requests para <code>dev</code>.</td>
      <td><code>NEXT_PUBLIC_API_BASE_URL=https://iris-95ee.onrender.com</code>. Promoção à produção apenas via Pull Request <code>dev &rarr; main</code>.</td>
    </tr>
  </table>
""")

    # SEÇÃO 6
    sections.append("""
  <h1 class="new-page">6. Demonstração Ponta a Ponta da Jornada do Usuário</h1>
  <p>
    Para evidenciar a integração real de todos os componentes em ambiente publicado, a jornada completa foi executada
    e gravada ao vivo sobre <code>https://iris-two-tan.vercel.app</code> conectada à API no Render e ao banco no
    Supabase. A gravação contínua está disponível no arquivo <code>docs/entregas/demo_aplicacao_e2e.mp4</code>
    (resolução 1280&times;720 HD, duração de 1 min 22 s, codec H.264).
  </p>
  <p>
    O cenário demonstra uma avaliação de Ciências contendo duas questões sobre fotossíntese e respiração celular,
    acompanhada intencionalmente de três identificadores pessoais (escola, nome de estudante e CPF). As Figuras 2 a 9
    documentam cada etapa, da validação inicial ao download do arquivo PDF adaptado e à inspeção dos logs sem PII.
  </p>
"""
        + _figure_block(
            2,
            "Tela inicial em produção na Vercel com controles de acessibilidade",
            "e2e_01_login.png",
            "Interface WCAG 2.1 AA oferecendo alternância imediata de Alto Contraste e Tema Escuro, login docente opcional via Supabase e acesso pelo Modo Convidado em memória (Zero-Database).",
            width=392,
        )
        + _figure_block(
            3,
            "Etapa 1 — Ingestão textual, validação preventiva e sanitização local de PII",
            "e2e_02_etapa1_pii.png",
            "Após o bloqueio preventivo de texto curto (&lt; 50 caracteres), o módulo sanitize_pii() detectou e substituiu automaticamente três dados pessoais ([ESCOLA], [ESTUDANTE] e [CPF]) e decompôs o enunciado em duas questões numeradas antes de qualquer envio à IA.",
            width=392,
        )
        + _figure_block(
            4,
            "Etapa 2 — Seleção cirúrgica de barreiras funcionais, voz e Perfil Portátil",
            "e2e_03_etapa2_perfil.png",
            "Ativação granular de apenas duas barreiras atômicas (Múltiplos comandos na mesma questão e Perda de dados intermediários em etapas), preservando autonomia nas demais dimensões. A tela integra também a entrada multimodal de Observação por Voz (faster-whisper) e o Perfil Pedagógico Portátil.",
            width=418,
            new_page=True,
        )
        + _figure_block(
            5,
            "Etapa 3 — Calibragem do andaime cognitivo (N1–N3) e travas curriculares",
            "e2e_04_etapa3_travas.png",
            "Configuração do Nível 2 (Moderado — Fragmentação e Checklists) com extração automática das Travas Curriculares Inegociáveis, impedindo redução do rigor conceitual ou entrega de respostas.",
            width=418,
        )
        + _figure_block(
            6,
            "Etapa 4 — Execução multiagente com recuperação RAG e auditoria expansível",
            "e2e_05_etapa4_agentes.png",
            "Resultado adaptado em lista de verificação numerada com verbos em destaque, acompanhado da telemetria expansível por agente: Extrator Curricular (95 ms, verbo BNCC explicar e termos intocáveis preservados), Estrategista RAG (bm25 com nove fontes científicas citadas [T1]..[T9]) e alerta fail-closed de conferência docente.",
            width=418,
            new_page=True,
        )
        + _figure_block(
            7,
            "Etapa 5 — Revisão lado a lado (Human-in-the-Loop) e prévia do estudante",
            "e2e_06_etapa5_revisao.png",
            "Comparação direta entre enunciado original e texto adaptado editável em tempo real, com prévia 'Como o aluno verá' e bloqueio da exportação enquanto o docente não homologar cada questão.",
            width=418,
        )
        + _figure_block(
            8,
            "Etapa 5 — Homologação final, justificativa DUA II e exportação PDF/DOCX",
            "e2e_07_etapa5_exportacao.png",
            "Justificativa pedagógica ancorada no DUA II, indicação de 2 de 2 questões aprovadas e liberação dos botões de exportação, gerando ao vivo o arquivo atividade-adaptada.pdf (89,8 KB) e opção em DOCX.",
            width=418,
            new_page=True,
        )
        + _figure_block(
            9,
            "Painel consolidado de observabilidade, contrato HTTP 422 e log Zero-PII",
            "e2e_08_observabilidade.png",
            "Evidências correlacionadas da mesma sessão em produção: resposta de GET /api/v1/health (total_chunks: 1881, supabase_db_online: true), rejeição estruturada HTTP 422 (TEXT_TOO_SHORT) e registro agent_execution em iris.operational sem retenção de PII (pii_retained_in_log: false).",
            width=418,
        )
    )

    # SEÇÃO 7
    sections.append("""
  <h1 class="new-page">7. Evidência de Integração das Entregas Anteriores</h1>
  <p>
    A aplicação ponta a ponta não substitui os artefatos das etapas anteriores: cada entrega das Semanas 1 a 5
    opera como camada ativa dentro do fluxo de produção atual. A Tabela 5 rastreia essa integração.
  </p>

  <p class="tbl-cap"><b>Tabela 5</b> &mdash; Rastreabilidade das entregas anteriores (Semanas 1 a 5) na aplicação E2E.</p>
  <table class="booktabs">
    <tr>
      <th style="width: 19%;">Marco Anterior</th>
      <th style="width: 31%;">Artefatos Consolidados</th>
      <th style="width: 50%;">Atuação Integrada na Aplicação End-to-End</th>
    </tr>
    <tr>
      <td>Semana 1<br/>CBL, LGPD e Requisitos</td>
      <td><code>docs/cbl.md</code>, <code>requisitos_*.md</code>, <code>tdah_caracteristicas_funcionais.json</code>, <code>security/</code></td>
      <td>Fornece o catálogo SSOT exibido na Etapa 2, o gateway local de sanitização de PII na Etapa 1, o bloqueio clínico (RNF-03) e a auditoria AST Zero-Database no CI.</td>
    </tr>
    <tr>
      <td>Semanas 2 e 3<br/>RAG, pgvector e LLM &times; RAG</td>
      <td><code>rag/iris-rag/</code>, <code>public.iris_trechos</code> (Supabase), <code>docs/rag/relatorio.md</code>, <code>semana3/relatorio.md</code></td>
      <td>Abastece o Agente Estrategista na Etapa 4 com 1.881 chunks científicos (DUA, MEC e TDAH), produzindo diretivas citadas <code>[T1]..[Tn]</code> e justificativas DUA na Etapa 5.</td>
    </tr>
    <tr>
      <td>Semana 4<br/>Sistema Multiagentes</td>
      <td><code>backend/src/iris/agents/</code>, <code>docs/sistema_multiagentes.md</code>, <code>semana4_sistema_multiagentes.pdf</code></td>
      <td>Executa a orquestração sequencial Extrator &rarr; Estrategista RAG &rarr; Adaptador &harr; Auditor em <code>POST /api/v1/agents/adapt</code> com telemetria expansível por questão.</td>
    </tr>
    <tr>
      <td>Semana 5<br/>Multimodalidade</td>
      <td><code>backend/src/iris/parsers/</code>, <code>backend/src/iris/audio/</code>, <code>VoiceObservation.tsx</code></td>
      <td>Habilita envio de provas digitalizadas e imagens via Tesseract OCR (por) com análise de poluição visual na Etapa 1 e ditado docente por voz via faster-whisper na Etapa 2.</td>
    </tr>
    <tr>
      <td>Entrega Atual<br/>Aplicação E2E e Nuvem</td>
      <td><code>frontend/</code>, <code>deploy_nuvem.md</code>, <code>aplicacao_e2e.md</code>, <code>semana6_aplicacao_e2e.pdf</code>, <code>demo_aplicacao_e2e.mp4</code></td>
      <td>Conecta todas as camadas na jornada docente de cinco etapas (mais histórico, exportação PDF/DOCX e Perfil Portátil) em deploy contínuo Vercel, Render e Supabase.</td>
    </tr>
  </table>
""")

    # SEÇÃO 8
    sections.append("""
  <h1 class="new-page">8. Estabilidade da Release, Métricas Finais e Limitações</h1>
  <p>
    A estabilidade da aplicação foi validada por suítes automatizadas de backend, frontend, acessibilidade e
    integridade de privacidade, além da bateria quantitativa documentada em <code>docs/metricas_finais.md</code>.
    A Tabela 6 resume os resultados objetivos da verificação da release.
  </p>

  <p class="tbl-cap"><b>Tabela 6</b> &mdash; Síntese da verificação automatizada da release End-to-End.</p>
  <table class="booktabs">
    <tr>
      <th style="width: 34%;">Verificação / Indicador</th>
      <th style="width: 24%;">Resultado Medido</th>
      <th style="width: 42%;">Escopo e Comando de Reprodução</th>
    </tr>
    <tr>
      <td>Suíte de testes de backend</td>
      <td>1.678 aprovados (+ 333 subtestes)</td>
      <td>Rotas FastAPI, agentes, RAG, PII, exportação e regras curriculares (<code>pytest backend/tests</code>).</td>
    </tr>
    <tr>
      <td>Suíte de frontend e acessibilidade</td>
      <td>339 aprovados (0 violações WCAG)</td>
      <td>Fluxo das 5 etapas, contratos de UI e auditoria <code>axe-core</code> (<code>npm test</code> em <code>frontend/</code>).</td>
    </tr>
    <tr>
      <td>Auditoria estática Zero-Database</td>
      <td>0 violações (98 arquivos AST)</td>
      <td>Garantia de ausência de ORM, cookies de sessão ou tabelas de alunos (<code>scripts/audit_zero_database.py</code>).</td>
    </tr>
    <tr>
      <td>Build de produção e documentação</td>
      <td>12/12 rotas Next.js; 0 erros</td>
      <td><code>npx tsc --noEmit</code>, <code>npm run build</code>, <code>uv lock --check</code> e <code>mkdocs build --strict</code>.</td>
    </tr>
    <tr>
      <td>Corpus científico RAG ativo</td>
      <td>1.881 chunks indexados</td>
      <td>Confirmado via <code>GET /api/v1/health</code> em produção e <code>scripts/smoke_check.py</code>.</td>
    </tr>
  </table>

  <h2>8.1. Métricas Quantitativas (RNF-04 a RNF-08)</h2>
  <p>
    Na bateria consolidada de requisitos não funcionais (<code>docs/metricas_finais.md</code>), dois indicadores
    encontram-se plenamente conformes na saída de reserva determinística: <b>RNF-04</b> registrou TRCC igual a
    <code>1,00</code> em todas as 90 execuções do Golden Benchmark (30 questões &times; 3 níveis), e <b>RNF-05</b>
    obteve redução estatisticamente significativa do comprimento médio de frase (<code>&Delta;ASL = &minus;5,5</code>
    palavras/frase no Nível 2 e <code>&minus;8,36</code> no Nível 3, com IC 95% via bootstrap).
  </p>
  <p>
    Por transparência metodológica, três metas permanecem não conformes e registradas como pontos de evolução:
    em <b>RNF-06</b>, a fidelidade atingiu <code>0,95</code> com Claude Opus e <code>0,905</code> com Haiku, porém
    a precisão de contexto máxima medida foi <code>0,326</code> (<code>qwen3+rerank50</code>, limitada pelo teto
    <code>0,821</code> do gabarito atual); em <b>RNF-07</b> e <b>RNF-08</b>, o ciclo completo de cinco questões em
    modelo local <code>ollama/llama3.1:8b</code> excedeu os limites de latência e consumo de tokens
    (<code>31,5k–31,9k</code> tokens frente à meta de <code>8.000</code>).
  </p>

  <h2>8.2. Limitações Explícitas e Pacote de Entrega</h2>
  <ul>
    <li>
      <b>Restrição de memória no plano gratuito (512 MB RAM):</b> a instância gratuita do Render executa busca
      lexical <code>BM25</code> em memória sem binários nativos de OCR/Whisper; a busca vetorial densa
      (<code>pgvector + Qwen3 + mminilm</code>) e a ingestão OCR/voz completas ficam disponíveis via Docker Compose
      (<code>make up</code>) ou em servidor nuvem com 4 GB ou mais de RAM.
    </li>
    <li>
      <b>Escopo ético e pedagógico:</b> a Plataforma Íris não realiza diagnóstico clínico, não emite laudos e não
      substitui profissionais de saúde ou AEE. Toda adaptação exige revisão e homologação docente obrigatória (HITL).
    </li>
    <li>
      <b>Artefatos entregues no canal <code>4_Second Challenge</code> (Teams):</b> este relatório técnico em PDF
      (<code>docs/entregas/semana6_aplicacao_e2e.pdf</code>), o vídeo demonstrativo HD em produção
      (<code>docs/entregas/demo_aplicacao_e2e.mp4</code>) e a documentação sincronizada em
      <code>docs/aplicacao_e2e.md</code>.
    </li>
  </ul>
""")

    return _wrap_html("\n".join(sections))


def _render_flow_to_pdf(
    html: str,
    css: str,
    archive: pymupdf.Archive,
    out_path: Path,
    start_page_num: int = 1,
) -> tuple[int, list[tuple[int, str, int]], list[tuple[str, int]]]:
    """Renderiza HTML contínuo em páginas A4 e registra posições de títulos e figuras."""
    mediabox = pymupdf.paper_rect("a4")
    where = pymupdf.Rect(MARGIN_X, MARGIN_TOP, mediabox.width - MARGIN_X, mediabox.height - MARGIN_BOTTOM)
    story = pymupdf.Story(html=html, user_css=css, archive=archive)

    headings: list[tuple[int, str, int]] = []
    figures: list[tuple[str, int]] = []
    seen_headings: set[tuple[int, str]] = set()
    seen_figures: set[str] = set()

    writer = pymupdf.DocumentWriter(str(out_path))
    page_offset = 0
    more = True
    while more:
        current_page = start_page_num + page_offset

        def recorder(el: pymupdf.ElementPosition) -> None:
            if not (el.open_close & 1):
                return
            if el.heading in (1, 2) and el.text:
                key = (el.heading, el.text.strip())
                if key not in seen_headings:
                    seen_headings.add(key)
                    headings.append((el.heading, el.text.strip(), current_page))

        dev = writer.begin_page(mediabox)
        more, _ = story.place(where)
        story.element_positions(recorder, {"page": current_page})
        story.draw(dev, None)
        writer.end_page()
        page_offset += 1

    writer.close()

    # Extrair páginas exatas das figuras usando o número da figura e o título exato em FIG_REGISTRY
    import re

    fig_num_re = re.compile(r"^Figura\s+(\d+)\s+[—–-]")
    with pymupdf.open(out_path) as doc:
        for idx, page in enumerate(doc):
            pg_num = start_page_num + idx
            for block in page.get_text("blocks"):
                joined = " ".join(str(block[4]).split())
                m = fig_num_re.match(joined)
                if m:
                    fnum = int(m.group(1))
                    title_part = FIG_REGISTRY.get(fnum, joined.split(".", 1)[0].strip())
                    if title_part not in seen_figures:
                        seen_figures.add(title_part)
                        figures.append((title_part, pg_num))

    return page_offset, headings, figures


def _build_toc_html(
    headings: list[tuple[int, str, int]],
    figures: list[tuple[str, int]],
) -> str:
    rows: list[str] = []
    for level, title, pg in headings:
        cls = "toc-h1" if level == 1 else "toc-h2"
        rows.append(
            f'<tr><td class="{cls}">{title}</td><td class="toc-pg">{pg}</td></tr>'
        )

    fig_rows: list[str] = []
    for title, pg in figures:
        fig_rows.append(
            f'<tr><td class="toc-fig">{title}</td><td class="toc-pg">{pg}</td></tr>'
        )

    return _wrap_html(f"""
  <div class="toc-title">Sumário</div>
  <table class="toc-table">
    {''.join(rows)}
  </table>

  <div class="toc-subtitle">Lista de Figuras</div>
  <table class="toc-table">
    {''.join(fig_rows)}
  </table>
""")


def _stamp_chrome_metadata_and_outline(
    pdf_path: Path,
    headings: list[tuple[int, str, int]],
) -> int:
    doc = pymupdf.open(pdf_path)
    doc.set_metadata(
        {
            "title": "Plataforma Íris — Relatório Técnico da Aplicação Funcional End-to-End",
            "author": "Grupo 3 (Turma 1) — Residência em IA UnB / Lab Livre / Eldorado / Softex / MCTI",
            "subject": "Documentação Técnica, Arquitetura em Nuvem, Observabilidade e Demonstração Ponta a Ponta",
            "keywords": "Iris, TDAH, RAG, pgvector, Multiagentes, WCAG, LGPD, Zero-Database, FastAPI, Next.js",
            "creator": "scripts/gerar_pdf_aplicacao_e2e.py (PyMuPDF)",
        }
    )

    total = len(doc)
    for idx, page in enumerate(doc, start=1):
        w = page.rect.width
        h = page.rect.height
        # Capa (página 1) permanece limpa sem cabeçalho corrente nem rodapé de paginação
        if idx == 1:
            continue

        header_left = "Plataforma Íris — Relatório Técnico End-to-End"
        header_right = "Challenge 2 • Grupo 3"
        hr_w = pymupdf.get_text_length(header_right, fontname="helv", fontsize=7.5)

        page.insert_text(
            pymupdf.Point(MARGIN_X, 34),
            header_left,
            fontsize=7.5,
            fontname="helv",
            color=(0.35, 0.42, 0.44),
        )
        page.insert_text(
            pymupdf.Point(w - MARGIN_X - hr_w, 34),
            header_right,
            fontsize=7.5,
            fontname="helv",
            color=(0.35, 0.42, 0.44),
        )
        page.draw_line(
            pymupdf.Point(MARGIN_X, 40),
            pymupdf.Point(w - MARGIN_X, 40),
            color=(0.82, 0.86, 0.87),
            width=0.5,
        )

        page.draw_line(
            pymupdf.Point(MARGIN_X, h - 40),
            pymupdf.Point(w - MARGIN_X, h - 40),
            color=(0.82, 0.86, 0.87),
            width=0.5,
        )
        page.insert_text(
            pymupdf.Point(MARGIN_X, h - 27),
            "RES IA ELD UNB — Turma 1 • Canal 4_Second Challenge",
            fontsize=7.5,
            fontname="helv",
            color=(0.35, 0.42, 0.44),
        )
        pg_label = f"{idx} / {total}"
        pg_w = pymupdf.get_text_length(pg_label, fontname="helv", fontsize=7.5)
        page.insert_text(
            pymupdf.Point(w - MARGIN_X - pg_w, h - 27),
            pg_label,
            fontsize=7.5,
            fontname="helv",
            color=(0.35, 0.42, 0.44),
        )

    # Bookmarks navegáveis (PDF Outline)
    toc_outline: list[list[int | str]] = [[1, "Capa e Resumo", 1], [1, "Sumário", 2]]
    for level, title, pg in headings:
        toc_outline.append([level, title, pg])
    doc.set_toc(toc_outline)

    temp_path = pdf_path.with_suffix(".stamped.pdf")
    doc.save(temp_path, garbage=4, deflate=True)
    doc.close()
    temp_path.replace(pdf_path)
    return total


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    archive, font_css = _build_archive_and_font_css()
    full_css = f"{font_css}\n{BASE_CSS}"

    cover_html = _build_cover_html()
    body_html = _build_body_html()

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        cover_pdf = tmp / "cover.pdf"
        toc_pdf = tmp / "toc.pdf"
        body_pdf = tmp / "body.pdf"

        # 1. Capa (página 1)
        cover_pages, _, _ = _render_flow_to_pdf(cover_html, full_css, archive, cover_pdf, start_page_num=1)
        if cover_pages != 1:
            raise RuntimeError(f"A folha de rosto ocupou {cover_pages} páginas (esperado: 1).")

        # 2. Passagem 1 (dry-run assumindo Sumário de 1 página => corpo inicia na página 3)
        body_pages, headings, figures = _render_flow_to_pdf(
            body_html, full_css, archive, body_pdf, start_page_num=3
        )

        # 3. Renderiza Sumário e verifica se coube em 1 página; se ocupar 2, recalcula páginas
        toc_html = _build_toc_html(headings, figures)
        toc_pages, _, _ = _render_flow_to_pdf(toc_html, full_css, archive, toc_pdf, start_page_num=2)
        if toc_pages != 1:
            body_start = 1 + toc_pages + 1
            body_pages, headings, figures = _render_flow_to_pdf(
                body_html, full_css, archive, body_pdf, start_page_num=body_start
            )
            toc_html = _build_toc_html(headings, figures)
            toc_pages, _, _ = _render_flow_to_pdf(toc_html, full_css, archive, toc_pdf, start_page_num=2)

        # 4. Mescla Capa + Sumário + Corpo
        merged = pymupdf.open()
        for part in (cover_pdf, toc_pdf, body_pdf):
            with pymupdf.open(part) as pdoc:
                merged.insert_pdf(pdoc)
        merged.save(OUT_PDF, garbage=4, deflate=True)
        merged.close()

    total_pages = _stamp_chrome_metadata_and_outline(OUT_PDF, headings)
    print(
        f"PDF gerado com sucesso: {OUT_PDF} "
        f"({total_pages} páginas, {OUT_PDF.stat().st_size} bytes, "
        f"{len(headings)} seções no sumário, {len(figures)} figuras)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
