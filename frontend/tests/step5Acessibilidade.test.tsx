// @vitest-environment jsdom
import React from "react";
import axe from "axe-core";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IrisSidebar } from "../src/components/IrisSidebar";
import { JustificativaCard } from "../src/components/JustificativaCard";
import { ReviewEditor } from "../src/components/ReviewEditor";
import { formatarResumoRevisao, Step5Review } from "../src/components/Step5Review";
import { ThemeProvider } from "../src/contexts/ThemeContext";
import catalogoRaw from "../../rag/catalogs/tdah_caracteristicas_funcionais.json";
import type { CharacteristicItem } from "../src/services/catalogsApi";
import { indicadoresAndaime, montarCartao } from "../src/services/comparisonCards";
import { ETAPA5_DEMO } from "../src/services/etapa5Demo";
import type { SessaoRevisao } from "../src/services/sessionReview";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/etapa-5" }));

const CATALOGO = catalogoRaw.caracteristicas as unknown as CharacteristicItem[];
afterEach(cleanup);

const sessao: SessaoRevisao = {
  id: "s1",
  titulo: "Aula",
  revisao: 0,
  homologada: false,
  pode_exportar: false,
  pode_homologar: false,
  versao_final: "",
  questoes: ETAPA5_DEMO.questoes.map((q) => ({ id: q.id, original: q.original, adaptado: q.adaptado, aprovada: false, editada: false })),
};

const tela = () => (
  <main>
    <h1>Revisão</h1>
    <ReviewEditor
      sessao={sessao}
      extras={(q, i) => {
        const d = ETAPA5_DEMO.questoes[i];
        return <JustificativaCard numero={i + 1} cartao={montarCartao(d, CATALOGO)} original={q.original} adaptado={q.adaptado} indicadores={indicadoresAndaime(q.adaptado)} />;
      }}
    />
  </main>
);

