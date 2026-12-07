import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { resolveChromeExecutable } from "./wcag-audit.mjs";

const require = createRequire(import.meta.url);

const FRONTEND_URL = (process.env.FRONTEND_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
const BACKEND_URL = (process.env.BACKEND_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const ARTIFACTS_DIR = process.env.ARTIFACTS_DIR || path.resolve(process.cwd(), "frontend/e2e/artifacts");

fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

function assert(cond, message) {
  if (!cond) {
    throw new Error(`E2E Prose Assertion failed: ${message}`);
  }
}

async function runAxe(page, label) {
  const axePath = require.resolve("axe-core/axe.min.js");
  await page.addScriptTag({ path: axePath });
  const results = await page.evaluate(async () => {
    // @ts-ignore - axe injetado dinamicamente
    return await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
  });

  const violations = results.violations || [];
  const blocking = violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  console.log(`[axe prose ${label}] ${violations.length} violation(s) (${blocking.length} critical/serious).`);
  for (const v of violations) {
    const sample = (v.nodes || []).slice(0, 2).map((n) => n.target.join(" ")).join(", ");
    console.log(`  - [${v.impact}] ${v.id}: ${v.help} (${sample})`);
  }
  assert(
    blocking.length === 0,
    `axe (${label}) encontrou ${blocking.length} violação(ões) bloqueante(s): ${blocking.map((c) => `${c.id}[${c.impact}]`).join(", ")}`
  );
}

const TEXTO_CORRIDO_E2E =
  "O Ciclo da Água na Natureza\n\n" +
  "1. Introdução\n" +
  "A água circula continuamente entre os oceanos, a atmosfera e os continentes por meio de processos físicos fundamentais.\n\n" +
  "2. Etapas Principais\n" +
  "O movimento contínuo da água envolve três transformações essenciais:\n" +
  "- Evaporação da água líquida aquecida pela radiação solar\n" +
  "- Condensação do vapor em gotículas que formam nuvens\n" +
  "- Precipitação em forma de chuva, granizo ou neve\n\n" +
  "3. Importância Ecológica\n" +
  "Esse ciclo renova os mananciais de água doce, regula o clima regional e sustenta os ecossistemas terrestres.";

async function main() {
  const healthResp = await fetch(`${BACKEND_URL}/api/v1/health`);
  assert(healthResp.ok, `/api/v1/health retornou HTTP ${healthResp.status}`);

  const executablePath = resolveChromeExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  const pageErrors = [];
  const serverErrors = [];
  let organizeProseCalled = false;
  let adaptRequestMode = null;

  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("response", (resp) => {
    if (resp.status() >= 500) {
      serverErrors.push(`${resp.status()} ${resp.url()}`);
    }
    if (resp.url().includes("/api/v1/materials/organize-prose") && resp.status() === 200) {
      organizeProseCalled = true;
    }
  });
  page.on("request", (req) => {
    if (req.url().includes("/api/v1/agents/adapt") && req.method() === "POST") {
      try {
        const body = JSON.parse(req.postData() || "{}");
        adaptRequestMode = body.content_mode ?? null;
      } catch {
        // ignora
      }
    }
  });

  try {
    // Etapa 1: submeter texto corrido e validar ProseStructurePreview via POST /organize-prose
    await page.goto(`${FRONTEND_URL}/etapa-1`, { waitUntil: "networkidle" });

    const textarea1 = page.locator("#conteudo-principal textarea").first();
    await textarea1.waitFor({ state: "visible", timeout: 10_000 });
    await textarea1.fill(TEXTO_CORRIDO_E2E);

    const prosePreview = page.getByTestId("prose-structure-preview");
    await prosePreview.waitFor({ state: "visible", timeout: 15_000 });
    await prosePreview.getByText(/Título: O Ciclo da Água na Natureza/i).waitFor({ state: "visible", timeout: 10_000 });
    await prosePreview.getByText(/Lista com marcadores/i).waitFor({ state: "visible", timeout: 10_000 });
    assert(organizeProseCalled, "POST /api/v1/materials/organize-prose deve ser chamado com sucesso na Etapa 1");

    const radioProse = page.getByRole("radio", { name: /Texto corrido/i });
    assert((await radioProse.getAttribute("aria-checked")) === "true", "Modo Texto corrido deve ficar selecionado");
    await runAxe(page, "etapa-1-prose");

    await page.getByRole("button", { name: /Validar e Avançar para Etapa 2/i }).click();
    await page.waitForURL("**/etapa-2", { timeout: 15_000 });
    console.log("[1/4] Etapa 1 (organize-prose + ProseStructurePreview) -> Etapa 2 OK.");

    // Etapa 2: conferir contexto de texto corrido e selecionar característica
    await page.getByText(/Texto corrido/i).first().waitFor({ state: "visible", timeout: 10_000 });
    const firstCheckbox = page.locator('[role="checkbox"]').first();
    await firstCheckbox.waitFor({ state: "visible", timeout: 10_000 });
    await firstCheckbox.click();
    await page.getByRole("button", { name: /Confirmar e Ir para Etapa 3/i }).first().click();
    await page.waitForURL("**/etapa-3", { timeout: 15_000 });

    // Etapa 3: calibrar andaime e avançar
    const btnEtapa3 = page.getByRole("button", { name: /Confirmar nível e travas/i });
    await btnEtapa3.waitFor({ state: "visible", timeout: 10_000 });
    await btnEtapa3.click();
    await page.waitForURL("**/etapa-4", { timeout: 15_000 });
    console.log("[2/4] Etapas 2 e 3 (preservação de estado de texto corrido) OK.");

    // Etapa 4: gerar adaptação pedagógica em modo determinístico sobre texto corrido
    const btnConfigAvancadas = page.getByRole("button", { name: /Configurações avançadas de IA/i });
    if ((await btnConfigAvancadas.count()) > 0 && (await btnConfigAvancadas.getAttribute("aria-expanded")) !== "true") {
      await btnConfigAvancadas.click();
    }
    const providerSelect = page.getByLabel(/Provedor de IA/i);
    if ((await providerSelect.count()) > 0) {
      await providerSelect.waitFor({ state: "visible", timeout: 10_000 });
      await providerSelect.selectOption("extractive");
    }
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
    await btnExecutar.click();

    const btnParaEtapa5 = page.getByRole("button", { name: /Avançar para Etapa 5/i });
    await btnParaEtapa5.waitFor({ state: "visible", timeout: 25_000 });
    assert(adaptRequestMode === "prose", `POST /api/v1/agents/adapt deve receber content_mode='prose', recebeu: ${adaptRequestMode}`);
    await page.getByText(/Bloco 1/i).first().waitFor({ state: "visible", timeout: 10_000 });
    await btnParaEtapa5.click();
    await page.waitForURL("**/etapa-5", { timeout: 15_000 });
    console.log("[3/4] Etapa 4 (multiagentes em modo prose) -> Etapa 5 OK.");

    // Etapa 5: revisar blocos, homologar e exportar PDF + DOCX
    await page.getByText(/Revise a adaptação do texto corrido, bloco por bloco/i).waitFor({ state: "visible", timeout: 15_000 });
    const btnExportarPdf = page.getByRole("button", { name: /Exportar PDF/i });
    const btnExportarDocx = page.getByRole("button", { name: /Exportar DOCX/i });
    await btnExportarPdf.waitFor({ state: "visible", timeout: 15_000 });
    assert(await btnExportarPdf.isDisabled(), "Exportar PDF deve ficar bloqueado antes da homologação");
    assert(await btnExportarDocx.isDisabled(), "Exportar DOCX deve ficar bloqueado antes da homologação");

    const btnAprovarTodos = page.getByRole("button", { name: /Aprovar todos/i });
    if ((await btnAprovarTodos.count()) > 0) {
      await btnAprovarTodos.click();
    } else {
      const botoesBloco = page.getByRole("button", { name: /^Aprovar bloco$/i });
      const total = await botoesBloco.count();
      assert(total > 0, "Nenhum bloco encontrado para aprovar na Etapa 5");
      for (let i = 0; i < total; i += 1) {
        await botoesBloco.nth(0).click();
      }
    }

    const btnConfirmarRevisao = page.getByRole("button", { name: /Confirmar revisão final/i });
    await btnConfirmarRevisao.waitFor({ state: "visible", timeout: 10_000 });
    await page.waitForFunction(
      () => {
        const btns = Array.from(document.querySelectorAll("button"));
        const target = btns.find((b) => /Confirmar revisão final/i.test(b.textContent || ""));
        return Boolean(target && !target.disabled);
      },
      null,
      { timeout: 10_000 }
    );
    await btnConfirmarRevisao.click();
    await page.getByRole("button", { name: /Revisão confirmada/i }).waitFor({ state: "visible", timeout: 10_000 });
    assert(await btnExportarPdf.isEnabled(), "Exportar PDF deve habilitar após homologação");
    assert(await btnExportarDocx.isEnabled(), "Exportar DOCX deve habilitar após homologação");

    // Dispara exportação real PDF e DOCX e valida HTTP 200 + content-type
    const [pdfResp] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/export?formato=pdf") && r.request().method() === "POST"),
      btnExportarPdf.click(),
    ]);
    assert(pdfResp.status() === 200, `Exportação PDF retornou HTTP ${pdfResp.status()}`);
    assert(
      (pdfResp.headers()["content-type"] || "").includes("application/pdf"),
      `Content-Type PDF inválido: ${pdfResp.headers()["content-type"]}`
    );

    const [docxResp] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/export?formato=docx") && r.request().method() === "POST"),
      btnExportarDocx.click(),
    ]);
    assert(docxResp.status() === 200, `Exportação DOCX retornou HTTP ${docxResp.status()}`);
    assert(
      (docxResp.headers()["content-type"] || "").includes(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ),
      `Content-Type DOCX inválido: ${docxResp.headers()["content-type"]}`
    );

    await runAxe(page, "etapa-5-prose");
    console.log("[4/4] Etapa 5 (HITL + exportação PDF e DOCX para texto corrido) OK.");

    assert(pageErrors.length === 0, `Erros de runtime no navegador: ${pageErrors.join(" | ")}`);
    assert(serverErrors.length === 0, `Respostas HTTP >= 500 observadas: ${serverErrors.join(" | ")}`);
    console.log("E2E DE TEXTOS CORRIDOS (PROSESTRUCTURE) CONCLUÍDO COM SUCESSO!");
  } catch (err) {
    try {
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, "failure-prose.png"), fullPage: true });
    } catch {
      // ignora erro de screenshot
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
