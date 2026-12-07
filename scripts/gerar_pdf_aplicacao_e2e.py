#!/usr/bin/env python3
"""Gera o PDF oficial de entrega da Aplicação Funcional End-to-End (Plataforma Íris).

Uso:
    uv run --frozen python scripts/gerar_pdf_aplicacao_e2e.py
"""
from __future__ import annotations

import tempfile
from pathlib import Path

import pymupdf

REPO_ROOT = Path(__file__).resolve().parent.parent
FIG_DIR = REPO_ROOT / "docs" / "figuras"
OUT_DIR = REPO_ROOT / "docs" / "entregas"
OUT_PDF = OUT_DIR / "semana6_aplicacao_e2e.pdf"

CSS = """
body {
    font-family: Helvetica, Arial, sans-serif;
    font-size: 8.6pt;
    line-height: 1.36;
    color: #132325;
}
.hero {
    background-color: #143d40;
    color: #ffffff;
    padding: 8.5pt 12pt;
    margin-bottom: 5pt;
}
.hero-kicker {
    font-size: 7.2pt;
    color: #9ec5c7;
    font-weight: bold;
    margin-bottom: 2pt;
}
.hero-title {
    font-size: 14.2pt;
    font-weight: bold;
    color: #ffffff;
    margin: 0 0 2.5pt 0;
}
.hero-sub {
    font-size: 8.2pt;
    color: #edf2f2;
    margin: 0;
}
.meta-box {
    background-color: #eef3f3;
    border: 0.7pt solid #cbd5e1;
    padding: 4.5pt 8pt;
    margin-bottom: 5pt;
    font-size: 7.5pt;
    line-height: 1.32;
}
.exec-box {
    background-color: #f4f9f8;
    border-left: 3pt solid #143d40;
    border-top: 0.5pt solid #d8e5e5;
    border-right: 0.5pt solid #d8e5e5;
    border-bottom: 0.5pt solid #d8e5e5;
    padding: 5pt 8pt;
    margin-bottom: 5pt;
    font-size: 7.9pt;
    line-height: 1.32;
}
h1 {
    font-size: 10.6pt;
    font-weight: bold;
    color: #143d40;
    border-bottom: 1.2pt solid #143d40;
    padding-bottom: 2pt;
    margin: 5pt 0 3.5pt 0;
}
h2 {
    font-size: 9.3pt;
    font-weight: bold;
    color: #1d4e52;
    margin: 6.5pt 0 3pt 0;
}
p {
    margin: 0 0 4.5pt 0;
    text-align: left;
}
ul {
    margin: 2.5pt 0 5pt 14pt;
    padding: 0;
}
li {
    margin-bottom: 2.5pt;
}
table {
    width: 100%;
    border-collapse: collapse;
    margin: 2.5pt 0 4.5pt 0;
    font-size: 7.45pt;
    line-height: 1.24;
}
th {
    background-color: #143d40;
    color: #ffffff;
    text-align: left;
    padding: 2.6pt 4.5pt;
    border: 0.5pt solid #143d40;
    font-weight: bold;
}
td {
    padding: 2.3pt 4.5pt;
    border: 0.5pt solid #cbd5e1;
    vertical-align: top;
}
tr.alt td {
    background-color: #f6f9f9;
}
code {
    font-family: Courier, monospace;
    font-size: 7.5pt;
    background-color: #eef3f3;
    color: #143d40;
}
pre {
    font-family: Courier, monospace;
    font-size: 6.8pt;
    line-height: 1.3;
    background-color: #f4f7f7;
    border: 0.6pt solid #cbd5e1;
    border-left: 2.6pt solid #143d40;
    padding: 5pt 7pt;
    margin: 3pt 0 5.5pt 0;
    white-space: pre-wrap;
    color: #132325;
}
.callout {
    background-color: #f0f7f6;
    border-left: 3pt solid #156f4e;
    padding: 5.5pt 9pt;
    margin: 5pt 0 5pt 0;
    font-size: 8.1pt;
    line-height: 1.35;
}
.callout-warn {
    background-color: #fffbeb;
    border-left: 3pt solid #b45309;
    padding: 5.5pt 9pt;
    margin: 4.5pt 0 5.5pt 0;
    font-size: 8pt;
    line-height: 1.34;
}
.fig-box {
    text-align: center;
    margin: 4pt 0 6pt 0;
}
.fig-cap {
    font-size: 7.6pt;
    color: #4b6163;
    text-align: center;
    margin-top: 2.5pt;
    font-style: italic;
}
.shot-card {
    border: 0.75pt solid #cbd5e1;
    background-color: #f9fbfb;
    padding: 6pt 8pt;
    margin: 5pt 0 7pt 0;
}
.shot-hdr {
    font-size: 8.8pt;
    font-weight: bold;
    color: #143d40;
    border-bottom: 0.5pt solid #dce6e6;
    padding-bottom: 2.5pt;
    margin: 0 0 5pt 0;
}
.shot-img-wrap {
    text-align: center;
    margin: 0 0 4.5pt 0;
}
.shot-desc {
    font-size: 7.8pt;
    color: #27373a;
    line-height: 1.35;
    margin: 0;
}
.kpi-table td {
    text-align: center;
    background-color: #f0f7f6;
    border: 0.7pt solid #a7d4c4;
    padding: 5.5pt 4pt;
}
.kpi-val {
    font-size: 12.4pt;
    font-weight: bold;
    color: #143d40;
}
.kpi-lbl {
    font-size: 7.4pt;
    color: #334155;
}
"""


