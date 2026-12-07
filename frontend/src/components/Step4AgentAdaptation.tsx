"use client";

import React, { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FileCheck2,
  Loader2,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from "lucide-react";

import { IrisHeader, STEP_TITLES } from "./IrisHeader";
import { IrisSidebar } from "./IrisSidebar";
import { PreviaAdaptada } from "./TextoAdaptado";
import {
  AgentProviderOption,
  AgentsPrivacyStatus,
  fetchAgentsPrivacyStatus,
  fetchMetodoDeBusca,
  fontesCitadas,
  loadStep4ResultFromSession,
  MultiAgentMaterialResponse,
  QuestionMultiAgentTrace,
  runMultiAgentAdaptation,
  saveStep5AdaptationToSession,
} from "@/services/agentsApi";
import {
  CharacteristicItem,
  FALLBACK_OFFICIAL_CATALOG,
  loadStep1StateFromSession,
  loadSurgicalSelectionFromSession,
} from "@/services/catalogsApi";
import { IrisApiError, MaterialContentMode } from "@/services/materialsApi";
import {
  montarApresentacaoDocente,
  resumirPrivacidadeDocente,
  ROTULO_NIVEL_DOCENTE,
} from "@/services/pedagogicalPresentation";
import { loadScaffoldingFromSession, ScaffoldingLevel } from "@/services/scaffoldingApi";

const EXEMPLO_MATERIAL_PADRAO =
  "Avaliação Diagnóstica — Ciências e Matemática\n\n" +
  "1. Leia o texto sobre a fotossíntese, identifique os reagentes absorvidos pelas plantas e explique como os cloroplastos produzem glicose e oxigênio.\n\n" +
  "2. Resolva a equação 2x + 6 = 14 e verifique se o valor encontrado está correto.";

const PROVIDER_LABELS: Record<AgentProviderOption, string> = {
  auto: "Automático (conforme política do servidor)",
  anthropic: "Anthropic Claude Haiku (API externa)",
  ollama: "Modelo Local (Ollama)",
  groq: "API Externa (Groq)",
  extractive: "Modo Rápido Determinístico (sem LLM externo)",
};

const EXTERNAL_PROVIDERS = new Set<AgentProviderOption>(["anthropic", "groq"]);

const DEFAULT_AVISO_EXTERNO =
  "Processamento com IA externa (Anthropic Claude): esta escola habilitou o envio do enunciado, " +
  "do texto de apoio, das travas, da disciplina, do ano escolar, da característica funcional selecionada " +
  "e do nível de apoio. CPF, telefone, e-mail e matrícula são trocados por marcadores; nome e escola só " +
  'são removidos quando vêm em cabeçalho ("Nome:", "Aluno:", "Escola:"). Confira o texto antes de enviar ' +
  "e não digite nomes de alunos. O Íris não grava prompts nem questões nos logs. Para manter 100% local, " +
  "escolha Modelo Local (Ollama) ou Modo Determinístico.";

const DEFAULT_AVISO_LOCAL =
  "Processamento 100% local (Privacidade por Padrão): nenhum enunciado ou característica funcional sai desta " +
  "máquina. O envio a provedores externos está desativado nas configurações deste servidor.";

const DEFAULT_AVISO_DESCONHECIDO =
  "Não foi possível confirmar a política de privacidade deste servidor. Para garantir processamento local, " +
  "escolha Modelo Local (Ollama) ou Modo Determinístico.";

interface Step4AgentAdaptationProps {
  teacherEmail?: string;
}

export function Step4AgentAdaptation({
  teacherEmail,
}: Step4AgentAdaptationProps = {}) {
  const router = useRouter();

  const materialInputId = useId();
  const travaInputId = useId();
  const disciplinaInputId = useId();
  const anoInputId = useId();
  const providerSelectId = useId();
  const simulateId = useId();
  const advancedPanelId = useId();
  const globalTechPanelId = useId();

  const TITULO_PADRAO_ETAPA4 = "Atividade Pedagógica Adaptada";

  const [materialText, setMaterialText] = useState<string>("");
  const [materialTitle, setMaterialTitle] = useState<string>(TITULO_PADRAO_ETAPA4);
  const [contentMode, setContentMode] = useState<MaterialContentMode>("questions");
  const [usandoExemplo, setUsandoExemplo] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([
    "sobrecarga_memoria_trabalho_comandos_multiplos",
  ]);
  const [nivel, setNivel] = useState<ScaffoldingLevel>(2);
  const [travaManualTexto, setTravaManualTexto] = useState<string>("");
  const [invariantesEtapa3, setInvariantesEtapa3] = useState<
    ReturnType<typeof loadScaffoldingFromSession> extends infer T
      ? T extends { invariantes_auditor?: infer I }
        ? I | null
        : null
      : null
  >(null);
  const [disciplina, setDisciplina] = useState<string>("");
  const [anoEscolar, setAnoEscolar] = useState<string>("");
  const [provider, setProvider] = useState<AgentProviderOption>("auto");
  const [privacyStatus, setPrivacyStatus] = useState<AgentsPrivacyStatus | null>(null);
  const [simularAutocorrecao, setSimularAutocorrecao] = useState<boolean>(false);

  const [mostrarConfigAvancadas, setMostrarConfigAvancadas] = useState<boolean>(false);
  const [mostrarTelemetriaGlobal, setMostrarTelemetriaGlobal] = useState<boolean>(false);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [result, setResult] = useState<MultiAgentMaterialResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const step1 = loadStep1StateFromSession();
    const hasStep1Mode =
      step1?.contentMode === "prose" || step1?.contentMode === "questions";

    if (step1 && step1.textContent && step1.textContent.trim().length >= 15) {
      setMaterialText(step1.textContent);
      setUsandoExemplo(false);
      if (hasStep1Mode && step1.contentMode) {
        setContentMode(step1.contentMode);
      }
      if (step1.selectedFile?.name) {
        setMaterialTitle(step1.selectedFile.name.replace(/\.[^.]+$/, ""));
      } else if (step1.proseStructure?.title) {
        setMaterialTitle(step1.proseStructure.title);
      }
    } else {
      setMaterialText(EXEMPLO_MATERIAL_PADRAO);
      setUsandoExemplo(true);
    }

    const surgical = loadSurgicalSelectionFromSession();
    if (surgical && Array.isArray(surgical.selected_ids) && surgical.selected_ids.length > 0) {
      setSelectedIds(surgical.selected_ids);
    }

    const scaffolding = loadScaffoldingFromSession();
    if (scaffolding && [1, 2, 3].includes(scaffolding.nivel)) {
      setNivel(scaffolding.nivel);
      if (scaffolding.invariantes_auditor) {
        setInvariantesEtapa3(scaffolding.invariantes_auditor);
      }
      const travasEtapa3 =
        scaffolding.invariantes_auditor?.conceitos_obrigatorios ||
        scaffolding.trava_curricular?.conceitos_obrigatorios ||
        [];
      if (travasEtapa3.length > 0) {
        setTravaManualTexto(travasEtapa3.join("; "));
      }
    }

    const savedStep4 = loadStep4ResultFromSession();
    if (savedStep4) {
      setResult(savedStep4);
      if (
        !hasStep1Mode &&
        (savedStep4.content_mode === "prose" || savedStep4.content_mode === "questions")
      ) {
        setContentMode(savedStep4.content_mode);
      }
    }

    let active = true;
    fetchAgentsPrivacyStatus().then((status) => {
      if (!active || !status) return;
      setPrivacyStatus(status);
      if (!status.external_adaptation_allowed) {
        setProvider((prev) => (EXTERNAL_PROVIDERS.has(prev) ? "auto" : prev));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const externalDisabledByPolicy =
    privacyStatus !== null && !privacyStatus.external_adaptation_allowed;
  const willUseExternal =
    !externalDisabledByPolicy &&
    (EXTERNAL_PROVIDERS.has(provider) ||
      (provider === "auto" && Boolean(privacyStatus?.auto_uses_external_llm)));
  const privacyPolicyUnknown =
    privacyStatus === null && !willUseExternal && provider !== "ollama" && provider !== "extractive";

  const catalogMap = new Map<string, CharacteristicItem>(
    FALLBACK_OFFICIAL_CATALOG.caracteristicas.map((c) => [c.id_caracteristica, c])
  );

  const handleRunPipeline = async (advanceAfter = false) => {
    setErrorMsg(null);
    setIsRunning(true);
    try {
      const separador = /[;\n]/.test(travaManualTexto) ? /[;\n]+/ : /[;\n,]+/;
      const travas = travaManualTexto
        .split(separador)
        .map((s) => s.trim())
        .filter(Boolean);

      const tituloExplicito =
        materialTitle.trim() && materialTitle.trim() !== TITULO_PADRAO_ETAPA4
          ? materialTitle.trim()
          : undefined;

      const res = await runMultiAgentAdaptation({
        text: materialText,
        titulo: tituloExplicito,
        content_mode: contentMode,
        selected_ids: selectedIds,
        nivel,
        disciplina: disciplina.trim() || undefined,
        ano_escolar: anoEscolar.trim() || undefined,
        trava_manual_docente: travas.length > 0 ? travas : undefined,
        invariantes_etapa3: invariantesEtapa3 || undefined,
        provider,
        // A busca por sentido só é pedida quando a API informa que ela existe; senão, a busca por palavra (#86).
        metodo_rag: await fetchMetodoDeBusca(),
        simular_autocorrecao: simularAutocorrecao,
      });
      setResult(res);
      if (advanceAfter && res.requerem_revisao_humana === 0) {
        saveStep5AdaptationToSession(res.etapa5_entrada);
        router.push("/etapa-5");
      }
    } catch (err) {
      if (err instanceof IrisApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Erro inesperado ao gerar a adaptação pedagógica.");
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleAdvanceToStep5 = () => {
    if (!result) return;
    saveStep5AdaptationToSession(result.etapa5_entrada);
    router.push("/etapa-5");
  };

  const privacidadeResumo = result
    ? resumirPrivacidadeDocente(
        result.pii_substituicoes,
        result.usa_provedor_externo ?? (result.provider === "anthropic" || result.provider === "groq")
      )
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EDF0] dark:bg-[#0D0221] text-[#0D0221] dark:text-[#F5EDF0] transition-colors">
      <IrisHeader currentStep={4} teacherEmail={teacherEmail} />

      <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row gap-6">
        <IrisSidebar
          currentStep={4}
          enabledSteps={[1, 2, 3, 4, 5]}
          onNavigateHome={() => router.push("/")}
          onNavigateStep={(s) => router.push(`/etapa-${s}`)}
        />

        <main id="conteudo-principal" className="flex-1 min-w-0 space-y-6">
          {/* Painel de Parametrização e Execução */}
          <section
            aria-labelledby="titulo-etapa-4"
            className="p-5 sm:p-7 rounded-2xl bg-white dark:bg-[#160A30] border border-[#335C67]/20 dark:border-white/15 shadow-sm space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B53319] dark:text-[#FF8A70]">
                  <span>{STEP_TITLES[4]}</span>
                </div>
                <h1
                  id="titulo-etapa-4"
                  className="text-xl sm:text-2xl font-black text-[#0D0221] dark:text-white tracking-tight"
                >
                  Adaptação Pedagógica da Atividade
                </h1>
                <p className="text-xs sm:text-sm text-[#0D0221]/80 dark:text-white/80">
                  Confira o exercício e gere a proposta adaptada. O Íris preserva os conceitos obrigatórios da aula,
                  aplica estratégias embasadas no DUA/MEC e confere se o objetivo avaliado foi mantido sem entregar a resposta.
                </p>
              </div>
              <span className="self-start px-3 py-1 rounded-full text-xs font-extrabold bg-[#335C67] text-white whitespace-nowrap">
                {ROTULO_NIVEL_DOCENTE[nivel]} • {selectedIds.length}{" "}
                {selectedIds.length === 1 ? "necessidade" : "necessidades"}
                {contentMode === "prose" ? " • Texto corrido" : ""}
              </span>
            </div>

            {usandoExemplo && (
              <div
                role="note"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-xs text-amber-950 dark:text-amber-100"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                <span>
                  Nenhum material veio da Etapa 1 nesta sessão; carregamos um exemplo com 2 questões para teste imediato
                  (você pode editar o texto abaixo ou voltar à Etapa 1).
                </span>
              </div>
            )}

            {/* Necessidades funcionais ativas */}
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#0D0221]/85 dark:text-white/85">
                Necessidades funcionais selecionadas para esta adaptação:
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedIds.map((id) => {
                  const info = catalogMap.get(id);
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-[#F5EDF0] dark:bg-white/10 border border-[#335C67]/20 dark:border-white/10"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#335C67] dark:text-[#9fd0de]" aria-hidden="true" />
                      <span>{info ? info.nome : id}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Material + Disciplina/Ano + Conceitos obrigatórios */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F5EDF0]/60 dark:bg-white/5 border border-[#335C67]/15 dark:border-white/10 px-3 py-2">
                <span className="text-xs font-bold text-[#0D0221] dark:text-white">
                  Formato estrutural
                </span>
                <div
                  role="radiogroup"
                  aria-label="Formato estrutural do material na Etapa 4"
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "ArrowUp") {
                      e.preventDefault();
                      const next = contentMode === "questions" ? "prose" : "questions";
                      setContentMode(next);
                      const radios = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]');
                      radios[next === "questions" ? 0 : 1]?.focus();
                    }
                  }}
                  className="inline-flex rounded-lg bg-white dark:bg-[#0D0221] p-0.5 border border-[#335C67]/25 dark:border-white/15 gap-1"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={contentMode === "questions"}
                    tabIndex={contentMode === "questions" ? 0 : -1}
                    onClick={() => setContentMode("questions")}
                    className={`px-3 py-2 min-h-[44px] rounded-md text-xs font-bold transition-colors ${
                      contentMode === "questions"
                        ? "bg-[#1F4650] text-white dark:bg-[#9fd0de] dark:text-[#0D0221]"
                        : "text-[#0D0221]/80 dark:text-white/80 hover:bg-[#F5EDF0] dark:hover:bg-white/10"
                    }`}
                  >
                    Questões numeradas
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={contentMode === "prose"}
                    tabIndex={contentMode === "prose" ? 0 : -1}
                    onClick={() => setContentMode("prose")}
                    className={`px-3 py-2 min-h-[44px] rounded-md text-xs font-bold transition-colors ${
                      contentMode === "prose"
                        ? "bg-[#1F4650] text-white dark:bg-[#9fd0de] dark:text-[#0D0221]"
                        : "text-[#0D0221]/80 dark:text-white/80 hover:bg-[#F5EDF0] dark:hover:bg-white/10"
                    }`}
                  >
                    Texto corrido
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor={materialInputId} className="block text-xs font-bold mb-1.5">
                  {contentMode === "prose"
                    ? "Material pedagógico de entrada (dados pessoais são protegidos e o texto é organizado em seções/blocos)"
                    : "Material pedagógico de entrada (dados pessoais são protegidos e as questões são separadas automaticamente)"}
                </label>
                <textarea
                  id={materialInputId}
                  rows={5}
                  value={materialText}
                  onChange={(e) => setMaterialText(e.target.value)}
                  className="w-full rounded-xl border border-[#335C67]/30 dark:border-white/20 bg-[#F5EDF0]/40 dark:bg-[#0D0221]/70 px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#E35336]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor={disciplinaInputId} className="block text-xs font-bold mb-1">
                    Disciplina (opcional)
                  </label>
                  <input
                    id={disciplinaInputId}
                    type="text"
                    placeholder="Ex.: Ciências, Matemática"
                    value={disciplina}
                    onChange={(e) => setDisciplina(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#335C67]/30 dark:border-white/20 bg-[#F5EDF0]/40 dark:bg-[#0D0221]/70 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E35336]"
                  />
                </div>
                <div>
                  <label htmlFor={anoInputId} className="block text-xs font-bold mb-1">
                    Ano / Etapa (opcional)
                  </label>
                  <input
                    id={anoInputId}
                    type="text"
                    placeholder="Ex.: 7º ano, Ensino Médio"
                    value={anoEscolar}
                    onChange={(e) => setAnoEscolar(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#335C67]/30 dark:border-white/20 bg-[#F5EDF0]/40 dark:bg-[#0D0221]/70 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E35336]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={travaInputId} className="block text-xs font-bold mb-1">
                  Conceitos obrigatórios adicionais do professor (opcional — separados por vírgula)
                </label>
                <input
                  id={travaInputId}
                  type="text"
                  placeholder="Ex.: fotossíntese, cloroplastos, 2x + 6 = 14"
                  value={travaManualTexto}
                  onChange={(e) => setTravaManualTexto(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#335C67]/30 dark:border-white/20 bg-[#F5EDF0]/40 dark:bg-[#0D0221]/70 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E35336]"
                />
              </div>

              {/* Opções técnicas recolhidas por padrão */}
              <div className="rounded-xl border border-[#335C67]/20 dark:border-white/15 bg-[#F5EDF0]/40 dark:bg-white/5">
                <button
                  type="button"
                  aria-expanded={mostrarConfigAvancadas}
                  aria-controls={advancedPanelId}
                  onClick={() => setMostrarConfigAvancadas((v) => !v)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-bold text-[#335C67] dark:text-[#9fd0de]"
                >
                  <span className="inline-flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Configurações avançadas de IA (opcional)</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${mostrarConfigAvancadas ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>

                <div
                  id={advancedPanelId}
                  hidden={!mostrarConfigAvancadas}
                  className="space-y-3 border-t border-[#335C67]/15 dark:border-white/10 px-3.5 py-3"
                >
                  <div>
                    <label htmlFor={providerSelectId} className="block text-xs font-bold mb-1">
                      Provedor de IA
                    </label>
                    <select
                      id={providerSelectId}
                      value={provider}
                      onChange={(e) => setProvider(e.target.value as AgentProviderOption)}
                      className="w-full min-h-[44px] rounded-xl border border-[#335C67]/30 dark:border-white/20 bg-white dark:bg-[#0D0221]/70 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E35336]"
                    >
                      {(Object.keys(PROVIDER_LABELS) as AgentProviderOption[]).map((opt) => {
                        const isExternalOpt = EXTERNAL_PROVIDERS.has(opt);
                        const disabled = externalDisabledByPolicy && isExternalOpt;
                        return (
                          <option key={opt} value={opt} disabled={disabled}>
                            {PROVIDER_LABELS[opt]}
                            {disabled ? " (desativado pela escola)" : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <label
                    htmlFor={simulateId}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-white/80 dark:bg-black/20 border border-[#335C67]/15 dark:border-white/10 cursor-pointer"
                  >
                    <input
                      id={simulateId}
                      type="checkbox"
                      checked={simularAutocorrecao}
                      onChange={(e) => setSimularAutocorrecao(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#E35336]"
                    />
                    <span className="text-xs leading-relaxed">
                      <strong>Demonstrar ciclo de auto-correção técnica:</strong> simula uma falha curricular na 1ª
                      tentativa para visualizar a conferência reprovando e refazendo a questão na 2ª tentativa (visível em
                      “Detalhes técnicos da IA”).
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <div
              role="note"
              data-testid="aviso-privacidade-llm"
              className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-xs leading-relaxed ${
                willUseExternal || privacyPolicyUnknown
                  ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/60 text-amber-950 dark:text-amber-100"
                  : "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-100"
              }`}
            >
              {willUseExternal ? (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              ) : privacyPolicyUnknown ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-800 dark:text-emerald-300" aria-hidden="true" />
              )}
              <span>
                {willUseExternal
                  ? privacyStatus?.aviso_docente_externo || DEFAULT_AVISO_EXTERNO
                  : externalDisabledByPolicy
                  ? privacyStatus?.aviso_docente_local || DEFAULT_AVISO_LOCAL
                  : provider === "ollama" || provider === "extractive"
                  ? "Processamento 100% local selecionado: nenhum enunciado ou característica funcional sai desta máquina."
                  : privacyStatus === null
                  ? DEFAULT_AVISO_DESCONHECIDO
                  : privacyStatus.aviso_docente_local || DEFAULT_AVISO_LOCAL}
              </span>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-700 text-xs sm:text-sm text-red-950 dark:text-red-100 flex items-start gap-2.5"
              >
                <AlertCircle className="w-5 h-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => router.push("/etapa-3")}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#F5EDF0] dark:bg-white/10 hover:bg-[#335C67]/20 text-[#0D0221] dark:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Voltar para Etapa 3</span>
              </button>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={isRunning || materialText.trim().length < 15}
                  onClick={() => handleRunPipeline(false)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-[#0D0221] dark:text-white bg-[#F5EDF0] dark:bg-white/10 hover:bg-[#335C67]/20 disabled:bg-[#E2E8F0] disabled:text-[#475569] dark:disabled:bg-[#2A1C47] dark:disabled:text-[#CBD5E1] disabled:cursor-not-allowed transition-colors"
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Gerando adaptação pedagógica...</span>
                    </>
                  ) : result ? (
                    <>
                      <RefreshCw className="w-4 h-4" aria-hidden="true" />
                      <span>Gerar adaptação novamente</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>Gerar adaptação pedagógica</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isRunning || materialText.trim().length < 15}
                  onClick={() => (result ? handleAdvanceToStep5() : handleRunPipeline(true))}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white bg-[#C9411F] hover:bg-[#ad3618] disabled:bg-[#52525B] disabled:text-white dark:disabled:bg-[#3F3F46] dark:disabled:text-white disabled:shadow-none disabled:cursor-not-allowed shadow-md transition-colors"
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Adaptando e avançando...</span>
                    </>
                  ) : result ? (
                    <>
                      <span>Avançar para Etapa 5 (Revisão)</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <span>Adaptar e Ir para Etapa 5</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* Painel de Resultado Voltado ao Professor */}
          {result && privacidadeResumo && (
            <section aria-live="polite" className="space-y-6">
              {/* Resumo Pedagógico Global */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-white dark:bg-[#160A30] border border-[#335C67]/20 dark:border-white/15">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#335C67] dark:text-[#9fd0de]">
                      Conferência de integridade
                    </p>
                    <p
                      className={`text-lg font-black mt-1 ${
                        result.requerem_revisao_humana === 0
                          ? "text-emerald-800 dark:text-emerald-300"
                          : "text-amber-900 dark:text-amber-300"
                      }`}
                    >
                      {result.aprovadas_auditor} de {result.total_questoes}{" "}
                      {result.total_questoes === 1 ? "questão pronta" : "questões prontas"}
                    </p>
                    <p className="text-xs text-[#0D0221]/80 dark:text-white/80 mt-0.5">
                      {result.requerem_revisao_humana === 0
                        ? "Todas mantiveram o conteúdo obrigatório."
                        : `${result.requerem_revisao_humana} precisa(m) da sua conferência antes de aprovar.`}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-[#160A30] border border-[#335C67]/20 dark:border-white/15">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#335C67] dark:text-[#9fd0de]">
                      Apoio aplicado
                    </p>
                    <p className="text-sm font-extrabold mt-1">
                      {ROTULO_NIVEL_DOCENTE[result.nivel]}
                    </p>
                    <p className="text-xs text-[#0D0221]/80 dark:text-white/80 mt-0.5">
                      Focado em {result.selected_ids.length}{" "}
                      {result.selected_ids.length === 1 ? "necessidade selecionada" : "necessidades selecionadas"}.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-[#160A30] border border-[#335C67]/20 dark:border-white/15">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#335C67] dark:text-[#9fd0de]">
                      Privacidade
                    </p>
                    <p className="text-sm font-extrabold mt-1">{privacidadeResumo.titulo}</p>
                    <p className="text-xs text-[#0D0221]/80 dark:text-white/80 mt-0.5">{privacidadeResumo.detalhe}</p>
                  </div>
                </div>

                {/* Detalhes técnicos globais recolhidos por padrão */}
                <div className="rounded-xl border border-[#335C67]/20 dark:border-white/15 bg-white dark:bg-[#160A30]">
                  <button
                    type="button"
                    aria-expanded={mostrarTelemetriaGlobal}
                    aria-controls={globalTechPanelId}
                    onClick={() => setMostrarTelemetriaGlobal((v) => !v)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2 text-left text-xs font-semibold text-[#335C67] dark:text-[#9fd0de]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Cpu className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Detalhes técnicos da execução (IA)</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${mostrarTelemetriaGlobal ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>

                  <div
                    id={globalTechPanelId}
                    hidden={!mostrarTelemetriaGlobal}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-[#335C67]/15 dark:border-white/10 p-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0D0221]/80 dark:text-white/80">Provedor / Modelo</p>
                      <p className="font-mono mt-0.5 break-all">
                        {result.provider} / {result.model}
                      </p>
                      {result.provedores_por_agente && Object.keys(result.provedores_por_agente).length > 0 && (
                        <p className="text-[11px] font-mono text-[#0D0221]/80 dark:text-white/80 mt-1 break-all">
                          {Object.entries(result.provedores_por_agente)
                            .map(([ag, pv]) => `${ag}:${pv}`)
                            .join(" • ")}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-[#0D0221]/80 dark:text-white/80">Latência / Tokens</p>
                      <p className="font-mono mt-0.5">
                        {Math.round(result.total_ms)} ms • {result.total_tokens} tok
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-[#0D0221]/80 dark:text-white/80">PII Sanitizados</p>
                      <p className="font-mono mt-0.5">{result.pii_substituicoes}</p>
                    </div>
                  </div>
                </div>
              </div>

              {result.questoes_trace.map((qTrace, index) => (
                <QuestionPedagogicalCard key={qTrace.id} trace={qTrace} index={index} />
              ))}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

function QuestionPedagogicalCard({
  trace,
  index,
}: {
  trace: QuestionMultiAgentTrace;
  index: number;
}) {
  const [mostrarDetalhesTecnicos, setMostrarDetalhesTecnicos] = useState(false);
  const detalhesPanelId = useId();

  const apresentacao = montarApresentacaoDocente(trace, FALLBACK_OFFICIAL_CATALOG.caracteristicas);
  const inv = trace.extrator.invariants;
  const est = trace.estrategista;

  return (
    <article className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#160A30] border border-[#335C67]/25 dark:border-white/15 shadow-sm space-y-5">
      {/* Cabeçalho da Questão */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#335C67]/15 dark:border-white/10">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#335C67] dark:text-[#9fd0de]">
            {trace.tipo_unidade === "secao" || trace.tipo_unidade === "bloco"
              ? trace.rotulo_unidade
                ? `Bloco ${index + 1} · ${trace.rotulo_unidade}`
                : `Bloco ${index + 1} (Texto corrido)`
              : `Questão ${index + 1}`}
          </p>
          <p className="text-sm font-medium mt-1 whitespace-pre-wrap break-words">{trace.original}</p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold shrink-0 ${
            apresentacao.integridade.aprovada
              ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200"
              : "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200"
          }`}
        >
          {apresentacao.integridade.aprovada ? (
            <>
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Conteúdo preservado</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              <span>Precisa da sua revisão</span>
            </>
          )}
        </span>
      </div>

      {/* Blocos pedagógicos voltados ao professor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bloco 1: Conceitos-chave extraídos do exercício */}
        <section
          aria-label={`Conceitos-chave extraídos da questão ${index + 1}`}
          className="p-4 rounded-xl bg-[#F5EDF0]/50 dark:bg-white/5 border border-[#335C67]/15 dark:border-white/10 space-y-3"
        >
          <h2 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 text-[#335C67] dark:text-[#9fd0de]">
            <BookMarked className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Conceitos-chave extraídos do exercício</span>
          </h2>

          {apresentacao.conceitosChave.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5" aria-label="Lista de conceitos-chave preservados">
              {apresentacao.conceitosChave.map((conceito) => (
                <li
                  key={conceito}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-[#0D0221] border border-[#335C67]/25"
                >
                  {conceito}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#0D0221]/85 dark:text-white/85">
              Nenhum conceito isolado foi destacado; o sentido original do enunciado foi mantido integralmente.
            </p>
          )}

          {(apresentacao.verboAvaliado || apresentacao.operacaoCognitiva || apresentacao.habilidadeBncc) && (
            <div className="space-y-1 text-xs pt-1 border-t border-[#335C67]/10 dark:border-white/10">
              <p className="font-bold text-[#0D0221]/90 dark:text-white/90">O que a questão avalia</p>
              <p className="text-[#0D0221]/90 dark:text-white/90">
                {apresentacao.operacaoCognitiva || apresentacao.verboAvaliado}
                {apresentacao.habilidadeBncc && (
                  <span className="ml-2 inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#E6F0F2] dark:bg-white/10 text-[#1F4650] dark:text-[#CDE8F0]">
                    BNCC: {apresentacao.habilidadeBncc}
                  </span>
                )}
              </p>
            </div>
          )}

          {apresentacao.cuidadoPedagogico && (
            <p className="text-xs text-[#5C2A00] dark:text-[#FFE2B8] bg-[#FFF1DC] dark:bg-[#4A2A08] px-3 py-2 rounded-lg">
              <strong>Cuidado pedagógico:</strong> {apresentacao.cuidadoPedagogico}
            </p>
          )}
        </section>

        {/* Bloco 2: Estratégias pedagógicas aplicadas + Base DUA/MEC */}
        <section
          aria-label={`Estratégias pedagógicas aplicadas na questão ${index + 1}`}
          className="p-4 rounded-xl bg-[#F5EDF0]/50 dark:bg-white/5 border border-[#335C67]/15 dark:border-white/10 space-y-3"
        >
          <h2 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 text-[#335C67] dark:text-[#9fd0de]">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Estratégias pedagógicas aplicadas</span>
          </h2>

          {apresentacao.estrategiasAplicadas.length > 0 ? (
            <ul className="space-y-2 text-xs leading-relaxed">
              {apresentacao.estrategiasAplicadas.map((estrategia, idx) => (
                <li
                  key={`${estrategia.caracteristicaNome}-${idx}`}
                  className="rounded-lg bg-white dark:bg-[#0D0221]/70 border border-[#335C67]/15 dark:border-white/10 px-3 py-2"
                >
                  <span className="block font-bold text-[#335C67] dark:text-[#9fd0de]">
                    {estrategia.caracteristicaNome}
                  </span>
                  <span className="block mt-0.5">{estrategia.acao}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#0D0221]/85 dark:text-white/85">
              Foram aplicadas as orientações padrão de clareza e organização para o nível de apoio escolhido.
            </p>
          )}

          {apresentacao.referenciasPedagogicas.length > 0 && (
            <div className="pt-2 border-t border-[#335C67]/10 dark:border-white/10 space-y-1.5" data-testid="fontes-citadas">
              <p className="text-xs font-bold text-[#0D0221]/90 dark:text-white/90">Base pedagógica (DUA / MEC)</p>
              <ul className="list-disc list-inside space-y-1 text-xs text-[#0D0221]/90 dark:text-white/90">
                {apresentacao.referenciasPedagogicas.map((ref) => (
                  <li key={ref.chave} className="break-words">
                    {ref.texto}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Bloco 3: Sugestão de exercício adaptado */}
        <section
          aria-label={`Versão adaptada sugerida para a questão ${index + 1}`}
          className="p-4 rounded-xl bg-[#F5EDF0]/50 dark:bg-white/5 border border-[#335C67]/15 dark:border-white/10 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 text-[#335C67] dark:text-[#9fd0de]">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Sugestão de exercício adaptado</span>
            </h2>
            <span className="text-[11px] font-semibold text-[#0D0221]/80 dark:text-white/80">
              {trace.adaptacao_aplicada ? "Versão adaptada" : "Original mantido"}
            </span>
          </div>

          <PreviaAdaptada texto={trace.adaptado} numero={index + 1} />

          {apresentacao.mudancasAplicadas.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-bold text-[#0D0221]/90 dark:text-white/90">O que mudou nesta questão</p>
              <ul className="list-disc list-inside text-xs space-y-1 text-[#0D0221]/90 dark:text-white/90">
                {apresentacao.mudancasAplicadas.map((mudanca, idx) => (
                  <li key={idx}>{mudanca}</li>
                ))}
              </ul>
            </div>
          )}

          {apresentacao.recomendacaoDocente && (
            <div
              className="text-xs p-3 rounded-lg bg-white dark:bg-[#0D0221] border border-[#335C67]/30 dark:border-white/20"
              data-testid="recomendacao-docente"
            >
              <span className="font-bold text-[#335C67] dark:text-[#9fd0de]">
                Orientação para o docente (não vai para a prova):{" "}
              </span>
              {apresentacao.recomendacaoDocente}
            </div>
          )}
        </section>

        {/* Bloco 4: Conferência de integridade */}
        <section
          aria-label={`Conferência de integridade da questão ${index + 1}`}
          className="p-4 rounded-xl bg-[#F5EDF0]/50 dark:bg-white/5 border border-[#335C67]/15 dark:border-white/10 space-y-3"
        >
          <h2 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 text-[#335C67] dark:text-[#9fd0de]">
            <FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Conferência de integridade</span>
          </h2>

          <div
            className={`p-3.5 rounded-xl border text-xs space-y-2 ${
              apresentacao.integridade.aprovada
                ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-100"
                : "bg-[#FFF1DC] dark:bg-[#4A2A08] border-amber-600/40 text-[#5C2A00] dark:text-[#FFE2B8]"
            }`}
          >
            <p className="font-bold flex items-center gap-1.5">
              {apresentacao.integridade.aprovada ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-800 dark:text-emerald-300" aria-hidden="true" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{apresentacao.integridade.titulo}</span>
            </p>
            <p className="leading-relaxed">{apresentacao.integridade.resumo}</p>

            {apresentacao.integridade.pontosAtencao.length > 0 && (
              <div className="pt-1.5 border-t border-current/15 space-y-1">
                <p className="font-bold">Pontos para conferir:</p>
                <ul className="list-disc list-inside space-y-1">
                  {apresentacao.integridade.pontosAtencao.map((ponto, idx) => (
                    <li key={idx}>{ponto}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Gaveta recolhida por padrão com detalhes técnicos multiagentes (para devs / banca) */}
      <div className="rounded-xl border border-[#335C67]/20 dark:border-white/15 bg-[#F5EDF0]/35 dark:bg-white/5">
        <button
          type="button"
          aria-expanded={mostrarDetalhesTecnicos}
          aria-controls={detalhesPanelId}
          onClick={() => setMostrarDetalhesTecnicos((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2 text-left text-xs font-semibold text-[#335C67] dark:text-[#9fd0de]"
        >
          <span className="inline-flex items-center gap-2">
            <Cpu className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Detalhes técnicos da IA (auditoria multiagentes) · Questão {index + 1}</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 transition-transform ${mostrarDetalhesTecnicos ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>

        <div
          id={detalhesPanelId}
          role="region"
          aria-label={`Detalhes técnicos da IA da questão ${index + 1}`}
          hidden={!mostrarDetalhesTecnicos}
          className="border-t border-[#335C67]/15 dark:border-white/10 p-4 space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Agente 1: Extrator Curricular */}
            <div className="p-3 rounded-lg bg-white dark:bg-[#0D0221]/70 border border-[#335C67]/15 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold uppercase tracking-wider text-[11px] text-[#335C67] dark:text-[#9fd0de]">
                  1. Agente Extrator Curricular
                </h3>
                <span className="text-[11px] font-mono text-[#0D0221]/80 dark:text-white/80">
                  {Math.round(trace.extrator.telemetry.total_ms)} ms
                </span>
              </div>
              <p>
                <strong>Verbo BNCC:</strong> <span className="font-mono">{inv.verbo_comando_bncc}</span>
                {inv.habilidade_bncc_sugerida && ` • ${inv.habilidade_bncc_sugerida}`}
              </p>
              <p>
                <strong>Termos intocáveis:</strong>{" "}
                <span className="font-mono">
                  {inv.termos_tecnicos_intocaveis.length > 0 ? inv.termos_tecnicos_intocaveis.join(", ") : "—"}
                </span>
              </p>
            </div>

            {/* Agente 2: Estrategista RAG */}
            <div className="p-3 rounded-lg bg-white dark:bg-[#0D0221]/70 border border-[#335C67]/15 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold uppercase tracking-wider text-[11px] text-[#335C67] dark:text-[#9fd0de]">
                  2. Agente Estrategista RAG
                </h3>
                <span className="text-[11px] font-mono text-[#0D0221]/80 dark:text-white/80">
                  {est.telemetry.metodo_efetivo} • {est.fontes.length} fontes ({fontesCitadas(est).length} citadas)
                </span>
              </div>
              {est.diretiva && (
                <p className="text-[11px] font-mono whitespace-pre-wrap text-[#0D0221]/90 dark:text-white/90 break-words">
                  {est.diretiva}
                </p>
              )}
            </div>

            {/* Agente 3: Adaptador */}
            <div className="p-3 rounded-lg bg-white dark:bg-[#0D0221]/70 border border-[#335C67]/15 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold uppercase tracking-wider text-[11px] text-[#335C67] dark:text-[#9fd0de]">
                  3. Agente Adaptador
                </h3>
                <span className="text-[11px] font-mono text-[#0D0221]/80 dark:text-white/80">
                  {trace.adaptacao_aplicada ? "Adaptado" : "Original mantido"}
                </span>
              </div>
              <pre className="text-[11px] whitespace-pre-wrap font-mono bg-[#F5EDF0]/60 dark:bg-black/30 p-2 rounded border border-black/10 dark:border-white/10">
                {trace.adaptado}
              </pre>
            </div>

            {/* Agente 4: Auditor */}
            <div className="p-3 rounded-lg bg-white dark:bg-[#0D0221]/70 border border-[#335C67]/15 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold uppercase tracking-wider text-[11px] text-[#335C67] dark:text-[#9fd0de]">
                  4. Agente Auditor
                </h3>
                <span className="text-[11px] font-mono text-[#0D0221]/80 dark:text-white/80">
                  Ciclo: {Math.round(trace.ciclo_resumo.total_ms)} ms • {trace.ciclo_resumo.total_tokens} tok
                </span>
              </div>
              <ol className="space-y-2">
                {trace.tentativas.map((t) => (
                  <li
                    key={t.tentativa}
                    className={`p-2.5 rounded-lg border text-[11px] space-y-1 ${
                      t.aprovado_auditor
                        ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/60"
                        : "bg-red-50/70 dark:bg-red-950/30 border-red-300 dark:border-red-800/60"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold flex items-center gap-1">
                        {t.aprovado_auditor ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-300" aria-hidden="true" />
                        ) : (
                          <Wrench className="w-3.5 h-3.5 text-red-700 dark:text-red-300" aria-hidden="true" />
                        )}
                        Tentativa {t.tentativa}: {t.aprovado_auditor ? "Aprovada" : "Reprovada"}
                      </span>
                      <span className="font-mono">
                        TRCC: {t.trcc !== null ? `${Math.round(t.trcc * 100)}%` : "N/A"} • Escopo:{" "}
                        {t.escopo_aprovado ? "OK" : "Violado"}
                      </span>
                    </div>

                    {!t.aprovado_auditor && t.motivos_auditor.length > 0 && (
                      <p>
                        <strong>Motivo bruto:</strong> {t.motivos_auditor.join("; ")}
                      </p>
                    )}

                    {!t.aprovado_auditor && (
                      <details className="bg-white/70 dark:bg-black/20 rounded p-2">
                        <summary className="cursor-pointer font-semibold">
                          Ver minuta reprovada (Tentativa {t.tentativa})
                        </summary>
                        <pre className="mt-1 whitespace-pre-wrap font-mono">{t.texto_minuta}</pre>
                      </details>
                    )}

                    {t.feedback_gerado && (
                      <p className="bg-white/80 dark:bg-black/30 p-2 rounded border border-red-200 dark:border-red-800/50">
                        <Bot className="w-3 h-3 inline mr-1" aria-hidden="true" />
                        <strong>Feedback enviado ao Adaptador:</strong> {t.feedback_gerado}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
