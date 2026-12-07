// @vitest-environment jsdom
import React from "react";
import axe from "axe-core";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "../src/contexts/ThemeContext";
import { AuthProvider } from "../src/contexts/AuthContext";
import { Step1MaterialIntake } from "../src/components/Step1MaterialIntake";
import { Step4AgentAdaptation } from "../src/components/Step4AgentAdaptation";
import { Step5Review } from "../src/components/Step5Review";
import { ProseStructurePreview } from "../src/components/ProseStructurePreview";
import {
  detectMaterialContentMode,
  organizeProseMaterial,
  summarizeProseStructure,
  type ProseStructure,
} from "../src/services/materialsApi";
import {
  loadStep1StateFromSession,
  saveStep1StateToSession,
} from "../src/services/catalogsApi";
import { validarEntrada, type Step5Entrada } from "../src/services/comparisonCards";
import type { MultiAgentMaterialResponse } from "../src/services/agentsApi";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  usePathname: () => "/etapa-1",
}));

const PROSE_TEXT =
  "O Ciclo da Água na Natureza\n\n" +
  "1. Introdução\n" +
  "A água circula continuamente entre os oceanos, a atmosfera e os continentes.\n\n" +
  "2. Etapas Principais\n" +
  "O movimento contínuo envolve três transformações:\n" +
  "- Evaporação da água líquida aquecida pelo sol\n" +
  "- Condensação em nuvens\n" +
  "- Precipitação em forma de chuva";

