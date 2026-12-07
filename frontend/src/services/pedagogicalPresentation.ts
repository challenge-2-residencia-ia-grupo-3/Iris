/**
 * Tradução da saída técnica do sistema multiagentes para linguagem pedagógica voltada ao professor.
 *
 * Funções puras (sem React, sem rede): transformam `QuestionMultiAgentTrace` em blocos claros
 * (conceitos-chave extraídos, estratégias pedagógicas aplicadas, referências DUA/MEC e conferência
 * de integridade), ocultando nomes internos de agentes, IDs de catálogo, siglas de métrica e JSON.
 */

import { fontesCitadas, QuestionMultiAgentTrace } from "./agentsApi";
import { CharacteristicItem, FALLBACK_OFFICIAL_CATALOG } from "./catalogsApi";
import { ScaffoldingLevel } from "./scaffoldingApi";

const CONCEITO_GENERICO = "conteudo_curricular";
const REGEX_CITACAO = /\s*\[T\d+\]/g;

export interface EstrategiaDocenteItem {
  caracteristicaNome: string;
  acao: string;
}

export interface ReferenciaDocenteItem {
  chave: string;
  texto: string;
  url?: string;
}

export interface IntegridadeDocente {
  aprovada: boolean;
  titulo: string;
  resumo: string;
  pontosAtencao: string[];
}

export interface QuestaoApresentacaoDocente {
  conceitosChave: string[];
  termosTecnicos: string[];
  verboAvaliado: string | null;
  operacaoCognitiva: string | null;
  habilidadeBncc: string | null;
  cuidadoPedagogico: string | null;
  estrategiasAplicadas: EstrategiaDocenteItem[];
  referenciasPedagogicas: ReferenciaDocenteItem[];
  mudancasAplicadas: string[];
  recomendacaoDocente: string | null;
  integridade: IntegridadeDocente;
}

export const ROTULO_NIVEL_DOCENTE: Record<ScaffoldingLevel, string> = {
  1: "Nível 1 • Apoio Leve",
  2: "Nível 2 • Apoio Moderado",
  3: "Nível 3 • Apoio Intensivo",
};

function limparListaConceitos(itens: readonly string[] | undefined): string[] {
  if (!Array.isArray(itens)) return [];
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const bruto of itens) {
    if (typeof bruto !== "string") continue;
    const limpo = bruto.trim();
    if (!limpo || limpo.toLowerCase() === CONCEITO_GENERICO) continue;
    const chave = limpo.toLowerCase();
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    saida.push(limpo);
  }
  return saida;
}

