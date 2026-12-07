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
    font-size: 8.4pt;
    line-height: 1.32;
    color: #132325;
}
.hero {
    background-color: #143d40;
    color: #ffffff;
    padding: 9.5pt 13pt;
    margin-bottom: 6pt;
}
.hero-kicker {
    font-size: 7.4pt;
    color: #9ec5c7;
    font-weight: bold;
    margin-bottom: 2pt;
}
.hero-title {
    font-size: 14.4pt;
    font-weight: bold;
    color: #ffffff;
    margin: 0 0 3pt 0;
}
.hero-sub {
    font-size: 8.3pt;
    color: #edf2f2;
    margin: 0;
}
.meta-box {
    background-color: #eef3f3;
    border: 0.7pt solid #cbd5e1;
    padding: 5.5pt 8.5pt;
    margin-bottom: 6pt;
    font-size: 7.7pt;
    line-height: 1.32;
}
h1 {
    font-size: 10.8pt;
    font-weight: bold;
    color: #143d40;
    border-bottom: 1.1pt solid #143d40;
    padding-bottom: 2pt;
    margin: 5pt 0 4pt 0;
}
h2 {
    font-size: 9.2pt;
    font-weight: bold;
    color: #1d4e52;
    margin: 6pt 0 3pt 0;
}
p {
    margin: 0 0 4pt 0;
    text-align: left;
}
ul {
    margin: 2pt 0 4.5pt 14pt;
    padding: 0;
}
li {
    margin-bottom: 2pt;
}
table {
    width: 100%;
    border-collapse: collapse;
    margin: 3.5pt 0 5.5pt 0;
    font-size: 7.55pt;
}
th {
    background-color: #143d40;
    color: #ffffff;
    text-align: left;
    padding: 3pt 4.5pt;
    border: 0.5pt solid #143d40;
    font-weight: bold;
}
td {
    padding: 2.8pt 4.5pt;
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
    font-size: 6.9pt;
    line-height: 1.28;
    background-color: #f4f7f7;
    border: 0.6pt solid #cbd5e1;
    border-left: 2.5pt solid #143d40;
    padding: 5pt 7pt;
    margin: 3.5pt 0 6pt 0;
    white-space: pre-wrap;
    color: #132325;
}
.callout {
    background-color: #f0f7f6;
    border-left: 2.8pt solid #156f4e;
    padding: 5.5pt 8.5pt;
    margin: 5pt 0 6pt 0;
    font-size: 8.1pt;
}
.callout-warn {
    background-color: #fffbeb;
    border-left: 2.8pt solid #b45309;
    padding: 5.5pt 8.5pt;
    margin: 5pt 0 6pt 0;
    font-size: 8.1pt;
}
.fig-box {
    text-align: center;
    margin: 4pt 0 6pt 0;
}
.fig-cap {
    font-size: 7.5pt;
    color: #4b6163;
    text-align: center;
    margin-top: 2pt;
    font-style: italic;
}
table.shot-grid {
    width: 100%;
    border-collapse: separate;
    border-spacing: 5pt;
    margin: 2pt 0 4pt 0;
}
table.shot-grid td {
    width: 50%;
    border: 0.6pt solid #cbd5e1;
    background-color: #f9fbfb;
    padding: 4.5pt;
    vertical-align: top;
}
.shot-title {
    font-size: 8.2pt;
    font-weight: bold;
    color: #143d40;
    margin: 0 0 3pt 0;
}
.shot-desc {
    font-size: 7.4pt;
    color: #334155;
    margin: 3.5pt 0 0 0;
    line-height: 1.3;
}
.kpi-table td {
    text-align: center;
    background-color: #f0f7f6;
    border: 0.7pt solid #a7d4c4;
    padding: 5pt 4pt;
}
.kpi-val {
    font-size: 12pt;
    font-weight: bold;
    color: #143d40;
}
.kpi-lbl {
    font-size: 7.3pt;
    color: #334155;
}
"""


def _wrap_page(body_html: str) -> str:
    return f"<html><head><meta charset='utf-8'></head><body>{body_html}</body></html>"


def _build_pages() -> list[str]:
    page1 = _wrap_page("""
  <div class="hero">
    <div class="hero-kicker">RESIDÊNCIA EM IA — CHALLENGE 2 • UNB • LAB LIVRE • ELDORADO • SOFTEX • MCTI</div>
    <div class="hero-title">Plataforma Íris — Aplicação Funcional End-to-End</div>
    <div class="hero-sub">Documentação Técnica, Arquitetura de Alto Nível, Implantação em Nuvem e Evidências da Demonstração Completa</div>
  </div>

  <div class="meta-box">
    <b>Equipe:</b> Grupo 3 (Turma 1) &nbsp;|&nbsp;
    <b>Repositório:</b> <code>challenge-2-residencia-ia-grupo-3/Iris</code><br/>
    <b>Produção (Frontend):</b> <code>https://iris-two-tan.vercel.app</code> &nbsp;|&nbsp;
    <b>Produção (API):</b> <code>https://iris-95ee.onrender.com/api/v1/health</code><br/>
    <b>Artefatos da Entrega (Teams — <code>4_Second Challenge</code>):</b> <code>semana6_aplicacao_e2e.pdf</code> + vídeo HD <code>demo_aplicacao_e2e.mp4</code> (1m22s, 1280×720)
  </div>

  <h1>1. Integrantes da Equipe (Grupo 3)</h1>
  <table>
    <tr>
      <th style="width:24%;">Integrante</th>
      <th style="width:15%;">GitHub</th>
      <th style="width:61%;">Domínio Técnico na Solução End-to-End</th>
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
      <td>Next.js 14 (WCAG 2.1 AA, Alto Contraste/Escuro), jornada em 5 etapas, revisão lado a lado, exportação PDF/DOCX e <code>/historico</code>.</td>
      <td><code>frontend/src/</code></td>
    </tr>
    <tr class="alt">
      <td><b>2. Pipeline RAG</b></td>
      <td><b>1.881 chunks</b> (DUA/MEC/TDAH) com filtro por barreira: <code>Qwen3 + mminilm</code> no Docker e <code>BM25</code> no Render Free (512 MB).</td>
      <td><code>rag/iris-rag/</code><br/><code>/api/v1/rag/search</code></td>
    </tr>
    <tr>
      <td><b>3. Banco Vetorial</b></td>
      <td><b>PostgreSQL 17 + pgvector</b> (Supabase <code>sa-east-1</code>, RLS): <code>public.iris_trechos</code> (HNSW) + <code>docente.*</code> (0 tabelas de alunos).</td>
      <td><code>banco_pg.py</code><br/><code>iris/storage/</code></td>
    </tr>
    <tr class="alt">
      <td><b>4. Integração LLM</b></td>
      <td>Cliente híbrido com opt-in LGPD (<code>ADR-11</code>): <b>Anthropic Claude</b> (<code>claude-haiku-5-5</code>), <b>Ollama</b> local, Groq e fallback seguro.</td>
      <td><code>core/llm_client.py</code></td>
    </tr>
    <tr>
      <td><b>5. Multiagente Multimodal</b></td>
      <td>Texto, PDF/DOCX, <b>Tesseract OCR</b> e voz (<b><code>faster-whisper</code></b>). Pipeline (<code>ADR-12</code>): Extrator &rarr; Estrategista RAG &rarr; Adaptador &harr; Auditor.</td>
      <td><code>agents/</code>, <code>parsers/</code>,<br/><code>/api/v1/agents/adapt</code></td>
    </tr>
    <tr class="alt">
      <td><b>6. Logs de Monitoramento</b></td>
      <td>Logger JSON <b>Zero-PII / Zero-Retention</b> (<code>iris.operational</code>) com <code>X-Trace-Id</code>, latência, tokens, TRCC e <code>/api/v1/health</code>.</td>
      <td><code>operational_logger.py</code></td>
    </tr>
    <tr>
      <td><b>7. Tratamento de Erros</b></td>
      <td>Validação preventiva na UI, HTTP <code>400/403/404/422/503</code>, bloqueio clínico, PII scrubber e fallback <i>fail-closed</i> (sem erro 500).</td>
      <td><code>api/routes/</code><br/><code>privacy_gate.py</code></td>
    </tr>
  </table>