const MOCK_PROSE_STRUCTURE: ProseStructure = {
  title: "O Ciclo da Água na Natureza",
  total_elements: 8,
  max_depth: 4,
  root_nodes: [
    {
      id: "node_1",
      element_type: "title",
      content: "O Ciclo da Água na Natureza",
      order: 1,
      level: 1,
      parent_id: null,
      children: [
        {
          id: "node_2",
          element_type: "section",
          content: "1. Introdução",
          order: 2,
          level: 2,
          parent_id: "node_1",
          children: [
            {
              id: "p_3",
              element_type: "paragraph",
              content: "A água circula continuamente entre os oceanos, a atmosfera e os continentes.",
              order: 3,
              level: 3,
              parent_id: "node_2",
              children: [],
            },
          ],
        },
        {
          id: "node_4",
          element_type: "section",
          content: "2. Etapas Principais",
          order: 4,
          level: 2,
          parent_id: "node_1",
          children: [
            {
              id: "p_5",
              element_type: "paragraph",
              content: "O movimento contínuo envolve três transformações:",
              order: 5,
              level: 3,
              parent_id: "node_4",
              children: [],
            },
            {
              id: "list_6",
              element_type: "list",
              content: "- Evaporação\n- Condensação\n- Precipitação",
              order: 6,
              level: 3,
              parent_id: "node_4",
              metadata: { list_type: "unordered", item_count: 3 },
              children: [
                {
                  id: "item_7",
                  element_type: "list_item",
                  content: "Evaporação da água líquida aquecida pelo sol",
                  order: 7,
                  level: 4,
                  parent_id: "list_6",
                  children: [],
                },
                {
                  id: "item_8",
                  element_type: "list_item",
                  content: "Condensação em nuvens",
                  order: 8,
                  level: 4,
                  parent_id: "list_6",
                  children: [],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

async function violacoesAxe(container: HTMLElement) {
  const res = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] },
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  return res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" | ")}`);
}

beforeEach(() => {
  window.sessionStorage.clear();
  pushMock.mockReset();
});

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe("Serviços de Texto Corrido (materialsApi e comparisonCards)", () => {
  it("detectMaterialContentMode distingue texto corrido (inclusive seções numeradas) de questões numeradas", () => {
    expect(detectMaterialContentMode(PROSE_TEXT)).toBe("prose");
    expect(
      detectMaterialContentMode(
        "Questão 1: Explique como os cloroplastos produzem glicose.\n\nQuestão 2: Cite dois fatores ambientais."
      )
    ).toBe("questions");
    expect(
      detectMaterialContentMode(
        "1. Leia o texto sobre fotossíntese e explique como ocorre a absorção de luz."
      )
    ).toBe("questions");
    expect(
      detectMaterialContentMode(
        "Marque a alternativa correta:\na) Evaporação\nb) Condensação"
      )
    ).toBe("questions");
    expect(
      detectMaterialContentMode(
        "Avaliação de Ciências sobre o ciclo da água. Questão 1: Explique a evaporação."
      )
    ).toBe("questions");
    // Não deve gerar falso positivo em frases de texto corrido com "item N" ou "exercício 2025"
    expect(
      detectMaterialContentMode(
        "História Econômica\n\nNo exercício 2025, a produção agrícola cresceu conforme o item 2 da legislação ambiental."
      )
    ).toBe("prose");
  });

  it("summarizeProseStructure contabiliza títulos, seções, parágrafos, listas e itens", () => {
    const summary = summarizeProseStructure(MOCK_PROSE_STRUCTURE);
    expect(summary.totalElements).toBe(8);
    expect(summary.maxDepth).toBe(4);
    expect(summary.titles).toBe(1);
    expect(summary.sections).toBe(2);
    expect(summary.paragraphs).toBe(2);
    expect(summary.lists).toBe(1);
    expect(summary.listItems).toBe(2);
    expect(summary.hasHierarchy).toBe(true);
  });

  it("organizeProseMaterial consome POST /api/v1/materials/organize-prose e trata erros 422", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => MOCK_PROSE_STRUCTURE,
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 422,
        json: async () => ({
          detail: {
            detail: "O texto fornecido para organização estrutural está vazio.",
            code: "EMPTY_TEXT",
            field: "text",
          },
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const res = await organizeProseMaterial(PROSE_TEXT);
    expect(res.title).toBe("O Ciclo da Água na Natureza");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/materials/organize-prose"),
      expect.objectContaining({ method: "POST" })
    );

    await expect(organizeProseMaterial("   ")).rejects.toMatchObject({
      code: "EMPTY_TEXT",
      statusCode: 422,
    });
  });

  it("validarEntrada preserva content_mode, prose_structure e rotulo sem quebrar payloads legados", () => {
    const legado = validarEntrada({
      titulo: "Prova",
      questoes: [
        {
          id: "q_1",
          original: "Explique a fotossíntese.",
          adaptado: "**Explique** a fotossíntese.",
          justificativas: ["Verbo destacado."],
          id_caracteristica: "sobrecarga_memoria_trabalho_comandos_multiplos",
          nivel: 1,
          adaptacao_aplicada: true,
        },
      ],
    });
    expect(legado).not.toBeNull();
    expect(legado?.content_mode).toBeUndefined();

    const prosa = validarEntrada({
      titulo: "O Ciclo da Água",
      content_mode: "prose",
      prose_structure: MOCK_PROSE_STRUCTURE,
      questoes: [
        {
          id: "prose_1",
          original: "1. Introdução\nA água circula continuamente.",
          adaptado: "1. Introdução\nA água circula continuamente.",
          justificativas: [],
          id_caracteristica: "atencao_sustentada_textos_longos",
          nivel: 2,
          adaptacao_aplicada: false,
          rotulo: "1. Introdução",
          tipo_unidade: "secao",
        },
      ],
    });
    expect(prosa?.content_mode).toBe("prose");
    expect(prosa?.prose_structure?.title).toBe("O Ciclo da Água na Natureza");
    expect(prosa?.questoes[0].rotulo).toBe("1. Introdução");
    expect(prosa?.questoes[0].tipo_unidade).toBe("secao");
  });
});

describe("Etapa 1: Detecção, conferência hierárquica ProseStructure e acessibilidade", () => {
  it("ProseStructurePreview renderiza títulos, seções, parágrafos e listas sem violações axe", async () => {
    const { container } = render(
      <main>
        <h1>Etapa 1</h1>
        <h2>Conferência</h2>
        <ProseStructurePreview
          structure={MOCK_PROSE_STRUCTURE}
          isLoading={false}
          error={null}
          onRefresh={() => {}}
        />
      </main>
    );

    const preview = screen.getByTestId("prose-structure-preview");
    expect(within(preview).getByText("Título: O Ciclo da Água na Natureza")).toBeTruthy();
    expect(within(preview).getByText("1. Introdução")).toBeTruthy();
    expect(within(preview).getByText("2. Etapas Principais")).toBeTruthy();
    expect(within(preview).getByText("Evaporação da água líquida aquecida pelo sol")).toBeTruthy();
    expect(within(preview).getByText(/Lista com marcadores \(2\)/)).toBeTruthy();

    expect(await violacoesAxe(container)).toEqual([]);
  });

  it("Step1MaterialIntake detecta texto corrido, chama /organize-prose, exibe hierarquia e salva estado na sessão", async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (String(url).includes("/api/v1/materials/organize-prose")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => MOCK_PROSE_STRUCTURE,
        });
      }
      if (String(url).includes("/api/v1/materials/text")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            status: "success",
            message: "Material textual validado e sanitizado com sucesso.",
            raw_text: PROSE_TEXT,
            metadata: {
              source_type: "text",
              char_count: PROSE_TEXT.length,
              word_count: 42,
              sanitized: false,
              pii_removed_count: 0,
            },
          }),
        });
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(
      <ThemeProvider>
        <Step1MaterialIntake />
      </ThemeProvider>
    );

    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: PROSE_TEXT } });

    await waitFor(
      () => {
        expect(screen.getByTestId("prose-structure-preview")).toBeTruthy();
        expect(screen.getByText("Título: O Ciclo da Água na Natureza")).toBeTruthy();
      },
      { timeout: 2500 }
    );

    const radioProse = screen.getByRole("radio", { name: /Texto corrido/i });
    expect(radioProse.getAttribute("aria-checked")).toBe("true");
    expect(await violacoesAxe(container)).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: /Validar e Avançar para Etapa 2/i }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/etapa-2");
    });

    const saved = loadStep1StateFromSession();
    expect(saved?.contentMode).toBe("prose");
    expect(saved?.proseStructure?.title).toBe("O Ciclo da Água na Natureza");
  });
});

describe("Etapas 4 e 5: Adaptação multiagentes e revisão HITL de textos corridos", () => {
  it("Step4AgentAdaptation carrega modo texto corrido da Etapa 1 e envia content_mode='prose' para /api/v1/agents/adapt", async () => {
    saveStep1StateToSession({
      textContent: PROSE_TEXT,
      metadata: null,
      selectedFile: null,
      confirmedForStep2: true,
      contentMode: "prose",
      proseStructure: MOCK_PROSE_STRUCTURE,
    });

    const mockStep4Response: MultiAgentMaterialResponse = {
      status: "success",
      titulo: "O Ciclo da Água na Natureza",
      content_mode: "prose",
      prose_structure: MOCK_PROSE_STRUCTURE,
      provider: "extractive",
      model: "deterministic-fallback",
      nivel: 2,
      selected_ids: ["atencao_sustentada_textos_longos"],
      pii_substituicoes: 0,
      total_questoes: 2,
      aprovadas_auditor: 2,
      requerem_revisao_humana: 0,
      total_ms: 25.4,
      total_tokens: 0,
      etapa5_entrada: {
        titulo: "O Ciclo da Água na Natureza",
        content_mode: "prose",
        prose_structure: MOCK_PROSE_STRUCTURE,
        questoes: [
          {
            id: "prose_1",
            original: "O Ciclo da Água na Natureza\n\n1. Introdução\nA água circula continuamente.",
            adaptado: "O Ciclo da Água na Natureza\n\n1. Introdução\nA água circula continuamente.",
            justificativas: ["Estrutura de seção preservada."],
            id_caracteristica: "atencao_sustentada_textos_longos",
            nivel: 2,
            adaptacao_aplicada: false,
            rotulo: "1. Introdução",
            tipo_unidade: "secao",
          },
          {
            id: "prose_2",
            original: "2. Etapas Principais\n- Evaporação\n- Condensação",
            adaptado: "2. Etapas Principais\n- Evaporação\n- Condensação",
            justificativas: ["Lista com marcadores preservada."],
            id_caracteristica: "atencao_sustentada_textos_longos",
            nivel: 2,
            adaptacao_aplicada: false,
            rotulo: "2. Etapas Principais",
            tipo_unidade: "secao",
          },
        ],
      },
      questoes_trace: [
        {
          id: "prose_1",
          numero_original: "1",
          original: "O Ciclo da Água na Natureza\n\n1. Introdução\nA água circula continuamente.",
          adaptado: "O Ciclo da Água na Natureza\n\n1. Introdução\nA água circula continuamente.",
          justificativas: ["Estrutura de seção preservada."],
          id_caracteristica: "atencao_sustentada_textos_longos",
          caracteristicas_selecionadas: ["atencao_sustentada_textos_longos"],
          nivel: 2,
          adaptacao_aplicada: false,
          aprovado_final: true,
          requer_revisao_humana: false,
          tipo_unidade: "secao",
          rotulo_unidade: "1. Introdução",
          extrator: {
            invariants: {
              conceitos_obrigatorios: ["água", "atmosfera"],
              termos_tecnicos_intocaveis: ["água"],
              verbo_comando_bncc: "compreender",
              operacao_cognitiva: "compreender o ciclo hidrológico",
              habilidade_bncc_sugerida: null,
              alerta_anti_muleta: null,
              justificativa_preservacao: "Preserva conceitos centrais.",
            },
            telemetry: {
              provider: "extractive",
              model: "deterministic-fallback",
              used_fallback: true,
              total_ms: 1.0,
              prompt_tokens: 0,
              completion_tokens: 0,
            },
          },
          estrategista: {
            diretiva: "Organizar o texto em blocos visuais [T1]",
            intervencoes: [
              {
                id_caracteristica: "atencao_sustentada_textos_longos",
                texto: "Organizar o texto em blocos visuais [T1]",
                citacoes: ["T1"],
                origem: "catalogo",
              },
            ],
            fontes: [],
            caracteristicas_sem_evidencia: [],
            trechos_fora_do_filtro: [],
            intervencoes_descartadas: [],
            telemetry: {
              metodo_solicitado: "bm25",
              metodo_efetivo: "bm25",
              provider: "extractive",
              model: "deterministic-fallback",
              used_fallback: true,
              motivo_fallback: null,
              n_trechos: 0,
              total_ms: 1.0,
              total_tokens: 0,
            },
          },
          tentativas: [
            {
              tentativa: 1,
              texto_minuta: "O Ciclo da Água na Natureza\n\n1. Introdução\nA água circula continuamente.",
              justificativas: ["Estrutura de seção preservada."],
              escopo_aprovado: true,
              violacoes_escopo: [],
              trcc: 1.0,
              conceitos_retidos: ["água"],
              conceitos_ausentes: [],
              intocaveis_ausentes: [],
              resolucao_indevida: false,
              intrusoes: [],
              aprovado_auditor: true,
              motivos_auditor: [],
              feedback_gerado: null,
              total_ms: 2.0,
            },
          ],
          ciclo_resumo: {
            chamadas: 1,
            chamadas_com_fallback: 1,
            total_ms: 4.0,
            prompt_tokens: 0,
            completion_tokens: 0,
            total_tokens: 0,
            nivel: 2,
            limite_ms: 40000,
            dentro_do_limite: true,
          },
        },
      ],
    };

    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (String(url).includes("/api/v1/agents/privacy-status")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            external_llm_allowed: false,
            active_provider: "extractive",
            active_provider_is_external: false,
            aviso_docente_local: "Processamento local ativo.",
            aviso_docente_externo: "",
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => mockStep4Response,
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ThemeProvider>
        <Step4AgentAdaptation />
      </ThemeProvider>
    );

    const radioProse4 = screen.getByRole("radio", { name: /Texto corrido/i });
    const radioQuestions4 = screen.getByRole("radio", { name: /Questões numeradas/i });
    expect(radioProse4.getAttribute("aria-checked")).toBe("true");
    expect(radioQuestions4.getAttribute("aria-checked")).toBe("false");

    // Alterna para Questões numeradas e volta para Texto corrido antes de executar
    fireEvent.click(radioQuestions4);
    expect(radioQuestions4.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(radioProse4);
    expect(radioProse4.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: /Executar Sistema Multiagentes/i }));

    await waitFor(() => {
      expect(screen.getByText(/Bloco 1 · 1\. Introdução/)).toBeTruthy();
    });

    const adaptCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes("/api/v1/agents/adapt")
    );
    expect(adaptCall).toBeTruthy();
    const sentBody = JSON.parse(String(adaptCall![1].body));
    expect(sentBody.content_mode).toBe("prose");
    expect(sentBody.titulo).toBe("O Ciclo da Água na Natureza");
  });

  it("Step5Review renderiza blocos de texto corrido com trava HITL e acessibilidade WCAG 2.1 AA", async () => {
    const entradaProsa: Step5Entrada = {
      titulo: "O Ciclo da Água na Natureza",
      content_mode: "prose",
      prose_structure: MOCK_PROSE_STRUCTURE,
      questoes: [
        {
          id: "prose_1",
          original: "1. Introdução\nA água circula continuamente entre os oceanos e continentes.",
          adaptado: "1. Introdução\nA água circula continuamente entre os oceanos e continentes.",
          justificativas: ["Bloco estruturado preservando a hierarquia da seção."],
          id_caracteristica: "atencao_sustentada_textos_longos",
          nivel: 2,
          adaptacao_aplicada: false,
          rotulo: "1. Introdução",
          tipo_unidade: "secao",
        },
      ],
    };

    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (String(url).includes("/api/v1/auth/providers")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ database_online: false, local_enabled: false, google_enabled: false }),
        });
      }
      if (String(url).includes("/api/v1/sessions")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            id: "sessao-prosa-1",
            titulo: entradaProsa.titulo,
            revisao: 0,
            homologada: false,
            pode_exportar: false,
            pode_homologar: false,
            versao_final: entradaProsa.questoes[0].adaptado,
            questoes: [
              {
                id: "prose_1",
                original: entradaProsa.questoes[0].original,
                adaptado: entradaProsa.questoes[0].adaptado,
                aprovada: false,
                editada: false,
              },
            ],
          }),
        });
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(
      <ThemeProvider>
        <AuthProvider>
          <Step5Review entrada={entradaProsa} />
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Revise a adaptação do texto corrido, bloco por bloco/i)).toBeTruthy();
      expect(screen.getByText(/Original · bloco 1 \(1\. Introdução\)/i)).toBeTruthy();
    });

    const btnPdf = screen.getByRole("button", { name: /Exportar PDF/i });
    expect((btnPdf as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("button", { name: /Aprovar bloco/i })).toBeTruthy();
    expect(await violacoesAxe(container)).toEqual([]);
  });

  it("Step4AgentAdaptation prioriza step1.contentMode='prose' mesmo quando há savedStep4 antigo em modo 'questions'", async () => {
    saveStep1StateToSession({
      textContent: PROSE_TEXT,
      metadata: null,
      selectedFile: null,
      confirmedForStep2: true,
      contentMode: "prose",
      proseStructure: MOCK_PROSE_STRUCTURE,
    });
    window.sessionStorage.setItem(
      "iris_session_step4_multiagent_v1",
      JSON.stringify({
        status: "success",
        titulo: "Prova antiga",
        content_mode: "questions",
        provider: "extractive",
        model: "deterministic-fallback",
        nivel: 2,
        selected_ids: ["sobrecarga_memoria_trabalho_comandos_multiplos"],
        pii_substituicoes: 0,
        total_questoes: 0,
        aprovadas_auditor: 0,
        requerem_revisao_humana: 0,
        total_ms: 10,
        total_tokens: 0,
        etapa5_entrada: { titulo: "Prova antiga", content_mode: "questions", questoes: [] },
        questoes_trace: [],
      })
    );

    render(
      <ThemeProvider>
        <Step4AgentAdaptation />
      </ThemeProvider>
    );

    const radioProse = screen.getByRole("radio", { name: /Texto corrido/i });
    const radioQuestions = screen.getByRole("radio", { name: /Questões numeradas/i });
    expect(radioProse.getAttribute("aria-checked")).toBe("true");
    expect(radioQuestions.getAttribute("aria-checked")).toBe("false");
  });

  it("Step1MaterialIntake limpa proseStructure antiga quando /organize-prose falha e invalida cache antigo da Etapa 4 ao limpar", async () => {
    window.sessionStorage.setItem("iris_session_step4_multiagent_v1", JSON.stringify({ titulo: "Antiga" }));

    let callCount = 0;
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (String(url).includes("/api/v1/materials/organize-prose")) {
        callCount += 1;
        if (callCount === 1) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => MOCK_PROSE_STRUCTURE,
          });
        }
        return Promise.resolve({
          ok: false,
          status: 500,
          json: async () => ({ detail: { detail: "Falha simulada no servidor.", code: "INTERNAL_ERROR" } }),
        });
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ThemeProvider>
        <Step1MaterialIntake />
      </ThemeProvider>
    );

    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: PROSE_TEXT } });

    await waitFor(
      () => {
        expect(screen.getByText("Título: O Ciclo da Água na Natureza")).toBeTruthy();
      },
      { timeout: 2500 }
    );

    // Altera texto e simula falha na nova organização: árvore antiga deve sumir e exibir alerta sem loop
    fireEvent.change(textarea, {
      target: {
        value:
          "Outro texto corrido pedagógico suficientemente longo sobre fotossíntese e energia solar nas plantas terrestres.",
      },
    });

    await waitFor(
      () => {
        expect(screen.getByText(/Falha simulada no servidor\./i)).toBeTruthy();
      },
      { timeout: 2500 }
    );
    expect(screen.queryByText("Título: O Ciclo da Água na Natureza")).toBeNull();

    // Limpar material também deve limpar o cache antigo da Etapa 4
    fireEvent.click(screen.getByRole("button", { name: /Limpar/i }));
    expect(window.sessionStorage.getItem("iris_session_step4_multiagent_v1")).toBeNull();
  });

  it("Step4AgentAdaptation omite titulo placeholder padrão para o backend usar prose_structure.title", async () => {
    saveStep1StateToSession({
      textContent: PROSE_TEXT,
      metadata: null,
      selectedFile: null,
      confirmedForStep2: true,
      contentMode: "prose",
      proseStructure: null,
    });

    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (String(url).includes("/api/v1/agents/privacy-status")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            external_llm_allowed: false,
            active_provider: "extractive",
            active_provider_is_external: false,
            aviso_docente_local: "Processamento local ativo.",
            aviso_docente_externo: "",
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          status: "success",
          titulo: "O Ciclo da Água na Natureza",
          content_mode: "prose",
          prose_structure: MOCK_PROSE_STRUCTURE,
          provider: "extractive",
          model: "deterministic-fallback",
          nivel: 2,
          selected_ids: ["sobrecarga_memoria_trabalho_comandos_multiplos"],
          pii_substituicoes: 0,
          total_questoes: 0,
          aprovadas_auditor: 0,
          requerem_revisao_humana: 0,
          total_ms: 10,
          total_tokens: 0,
          etapa5_entrada: { titulo: "O Ciclo da Água na Natureza", content_mode: "prose", questoes: [] },
          questoes_trace: [],
        }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ThemeProvider>
        <Step4AgentAdaptation />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /Executar Sistema Multiagentes/i }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).includes("/api/v1/agents/adapt"))
      ).toBe(true);
    });

    const adaptCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes("/api/v1/agents/adapt")
    );
    expect(adaptCall).toBeTruthy();
    const sentBody = JSON.parse(String(adaptCall![1].body));
    expect(sentBody.content_mode).toBe("prose");
    expect(sentBody.titulo).toBeUndefined();
  });
});