def _wrap_page(body_html: str) -> str:
    return f"<html><head><meta charset='utf-8'></head><body>{body_html}</body></html>"


def _shot_card(title: str, img_name: str, flow_summary: str, width: int = 415) -> str:
    return f"""
  <div class="shot-card">
    <div class="shot-hdr">{title}</div>
    <div class="shot-img-wrap">
      <img src="{img_name}" width="{width}" />
    </div>
    <p class="shot-desc">{flow_summary}</p>
  </div>
"""


def _build_pages() -> list[str]:
    page1 = _wrap_page("""
  <div class="hero">
    <div class="hero-kicker">RESIDÊNCIA EM IA — CHALLENGE 2 • UNB • LAB LIVRE • ELDORADO • SOFTEX • MCTI</div>
    <div class="hero-title">Plataforma Íris — Aplicação Funcional End-to-End</div>
    <div class="hero-sub">Documentação Técnica, Arquitetura em Nuvem, Observabilidade e Demonstração Ponta a Ponta em Produção</div>
  </div>

  <div class="meta-box">
    <b>Equipe:</b> Grupo 3 (Turma 1) &nbsp;|&nbsp;
    <b>Repositório:</b> <code>challenge-2-residencia-ia-grupo-3/Iris</code> &nbsp;|&nbsp;
    <b>Teams (<code>4_Second Challenge</code>):</b> <code>semana6_aplicacao_e2e.pdf</code> + <code>demo_aplicacao_e2e.mp4</code><br/>
    <b>Frontend:</b> <code>https://iris-two-tan.vercel.app</code> &nbsp;|&nbsp;
    <b>API Health:</b> <code>https://iris-95ee.onrender.com/api/v1/health</code>
  </div>

  <div class="exec-box">
    <b>Sumário Executivo:</b> Professores e especialistas AEE enfrentam sobrecarga ao adaptar atividades para estudantes com <b>TDAH</b>, enquanto LLMs genéricos causam <i>efeito muleta</i> e expõem dados de menores. A <b>Plataforma Íris</b> resolve esse problema em <b>5 etapas</b> com adaptação <b>cirúrgica</b> por barreira funcional, travas curriculares (<b>TRCC &ge; 95%</b>), RAG científico (<b>1.881 chunks</b>), multiagentes multimodais e arquitetura <b>Zero-Database</b> (LGPD).
  </div>

  <h1>1. Integrantes da Equipe (Grupo 3)</h1>
  <table>
    <tr>
      <th style="width:23%;">Integrante</th>
      <th style="width:15%;">GitHub</th>
      <th style="width:62%;">Responsabilidade Técnica na Solução End-to-End</th>
    </tr>
    <tr>
      <td><b>Ian Costa Guimarães</b></td>
      <td><code>@iancostag</code></td>
      <td>Cliente híbrido LLM (Anthropic/Ollama/Groq), Agente Extrator Curricular, CI/CD, Docker e deploy em nuvem.</td>
    </tr>
    <tr class="alt">
      <td><b>Maria Eduarda</b></td>
      <td><code>@Madu030</code></td>
      <td>Agente Auditor (TRCC), segurança Zero-PII/Zero-Database, voz, Perfil Portátil, Etapa 5 e avaliação empírica.</td>
    </tr>
    <tr>
      <td><b>Matheus Rosa</b></td>
      <td><code>@matheushpr94</code></td>
      <td>Corpus científico (1.881 chunks DUA/MEC/TDAH), banco vetorial <code>pgvector</code>, RAG e estudo LLM &times; RAG.</td>
    </tr>
    <tr class="alt">
      <td><b>Samantha Yumi</b></td>
      <td><code>@ySamantha</code></td>
      <td>Interface docente acessível (Next.js 14 / WCAG 2.1 AA), fluxo de 5 etapas, catálogo de barreiras e engajamento.</td>
    </tr>
    <tr>
      <td><b>Sarah Gleice</b></td>
      <td><code>@sarahgleice</code></td>
      <td>Ingestão multimodal (texto/PDF/DOCX/OCR), decomposição estrutural, sanitização PII e UI da Etapa 1.</td>
    </tr>
  </table>

  <h1>2. Cobertura dos 7 Componentes Obrigatórios</h1>
  <table>
    <tr>
      <th style="width:19%;">Componente</th>
      <th style="width:57%;">Implementação Integrada na Aplicação (Produção &amp; Local)</th>
      <th style="width:24%;">Módulo / Endpoint</th>
    </tr>
    <tr>
      <td><b>1. Interface</b></td>
      <td>Next.js 14 (12 rotas, WCAG 2.1 AA / <code>axe-core</code>, Alto Contraste), 5 etapas, revisão lado a lado, PDF/DOCX e <code>/historico</code>.</td>
      <td><code>frontend/src/</code></td>
    </tr>
    <tr class="alt">
      <td><b>2. Pipeline RAG</b></td>
      <td><b>1.881 chunks</b> (DUA/MEC/TDAH) com filtro estrito por barreira: <code>Qwen3 + mminilm</code> no Docker (&ge;4 GB RAM) e <code>BM25</code> no Render Free (512 MB RAM).</td>
      <td><code>rag/iris-rag/</code><br/><code>/api/v1/rag/search</code></td>
    </tr>
    <tr>
      <td><b>3. Banco Vetorial</b></td>
      <td><b>PostgreSQL 17 + pgvector</b> (Supabase <code>sa-east-1</code>, RLS): <code>public.iris_trechos</code> (HNSW 768d/1024d) + <code>docente.*</code> (0 tabelas de estudantes).</td>
      <td><code>banco_pg.py</code><br/><code>iris/storage/</code></td>
    </tr>
    <tr class="alt">
      <td><b>4. Integração LLM</b></td>
      <td>Cliente híbrido com opt-in LGPD (<code>ADR-11</code>): <b>Anthropic Claude</b> (<code>claude-haiku-5-5</code>), <b>Ollama</b> local, Groq e fallback determinístico <i>fail-closed</i>.</td>
      <td><code>core/llm_client.py</code></td>
    </tr>
    <tr>
      <td><b>5. Multiagente Multimodal</b></td>
      <td>Texto, PDF/DOCX, <b>Tesseract OCR</b> e voz (<b><code>faster-whisper</code></b>). Pipeline (<code>ADR-12</code>): Extrator &rarr; Estrategista RAG &rarr; Adaptador &harr; Auditor.</td>
      <td><code>agents/</code>, <code>parsers/</code>,<br/><code>/api/v1/agents/adapt</code></td>
    </tr>
    <tr class="alt">
      <td><b>6. Logs de Monitoramento</b></td>
      <td>Logger JSON <b>Zero-PII / Zero-Retention</b> (<code>iris.operational</code>) em memória com <code>X-Trace-Id</code>, latência, tokens, TRCC e <code>/api/v1/health</code>.</td>
      <td><code>operational_logger.py</code></td>
    </tr>
    <tr>
      <td><b>7. Tratamento de Erros</b></td>
      <td>Validação preventiva na UI, contratos HTTP <code>400/403/404/422/503</code>, bloqueio clínico (<code>RNF-03</code>), PII scrubber e fallback <i>fail-closed</i> (sem erro 500).</td>
      <td><code>api/routes/</code><br/><code>privacy_gate.py</code></td>
    </tr>
  </table>
""")

    page2 = _wrap_page("""
  <h1>3. Arquitetura de Alto Nível da Solução</h1>
  <p>
    A arquitetura desacopla interface web (Vercel), API FastAPI e orquestração multiagente (Render / Docker), inferência LLM (Anthropic / Ollama)
    e banco vetorial (Supabase PostgreSQL 17 + <code>pgvector</code>), assegurando privacidade desde a origem (<code>ADR-01</code> a <code>ADR-13</code>).
    No plano gratuito do Render (512 MB RAM), a busca utiliza <code>BM25</code> em memória enquanto o Supabase mantém os vetores HNSW prontos para nós &ge; 4 GB RAM.
  </p>
  <div class="fig-box">
    <img src="e2e_arquitetura_producao.svg" width="485" />
    <div class="fig-cap">Figura 1 — Arquitetura ponta a ponta da plataforma Íris integrando interface, multimodalidade, multiagentes, RAG, banco vetorial e observabilidade.</div>
  </div>

  <h1>4. Stack Tecnológica Utilizada</h1>
  <table>
    <tr>
      <th style="width:20%;">Camada</th>
      <th style="width:43%;">Tecnologias e Bibliotecas</th>
      <th style="width:37%;">Papel Arquitetural</th>
    </tr>
    <tr>
      <td><b>Frontend &amp; A11y</b></td>
      <td>Next.js 14 (App Router), React 18, TypeScript 5.5, Tailwind CSS 3.4, Lucide Icons, <code>axe-core</code></td>
      <td>Jornada docente em 5 etapas + <code>/historico</code>, WCAG 2.1 AA, Alto Contraste e estado <i>stateless</i> em <code>sessionStorage</code>.</td>
    </tr>
    <tr class="alt">
      <td><b>Backend &amp; API</b></td>
      <td>Python 3.12, FastAPI, Uvicorn, Pydantic v2, <code>uv</code> (<code>pyproject.toml</code> + <code>uv.lock</code>)</td>
      <td>Rotas REST <code>/api/v1/*</code>, headers <code>Cache-Control: no-store</code> + <code>X-Trace-Id</code>, CORS restrito e build determinístico (<code>RNF-11</code>).</td>
    </tr>
    <tr>
      <td><b>Multiagentes &amp; LLM</b></td>
      <td><code>MultiAgentOrchestrator</code> (<code>ADR-12</code>), Anthropic Messages API (<code>claude-haiku-5-5</code> / <code>sonnet</code>), Ollama (<code>llama3.1:8b</code>), Groq, Fallback <i>fail-closed</i></td>
      <td>Extrator Curricular, Estrategista RAG, Adaptador e Auditor (<code>max_retries = 2</code>, TRCC &ge; 95%, anti-efeito muleta).</td>
    </tr>
    <tr class="alt">
      <td><b>RAG &amp; Banco Vetorial</b></td>
      <td>PostgreSQL 17 + <code>pgvector</code> (Supabase / Docker), <code>psycopg</code>, <code>Qwen3-Embedding-0.6B</code>, <code>mminilm</code>, <code>rank-bm25</code></td>
      <td>1.881 chunks DUA/MEC/TDAH com vetores HNSW 768d/1024d e busca lexical <code>BM25</code> calibrada para servidores de 512 MB RAM.</td>
    </tr>
    <tr>
      <td><b>Multimodalidade &amp; Exportação</b></td>
      <td>PyMuPDF, <code>python-docx</code>, <code>pytesseract</code> + Tesseract OCR (<code>por</code>), Pillow, <code>faster-whisper</code> (em memória)</td>
      <td>Upload PDF/DOCX/imagem/OCR, análise visual, ditado docente por voz e geração de PDF diagramado econômico, DOCX e Perfil Portátil.</td>
    </tr>
    <tr class="alt">
      <td><b>Observabilidade &amp; QA</b></td>
      <td><code>operational_logger.py</code>, <code>pii_scrubber.py</code>, <code>pytest</code>, Vitest, Testing Library, Playwright, MkDocs Material</td>
      <td>Logs JSON sem PII, auditoria AST Zero-Database, <b>2.017 testes automatizados</b> (backend + frontend/WCAG) e documentação viva.</td>
    </tr>
    <tr>
      <td><b>Infra &amp; CI/CD</b></td>
      <td>Vercel (Hobby), Render (Free — Python 3 + <code>uv</code>), Supabase (Free <code>sa-east-1</code>), Docker Compose, GitHub Actions</td>
      <td>Deploy contínuo via promoção protegida <code>dev &rarr; main</code> (<code>enforce-pr-source.yml</code>) e previews isolados em PRs.</td>
    </tr>
  </table>
""")

    page3 = _wrap_page("""
  <h1>5. Logs de Monitoramento e Tratamento Básico de Erros</h1>
  <p>
    Toda requisição em <code>/api/v1/*</code> recebe <code>X-Trace-Id</code> e emite telemetria estruturada no logger <code>iris.operational</code>
    em memória, bloqueando por código qualquer registro de enunciados, nomes, CPFs ou termos clínicos (<code>SENSITIVE_PAYLOAD_KEYS</code>).
  </p>

  <h2>5.1. Evidência Real de Healthcheck e Logs Operacionais Zero-PII</h2>
  <pre># GET https://iris-95ee.onrender.com/api/v1/health (X-Trace-Id: 88c126aea736)
{"status":"ok","environment":"production","zero_student_database":true,"llm_provider":"anthropic",
 "llm_model":"claude-haiku-5-5","external_adaptation_allowed":true,"rag_backend":"bm25","total_chunks":1881}

# Eventos emitidos por iris.operational (0 bytes de PII retidos em disco ou memória)
{"event":"http_request","trace_id":"c0d3e10d5b26","method":"POST","path":"/api/v1/materials/text","status_code":200,"latency_ms":2.3}
{"event":"http_request","trace_id":"141da053e528","method":"POST","path":"/api/v1/materials/text","status_code":422,"latency_ms":3.18}
{"event":"agent_execution","trace_id":"46da3df539e7","status_code":200,"nivel":2,"total_questoes":1,
 "trcc_mean":1.0,"aprovadas_auditor":1,"rag_backend":"bm25","rerank_top1_score":54.8346,"latency_ms":330.73}</pre>

  <h2>5.2. Arquitetura de Tratamento de Erros em 4 Camadas</h2>
  <table>
    <tr>
      <th style="width:24%;">Camada / Gatilho</th>
      <th style="width:24%;">Código / Resposta</th>
      <th style="width:52%;">Comportamento Garantido na Aplicação</th>
    </tr>
    <tr>
      <td><b>1. Validação na UI + API</b></td>
      <td><code>HTTP 422 TEXT_TOO_SHORT</code></td>
      <td>Bloqueia texto &lt; 50 chars no cliente e retorna JSON estruturado no backend (<code>X-Trace-Id: 798aaf375923</code>).</td>
    </tr>
    <tr class="alt">
      <td><b>2. Privacidade &amp; Clínico</b></td>
      <td><code>sanitize_pii()</code> / <code>403/422</code></td>
      <td>Mascara nomes, CPFs e escolas na Etapa 1; bloqueia termos diagnósticos no Perfil Portátil e <code>/historico</code> (<code>RNF-03</code>).</td>
    </tr>
    <tr>
      <td><b>3. Falha LLM / Auditoria</b></td>
      <td>Fallback <i>fail-closed</i> (<code>200</code>)</td>
      <td>Aciona saída de reserva determinística com travas preservadas e ativa revisão humana obrigatória (<code>requer_revisao_humana: true</code>).</td>
    </tr>
  </table>

  <div class="callout-warn">
    <b>Prova ao vivo de tolerância a falhas na demonstração (<code>X-Trace-Id: 73c2798f4f29</code>):</b>
    quando a API externa Anthropic retornou <code>HTTP 401: Unauthorized</code> durante a gravação em produção, o sistema <b>não falhou com HTTP 500</b>:
    ativou o fallback determinístico <i>fail-closed</i>, preservou 100% dos invariantes curriculares, citou <b>9 fontes reais do RAG (<code>[T1]..[T9]</code>)</b>
    e exigiu conferência docente (HITL) na Etapa 5 antes de liberar a exportação PDF/DOCX.
  </div>

  <h1>6. Instruções para Execução e Implantação</h1>

  <h2>6.1. Execução Local Completa via Docker Compose (Recomendado)</h2>
  <pre>git clone https://github.com/challenge-2-residencia-ia-grupo-3/Iris.git &amp;&amp; cd Iris
cp .env.example .env
make up          # Sobe PostgreSQL 16 + pgvector, Backend FastAPI (:8000, OCR + Voz) e Frontend Next.js (:3000)
make logs        # Acompanha logs operacionais em tempo real
make down        # Encerra os containers com segurança</pre>

  <h2>6.2. Execução Local de Desenvolvimento (<code>uv</code> + <code>npm</code>)</h2>
  <pre># Dependências Python travadas (adicione --group rag para busca densa Qwen3 + pgvector)
uv sync --frozen
PYTHONPATH=backend/src:rag/iris-rag/pacote uv run --frozen uvicorn iris.main:app --app-dir backend/src --port 8000
cd frontend &amp;&amp; npm ci &amp;&amp; NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000 npm run dev</pre>

  <h2>6.3. Implantação Contínua em Nuvem (Topologia de Produção — <code>ADR-13</code>)</h2>
  <table>
    <tr>
      <th style="width:18%;">Serviço</th>
      <th style="width:44%;">Configuração de Build / Runtime</th>
      <th style="width:38%;">Variáveis e Regras Críticas</th>
    </tr>
    <tr>
      <td><b>Supabase</b><br/>(<code>sa-east-1</code>)</td>
      <td>PostgreSQL 17 + <code>vector</code>; carga dos 1.881 chunks + HNSW via <code>banco_pg.py</code>; <b>RLS ativo</b> em todas as 5 tabelas.</td>
      <td>Usar <b>Session Pooler IPv4 (porta 5432)</b> com <code>?sslmode=require</code> em <code>RAG_PG_DSN</code> e <code>IRIS_APP_PG_DSN</code>.</td>
    </tr>
    <tr class="alt">
      <td><b>Render Free</b><br/>(Backend)</td>
      <td>Branch <code>main</code>, Python 3 + <code>uv</code> (ou <code>./backend/Dockerfile</code> para OCR/voz); Healthcheck <code>/api/v1/health</code>; <code>chunks.jsonl</code> no build.</td>
      <td><code>IRIS_ENV=production</code>, <code>IRIS_LLM_PROVIDER=anthropic</code>, <code>IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true</code>, <code>RAG_BANCO=bm25</code>.</td>
    </tr>
    <tr>
      <td><b>Vercel Hobby</b><br/>(Frontend)</td>
      <td>Branch <code>main</code>, <code>Root Directory: frontend</code>, Framework <code>Next.js</code>; previews automáticos por PR.</td>
      <td><code>NEXT_PUBLIC_API_BASE_URL=https://iris-95ee.onrender.com</code>. Promoção apenas via PR <code>dev &rarr; main</code>.</td>
    </tr>
  </table>
""")

    page4 = _wrap_page(
        """
  <h1>7. Demonstração Ponta a Ponta — Jornada Completa do Usuário (1/4)</h1>
  <p>
    As 8 capturas das páginas 4 a 7 documentam a jornada completa gravada <b>ao vivo na aplicação em produção</b>
    (<code>https://iris-two-tan.vercel.app</code> &rarr; <code>https://iris-95ee.onrender.com</code> &rarr; Supabase),
    correspondente ao vídeo HD em <code>docs/entregas/demo_aplicacao_e2e.mp4</code> (<b>1 min 22 s • 1280&times;720</b>).
  </p>
"""
        + _shot_card(
            "Passo 1 • Tela Inicial em Produção (Vercel • Acessibilidade WCAG 2.1 AA)",
            "e2e_01_login.png",
            "<b>Entrada &rarr; Saída:</b> Acesso pela interface publicada com alternância instantânea de <b>Alto Contraste</b> e <b>Tema Escuro</b>, login docente opcional (Supabase) e entrada imediata pelo <b>Modo Convidado 100% em memória</b> (Zero-Database de estudantes).",
            width=405,
        )
        + _shot_card(
            "Passo 2 • Etapa 1 — Ingestão, Validação Preventiva e PII Scrubber (LGPD)",
            "e2e_02_etapa1_pii.png",
            "<b>Entrada &rarr; Processamento &rarr; Saída:</b> Após bloquear envio curto (&lt; 50 chars), a colagem de avaliação escolar com 3 dados pessoais reais dispara o <code>sanitize_pii()</code> local, substituindo-os por <code>[ESCOLA]</code>, <code>[ESTUDANTE]</code> e <code>[CPF]</code> e decompondo 2 questões numeradas antes da IA.",
            width=405,
        )
        + """
  <div class="callout">
    <b>Material utilizado na demonstração:</b> avaliação de Ciências com 2 questões sobre fotossíntese e respiração celular contendo identificadores pessoais intencionais (escola, aluno e CPF), demonstrando ingestão real, proteção LGPD e preservação curricular até o PDF final.
  </div>
"""
    )

    page5 = _wrap_page(
        """
  <h1>7.1. Jornada do Usuário — Perfil Funcional Cirúrgico e Travas (2/4)</h1>
  <p>
    Após a sanitização na Etapa 1, o docente define exatamente quais barreiras funcionais serão adaptadas e calibra a intensidade do andaime cognitivo mantendo as travas curriculares protegidas.
  </p>
"""
        + _shot_card(
            "Passo 3 • Etapa 2 — Seleção Cirúrgica de Barreiras, Voz (Whisper) e Perfil Portátil",
            "e2e_03_etapa2_perfil.png",
            "<b>Regra de Escopo Cirúrgico:</b> O docente ativa apenas <b>2 barreiras atômicas</b> (<i>Múltiplos comandos na mesma questão</i> e <i>Perda de dados intermediários em etapas</i>), mantendo autonomia nas demais. Também evidencia a entrada multimodal de <b>Observação por Voz</b> (<code>faster-whisper</code>) e o painel de <b>Perfil Portátil</b>.",
            width=420,
        )
        + _shot_card(
            "Passo 4 • Etapa 3 — Andaime Cognitivo (N1–N3) e Travas Curriculares Inegociáveis",
            "e2e_04_etapa3_travas.png",
            "<b>Calibragem Pedagógica:</b> Seleção do <b>Nível 2 — Moderado</b> (Fragmentação em listas sequenciais &amp; checklists) e exibição automática das <b>Travas Curriculares Inegociáveis</b> extraídas do enunciado, impedindo simplificação excessiva ou <i>efeito muleta</i>.",
            width=420,
        )
    )

    page6 = _wrap_page(
        """
  <h1>7.2. Jornada do Usuário — Multiagentes, RAG e Revisão HITL (3/4)</h1>
  <p>
    Na Etapa 4, o backend executa os 4 agentes em sequência com recuperação de evidências científicas e auditoria de integridade; na Etapa 5, o docente revisa lado a lado e edita livremente antes de homologar.
  </p>
"""
        + _shot_card(
            "Passo 5 • Etapa 4 — Orquestração Multiagente + RAG (9 Fontes) + Auditor Fail-Closed",
            "e2e_05_etapa4_agentes.png",
            "<b>Saída + Telemetria Expansível:</b> Exercício adaptado em checklist numerada com verbos em negrito e auditoria transparente por agente: <b>Extrator Curricular (95 ms, verbo BNCC <code>explicar</code>, termos intocáveis preservados)</b>, <b>Estrategista RAG (<code>bm25</code>, 9 fontes científicas <code>[T1]..[T9]</code>)</b> e alerta de conferência <i>fail-closed</i>.",
            width=420,
        )
        + _shot_card(
            "Passo 6 • Etapa 5 — Revisão Lado a Lado (Original &times; Adaptada) e Prévia do Aluno",
            "e2e_06_etapa5_revisao.png",
            "<b>Human-in-the-Loop Obrigatório:</b> Comparativo lado a lado entre o enunciado original e a versão adaptada editável em tempo real, com prévia <i>\"Como o aluno verá\"</i> e trava de homologação que mantém os botões de exportação bloqueados até a aprovação docente questão a questão.",
            width=420,
        )
    )

    page7 = _wrap_page(
        """
  <h1>7.3. Jornada do Usuário — Homologação, Exportação e Observabilidade (4/4)</h1>
  <p>
    Com as duas questões aprovadas e homologadas pelo docente, a aplicação libera a exportação do material final pronto para sala de aula e registra toda a operação sem retenção de PII.
  </p>
"""
        + _shot_card(
            "Passo 7 • Etapa 5 — Homologação Final, Justificativa DUA II e Exportação PDF/DOCX",
            "e2e_07_etapa5_exportacao.png",
            "<b>Entrega Final Gerada:</b> Exibição da justificativa pedagógica ancorada no <b>DUA II</b>, status <i>2 de 2 questões aprovadas</i> e desbloqueio da exportação, gerando ao vivo o arquivo <code>atividade-adaptada.pdf</code> (<b>89,8 KB</b>) e opção em <b>DOCX</b>.",
            width=410,
        )
        + _shot_card(
            "Passo 8 • Evidência Consolidada — Healthcheck, Contrato HTTP 422 e Log Zero-PII",
            "e2e_08_observabilidade.png",
            "<b>Observabilidade em Produção:</b> Consolidação dos registros da mesma sessão: <code>GET /api/v1/health</code> (<code>total_chunks: 1881</code>, <code>supabase_db_online: true</code>), resposta estruturada <code>HTTP 422 (TEXT_TOO_SHORT)</code> e evento <code>agent_execution</code> em <code>iris.operational</code> (<code>pii_retained_in_log: false</code>).",
            width=410,
        )
        + """
  <div class="callout">
    <b>Vídeo Demonstrativo HD Completo:</b> gravação contínua de <b>1 min 22 s (1280&times;720 MP4)</b> em <code>docs/entregas/demo_aplicacao_e2e.mp4</code> (anexada na pasta do Teams), exibindo todas as transições ao vivo, erro HTTP 422, sanitização LGPD, execução multiagente com RAG e download do PDF adaptado.
  </div>
"""
    )

    page8 = _wrap_page("""
  <h1>8. Evidência de Integração das Entregas Anteriores</h1>
  <p>
    A aplicação End-to-End consolida e executa de forma integrada todos os entregáveis produzidos nas Semanas 1 a 5 do Challenge 2:
  </p>
  <table>
    <tr>
      <th style="width:18%;">Marco Anterior</th>
      <th style="width:32%;">Artefatos Consolidados</th>
      <th style="width:50%;">Papel Integrado na Aplicação End-to-End</th>
    </tr>
    <tr>
      <td><b>Semana 1</b><br/>CBL, LGPD &amp; Requisitos</td>
      <td><code>docs/cbl.md</code>, <code>requisitos_*.md</code>, <code>tdah_caracteristicas_funcionais.json</code>, <code>security/</code></td>
      <td>Define o catálogo SSOT exibido na Etapa 2, o gateway local de PII na Etapa 1, o bloqueio clínico (<code>RNF-03</code>) e a auditoria AST Zero-Database no CI.</td>
    </tr>
    <tr class="alt">
      <td><b>Semanas 2 e 3</b><br/>RAG, <code>pgvector</code> &amp; LLM &times; RAG</td>
      <td><code>rag/iris-rag/</code>, <code>public.iris_trechos</code> (Supabase), <code>docs/rag/relatorio.md</code>, <code>semana3/relatorio.md</code></td>
      <td>Fornece os <b>1.881 chunks científicos</b> (DUA/MEC/TDAH) consultados pelo Agente Estrategista na Etapa 4, gerando diretivas citadas <code>[T1]..[Tn]</code> e justificativas DUA na Etapa 5.</td>
    </tr>
    <tr>
      <td><b>Semana 4</b><br/>Sistema Multiagentes</td>
      <td><code>backend/src/iris/agents/</code>, <code>docs/sistema_multiagentes.md</code>, <code>semana4_sistema_multiagentes.pdf</code></td>
      <td>Executa a orquestração sequencial <b>Extrator &rarr; Estrategista RAG &rarr; Adaptador &harr; Auditor</b> em <code>POST /api/v1/agents/adapt</code> com telemetria expansível por questão.</td>
    </tr>
    <tr class="alt">
      <td><b>Semana 5</b><br/>Multimodalidade</td>
      <td><code>backend/src/iris/parsers/</code>, <code>backend/src/iris/audio/</code>, <code>VoiceObservation.tsx</code></td>
      <td>Habilita upload de fotos/scans de provas impressas (Tesseract OCR <code>por</code> + análise visual) na Etapa 1 e transcrição de observações docentes por voz (<code>faster-whisper</code>) na Etapa 2.</td>
    </tr>
    <tr>
      <td><b>Entrega Atual</b><br/>Aplicação E2E &amp; Nuvem</td>
      <td><code>frontend/</code>, <code>deploy_nuvem.md</code>, <code>aplicacao_e2e.md</code>, <code>semana6_aplicacao_e2e.pdf</code>, <code>demo_aplicacao_e2e.mp4</code></td>
      <td>Integra toda a jornada docente (Etapas 1–5 + <code>/historico</code> + exportação PDF/DOCX + Perfil Portátil) com deploy contínuo Vercel + Render + Supabase + logs Zero-PII.</td>
    </tr>
  </table>

  <h1>9. Estabilidade, Métricas Finais e Transparência</h1>
  <table class="kpi-table">
    <tr>
      <td><div class="kpi-val">1.678</div><div class="kpi-lbl">Testes Backend (<code>pytest</code>)<br/>+ 333 subtestes aprovados</div></td>
      <td><div class="kpi-val">339</div><div class="kpi-lbl">Testes Frontend (Vitest)<br/>+ auditoria WCAG <code>axe-core</code></div></td>
      <td><div class="kpi-val">0</div><div class="kpi-lbl">Violações Zero-Database<br/>(98 arquivos AST auditados)</div></td>
      <td><div class="kpi-val">1.881</div><div class="kpi-lbl">Chunks Científicos RAG<br/>ativos em produção</div></td>
    </tr>
  </table>

  <ul>
    <li><b>Verificações Determinísticas da Release:</b> <code>uv lock --check</code>, <code>python -m compileall backend/src/iris</code>, <code>scripts/audit_zero_database.py</code>, <code>scripts/smoke_check.py</code>, <code>npx tsc --noEmit</code>, <code>npm run build</code> (12/12 rotas Next.js) e <code>mkdocs build --strict</code> aprovados sem falhas.</li>
    <li><b>Métricas Pedagógicas e RAG (<code>docs/metricas_finais.md</code>):</b> <code>RNF-04</code> conforme na saída de reserva (<b>TRCC = 1,00</b> em 90 execuções); <code>RNF-05</code> conforme com redução significativa de comprimento de frase (<b>&Delta;ASL = &minus;5,5</b> no Nível 2 e <b>&minus;8,36</b> no Nível 3, IC 95%).</li>
    <li><b>Limitações Explícitas (Transparência Científica):</b> <code>RNF-06</code> (<i>Context Precision</i> máx. <code>0,326</code> com <code>qwen3+rerank50</code> contra teto <code>0,821</code> do gabarito), <code>RNF-07</code> e <code>RNF-08</code> (latência e <code>31,5k–31,9k</code> tokens em benchmark local <code>llama3.1:8b</code>) permanecem acima das metas originais; no Render Free (512 MB), o RAG opera com <code>BM25</code> (em vez de <code>Qwen3</code> denso); o sistema <b>não diagnostica alunos</b> e exige revisão docente (HITL).</li>
  </ul>

  <div class="callout">
    <b>Pacote Final de Entrega (Teams — <code>4_Second Challenge</code>):</b>
    (1) este relatório técnico consolidado em PDF (<code>docs/entregas/semana6_aplicacao_e2e.pdf</code>);
    (2) vídeo demonstrativo HD em produção (<code>docs/entregas/demo_aplicacao_e2e.mp4</code>);
    (3) documentação viva no portal MkDocs (<code>docs/aplicacao_e2e.md</code>) e aplicação ao vivo em <code>https://iris-two-tan.vercel.app</code>.
  </div>
""")

    return [page1, page2, page3, page4, page5, page6, page7, page8]


