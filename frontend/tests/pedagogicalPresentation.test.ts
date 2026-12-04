import { describe, expect, it } from "vitest";
import type { QuestionMultiAgentTrace } from "../src/services/agentsApi";
import { FALLBACK_OFFICIAL_CATALOG } from "../src/services/catalogsApi";
import {
  montarApresentacaoDocente,
  resumirPrivacidadeDocente,
  traduzirMotivoAuditoria,
} from "../src/services/pedagogicalPresentation";

const CATALOGO = FALLBACK_OFFICIAL_CATALOG.caracteristicas;
const MAPA = new Map(CATALOGO.map((c) => [c.id_caracteristica, c]));

function criarTraceBase(override: Partial<QuestionMultiAgentTrace> = {}): QuestionMultiAgentTrace {
  return {
    id: "q_1",
    numero_original: "1",
    original: "Leia o texto e explique a fotossíntese.",
    adaptado: "1. [ ] **Leia** o texto\n2. [ ] **Explique** a fotossíntese.",
    justificativas: ["2 comandos separados em checklist."],
    recomendacao_docente: null,
    id_caracteristica: "sobrecarga_memoria_trabalho_comandos_multiplos",
    caracteristicas_selecionadas: ["sobrecarga_memoria_trabalho_comandos_multiplos"],
    nivel: 2,
    adaptacao_aplicada: true,
    aprovado_final: true,
    requer_revisao_humana: false,
    extrator: {
      invariants: {
        conceitos_obrigatorios: ["fotossíntese", "cloroplastos", "conteudo_curricular", "Fotossíntese"],
        termos_tecnicos_intocaveis: ["cloroplastos"],
        verbo_comando_bncc: "explicar",
        operacao_cognitiva: "explicar o processo de fotossíntese",
        habilidade_bncc_sugerida: "EF06CI05",
        alerta_anti_muleta: "Não explique a reação pronta.",
        justificativa_preservacao: "Preserva conceito central.",
      },
      telemetry: {
        provider: "extractive",
        model: "deterministic-fallback",
        used_fallback: true,
        total_ms: 1.2,
        prompt_tokens: 0,
        completion_tokens: 0,
      },
    },
    estrategista: {
      diretiva: "Para sobrecarga_memoria_trabalho_comandos_multiplos: Dividir em passos numerados [T1]",
      intervencoes: [
        {
          id_caracteristica: "sobrecarga_memoria_trabalho_comandos_multiplos",
          texto: "Dividir em passos numerados com marcadores visuais [T1]",
          citacoes: ["T1"],
          origem: "catalogo",
        },
      ],
      fontes: [
        {
          rotulo: "T1",
          chunk_id: "c1",
          doc: "dua",
          titulo: "Diretrizes DUA",
          pagina: "10",
          url: "https://exemplo.org/dua",
          referencia: "Diretrizes DUA, p. 10",
          caracteristicas: ["sobrecarga_memoria_trabalho_comandos_multiplos"],
          aviso_de_uso: null,
        },
        {
          rotulo: "T2",
          chunk_id: "c2",
          doc: "mec",
          titulo: "Manual MEC",
          pagina: "22",
          url: "https://exemplo.org/mec",
          referencia: "Manual MEC, p. 22",
          caracteristicas: ["sobrecarga_memoria_trabalho_comandos_multiplos"],
          aviso_de_uso: null,
        },
      ],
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
        n_trechos: 2,
        total_ms: 10,
        total_tokens: 0,
      },
    },
    tentativas: [
      {
        tentativa: 1,
        texto_minuta: "1. [ ] **Leia** o texto\n2. [ ] **Explique** a fotossíntese.",
        justificativas: ["2 comandos separados em checklist."],
        escopo_aprovado: true,
        violacoes_escopo: [],
        trcc: 1.0,
        conceitos_retidos: ["fotossíntese", "cloroplastos"],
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
      chamadas: 3,
      chamadas_com_fallback: 3,
      total_ms: 13.2,
      prompt_tokens: 0,
      completion_tokens: 0,
      total_tokens: 0,
      nivel: 2,
      limite_ms: 40000,
      dentro_do_limite: true,
    },
    ...override,
  };
}

