import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { resolveChromeExecutable } from "./wcag-audit.mjs";

const require = createRequire(import.meta.url);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.resolve(SCRIPT_DIR, "fixtures");
const OCR_FIXTURE = path.join(FIXTURES_DIR, "atividade_ocr.png");
const AUDIO_FIXTURE = path.join(FIXTURES_DIR, "observacao_voz_ptbr.wav");

const FRONTEND_URL = (process.env.FRONTEND_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
const BACKEND_URL = (process.env.BACKEND_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const ARTIFACTS_DIR = process.env.ARTIFACTS_DIR || path.resolve(SCRIPT_DIR, "artifacts");
const USABILITY_REPORT_PATH = process.env.USABILITY_REPORT_PATH || "";
const REQUIRE_MULTIMODAL = process.env.REQUIRE_MULTIMODAL === "1" || process.env.CI === "true";

fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

function assert(cond, message) {
  if (!cond) {
    throw new Error(`E2E Assertion failed: ${message}`);
  }
}

function roundSec(ms) {
  return Math.round((ms / 1000) * 100) / 100;
}

async function runAxeWithContrast(page, label, { strictContrast = true } = {}) {
  const axePath = require.resolve("axe-core/axe.min.js");
  await page.addScriptTag({ path: axePath });
  const results = await page.evaluate(async () => {
    // @ts-ignore - axe injected dynamically
    return await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
  });

  const violations = results.violations || [];
  const passes = results.passes || [];
  const totalRules = passes.length + violations.length;
  const score = totalRules > 0 ? Math.round((passes.length / totalRules) * 100) : 100;

  console.log(
    `[axe ${label}] score ${score}/100 — ${violations.length} violation(s), ${passes.length} pass(es) (WCAG 2.1 AA${
      strictContrast ? " + color-contrast" : ""
    } bloqueia).`
  );
  for (const v of violations) {
    const sample = (v.nodes || []).slice(0, 2).map((n) => n.target.join(" ")).join(", ");
    console.log(`  - [${v.impact}] ${v.id}: ${v.help} (${sample})`);
  }

  const blocking = violations.filter(
    (v) =>
      v.impact === "critical" ||
      v.impact === "serious" ||
      (strictContrast && v.id === "color-contrast")
  );
  assert(
    blocking.length === 0,
    `axe (${label}) encontrou ${blocking.length} violação(ões) bloqueante(s): ${blocking.map((c) => c.id).join(", ")}`
  );
  assert(score >= 95, `axe (${label}) score ${score}/100 abaixo do mínimo 95/100`);
  return violations;
}

async function main() {
  // 1. Healthcheck real do backend + Higiene de Rotas (/iris-intro-preview -> 404 em produção)
  const healthResp = await fetch(`${BACKEND_URL}/api/v1/health`);
  assert(healthResp.ok, `/api/v1/health retornou HTTP ${healthResp.status}`);
  const health = await healthResp.json();
  assert(health.zero_student_database === true, "zero_student_database deve ser true");

  const previewResp = await fetch(`${FRONTEND_URL}/iris-intro-preview`);
  assert(
    previewResp.status === 404,
    `Rota de desenvolvimento /iris-intro-preview deveria retornar 404 em produção, retornou HTTP ${previewResp.status}`
  );
  console.log("[1/7] Backend health OK e /iris-intro-preview isolada (HTTP 404):", {
    status: health.status,
    zero_student_database: health.zero_student_database,
    rag_backend: health.rag_backend,
    preview_status: previewResp.status,
  });

  // Verifica se autenticação/histórico com Postgres está ativa nesta branch
  let authEnabled = false;
  try {
    const provResp = await fetch(`${BACKEND_URL}/api/v1/auth/providers`);
    if (provResp.ok) {
      const prov = await provResp.json();
      authEnabled = Boolean(prov.database_online && prov.local_enabled);
      console.log("[info] Auth providers:", prov);
    }
  } catch {
    authEnabled = false;
  }

  const executablePath = resolveChromeExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  // reducedMotion: "reduce" garante regressão contínua contra travamento do preloader (PR #143/#145)
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 800 },
    acceptDownloads: true,
  });
  const page = await context.newPage();

  const pageErrors = [];
  const serverErrors = [];
  let allowLocalOcr503 = false;
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("response", (resp) => {
    if (resp.status() >= 500) {
      if (allowLocalOcr503 && resp.status() === 503 && resp.url().includes("/api/v1/materials/upload")) {
        return;
      }
      serverErrors.push(`${resp.status()} ${resp.url()}`);
    }
  });

  const teacherEmail = `e2e.${Date.now()}@escola.edu.br`;
  const timings = {
    etapa_1_s: 0,
    etapa_2_s: 0,
    etapa_3_s: 0,
    parametrizacao_etapas_1_a_3_s: 0,
    etapa_4_s: 0,
    etapa_5_s: 0,
    fluxo_completo_etapas_1_a_5_s: 0,
    multimodal_ocr_s: null,
    multimodal_audio_s: null,
    perfil_portatil_roundtrip_s: null,
  };
  const coverage = {
    iris_intro_preview_404: true,
    ocr_image_upload: "not_run",
    audio_voice_transcription: "not_run",
    portable_profile_export_import: "not_run",
    portable_profile_pdf_export: "not_run",
  };

  try {
    // 2. Tela inicial (/): preloader sai sozinho + acessibilidade real em Chromium (com color-contrast)
    await page.goto(`${FRONTEND_URL}/`, { waitUntil: "networkidle" });

    const overlay = page.locator('div[role="presentation"][aria-label="Abertura da marca Íris"]');
    if ((await overlay.count()) > 0) {
      await overlay.waitFor({ state: "detached", timeout: 10_000 });
    }
    await page.getByLabel("E-mail").waitFor({ state: "visible", timeout: 10_000 });
    await runAxeWithContrast(page, "login", { strictContrast: true });
    console.log("[2/7] Tela de login & preloader em reduced-motion OK.");

    // 3. Autenticação real -> Home interna (/inicio) -> Etapa 1, ou Modo Convidado
    if (authEnabled) {
      await page.getByRole("button", { name: "Criar conta" }).click();
      await page.getByLabel("Nome de exibição").fill("Profa. E2E Real");
      await page.getByLabel("E-mail").fill(teacherEmail);
      await page.getByLabel(/^Senha/i).fill("SenhaE2EReal#2026");
      await page.locator('form button[type="submit"]').click();

      await page.waitForURL("**/inicio", { timeout: 15_000 });
      await page.getByRole("heading", { name: /Olá, Profa\. E2E Real/i }).waitFor({
        state: "visible",
        timeout: 10_000,
      });
      await runAxeWithContrast(page, "inicio", { strictContrast: true });

      await page.getByRole("link", { name: /Começar uma adaptação/i }).click();
      await page.waitForURL("**/etapa-1", { timeout: 15_000 });

      const storageCheck = await page.evaluate(() => ({
        sessionVal: window.sessionStorage.getItem("iris_teacher_auth_session_v1"),
        localVal: window.localStorage.getItem("iris_teacher_auth_session_v1"),
      }));
      assert(Boolean(storageCheck.sessionVal), "Sessão docente deve estar em sessionStorage");
      assert(storageCheck.localVal === null, "Sessão docente não deve ser gravada em localStorage");

      const headerText = await page.locator("header").innerText();
      assert(headerText.includes(teacherEmail), `Header deve exibir ${teacherEmail}, exibiu: ${headerText}`);
      console.log("[3/7] Cadastro real + sessionStorage + IrisHeader OK.");
    } else {
      await page.goto(`${FRONTEND_URL}/etapa-1`, { waitUntil: "networkidle" });
      console.log("[3/7] Fluxo convidado na Etapa 1 iniciado.");
    }

    // 4. Multimodal 1: Upload de imagem PNG via OCR na Etapa 1 (#6 / #154)
    const textarea1 = page.locator("#conteudo-principal textarea").first();
    await textarea1.waitFor({ state: "visible", timeout: 10_000 });
    await runAxeWithContrast(page, "etapa-1", { strictContrast: true });

    assert(fs.existsSync(OCR_FIXTURE), `Fixture OCR ausente: ${OCR_FIXTURE}`);
    const ocrInput = page.locator('input[type="file"][accept*=".png"]');
    assert((await ocrInput.count()) > 0, "Input de arquivo da Etapa 1 deve aceitar imagens .png/.jpg/.jpeg");

    const tOcrStart = Date.now();
    allowLocalOcr503 = !REQUIRE_MULTIMODAL;
    const [ocrResp] = await Promise.all([
      page.waitForResponse(
        (resp) => resp.url().includes("/api/v1/materials/upload") && resp.request().method() === "POST",
        { timeout: 30_000 }
      ),
      ocrInput.setInputFiles(OCR_FIXTURE),
    ]);
    allowLocalOcr503 = false;
    timings.multimodal_ocr_s = roundSec(Date.now() - tOcrStart);

    if (ocrResp.status() === 200) {
      const ocrJson = await ocrResp.json();
      assert(ocrJson.metadata?.source_type === "png", `source_type OCR esperado 'png', recebido '${ocrJson.metadata?.source_type}'`);
      await page.waitForFunction(
        () => {
          const ta = document.querySelector("#conteudo-principal textarea");
          return Boolean(ta instanceof HTMLTextAreaElement && ta.value.trim().length >= 50);
        },
        null,
        { timeout: 10_000 }
      );
      const extracted = await textarea1.inputValue();
      assert(
        /fotoss|cloroplastos|quest/i.test(extracted),
        `Texto extraído por OCR não corresponde ao esperado: ${extracted.slice(0, 120)}`
      );
      coverage.ocr_image_upload = "passed";
      console.log(`[4/7] Multimodal OCR (atividade_ocr.png -> ${extracted.length} chars em ${timings.multimodal_ocr_s}s) OK.`);
      // Limpa o formulário para iniciar o fluxo cronometrado RNF-10 com o texto padrão (com PII)
      await page.getByRole("button", { name: /^Limpar$/i }).click();
    } else if (ocrResp.status() === 503 && !REQUIRE_MULTIMODAL) {
      coverage.ocr_image_upload = "skipped_local_tesseract_missing";
      console.warn(
        `[4/7] [aviso] Tesseract local ausente (HTTP 503); validação de contrato multipart da imagem concluída. Em CI (REQUIRE_MULTIMODAL=1) OCR é obrigatório.`
      );
      const btnLimpar = page.getByRole("button", { name: /^Limpar$/i });
      if ((await btnLimpar.count()) > 0) {
        await btnLimpar.click();
      }
    } else {
      const bodyTxt = await ocrResp.text().catch(() => "");
      throw new Error(`Upload OCR falhou com HTTP ${ocrResp.status()}: ${bodyTxt}`);
    }

    // 5. Fluxo completo Etapas 1 -> 2 -> 3 -> 4 -> 5 com cronometragem RNF-10 (< 3 min)
    // Etapa 1 (cronometrada): texto com PII real e 2 questões
    const tEtapa1Start = Date.now();
    await textarea1.fill(
      "Escola Municipal Cecília Meireles\n" +
        "Aluno: Gabriel Silva de Oliveira\n" +
        "CPF: 123.456.789-00\n\n" +
        "Questão 1: Leia o texto sobre fotossíntese e explique como os cloroplastos produzem glicose e oxigênio.\n\n" +
        "Questão 2: Cite dois fatores ambientais que alteram a velocidade desse processo."
    );

    const btnValidar = page.getByRole("button", { name: /Validar e Avançar para Etapa 2/i });
    await btnValidar.click();

    // Se houver PII detectado e sanitizado, o sistema pausa para conferência e muda botão para "Avançar para Etapa 2"
    await page.waitForFunction(
      () => {
        const ta = document.querySelector("#conteudo-principal textarea");
        return ta && !(ta instanceof HTMLTextAreaElement ? ta.value : "").includes("123.456.789-00");
      },
      null,
      { timeout: 15_000 }
    );

    if (page.url().includes("/etapa-1")) {
      const btnAvancar2 = page.getByRole("button", { name: /Avançar para Etapa 2/i });
      await btnAvancar2.click();
    }
    await page.waitForURL("**/etapa-2", { timeout: 15_000 });
    timings.etapa_1_s = roundSec(Date.now() - tEtapa1Start);
    console.log(`[5/7] Etapa 1 (PII Scrubber real) -> Etapa 2 OK (${timings.etapa_1_s}s).`);

    // Etapa 2: Multimodal 2 (Áudio Whisper real) + Perfil Pedagógico Portátil (Exportar JSON/PDF + Reimportar)
    const firstCheckbox = page.locator('[role="checkbox"]').first();
    await firstCheckbox.waitFor({ state: "visible", timeout: 10_000 });
    await runAxeWithContrast(page, "etapa-2", { strictContrast: true });

    // 5a. Multimodal Áudio (Observação por Voz — Faster-Whisper real + confirmação HITL)
    assert(fs.existsSync(AUDIO_FIXTURE), `Fixture de áudio ausente: ${AUDIO_FIXTURE}`);
    const audioInput = page.locator('input[type="file"][accept*="audio"]');
    assert((await audioInput.count()) > 0, "Input de áudio da Observação por Voz não encontrado na Etapa 2");

    const tAudioStart = Date.now();
    const [audioResp] = await Promise.all([
      page.waitForResponse(
        (resp) => resp.url().includes("/api/v1/audio/transcribe") && resp.request().method() === "POST",
        { timeout: 90_000 }
      ),
      audioInput.setInputFiles(AUDIO_FIXTURE),
    ]);
    assert(
      audioResp.status() === 200,
      `POST /api/v1/audio/transcribe retornou HTTP ${audioResp.status()}: ${await audioResp.text().catch(() => "")}`
    );
    const audioJson = await audioResp.json();
    assert(
      typeof audioJson.transcricao === "string" && audioJson.transcricao.trim().length > 10,
      `Transcrição de áudio vazia ou muito curta: ${JSON.stringify(audioJson)}`
    );
    assert(
      Array.isArray(audioJson.sugestoes) && audioJson.sugestoes.length >= 1,
      `Nenhuma característica sugerida pelo áudio: ${JSON.stringify(audioJson)}`
    );

    await page.getByRole("heading", { name: /O que a Íris entendeu/i }).waitFor({ state: "visible", timeout: 10_000 });
    const btnConfirmarVoz = page.getByRole("button", { name: /Confirmar \d+ sugestão/i });
    await btnConfirmarVoz.waitFor({ state: "visible", timeout: 10_000 });
    await btnConfirmarVoz.click();

    await page.waitForFunction(
      () => document.querySelectorAll('[role="checkbox"][aria-checked="true"]').length >= 1,
      null,
      { timeout: 10_000 }
    );
    timings.multimodal_audio_s = roundSec(Date.now() - tAudioStart);
    coverage.audio_voice_transcription = "passed";
    console.log(
      `[5/7] Multimodal Áudio (Whisper -> ${audioJson.sugestoes.length} sugestão(ões) HITL em ${timings.multimodal_audio_s}s) OK.`
    );

    // 5b. Perfil Pedagógico Portátil: Exportação (.json + .pdf) na Etapa 2 e Reimportação na Etapa 1
    const tPerfilStart = Date.now();
    await page.getByRole("button", { name: /Salvar perfil/i }).click();
    const btnBaixarJson = page.getByRole("button", { name: /Baixar para reutilizar/i });
    await btnBaixarJson.waitFor({ state: "visible", timeout: 10_000 });

    const [jsonDownload] = await Promise.all([
      page.waitForEvent("download", { timeout: 15_000 }),
      btnBaixarJson.click(),
    ]);
    const exportedJsonPath = path.join(ARTIFACTS_DIR, "perfil-portatil-e2e.json");
    await jsonDownload.saveAs(exportedJsonPath);
    const exportedProfile = JSON.parse(fs.readFileSync(exportedJsonPath, "utf8"));
    assert(
      typeof exportedProfile.codigo_anonimo === "string" && exportedProfile.codigo_anonimo.startsWith("aluno-"),
      `Código anônimo inválido no perfil exportado: ${exportedProfile.codigo_anonimo}`
    );
    assert(
      Array.isArray(exportedProfile.caracteristicas_selecionadas) &&
        exportedProfile.caracteristicas_selecionadas.length >= 1,
      "Perfil exportado deve conter ao menos 1 característica funcional"
    );

    // Exportação PDF (PDI) via backend real
    const btnBaixarPdfPerfil = page.getByRole("button", { name: /Baixar PDF \(PDI\)/i });
    const [pdfResp, pdfDownload] = await Promise.all([
      page.waitForResponse(
        (resp) => resp.url().includes("/api/v1/perfil/exportar") && resp.request().method() === "POST",
        { timeout: 20_000 }
      ),
      page.waitForEvent("download", { timeout: 20_000 }),
      btnBaixarPdfPerfil.click(),
    ]);
    assert(pdfResp.status() === 200, `POST /api/v1/perfil/exportar retornou HTTP ${pdfResp.status()}`);
    const exportedPdfPath = path.join(ARTIFACTS_DIR, "perfil-portatil-e2e.pdf");
    await pdfDownload.saveAs(exportedPdfPath);
    const pdfMagic = fs.readFileSync(exportedPdfPath).subarray(0, 4).toString("ascii");
    assert(pdfMagic === "%PDF", `PDF do perfil portátil inválido (header: ${pdfMagic})`);
    coverage.portable_profile_pdf_export = "passed";

    // Reimportação do .json na Etapa 1 -> restauração automática na Etapa 2
    await page.goto(`${FRONTEND_URL}/etapa-1`, { waitUntil: "networkidle" });
    const perfilInput = page.locator('input[type="file"][accept*=".json"]');
    assert((await perfilInput.count()) > 0, "Input de importação de perfil .json não encontrado na Etapa 1");
    await perfilInput.setInputFiles(exportedJsonPath);
    await page.getByTestId("previa-importacao").waitFor({ state: "visible", timeout: 10_000 });
    await page.getByRole("button", { name: /Aplicar ao fluxo/i }).click();
    await page.getByTestId("perfil-aplicado").waitFor({ state: "visible", timeout: 10_000 });

    await page.getByRole("button", { name: /Avançar para Etapa 2/i }).click();
    await page.waitForURL("**/etapa-2", { timeout: 15_000 });
    await page.waitForFunction(
      (expectedCount) => document.querySelectorAll('[role="checkbox"][aria-checked="true"]').length >= expectedCount,
      exportedProfile.caracteristicas_selecionadas.length,
      { timeout: 15_000 }
    );
    timings.perfil_portatil_roundtrip_s = roundSec(Date.now() - tPerfilStart);
    coverage.portable_profile_export_import = "passed";
    console.log(
      `[5/7] Perfil Portátil (.json + .pdf + reimportação ${exportedProfile.codigo_anonimo} em ${timings.perfil_portatil_roundtrip_s}s) OK.`
    );

    // 5c. Etapa 2 -> Etapa 3 (cronometrada)
    const tEtapa2Start = Date.now();
    await page.getByRole("button", { name: /Confirmar e Ir para Etapa 3/i }).first().click();
    await page.waitForURL("**/etapa-3", { timeout: 15_000 });
    timings.etapa_2_s = roundSec(Date.now() - tEtapa2Start);

    // Etapa 3 (cronometrada): calibrar andaime e avançar (auditoria WCAG fora da janela cronometrada)
    const btnEtapa3 = page.getByRole("button", { name: /Confirmar nível e travas/i });
    await btnEtapa3.waitFor({ state: "visible", timeout: 10_000 });
    await page.waitForFunction(
      () => {
        const b = Array.from(document.querySelectorAll("button")).find((el) =>
          /Confirmar nível e travas/i.test(el.textContent || "")
        );
        return Boolean(b && !b.disabled);
      },
      null,
      { timeout: 15_000 }
    );
    await runAxeWithContrast(page, "etapa-3", { strictContrast: true });
    const tEtapa3Start = Date.now();
    await btnEtapa3.click();
    await page.waitForURL("**/etapa-4", { timeout: 15_000 });
    timings.etapa_3_s = roundSec(Date.now() - tEtapa3Start);

    // Etapa 4 (cronometrada): gerar adaptação pedagógica e avançar
    const btnExecutar = page.getByRole("button", { name: /Gerar adaptação pedagógica|Executar Sistema Multiagentes/i });
    await btnExecutar.waitFor({ state: "visible", timeout: 10_000 });
    await page.waitForFunction(
      () => {
        const b = Array.from(document.querySelectorAll("button")).find((el) =>
          /Gerar adaptação pedagógica|Executar Sistema Multiagentes/i.test(el.textContent || "")
        );
        return Boolean(b && !b.disabled);
      },
      null,
      { timeout: 10_000 }
    );
    await runAxeWithContrast(page, "etapa-4", { strictContrast: true });
    const tEtapa4Start = Date.now();
    await btnExecutar.click();

    const btnParaEtapa5 = page.getByRole("button", { name: /Avançar para Etapa 5/i });
    await btnParaEtapa5.waitFor({ state: "visible", timeout: 25_000 });
    await btnParaEtapa5.click();
    await page.waitForURL("**/etapa-5", { timeout: 15_000 });
    timings.etapa_4_s = roundSec(Date.now() - tEtapa4Start);

    // Etapa 5 (cronometrada): verificar trava HITL real antes e depois da homologação + auditoria WCAG 2.1 AA
    const btnExportarPdf = page.getByRole("button", { name: /Exportar PDF/i });
    await btnExportarPdf.waitFor({ state: "visible", timeout: 15_000 });
    await runAxeWithContrast(page, "etapa-5", { strictContrast: true });
    assert(await btnExportarPdf.isDisabled(), "Exportar PDF deve ficar desabilitado antes da homologação (HITL)");

    const tEtapa5Start = Date.now();
    const btnAprovarTodas = page.getByRole("button", { name: /Aprovar todas/i });
    if ((await btnAprovarTodas.count()) > 0) {
      await btnAprovarTodas.click();
    } else {
      const botoesQuestao = page.getByRole("button", { name: /^Aprovar questão$/i });
      const total = await botoesQuestao.count();
      assert(total > 0, "Nenhuma questão encontrada para aprovar na Etapa 5");
      for (let i = 0; i < total; i += 1) {
        await botoesQuestao.nth(0).click();
      }
    }
    const btnConfirmarRevisao = page.getByRole("button", { name: /Confirmar revisão final/i });
    await btnConfirmarRevisao.click();

    await page.getByRole("button", { name: /Revisão confirmada/i }).waitFor({ state: "visible", timeout: 10_000 });
    assert(await btnExportarPdf.isEnabled(), "Exportar PDF deve habilitar após confirmar revisão final");
    timings.etapa_5_s = roundSec(Date.now() - tEtapa5Start);
    await runAxeWithContrast(page, "etapa-5-homologada", { strictContrast: true });

    timings.parametrizacao_etapas_1_a_3_s = roundSec(
      (timings.etapa_1_s + timings.etapa_2_s + timings.etapa_3_s) * 1000
    );
    timings.fluxo_completo_etapas_1_a_5_s = roundSec(
      (timings.etapa_1_s + timings.etapa_2_s + timings.etapa_3_s + timings.etapa_4_s + timings.etapa_5_s) * 1000
    );
    assert(
      timings.parametrizacao_etapas_1_a_3_s < 180,
      `RNF-10 violado: parametrização Etapas 1–3 levou ${timings.parametrizacao_etapas_1_a_3_s}s (>= 180s)`
    );
    assert(
      timings.fluxo_completo_etapas_1_a_5_s < 180,
      `RNF-10 violado: fluxo completo Etapas 1–5 levou ${timings.fluxo_completo_etapas_1_a_5_s}s (>= 180s)`
    );
    console.log(
      `[5/7] Etapas 2 -> 3 -> 4 -> 5 (HITL real) OK | RNF-10: Etapas 1–3 = ${timings.parametrizacao_etapas_1_a_3_s}s, Etapas 1–5 = ${timings.fluxo_completo_etapas_1_a_5_s}s (< 180s).`
    );

    // 6. Persistência real no Histórico + Exclusão LGPD (quando authEnabled) + auditoria WCAG em /historico
    if (authEnabled) {
      const btnSalvarHist = page.getByRole("button", { name: /Salvar no Meu Histórico/i });
      await btnSalvarHist.click();
      await page.getByText(/salva no seu histórico|Rascunho salvo/i).waitFor({ state: "visible", timeout: 15_000 });

      await page.goto(`${FRONTEND_URL}/historico`, { waitUntil: "networkidle" });
      await page.getByText(/1 atividade\(s\) encontrada\(s\)/i).waitFor({ state: "visible", timeout: 10_000 });
      await runAxeWithContrast(page, "historico-autenticado", { strictContrast: true });

      await page.getByRole("link", { name: /Revisar \/ Editar/i }).first().click();
      await page.waitForURL("**/etapa-5?historyId=*", { timeout: 15_000 });
      const btnPdfHist = page.getByRole("button", { name: /Exportar PDF/i });
      await btnPdfHist.waitFor({ state: "visible", timeout: 15_000 });
      assert(await btnPdfHist.isEnabled(), "Reabrir atividade homologada do histórico deve manter Exportar PDF habilitado");

      // Atualiza metadado e confirma que a atividade segue homologada no histórico
      await page.locator("#hist-disciplina").fill("Ciências Naturais");
      await page.getByRole("button", { name: /Atualizar no Meu Histórico/i }).click();
      await page.getByText(/Atividade homologada salva no seu histórico/i).waitFor({ state: "visible", timeout: 15_000 });
      assert(await btnPdfHist.isEnabled(), "Atualizar metadados não pode rebaixar atividade homologada");

      // Volta para /historico, confirma atualização persistida e testa exclusão da conta (LGPD)
      await page.goto(`${FRONTEND_URL}/historico`, { waitUntil: "networkidle" });
      await page.getByText(/Ciências Naturais/).first().waitFor({ state: "visible", timeout: 10_000 });
      await page.getByRole("button", { name: /Excluir minha conta e histórico/i }).click();
      await page.getByRole("button", { name: /Confirmar exclusão da conta/i }).click();
      await page.waitForURL(`${FRONTEND_URL}/`, { timeout: 15_000 });
      console.log("[6/7] Histórico no Postgres real + reabertura ?historyId + atualização homologada + exclusão LGPD OK.");
    } else {
      await page.goto(`${FRONTEND_URL}/historico`, { waitUntil: "networkidle" });
      await page.locator("#conteudo-principal h1").waitFor({ state: "visible", timeout: 10_000 });
      await runAxeWithContrast(page, "historico-convidado", { strictContrast: true });
      console.log("[6/7] Histórico docente em modo convidado auditado com WCAG 2.1 AA.");
    }

    assert(pageErrors.length === 0, `Erros de runtime no navegador: ${pageErrors.join(" | ")}`);
    assert(serverErrors.length === 0, `Respostas HTTP >= 500 observadas: ${serverErrors.join(" | ")}`);

    // 7. Registro da telemetria automatizada RNF-10 (< 3 min)
    const usabilityReport = {
      generatedAt: new Date().toISOString(),
      requirement: "RNF-10",
      threshold_seconds: 180,
      measurement_type: "automated_e2e_baseline",
      environment: {
        frontendUrl: FRONTEND_URL,
        backendUrl: BACKEND_URL,
        ci: process.env.CI === "true",
        authEnabled,
        sttModel: process.env.IRIS_STT_MODEL || "small",
        ragBackend: health.rag_backend,
      },
      baseline_ok:
        timings.parametrizacao_etapas_1_a_3_s < 180 && timings.fluxo_completo_etapas_1_a_5_s < 180,
      passed: null,
      human_pilot_status: "pending",
      timings_seconds: timings,
      coverage,
    };

    const artifactUsabilityPath = path.join(ARTIFACTS_DIR, "usabilidade-rnf10.json");
    fs.writeFileSync(artifactUsabilityPath, JSON.stringify(usabilityReport, null, 2), "utf8");
    if (USABILITY_REPORT_PATH) {
      fs.mkdirSync(path.dirname(USABILITY_REPORT_PATH), { recursive: true });
      fs.writeFileSync(USABILITY_REPORT_PATH, JSON.stringify(usabilityReport, null, 2), "utf8");
    }
    console.log(`[7/7] Telemetria RNF-10 salva em: ${artifactUsabilityPath}`);
    console.log("E2E REAL CONCLUÍDO COM SUCESSO!");
  } catch (err) {
    try {
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, "failure.png"), fullPage: true });
    } catch {
      // Ignora erro ao capturar screenshot
    }
    throw err;
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