""")

    page2 = _wrap_page("""
  <h1>3. Arquitetura de Alto Nível da Solução</h1>
  <p>
    A arquitetura desacopla interface (Vercel), API e orquestração multiagente (Render / Docker), inferência LLM (Anthropic / Ollama)
    e banco vetorial (Supabase PostgreSQL 17 + <code>pgvector</code>), garantindo privacidade desde a origem (<code>ADR-01</code> a <code>ADR-13</code>).
  </p>
  <div class="fig-box">
    <img src="e2e_arquitetura_producao.svg" width="504" />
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
  <h1>5. Logs de Monitoramento e Tratamento de Erros</h1>
  <p>
    Todo tráfego em <code>/api/v1/*</code> recebe <code>X-Trace-Id</code> e emite telemetria estruturada no logger <code>iris.operational</code>
    exclusivamente em memória, bloqueando por código qualquer chave com enunciados, nomes, CPFs ou termos clínicos (<code>RNF-01</code>–<code>RNF-03</code>).
  </p>

  <h2>5.1. Evidência Real de Logs Operacionais Zero-PII e Healthcheck em Produção</h2>
  <pre># Resposta real GET https://iris-95ee.onrender.com/api/v1/health (X-Trace-Id: 88c126aea736)
{"status":"ok","environment":"production","zero_student_database":true,"llm_provider":"anthropic",
 "llm_model":"claude-haiku-5-5","external_adaptation_allowed":true,"rag_backend":"bm25","total_chunks":1881}

# Log operacional emitido pelo middleware e orquestrador (iris.operational — 0 bytes de PII retidos)
{"event":"http_request","trace_id":"c0d3e10d5b26","method":"POST","path":"/api/v1/materials/text","status_code":200,"latency_ms":2.3}
{"event":"http_request","trace_id":"141da053e528","method":"POST","path":"/api/v1/materials/text","status_code":422,"latency_ms":3.18}
{"event":"agent_execution","trace_id":"46da3df539e7","status_code":200,"nivel":2,"total_questoes":1,
 "trcc_mean":1.0,"aprovadas_auditor":1,"rag_backend":"bm25","rerank_top1_score":54.8346,"latency_ms":330.73}</pre>

  <h2>5.2. Camadas de Tratamento de Erros e Resiliência Fail-Closed</h2>
  <pre># Validação estruturada da API (POST /api/v1/materials/text com 21 chars — HTTP 422 | X-Trace-Id: 798aaf375923)
{"detail":{"detail":"O material deve conter no mínimo 50 caracteres para permitir a análise pedagógica. Quantidade atual: 21 caracteres.",
 "code":"TEXT_TOO_SHORT","field":"text"}}</pre>

  <div class="callout-warn">
    <b>Resiliência comprovada ao vivo na gravação em produção (<code>X-Trace-Id: 73c2798f4f29</code>):</b>
    quando a API externa Anthropic retornou <code>HTTP 401: Unauthorized</code> durante a demonstração, o sistema <b>não falhou com HTTP 500</b>:
    ativou automaticamente o fallback determinístico <i>fail-closed</i>, preservou 100% dos invariantes curriculares, recuperou e citou
    <b>9 evidências científicas reais do RAG (<code>[T1]..[T9]</code>)</b> e acionou o aviso de <b>revisão docente obrigatória (HITL)</b> na Etapa 5
    antes de liberar a exportação PDF/DOCX.
  </div>

  <h1>6. Instruções para Execução e Implantação</h1>

  <h2>6.1. Execução Local Completa via Docker Compose (Recomendado)</h2>
  <pre>git clone https://github.com/challenge-2-residencia-ia-grupo-3/Iris.git &amp;&amp; cd Iris
cp .env.example .env
make up          # Sobe PostgreSQL 16 + pgvector, Backend FastAPI (:8000, OCR + Voz) e Frontend Next.js (:3000)
make logs        # Acompanha logs operacionais em tempo real
make down        # Encerra a stack com segurança</pre>

  <h2>6.2. Execução Local de Desenvolvimento (<code>uv</code> + <code>npm</code>)</h2>
  <pre>uv sync --frozen                            # Dependências Python travadas (adicione --group rag para Qwen3+pgvector)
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
      <td>PostgreSQL 17 + extensão <code>vector</code>; carga dos 1.881 chunks + vetores HNSW via <code>banco_pg.py</code>; <b>RLS ativo</b> em todas as tabelas.</td>
      <td>Usar sempre <b>Session Pooler IPv4 (porta 5432)</b> com <code>?sslmode=require</code> em <code>RAG_PG_DSN</code> e <code>IRIS_APP_PG_DSN</code>.</td>
    </tr>
    <tr class="alt">
      <td><b>Render Free</b><br/>(Backend)</td>
      <td>Branch <code>main</code>, Python 3 + <code>uv</code> (ou <code>./backend/Dockerfile</code> para OCR/voz); Healthcheck <code>/api/v1/health</code>; geração de <code>chunks.jsonl</code> no build.</td>
      <td><code>IRIS_ENV=production</code>, <code>IRIS_LLM_PROVIDER=anthropic</code>, <code>IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true</code>, <code>RAG_BANCO=bm25</code>, CORS restrito.</td>
    </tr>
    <tr>
      <td><b>Vercel Hobby</b><br/>(Frontend)</td>
      <td>Branch <code>main</code>, <code>Root Directory: frontend</code>, Framework <code>Next.js</code>; previews automáticos por PR.</td>
      <td><code>NEXT_PUBLIC_API_BASE_URL=https://iris-95ee.onrender.com</code>. Promoção à produção apenas via PR <code>dev &rarr; main</code>.</td>
    </tr>
  </table>
""")

    page4 = _wrap_page("""
  <h1>7. Demonstração Ponta a Ponta — Jornada do Usuário (Parte 1)</h1>
  <p>
    As capturas abaixo foram registradas <b>ao vivo na aplicação em produção</b> (<code>https://iris-two-tan.vercel.app</code> conectada a
    <code>https://iris-95ee.onrender.com</code> e Supabase), acompanhando a gravação completa disponível em <code>docs/entregas/demo_aplicacao_e2e.mp4</code>
    (<b>1 min 22 s • 1280×720 HD</b>).
  </p>

  <table class="shot-grid">
    <tr>
      <td>
        <div class="shot-title">1. Tela Inicial em Produção (Vercel • WCAG 2.1 AA)</div>
        <img src="e2e_01_login.png" width="236" />
        <div class="shot-desc">
          Interface acessível com Alto Contraste, Tema Escuro, autenticação docente opcional (Supabase) e <b>Modo Convidado 100% em memória</b>
          (Zero-Database de estudantes).
        </div>
      </td>
      <td>
        <div class="shot-title">2. Etapa 1 — Ingestão &amp; Sanitização Local de PII (LGPD)</div>
        <img src="e2e_02_etapa1_pii.png" width="236" />
        <div class="shot-desc">
          Após validação preventiva (&lt; 50 chars bloqueado), o <b>PII Scrubber</b> detectou e substituiu <b>3 identificadores pessoais</b>
          (<code>[ESCOLA]</code>, <code>[ESTUDANTE]</code>, <code>[CPF]</code>) antes de avançar.
        </div>
      </td>
    </tr>
    <tr>
      <td>
        <div class="shot-title">3. Etapa 2 — Perfil Funcional Cirúrgico &amp; Observação por Voz</div>
        <img src="e2e_03_etapa2_perfil.png" width="236" />
        <div class="shot-desc">
          Seleção cirúrgica de apenas <b>2 barreiras atômicas</b> (preservando autonomia nas demais), integrada à entrada multimodal de
          <b>Observação por Voz</b> (<code>faster-whisper</code>) e <b>Perfil Portátil</b>.
        </div>
      </td>
      <td>
        <div class="shot-title">4. Etapa 3 — Andaime Cognitivo (N1–N3) &amp; Travas Curriculares</div>
        <img src="e2e_04_etapa3_travas.png" width="236" />
        <div class="shot-desc">
          Calibragem em <b>Nível 2 — Moderado</b> (Fragmentação &amp; Checklists) com extração automática das <b>Travas Curriculares Inegociáveis</b>
          para prevenção de <i>efeito muleta</i>.
        </div>
      </td>
    </tr>
  </table>

  <div class="callout">
    <b>Entrada demonstrada na jornada:</b> avaliação escolar de Ciências com 2 questões sobre fotossíntese e respiração celular contendo dados pessoais
    intencionais (escola, nome do aluno e CPF). O sistema sanitizou 100% dos PIIs na Etapa 1, preservou as duas questões intactas na decomposição estrutural
    e restringiu o escopo de intervenção às 2 barreiras selecionadas pelo docente.
  </div>
""")

    page5 = _wrap_page("""
  <h1>8. Demonstração Ponta a Ponta — Multiagentes, Revisão &amp; Logs (Parte 2)</h1>
  <p>
    Na sequência da jornada, a Etapa 4 executa o pipeline multiagente fundamentado pelo RAG científico, a Etapa 5 impõe a revisão docente
    lado a lado (<b>Human-in-the-Loop</b>) antes de liberar a exportação PDF/DOCX, e a camada de observabilidade consolida healthcheck, erros e logs Zero-PII.
  </p>

  <table class="shot-grid">
    <tr>
      <td>
        <div class="shot-title">5. Etapa 4 — Multiagentes + RAG (9 Fontes) + Auditor</div>
        <img src="e2e_05_etapa4_agentes.png" width="236" />
        <div class="shot-desc">
          Saída em lista numerada com verbos em negrito e painéis expandidos: <b>Extrator Curricular (95 ms)</b>, <b>Estrategista RAG (9 fontes
          citadas <code>[T1]..[T9]</code>)</b> e aviso <i>fail-closed</i> de conferência.
        </div>
      </td>
      <td>
        <div class="shot-title">6. Etapa 5 — Revisão Lado a Lado (Human-in-the-Loop)</div>
        <img src="e2e_06_etapa5_revisao.png" width="236" />
        <div class="shot-desc">
          Comparativo <b>Original &times; Adaptada</b> com edição livre em tempo real, prévia <i>"Como o aluno verá"</i> e trava de homologação
          bloqueando a exportação até aprovação docente.
        </div>
      </td>
    </tr>
    <tr>
      <td>
        <div class="shot-title">7. Etapa 5 — Homologação &amp; Exportação PDF/DOCX</div>
        <img src="e2e_07_etapa5_exportacao.png" width="236" />
        <div class="shot-desc">
          Justificativa pedagógica vinculada ao <b>DUA II</b>, 2 de 2 questões aprovadas e desbloqueio de <b>Exportar PDF</b>
          (<code>atividade-adaptada.pdf</code>, <b>89,8 KB</b> gerado ao vivo) e <b>DOCX</b>.
        </div>
      </td>
      <td>
        <div class="shot-title">8. Observabilidade — Health, Erro HTTP 422 &amp; Log Zero-PII</div>
        <img src="e2e_08_observabilidade.png" width="236" />
        <div class="shot-desc">
          Evidência consolidada da mesma execução: <code>GET /api/v1/health</code> (<code>total_chunks: 1881</code>), rejeição <code>HTTP 422</code>
          estruturada e log <code>iris.operational</code> sem PII.
        </div>
      </td>
    </tr>
  </table>

  <div class="callout">
    <b>Vídeo Demonstrativo Completo:</b> assista à gravação contínua de <b>1 min 22 s (1280×720 HD)</b> em
    <code>docs/entregas/demo_aplicacao_e2e.mp4</code> (enviada em conjunto nesta pasta do Teams), exibindo todas as transições de tela,
    o tratamento preventivo de erro, a sanitização LGPD, a execução multiagente com RAG e o download real do PDF adaptado.
  </div>
""")

    page6 = _wrap_page("""
  <h1>9. Evidência de Integração das Entregas Anteriores</h1>
  <table>
    <tr>
      <th style="width:17%;">Marco Anterior</th>
      <th style="width:31%;">Artefatos Consolidados</th>
      <th style="width:52%;">Papel Integrado na Aplicação End-to-End</th>
    </tr>
    <tr>
      <td><b>Semana 1</b><br/>CBL &amp; LGPD</td>
      <td><code>cbl.md</code>, <code>requisitos_*.md</code>, <code>tdah_caracteristicas_funcionais.json</code></td>
      <td>Catálogo SSOT na Etapa 2, gateway PII na Etapa 1, bloqueio clínico (<code>RNF-03</code>) e auditoria AST Zero-Database no CI.</td>
    </tr>
    <tr class="alt">
      <td><b>Semanas 2–3</b><br/>RAG &amp; <code>pgvector</code></td>
      <td><code>rag/iris-rag/</code>, <code>public.iris_trechos</code>, <code>rag/relatorio.md</code></td>
      <td><b>1.881 chunks científicos</b> (DUA/MEC/TDAH) consultados pelo Estrategista na Etapa 4 com citações <code>[T1]..[Tn]</code> e justificativas DUA.</td>
    </tr>
    <tr>
      <td><b>Semana 4</b><br/>Multiagentes</td>
      <td><code>iris/agents/</code>, <code>sistema_multiagentes.md</code>, <code>semana4_*.pdf</code></td>
      <td>Orquestração sequencial <b>Extrator &rarr; Estrategista RAG &rarr; Adaptador &harr; Auditor</b> em <code>/api/v1/agents/adapt</code> com telemetria na UI.</td>
    </tr>
    <tr class="alt">
      <td><b>Semana 5</b><br/>Multimodal</td>
      <td><code>iris/parsers/</code>, <code>iris/audio/</code>, <code>VoiceObservation.tsx</code></td>
      <td>Upload de fotos/scans (Tesseract OCR <code>por</code> + análise visual) na Etapa 1 e ditado docente por voz (<code>faster-whisper</code>) na Etapa 2.</td>
    </tr>
    <tr>
      <td><b>Entrega Atual</b><br/>E2E &amp; Nuvem</td>
      <td><code>frontend/</code>, <code>deploy_nuvem.md</code>, <code>aplicacao_e2e.md</code>, vídeo HD</td>
      <td>Jornada completa (Etapas 1–5 + <code>/historico</code> + PDF/DOCX + Perfil Portátil) em produção Vercel + Render + Supabase + logs Zero-PII.</td>
    </tr>
  </table>

  <h1>10. Estabilidade, Testes e Resumo das Métricas Objetivas (RNF-04 a RNF-08)</h1>
  <table class="kpi-table">
    <tr>
      <td><div class="kpi-val">1.678</div><div class="kpi-lbl">Testes Backend (<code>pytest</code>)<br/>+ 333 subtestes aprovados</div></td>
      <td><div class="kpi-val">339</div><div class="kpi-lbl">Testes Frontend (Vitest)<br/>+ auditoria WCAG <code>axe-core</code></div></td>
      <td><div class="kpi-val">0</div><div class="kpi-lbl">Violações Zero-Database<br/>(98 arquivos AST auditados)</div></td>
      <td><div class="kpi-val">1.881</div><div class="kpi-lbl">Chunks Científicos RAG<br/>ativos em produção</div></td>
    </tr>
  </table>

  <table>
    <tr>
      <th style="width:12%;">Requisito</th>
      <th style="width:20%;">Meta</th>
      <th style="width:18%;">Situação</th>
      <th style="width:50%;">Evidência Empírica e Ressalva (metricas_finais.md)</th>
    </tr>
    <tr>
      <td><b>RNF-04</b></td>
      <td>TRCC &ge; 95%</td>
      <td><b>Cumpre (c/ ressalva)</b></td>
      <td>TRCC <b>1,00</b> (N1–N3) na saída entregue via Auditor <i>fail-closed</i> / reserva por regras (em <code>llama3.1:8b</code> local, 55/90 caíram na reserva).</td>
    </tr>
    <tr class="alt">
      <td><b>RNF-05</b></td>
      <td>Redução ASL (N2/N3)</td>
      <td><b>Cumpre (c/ ressalva)</b></td>
      <td>&Delta;ASL = <b>&minus;5,50</b> [&minus;6,92; &minus;4,09] (N2) e <b>&minus;8,36</b> [&minus;9,51; &minus;7,20] (N3), IC 95% fora do zero (saída de regras).</td>
    </tr>
    <tr>
      <td><b>RNF-06</b></td>
      <td>Faith. &ge; 0,90; Prec. &ge; 0,85; Rel. &ge; 0,88</td>
      <td><b>Não cumpre</b></td>
      <td>Fidelidade próxima/acima da meta (<code>haiku</code> 0,905; <code>opus</code> 0,950); precisão de contexto (<code>qwen3+rerank50</code>: 0,326) e relevância (0,678) abaixo.</td>
    </tr>
    <tr class="alt">
      <td><b>RNF-07</b></td>
      <td>&le; 15 s (N1); &le; 40 s (N2/N3)</td>
      <td><b>Não cumpre</b></td>
      <td>Prova de 5 questões sequencial em <code>ollama/llama3.1:8b</code>: p95 de <b>237 s a 464 s</b> (próximo passo: paralelizar questões e cache RAG).</td>
    </tr>
    <tr>
      <td><b>RNF-08</b></td>
      <td>&le; 8.000 tokens / 5 questões</td>
      <td><b>Não cumpre</b></td>
      <td><b>31.517 a 31.957 tokens</b> por ciclo completo (~61–63% concentrados nas chamadas repetidas do Estrategista RAG por questão).</td>
    </tr>
  </table>

  <div class="callout-warn">
    <b>Transparência e Limites:</b> o sistema é seguro por construção (Auditor <i>fail-closed</i> + revisão docente obrigatória) e <b>não diagnostica alunos</b>.
    O detalhamento completo com ICs 95%, âncora humana (Kappa) e plano de otimização consta em <code>docs/metricas_finais.md</code>. Checks de release
    aprovados: <code>uv lock --check</code>, <code>compileall</code>, <code>audit_zero_database.py</code>, <code>smoke_check.py</code>, <code>tsc --noEmit</code>, <code>next build</code> e <code>mkdocs build --strict</code>.
  </div>

  <div class="callout">
    <b>Pacote Final de Entrega (Teams — <code>4_Second Challenge</code>):</b>
    (1) este PDF técnico consolidado (<code>docs/entregas/semana6_aplicacao_e2e.pdf</code>);
    (2) vídeo demonstrativo HD (<code>docs/entregas/demo_aplicacao_e2e.mp4</code>, 1m22s);
    (3) documentação viva em <code>docs/aplicacao_e2e.md</code> e app em produção em <code>https://iris-two-tan.vercel.app</code>.
  </div>
""")

    return [page1, page2, page3, page4, page5, page6]


def _stamp_headers_and_footers(pdf_path: Path) -> int:
    doc = pymupdf.open(pdf_path)
    total = len(doc)
    for idx, page in enumerate(doc, start=1):
        w = page.rect.width
        h = page.rect.height
        if idx > 1:
            page.insert_text(
                pymupdf.Point(42, 25),
                "Íris — Challenge 2 (Grupo 3) • Aplicação Funcional End-to-End",
                fontsize=7.6,
                fontname="helv",
                color=(0.30, 0.38, 0.39),
            )
            page.draw_line(
                pymupdf.Point(42, 30),
                pymupdf.Point(w - 42, 30),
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
        page.insert_text(
            pymupdf.Point(w - 42 - len(pg_label) * 4.1, h - 22),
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
    where = pymupdf.Rect(40, 38, mediabox.width - 40, mediabox.height - 42)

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

    total_pages = _stamp_headers_and_footers(OUT_PDF)
    print(f"PDF gerado com sucesso: {OUT_PDF} ({total_pages} páginas, {OUT_PDF.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