describe("pedagogicalPresentation: tradução para o público docente", () => {
  it("limpa conceitos-chave removendo placeholder interno e duplicatas", () => {
    const ap = montarApresentacaoDocente(criarTraceBase(), CATALOGO);
    expect(ap.conceitosChave).toEqual(["fotossíntese", "cloroplastos"]);
    expect(ap.verboAvaliado).toBe("Explicar");
    expect(ap.habilidadeBncc).toBe("EF06CI05");
    expect(ap.cuidadoPedagogico).toBe("Não explique a reação pronta.");
  });

  it("traduz estratégias sem IDs técnicos nem marcações [T1] e mantém apenas fontes citadas", () => {
    const ap = montarApresentacaoDocente(criarTraceBase(), CATALOGO);
    expect(ap.estrategiasAplicadas).toHaveLength(1);
    expect(ap.estrategiasAplicadas[0].caracteristicaNome).not.toContain("_");
    expect(ap.estrategiasAplicadas[0].acao).toBe("Dividir em passos numerados com marcadores visuais");
    expect(ap.estrategiasAplicadas[0].acao).not.toContain("[T1]");
    expect(ap.referenciasPedagogicas.map((r) => r.texto)).toEqual(["Diretrizes DUA, p. 10"]);
  });

  it("usa diretiva limpa como fallback quando lista de intervenções está vazia", () => {
    const base = criarTraceBase();
    const ap = montarApresentacaoDocente(
      {
        ...base,
        estrategista: {
          ...base.estrategista,
          intervencoes: [],
          diretiva: "Para sobrecarga_memoria_trabalho_comandos_multiplos: Quebrar enunciado em etapas [T1]",
        },
      },
      CATALOGO
    );
    expect(ap.estrategiasAplicadas).toHaveLength(1);
    expect(ap.estrategiasAplicadas[0].caracteristicaNome).not.toContain("_");
    expect(ap.estrategiasAplicadas[0].acao).toBe("Quebrar enunciado em etapas");
  });

  it("traduz motivos técnicos de auditoria para português claro e filtra ruído interno", () => {
    expect(
      traduzirMotivoAuditoria("TRCC 50% abaixo de 95%; ausentes: ['cloroplastos', 'glicose']", MAPA)
    ).toBe("Alguns conceitos importantes do exercício original não apareceram na versão adaptada: cloroplastos, glicose.");

    expect(
      traduzirMotivoAuditoria("termos técnicos intocáveis ausentes: ['fotossíntese']", MAPA)
    ).toBe("Termos técnicos importantes do exercício original foram alterados ou removidos: fotossíntese.");

    expect(
      traduzirMotivoAuditoria("juiz: intrusão em sobrecarga_memoria_trabalho_comandos_multiplos. Passo 1", MAPA)
    ).toContain("Alteração fora das necessidades selecionadas");

    expect(
      traduzirMotivoAuditoria("juiz: intrusão em sobrecarga_memoria_trabalho_comandos_multiplos. Passo 1", MAPA)
    ).not.toContain("sobrecarga_memoria_trabalho_comandos_multiplos");

    expect(
      traduzirMotivoAuditoria("juiz: 2 acusação(ões) sem citação literal dos trechos novos, descartada(s)", MAPA)
    ).toBeNull();
  });

  it("sinaliza revisão quando a questão não passou na integridade e traduz os motivos", () => {
    const base = criarTraceBase({
      aprovado_final: false,
      requer_revisao_humana: true,
      tentativas: [
        {
          ...criarTraceBase().tentativas[0],
          aprovado_auditor: false,
          trcc: 0.5,
          motivos_auditor: [
            "TRCC 50% abaixo de 95%; ausentes: ['cloroplastos']",
            "juiz: 1 acusação(ões) sem citação literal dos trechos novos, descartada(s)",
          ],
        },
      ],
    });

    const ap = montarApresentacaoDocente(base, CATALOGO);
    expect(ap.integridade.aprovada).toBe(false);
    expect(ap.integridade.titulo).toMatch(/Precisa da sua revisão/i);
    expect(ap.integridade.pontosAtencao).toEqual([
      "Alguns conceitos importantes do exercício original não apareceram na versão adaptada: cloroplastos.",
    ]);
  });

  it("resume privacidade em linguagem amigável para o docente", () => {
    expect(resumirPrivacidadeDocente(2, false).titulo).toBe("2 dados pessoais protegidos");
    expect(resumirPrivacidadeDocente(1, false).titulo).toBe("1 dado pessoal protegido");
    expect(resumirPrivacidadeDocente(0, false).titulo).toBe("Privacidade preservada");
  });
});