function capitalizar(texto: string): string {
  const t = texto.trim();
  if (!t) return "";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function extrairListaPython(bruto: string): string[] {
  const limpo = bruto.trim().replace(/^\[/, "").replace(/\]$/, "");
  if (!limpo) return [];
  return limpo
    .split(",")
    .map((item) => item.trim().replace(/^['"“”]|['"“”]$/g, "").trim())
    .filter((item) => Boolean(item) && item.toLowerCase() !== CONCEITO_GENERICO);
}

function construirMapaCatalogo(
  catalogo: readonly CharacteristicItem[]
): Map<string, CharacteristicItem> {
  return new Map(catalogo.map((c) => [c.id_caracteristica, c]));
}

export function nomeHumanoCaracteristica(
  idCaracteristica: string,
  mapaCatalogo: ReadonlyMap<string, CharacteristicItem>
): string {
  const item = mapaCatalogo.get(idCaracteristica);
  if (item?.nome) return item.nome;
  const formatado = idCaracteristica.replace(/_/g, " ").trim();
  return capitalizar(formatado) || "Necessidade funcional selecionada";
}

function limparTextoDiretiva(
  texto: string,
  mapaCatalogo: ReadonlyMap<string, CharacteristicItem>
): string {
  let limpo = texto.replace(REGEX_CITACAO, "").replace(/\s{2,}/g, " ").trim();
  mapaCatalogo.forEach((item, id) => {
    if (limpo.includes(id)) {
      limpo = limpo.split(id).join(item.nome);
    }
  });
  return limpo.replace(/\s+([.,;:])/g, "$1").trim();
}

/**
 * Converte um motivo técnico devolvido pela auditoria em uma orientação clara para o docente.
 * Retorna `null` para mensagens puramente diagnósticas internas (ex.: acusações descartadas).
 */
export function traduzirMotivoAuditoria(
  motivo: string,
  mapaCatalogo: ReadonlyMap<string, CharacteristicItem>
): string | null {
  const texto = motivo.trim();
  if (!texto) return null;

  // Diagnóstico interno do juiz descartando falsos positivos: não deve alarmar o professor.
  if (/^juiz:\s*\d+\s+acusac|sem cita[çc][ãa]o literal.*descartada/i.test(texto)) {
    return null;
  }

  if (/sem Trava Curricular|TRCC n[ãa]o pode ser medida/i.test(texto)) {
    return "Nenhum conceito obrigatório foi definido para conferência automática; confirme se os termos essenciais continuam no texto.";
  }

  const matchTrcc = texto.match(/TRCC\s+[\d.,]+%?\s+abaixo.*?ausentes:\s*(\[.*\]|.+)$/i);
  if (matchTrcc) {
    const ausentes = extrairListaPython(matchTrcc[1]);
    if (ausentes.length > 0) {
      return `Alguns conceitos importantes do exercício original não apareceram na versão adaptada: ${ausentes.join(", ")}.`;
    }
    return "Alguns conceitos importantes do exercício original podem ter sido alterados ou omitidos.";
  }

  const matchIntocaveis = texto.match(/termos t[ée]cnicos intoc[áa]veis ausentes:\s*(\[.*\]|.+)$/i);
  if (matchIntocaveis) {
    const ausentes = extrairListaPython(matchIntocaveis[1]);
    if (ausentes.length > 0) {
      return `Termos técnicos importantes do exercício original foram alterados ou removidos: ${ausentes.join(", ")}.`;
    }
    return "Alguns termos técnicos do exercício original foram alterados ou removidos.";
  }

  if (/marca de gabarito|resposta correta/i.test(texto)) {
    return "O texto adaptado pode conter indicação da resposta correta. Revise para garantir que o estudante chegue à conclusão sozinho.";
  }

  if (/c[áa]lculo j[áa] resolvido/i.test(texto)) {
    return "O texto adaptado trouxe um cálculo já resolvido que não existia no exercício original.";
  }

  const matchAlternativas = texto.match(/alternativas eliminadas at[ée] sobrar\s+(\d+)\s*\(original tinha\s+(\d+)\)/i);
  if (matchAlternativas) {
    return `Parte das alternativas originais foi removida (restaram ${matchAlternativas[1]} de ${matchAlternativas[2]}).`;
  }

  if (/resposta do juiz LLM inv[áa]lida|auditoria inconclusiva/i.test(texto)) {
    return "A conferência automática não conseguiu concluir a análise desta questão. Faça uma leitura rápida antes de aprovar.";
  }

  const matchResolucaoJuiz = texto.match(/^juiz:\s*resolu[çc][ãa]o indevida\.?\s*(.*)$/i);
  if (matchResolucaoJuiz) {
    const evidencia = matchResolucaoJuiz[1].trim();
    return evidencia
      ? `Trecho sinalizado por poder dar pista da resposta: "${evidencia}".`
      : "Um trecho da adaptação foi sinalizado por poder antecipar a resposta ao estudante.";
  }

  const matchIntrusao = texto.match(/^juiz:\s*intrus[ãa]o em\s+([a-z0-9_]+)\.?\s*(.*)$/i);
  if (matchIntrusao) {
    const nome = nomeHumanoCaracteristica(matchIntrusao[1], mapaCatalogo);
    const evidencia = matchIntrusao[2].trim();
    return evidencia
      ? `Alteração fora das necessidades selecionadas (${nome}): "${evidencia}".`
      : `Foi detectada uma alteração ligada a uma necessidade não selecionada (${nome}).`;
  }

  // Fallback genérico: remove jargões técnicos conhecidos e nomes de IDs de catálogo.
  let amigavel = limparTextoDiretiva(texto, mapaCatalogo)
    .replace(/\bminuta\b/gi, "versão adaptada")
    .replace(/^juiz:\s*/i, "");
  amigavel = capitalizar(amigavel);
  return amigavel.endsWith(".") ? amigavel : `${amigavel}.`;
}

export function montarApresentacaoDocente(
  trace: QuestionMultiAgentTrace,
  catalogo: readonly CharacteristicItem[] = FALLBACK_OFFICIAL_CATALOG.caracteristicas
): QuestaoApresentacaoDocente {
  const mapaCatalogo = construirMapaCatalogo(catalogo);
  const inv = trace.extrator.invariants;
  const est = trace.estrategista;

  const conceitosChave = limparListaConceitos(inv.conceitos_obrigatorios);
  const termosTecnicos = limparListaConceitos(inv.termos_tecnicos_intocaveis);

  const verboAvaliado = inv.verbo_comando_bncc?.trim()
    ? capitalizar(inv.verbo_comando_bncc.trim())
    : null;
  const operacaoCognitiva = inv.operacao_cognitiva?.trim()
    ? capitalizar(inv.operacao_cognitiva.trim())
    : null;
  const habilidadeBncc = inv.habilidade_bncc_sugerida?.trim() || null;
  const cuidadoPedagogico = inv.alerta_anti_muleta?.trim() || null;

  const estrategiasAplicadas: EstrategiaDocenteItem[] = [];
  const chavesEstrategias = new Set<string>();

  for (const interv of est.intervencoes) {
    const acao = limparTextoDiretiva(interv.texto, mapaCatalogo);
    if (!acao) continue;
    const caracteristicaNome = nomeHumanoCaracteristica(interv.id_caracteristica, mapaCatalogo);
    const chave = `${caracteristicaNome.toLowerCase()}::${acao.toLowerCase()}`;
    if (chavesEstrategias.has(chave)) continue;
    chavesEstrategias.add(chave);
    estrategiasAplicadas.push({ caracteristicaNome, acao });
  }

  if (estrategiasAplicadas.length === 0 && est.diretiva?.trim()) {
    const linhas = est.diretiva
      .split(/\n+/)
      .map((l) => l.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean);
    for (const linha of linhas) {
      const matchPrefixo = linha.match(/^Para\s+([^:]+):\s*(.+)$/i);
      const caracteristicaBruta = matchPrefixo ? matchPrefixo[1].trim() : "";
      const corpo = matchPrefixo ? matchPrefixo[2].trim() : linha;
      const caracteristicaNome = caracteristicaBruta
        ? nomeHumanoCaracteristica(caracteristicaBruta, mapaCatalogo)
        : nomeHumanoCaracteristica(trace.id_caracteristica, mapaCatalogo);
      const acao = limparTextoDiretiva(corpo, mapaCatalogo);
      if (!acao) continue;
      estrategiasAplicadas.push({ caracteristicaNome, acao });
    }
  }

  const referenciasPedagogicas: ReferenciaDocenteItem[] = fontesCitadas(est).map((f) => {
    const texto = f.referencia?.trim() || (f.pagina ? `${f.titulo}, p. ${f.pagina}` : f.titulo);
    return {
      chave: `${f.rotulo}-${f.chunk_id}`,
      texto,
      url: f.url?.trim() || undefined,
    };
  });

  const mudancasAplicadas = trace.justificativas
    .map((j) => limparTextoDiretiva(j, mapaCatalogo))
    .filter(Boolean);

  const ultimaTentativa = trace.tentativas[trace.tentativas.length - 1];
  const aprovada = Boolean(trace.aprovado_final && !trace.requer_revisao_humana);

  const pontosBrutos = [
    ...(ultimaTentativa?.motivos_auditor ?? []),
    ...(ultimaTentativa?.violacoes_escopo ?? []),
  ];
  const pontosAtencao: string[] = [];
  const pontosVistos = new Set<string>();
  for (const bruto of pontosBrutos) {
    const traduzido = traduzirMotivoAuditoria(bruto, mapaCatalogo);
    if (!traduzido) continue;
    const chave = traduzido.toLowerCase();
    if (pontosVistos.has(chave)) continue;
    pontosVistos.add(chave);
    pontosAtencao.push(traduzido);
  }

  const integridade: IntegridadeDocente = aprovada
    ? {
        aprovada: true,
        titulo: "Conteúdo e objetivo preservados",
        resumo:
          "Os conceitos essenciais do exercício original foram mantidos e nenhuma resposta foi entregue ao estudante.",
        pontosAtencao,
      }
    : {
        aprovada: false,
        titulo: "Precisa da sua revisão antes de aplicar",
        resumo:
          "A conferência automática encontrou pontos que merecem sua atenção. Você pode ajustar o texto livremente na Etapa 5.",
        pontosAtencao:
          pontosAtencao.length > 0
            ? pontosAtencao
            : ["Revise se os conceitos centrais e o objetivo da questão foram mantidos como você espera."],
      };

  return {
    conceitosChave,
    termosTecnicos,
    verboAvaliado,
    operacaoCognitiva,
    habilidadeBncc,
    cuidadoPedagogico,
    estrategiasAplicadas,
    referenciasPedagogicas,
    mudancasAplicadas,
    recomendacaoDocente: trace.recomendacao_docente?.trim() || null,
    integridade,
  };
}

export function resumirPrivacidadeDocente(
  piiSubstituicoes: number,
  usaProvedorExterno?: boolean
): { titulo: string; detalhe: string } {
  if (piiSubstituicoes > 0) {
    return {
      titulo: `${piiSubstituicoes} ${piiSubstituicoes === 1 ? "dado pessoal protegido" : "dados pessoais protegidos"}`,
      detalhe: "Informações pessoais identificadas foram ocultadas automaticamente.",
    };
  }
  return {
    titulo: "Privacidade preservada",
    detalhe: usaProvedorExterno
      ? "Nenhum dado pessoal detectado antes do envio."
      : "Processamento mantido localmente no servidor.",
  };
}