// jsdom não calcula layout nem cor: contraste e quebra de linha são verificados no navegador real (e2e) e em contraste.test.
async function violacoes(container: HTMLElement) {
  const r = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] },
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
  });
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" | ")}`);
}

describe("Etapa 5: acessibilidade (WCAG 2.1 AA)", () => {
  it("sem violações do axe com os cartões fechados", async () => {
    const { container } = render(tela());
    expect(await violacoes(container)).toEqual([]);
  });

  it("sem violações do axe com os cartões abertos", async () => {
    const { container } = render(tela());
    for (const b of screen.getAllByRole("button", { name: /Por que mudou/ })) fireEvent.click(b);
    expect(await violacoes(container)).toEqual([]);
  });

  it("cartão retrátil é um disclosure: aria-expanded, aria-controls e região com nome", () => {
    render(tela());
    const botao = screen.getAllByRole("button", { name: /Por que mudou · questão 1/ })[0];
    expect(botao.getAttribute("aria-expanded")).toBe("false");
    const painel = document.getElementById(botao.getAttribute("aria-controls")!)!;
    expect(painel.hasAttribute("hidden")).toBe(true);
    fireEvent.click(botao);
    expect(botao.getAttribute("aria-expanded")).toBe("true");
    expect(painel.hasAttribute("hidden")).toBe(false);
    const regiao = screen.getByRole("region", { name: "Justificativa pedagógica da questão 1" });
    expect(within(regiao).getByText(/Característica funcional tratada/)).toBeTruthy();
    expect(within(regiao).getByText(/DUA I+/)).toBeTruthy();
    fireEvent.click(botao);
    expect(botao.getAttribute("aria-expanded")).toBe("false");
  });

  it("o cartão cita característica funcional e diretriz do DUA", () => {
    render(tela());
    fireEvent.click(screen.getAllByRole("button", { name: /Por que mudou · questão 1/ })[0]);
    const regiao = screen.getByRole("region", { name: "Justificativa pedagógica da questão 1" });
    expect(within(regiao).getAllByText(/Múltiplos comandos na mesma questão/).length).toBeGreaterThan(0);
    expect(regiao.textContent).toMatch(/DUA Diretriz/);
  });

  it("indicadores de andaime têm texto (não dependem só de cor ou ícone)", () => {
    render(tela());
    const lista = screen.getByRole("list", { name: "Andaimes aplicados na questão 1" });
    const itens = within(lista).getAllByRole("listitem");
    expect(itens.length).toBeGreaterThan(0);
    for (const li of itens) expect((li.textContent ?? "").trim().length).toBeGreaterThan(5);
    expect(lista.querySelectorAll("svg[aria-hidden='true']").length).toBe(itens.length);
  });

  it("trecho novo é sublinhado, em negrito e anunciado por leitor de tela", () => {
    render(tela());
    fireEvent.click(screen.getAllByRole("button", { name: /Por que mudou · questão 1/ })[0]);
    const aviso = document.querySelector("ins .sr-only");
    expect(aviso?.textContent).toMatch(/trecho acrescentado/);
    expect(aviso?.closest("ins")?.className).toMatch(/underline/);
    expect(aviso?.closest("ins")?.className).toMatch(/font-bold/);
  });

  it("toda caixa de edição tem rótulo associado e a aprovação expõe aria-pressed", () => {
    render(tela());
    for (const ta of screen.getAllByRole("textbox")) expect(ta.id && document.querySelector(`label[for='${ta.id}']`)).toBeTruthy();
    const aprovar = screen.getAllByRole("button", { name: /Aprovar questão/ })[0];
    expect(aprovar.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(aprovar);
    expect(screen.getAllByRole("button", { name: /Questão aprovada/ })[0].getAttribute("aria-pressed")).toBe("true");
  });

  it("a exportação segue bloqueada na tela até a homologação", () => {
    render(tela());
    for (const b of screen.getAllByRole("button", { name: /Exportar/ })) expect((b as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: /Confirmar revisão final/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("Etapa 5: responsividade (classes de layout; a medição real fica no e2e)", () => {
  it("cada questão empilha em telas estreitas e vira duas colunas a partir de md", () => {
    render(tela());
    const linhas = screen.getAllByRole("listitem", { name: /^Questão \d$/ });
    expect(linhas).toHaveLength(2);
    for (const li of linhas) {
      expect(li.className).toContain("grid-cols-1");
      expect(li.className).toContain("md:grid-cols-2");
      expect(li.className).toContain("gap-3");
    }
  });

  it("colunas e textos longos não estouram a largura (min-w-0 e quebra de palavra)", () => {
    render(tela());
    const linha = screen.getAllByRole("listitem", { name: "Questão 1" })[0];
    for (const filho of Array.from(linha.children)) expect(filho.className).toContain("min-w-0");
    expect(linha.querySelector("p.break-words")).toBeTruthy();
  });

  it("alvos de toque dos cartões têm pelo menos 44px de altura", () => {
    render(tela());
    for (const b of screen.getAllByRole("button", { name: /Por que mudou/ })) expect(b.className).toContain("min-h-[44px]");
  });
});

describe("Etapa 5: a versão adaptada aparece como o aluno verá (sem marcação crua)", () => {
  const COM_MARCACAO = "1. [ ] **Leia** o texto.\n2. [x] **Explique** a evaporação.";
  const comTexto = (adaptado: string): SessaoRevisao => ({
    ...sessao,
    questoes: [{ id: "q1", original: "Leia o texto e explique.", adaptado, aprovada: false, editada: false }],
  });

  it("mostra negrito sem asteriscos e caixas desenhadas no lugar de [ ]", () => {
    render(<ReviewEditor sessao={comTexto(COM_MARCACAO)} />);
    const previa = screen.getByRole("group", { name: "Como o aluno verá a questão 1" });
    expect(previa.textContent).not.toContain("**");
    expect(previa.textContent).not.toContain("[ ]");
    expect(previa.textContent).not.toContain("[x]");
    expect(within(previa).getByText("Leia").tagName).toBe("STRONG");
    expect(within(previa).getByText("Explique").tagName).toBe("STRONG");
    expect(within(previa).getByRole("img", { name: "caixa para marcar" })).toBeTruthy();
    expect(within(previa).getByRole("img", { name: "caixa marcada" })).toBeTruthy();
    expect(previa.textContent).toContain("texto.");
  });

  it("a caixa de edição continua com o texto original, com a marcação, para o professor editar", () => {
    render(<ReviewEditor sessao={comTexto(COM_MARCACAO)} />);
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe(COM_MARCACAO);
  });

  it("acompanha o que o professor digita", () => {
    render(<ReviewEditor sessao={comTexto("Texto simples.")} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Agora **com destaque** e [ ] caixa." } });
    const previa = screen.getByRole("group", { name: /Como o aluno verá/ });
    expect(within(previa).getByText("com destaque").tagName).toBe("STRONG");
    expect(previa.textContent).not.toContain("**");
  });

  it("texto apagado avisa que a versão está vazia", () => {
    render(<ReviewEditor sessao={comTexto("algo")} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "" } });
    expect(screen.getByRole("group", { name: /Como o aluno verá/ }).textContent).toContain("A versão adaptada está vazia.");
  });

  it("não cria violações de acessibilidade", async () => {
    const { container } = render(<ReviewEditor sessao={comTexto(COM_MARCACAO)} />);
    expect(await violacoes(container)).toEqual([]);
  });
});

describe("Etapa 5: navegação", () => {
  it("o botão do topo volta para a Etapa 4 (a etapa anterior)", () => {
    push.mockClear();
    render(
      <ThemeProvider>
        <Step5Review entrada={null} />
      </ThemeProvider>
    );
    const voltar = screen.getByRole("button", { name: /Etapa 4/ });
    expect(screen.queryByRole("button", { name: /^Etapa 2$/ })).toBeNull();
    fireEvent.click(voltar);
    expect(push).toHaveBeenCalledWith("/etapa-4");
  });

  it("os itens da barra lateral têm alvo de toque de pelo menos 44px", () => {
    const { container } = render(<IrisSidebar currentStep={5} enabledSteps={[1, 2, 3, 4, 5]} onNavigateStep={() => {}} />);
    const itens = Array.from(container.querySelectorAll("nav a, nav button, nav [aria-current='page'], nav [aria-disabled='true']"));
    expect(itens.length).toBeGreaterThanOrEqual(6);
    for (const el of itens) expect(el.className, el.textContent ?? "").toContain("min-h-[44px]");
  });

  it("cartão da Etapa 5 mostra conceitos-chave em lista e mantém detalhes técnicos recolhidos por padrão", async () => {
    const d = ETAPA5_DEMO.questoes[0];
    const { container } = render(
      <JustificativaCard
        numero={1}
        cartao={montarCartao(d, CATALOGO)}
        original={d.original}
        adaptado={d.adaptado}
        indicadores={indicadoresAndaime(d.adaptado)}
        inicialAberto
        apresentacao={{
          conceitosChave: ["fotossíntese", "cloroplastos"],
          termosTecnicos: ["cloroplastos"],
          verboAvaliado: "Explicar",
          operacaoCognitiva: "Explicar como ocorre a fotossíntese",
          habilidadeBncc: "EF06CI05",
          cuidadoPedagogico: "Não entregar a resposta pronta.",
          estrategiasAplicadas: [
            { caracteristicaNome: "Múltiplos comandos na mesma questão", acao: "Dividir em etapas curtas" },
          ],
          referenciasPedagogicas: [{ chave: "T1-c1", texto: "Diretrizes DUA, p. 10" }],
          mudancasAplicadas: ["Comandos separados em lista."],
          recomendacaoDocente: null,
          integridade: {
            aprovada: true,
            titulo: "Conteúdo e objetivo preservados",
            resumo: "Os conceitos essenciais foram mantidos.",
            pontosAtencao: [],
          },
        }}
        traceTecnico={{
          id: "q1",
          numero_original: "1",
          original: d.original,
          adaptado: d.adaptado,
          justificativas: d.justificativas,
          id_caracteristica: d.id_caracteristica,
          caracteristicas_selecionadas: [d.id_caracteristica],
          nivel: d.nivel,
          adaptacao_aplicada: true,
          aprovado_final: true,
          requer_revisao_humana: false,
          extrator: {
            invariants: {
              conceitos_obrigatorios: ["fotossíntese", "cloroplastos"],
              termos_tecnicos_intocaveis: ["cloroplastos"],
              verbo_comando_bncc: "explicar",
              operacao_cognitiva: "explicar como ocorre a fotossíntese",
              habilidade_bncc_sugerida: "EF06CI05",
              alerta_anti_muleta: "Não entregar a resposta pronta.",
              justificativa_preservacao: "Preserva conceitos.",
            },
            telemetry: { provider: "extractive", model: "fallback", used_fallback: true, total_ms: 1, prompt_tokens: 0, completion_tokens: 0 },
          },
          estrategista: {
            diretiva: "",
            intervencoes: [],
            fontes: [],
            caracteristicas_sem_evidencia: [],
            trechos_fora_do_filtro: [],
            intervencoes_descartadas: [],
            telemetry: {
              metodo_solicitado: "bm25",
              metodo_efetivo: "bm25",
              provider: "extractive",
              model: "fallback",
              used_fallback: true,
              motivo_fallback: null,
              n_trechos: 0,
              total_ms: 1,
              total_tokens: 0,
            },
          },
          tentativas: [
            {
              tentativa: 1,
              texto_minuta: d.adaptado,
              justificativas: d.justificativas,
              escopo_aprovado: true,
              violacoes_escopo: [],
              trcc: 1.0,
              conceitos_retidos: ["fotossíntese"],
              conceitos_ausentes: [],
              intocaveis_ausentes: [],
              resolucao_indevida: false,
              intrusoes: [],
              aprovado_auditor: true,
              motivos_auditor: [],
              feedback_gerado: null,
              total_ms: 2,
            },
          ],
          ciclo_resumo: {
            chamadas: 2,
            chamadas_com_fallback: 2,
            total_ms: 5,
            prompt_tokens: 0,
            completion_tokens: 0,
            total_tokens: 0,
            nivel: d.nivel,
            limite_ms: 40000,
            dentro_do_limite: true,
          },
        }}
      />
    );

    const listaConceitos = screen.getByRole("list", { name: "Conceitos-chave da questão 1" });
    expect(within(listaConceitos).getByText("fotossíntese")).toBeTruthy();
    expect(within(listaConceitos).getByText("cloroplastos")).toBeTruthy();

    const btnTec = screen.getByRole("button", { name: /Detalhes técnicos da IA · questão 1/i });
    expect(btnTec.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(btnTec.getAttribute("aria-controls")!)?.hasAttribute("hidden")).toBe(true);
    expect(await violacoes(container)).toEqual([]);

    fireEvent.click(btnTec);
    expect(btnTec.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(/TRCC 100%/)).toBeTruthy();
    expect(await violacoes(container)).toEqual([]);
  });

  it("formatarResumoRevisao resume de forma compacta todos os ramos de contagem para blocos e questões", () => {
    expect(formatarResumoRevisao([], 5, true)).toBe("");
    expect(formatarResumoRevisao([], 5, false)).toBe("");
    expect(formatarResumoRevisao([3], 5, true)).toBe("Bloco 3 precisa de revisão.");
    expect(formatarResumoRevisao([2], 5, false)).toBe("Questão 2 precisa de revisão.");
    expect(formatarResumoRevisao([1, 4, 7], 10, true)).toBe("3 blocos precisam de revisão (1, 4, 7).");
    expect(formatarResumoRevisao([1, 2], 5, false)).toBe("2 questões precisam de revisão (1, 2).");
    expect(formatarResumoRevisao([1, 2, 3, 4, 5, 6], 10, true)).toBe("6 de 10 blocos precisam de revisão (1, 2, 3 e +3).");
    expect(formatarResumoRevisao([1, 2, 3, 4, 5], 8, false)).toBe("5 de 8 questões precisam de revisão (1, 2, 3 e +2).");
    expect(formatarResumoRevisao([1, 2, 3, 4], 4, true)).toBe("Todos os 4 blocos precisam de revisão.");
    expect(formatarResumoRevisao([1, 2, 3], 3, false)).toBe("Todas as 3 questões precisam de revisão.");
  });
});