def _stamp_headers_and_footers_and_metadata(pdf_path: Path) -> int:
    doc = pymupdf.open(pdf_path)
    doc.set_metadata(
        {
            "title": "Plataforma Íris — Aplicação Funcional End-to-End (Challenge 2)",
            "author": "Grupo 3 (Turma 1) — Residência em IA UnB / Lab Livre / Eldorado / Softex / MCTI",
            "subject": "Documentação Técnica, Arquitetura em Nuvem, Observabilidade e Demonstração E2E",
            "keywords": "Iris, TDAH, RAG, pgvector, Multiagentes, WCAG, LGPD, Zero-Database, FastAPI, Next.js",
            "creator": "scripts/gerar_pdf_aplicacao_e2e.py (PyMuPDF)",
        }
    )
    total = len(doc)
    for idx, page in enumerate(doc, start=1):
        w = page.rect.width
        h = page.rect.height
        if idx > 1:
            page.insert_text(
                pymupdf.Point(42, 24),
                "Íris — Challenge 2 (Grupo 3) • Aplicação Funcional End-to-End",
                fontsize=7.6,
                fontname="helv",
                color=(0.30, 0.38, 0.39),
            )
            page.draw_line(
                pymupdf.Point(42, 29),
                pymupdf.Point(w - 42, 29),
                color=(0.82, 0.86, 0.87),
                width=0.6,
            )
        page.draw_line(
            pymupdf.Point(42, h - 34),
            pymupdf.Point(w - 42, h - 34),
            color=(0.82, 0.86, 0.87),
            width=0.6,
        )
        page.insert_text(
            pymupdf.Point(42, h - 22),
            "RES IA ELD UNB — Grupo 3 • Canal 4_Second Challenge",
            fontsize=7.6,
            fontname="helv",
            color=(0.30, 0.38, 0.39),
        )
        pg_label = f"Página {idx} de {total}"
        pg_w = pymupdf.get_text_length(pg_label, fontname="helv", fontsize=7.6)
        page.insert_text(
            pymupdf.Point(w - 42 - pg_w, h - 22),
            pg_label,
            fontsize=7.6,
            fontname="helv",
            color=(0.30, 0.38, 0.39),
        )
    temp_path = pdf_path.with_suffix(".stamped.pdf")
    doc.save(temp_path, garbage=4, deflate=True)
    doc.close()
    temp_path.replace(pdf_path)
    return total


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    pages = _build_pages()
    mediabox = pymupdf.paper_rect("a4")
    where = pymupdf.Rect(42, 38, mediabox.width - 42, mediabox.height - 42)

    merged = pymupdf.open()
    with tempfile.TemporaryDirectory() as tmpdir:
        for idx, html in enumerate(pages, start=1):
            page_pdf = Path(tmpdir) / f"p{idx}.pdf"
            archive = pymupdf.Archive(str(FIG_DIR))
            story = pymupdf.Story(html=html, user_css=CSS, archive=archive)
            writer = pymupdf.DocumentWriter(str(page_pdf))
            dev = writer.begin_page(mediabox)
            more, _ = story.place(where)
            story.draw(dev, None)
            writer.end_page()
            writer.close()
            if more:
                raise RuntimeError(f"Conteúdo da página {idx} excedeu a área útil A4.")
            with pymupdf.open(page_pdf) as pdoc:
                merged.insert_pdf(pdoc)
    merged.save(OUT_PDF, garbage=4, deflate=True)
    merged.close()

    total_pages = _stamp_headers_and_footers_and_metadata(OUT_PDF)
    print(f"PDF gerado com sucesso: {OUT_PDF} ({total_pages} páginas, {OUT_PDF.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
