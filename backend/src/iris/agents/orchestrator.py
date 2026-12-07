"""Orquestrador do Sistema Multiagentes (Semana 4 — Issues #15, #16, #17, #18 e #19).

Conecta os quatro agentes especializados em um fluxo único e rastreável:
  1. Agente Extrator Curricular (Issue #17) -> invariantes e travas da BNCC;
  2. Agente Estrategista RAG (Issue #16)     -> diretiva fundamentada com citações [T1..Tn];
  3. Agente Adaptador Pedagógico (Issue #18) -> minuta com isolamento estrito de escopo;
  4. Agente Auditor (Issue #19)              -> TRCC, prevenção anti-muleta e auto-correção.

Opera 100% em memória sobre entrada já sanitizada pelo gateway de PII (RNF-01 / RNF-02) e devolve
tanto o histórico completo de colaboração entre agentes quanto o pacote pronto para a Etapa 5.
"""
from __future__ import annotations

import json
import logging
import re
import time
from typing import Any, Optional

from pydantic import BaseModel, Field, field_validator

from iris.agents.adapter_agent import AdapterAgent, CicloComAuditor, resumir_ciclo
from iris.agents.auditor import (
    AgenteAuditor,
    ResultadoAuditoria,
    caracteristicas_nao_selecionadas,
)
from iris.agents.curriculum_extractor import CurriculumExtractorAgent
from iris.agents.strategist_agent import StrategistAgent
from iris.core.llm_client import (
    PROVEDORES_EXTERNOS,
    AnthropicLLMProvider,
    ExternalLLMDisabledError,
    GroqLLMProvider,
    HybridLLMClient,
    LLMResponse,
    OllamaLLMProvider,
    external_adaptation_allowed,
    get_llm_client,
)
from iris.eval.escopo import ID_COMANDOS_MULTIPLOS, verificar_escopo
from iris.parsers.prose_organizer import organize_prose_structure
from iris.parsers.structural_decomposer import decompose_material
from iris.schemas.adaptation import AdaptationRequest, ScopeReport
from iris.schemas.curriculum import CurriculumInvariants, ExtractionResult
from iris.schemas.materials import ProseStructure, StructuralNode
from iris.schemas.strategy import StrategyRequest, StrategyResult
from iris.security.operational_logger import (
    categorizar_violacoes_escopo,
    log_agent_operational_event,
    sentinel_context,
)
from iris.security.pii_scrubber import sanitize_pii

logger = logging.getLogger(__name__)

PROVEDORES_SEM_MODELO = frozenset({"extractive", "mock", "offline"})
PROVEDORES_ACEITOS = frozenset(
    {"auto", "extractive", "mock", "offline", "ollama", "groq", "anthropic", "claude", "sonnet"}
)
MODOS_CONTEUDO_ACEITOS = frozenset({"auto", "questions", "prose"})
PROSE_BLOCK_MAX_CHARS = 4_000
MIN_ADAPTATION_CHARS = 15
_RE_ALTERNATIVA_MC = re.compile(r"(?m)^\s*\(?[a-eA-E][.)]\s+\S+")
_CONCEITO_GENERICO = "conteudo_curricular"

AVISO_DOCENTE_EXTERNO = (
    "Processamento com IA externa (Anthropic Claude): esta escola habilitou o envio do enunciado, "
    "do texto de apoio, das travas, da disciplina, do ano escolar, da característica funcional selecionada "
    "e do nível de apoio. CPF, telefone, e-mail e matrícula são trocados por marcadores; nome e escola só "
    'são removidos quando vêm em cabeçalho ("Nome:", "Aluno:", "Escola:"). Confira o texto antes de enviar '
    "e não digite nomes de alunos. O Íris não grava prompts nem questões nos logs. Para manter 100% local, "
    "escolha Modelo Local (Ollama) ou Modo Determinístico."
)
AVISO_DOCENTE_LOCAL = (
    "Processamento 100% local (Privacidade por Padrão): nenhum enunciado ou característica funcional sai desta "
    "máquina. O envio a provedores externos está desativado nas configurações deste servidor."
)
DADOS_ENVIADOS_QUANDO_EXTERNO = [
    'Enunciado e texto de apoio (CPF, telefone, e-mail e matrícula são trocados por marcadores; nome e escola só são removidos em cabeçalho "Nome:", "Aluno:", "Escola:")',
    "Travas curriculares (manuais e da Etapa 3), disciplina e ano escolar",
    "Característica funcional selecionada, nível de apoio (1 a 3), diretrizes do catálogo e diretiva pedagógica (e, no Auditor, lista das características não selecionadas)",
    "No ciclo de auto-correção, a minuta anterior reprovada e o parecer do Agente Auditor",
]
DADOS_NUNCA_ENVIADOS = [
    "Nome, CPF, matrícula ou endereço do estudante",
    "Código aleatório (id_anonimo) e histórico do Perfil Pedagógico Portátil",
    "Laudos médicos, CID ou medicações (vetados pelo RNF-03)",
]


class AuditAttemptTrace(BaseModel):
    """Registro de uma tentativa de adaptação avaliada pelo Agente Auditor."""

    tentativa: int
    texto_minuta: str
    justificativas: list[str] = Field(default_factory=list)
    escopo_aprovado: bool
    violacoes_escopo: list[str] = Field(default_factory=list)
    trcc: Optional[float] = None
    conceitos_retidos: list[str] = Field(default_factory=list)
    conceitos_ausentes: list[str] = Field(default_factory=list)
    intocaveis_ausentes: list[str] = Field(default_factory=list)
    resolucao_indevida: bool = False
    intrusoes: list[str] = Field(default_factory=list)
    aprovado_auditor: bool = False
    motivos_auditor: list[str] = Field(default_factory=list)
    feedback_gerado: Optional[str] = None
    total_ms: float = 0.0


class QuestionMultiAgentTrace(BaseModel):
    """Rastreamento completo da colaboração dos 4 agentes em uma questão ou bloco de texto corrido."""

    id: str
    numero_original: str
    original: str
    adaptado: str
    justificativas: list[str] = Field(default_factory=list)
    # Orientação ao docente para o nível escolhido; fica fora de `adaptado`, que é o que o aluno lê.
    recomendacao_docente: Optional[str] = None
    id_caracteristica: str
    caracteristicas_selecionadas: list[str] = Field(default_factory=list)
    nivel: int
    adaptacao_aplicada: bool
    aprovado_final: bool
    requer_revisao_humana: bool
    tipo_unidade: str = "questao"
    rotulo_unidade: Optional[str] = None
    extrator: ExtractionResult
    estrategista: StrategyResult
    tentativas: list[AuditAttemptTrace] = Field(default_factory=list)
    ciclo_resumo: dict[str, Any] = Field(default_factory=dict)


class MultiAgentMaterialRequest(BaseModel):
    """Requisição unificada para rodar o Sistema Multiagentes sobre um material didático."""

    text: str = Field(..., min_length=15, description="Texto integral ou questão a adaptar.")
    titulo: Optional[str] = Field(default=None, description="Título opcional da atividade.")
    content_mode: str = Field(
        default="auto",
        description="Modo estrutural do material ('auto', 'questions', 'prose').",
    )
    selected_ids: list[str] = Field(
        default_factory=lambda: [ID_COMANDOS_MULTIPLOS],
        min_length=1,
        description="Características funcionais atômicas selecionadas na Etapa 2.",
    )
    nivel: int = Field(default=2, ge=1, le=3, description="Nível de andaime (1, 2 ou 3).")
    disciplina: Optional[str] = None
    ano_escolar: Optional[str] = None
    trava_manual_docente: Optional[list[str]] = None
    invariantes_etapa3: Optional[dict[str, Any]] = Field(
        default=None,
        description="Contrato AuditorInvariantsContract validado na Etapa 3 (termos intocáveis, BNCC e alerta anti-muleta).",
    )
    provider: Optional[str] = Field(
        default=None,
        description="Provedor LLM ('auto', 'anthropic', 'claude', 'sonnet', 'ollama', 'groq', 'extractive').",
    )
    model: Optional[str] = None
    metodo_rag: str = Field(default="bm25", description="Método de busca no RAG ('bm25', 'qwen3+rerank50', 'hibrido').")
    max_tentativas: int = Field(default=3, ge=1, le=3)
    intrusao_bloqueia: bool = Field(
        default=False,
        description="Se True, acusação de intrusão pelo juiz LLM reprova a tentativa e dispara auto-correção.",
    )
    simular_autocorrecao: bool = Field(
        default=False,
        description="Demonstração controlada: injeta falha curricular na 1ª tentativa para exibir o Auditor corrigindo o Adaptador na 2ª.",
    )

    @field_validator("content_mode", mode="before")
    @classmethod
    def _validar_content_mode(cls, valor: Any) -> str:
        if valor is None:
            return "auto"
        norm = str(valor).strip().lower()
        if not norm:
            return "auto"
        if norm not in MODOS_CONTEUDO_ACEITOS:
            raise ValueError(
                f"Modo de conteúdo inválido: {valor!r}. Valores aceitos: auto, questions, prose."
            )
        return norm

    @field_validator("selected_ids")
    @classmethod
    def _normalizar_ids(cls, valor: list[str]) -> list[str]:
        limpos = list(dict.fromkeys(str(v).strip() for v in valor if str(v).strip()))
        if not limpos:
            raise ValueError("Informe pelo menos 1 característica funcional em selected_ids.")
        return limpos

    @field_validator("provider")
    @classmethod
    def _validar_provider(cls, valor: Optional[str]) -> Optional[str]:
        if valor is None:
            return None
        norm = valor.strip().lower()
        if not norm:
            return None
        if norm not in PROVEDORES_ACEITOS:
            raise ValueError(
                f"Provedor inválido: {valor!r}. Valores aceitos: auto, anthropic, ollama, groq, extractive."
            )
        return norm

    @field_validator("trava_manual_docente", mode="before")
    @classmethod
    def _normalizar_trava_manual(cls, valor: Any) -> Optional[list[str]]:
        if valor is None:
            return None
        if isinstance(valor, str):
            itens = [p.strip() for p in re.split(r"[;\n,]", valor) if p.strip()]
            return itens or None
        if isinstance(valor, (list, tuple, set)):
            itens = [str(p).strip() for p in valor if str(p).strip()]
            return itens or None
        return None


class MultiAgentMaterialResponse(BaseModel):
    """Resposta consolidada do pipeline multiagentes (telemetria, trace por questão/bloco e payload Etapa 5)."""

    status: str = "success"
    titulo: str
    content_mode: str = "questions"
    prose_structure: Optional[dict[str, Any]] = None
    provider: str
    model: str
    provedores_por_agente: dict[str, str] = Field(
        default_factory=dict,
        description="Provedor efetivo de cada agente (extrator, estrategista, adaptador, auditor) nesta execução.",
    )
    usa_provedor_externo: bool = Field(
        default=False,
        description="True quando ao menos um agente utilizou provedor de API externa (Anthropic/Groq).",
    )
    nivel: int
    selected_ids: list[str]
    pii_substituicoes: int
    total_questoes: int
    aprovadas_auditor: int
    requerem_revisao_humana: int
    total_ms: float
    total_tokens: int
    etapa5_entrada: dict[str, Any]
    questoes_trace: list[QuestionMultiAgentTrace]


class _JuizDeterministicoOffline:
    """Juiz estruturado para modo offline/extractive sem dependência de LLM externo."""

    def generate(self, prompt: str, temperature: float = 0.0, max_tokens: int = 900) -> LLMResponse:
        veredito = json.dumps(
            {
                "resolveu_questao": False,
                "evidencia_resolucao": "",
                "modificacoes_intrusivas": [],
            }
        )
        return LLMResponse(text=veredito, provider="extractive", model="deterministic-judge")


class _JuizResiliente:
    """Encapsula um HybridLLMClient para falhar fechado (sem exceção não tratada) em erros de rede."""

    def __init__(self, llm_client: Any) -> None:
        self.llm_client = llm_client

    def generate(self, prompt: str, temperature: float = 0.0, max_tokens: int = 900) -> Any:
        try:
            return self.llm_client.generate(
                prompt=prompt,
                temperature=temperature,
                max_tokens=max_tokens,
            )
        except Exception as exc:  # noqa: BLE001 - falha fechada no Auditor sem derrubar a API
            logger.warning("Falha na consulta ao juiz LLM (%s); Auditor falhará fechado.", type(exc).__name__)
            return ""


def _resolver_cliente_llm(
    provider: Optional[str],
    model: Optional[str],
    explicit_client: Optional[HybridLLMClient],
) -> HybridLLMClient:
    if explicit_client is not None:
        return explicit_client

    externo_ok = external_adaptation_allowed()

    if provider is None or provider == "auto":
        if externo_ok:
            # Prioriza Anthropic Claude quando opt-in institucional e ANTHROPIC_API_KEY estão ativos
            try:
                claude = get_llm_client(provider="anthropic", model=model)
                if claude.status().get("primary_available"):
                    return claude
            except Exception:  # noqa: BLE001
                pass

        candidato = get_llm_client(model=model)
        try:
            if externo_ok or str(getattr(candidato, "provider_name", "")).lower() not in PROVEDORES_EXTERNOS:
                status = candidato.status()
                if status.get("primary_available"):
                    return candidato
        except Exception:  # noqa: BLE001
            pass
        if not externo_ok:
            try:
                local = get_llm_client(provider="ollama", model=model)
                if _disponivel(local):
                    return local
            except Exception:  # noqa: BLE001
                pass
        return get_llm_client(provider="extractive")

    if provider.strip().lower() in PROVEDORES_EXTERNOS and not externo_ok:
        raise ExternalLLMDisabledError(
            "Envio para provedor de IA externo está desativado pela política de privacidade deste servidor "
            "(IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=false). Use 'ollama', 'extractive' ou habilite a variável "
            "com ciência institucional."
        )

    return get_llm_client(provider=provider, model=model)


AGENTES_DA_CORRENTE = ("extrator", "estrategista", "adaptador", "auditor")


def _disponivel(cliente: Any) -> bool:
    try:
        primario = getattr(cliente, "_primary", None)
        if primario is not None and callable(getattr(primario, "is_available", None)):
            return bool(primario.is_available())
        return bool(cliente.status().get("primary_available"))
    except Exception:  # noqa: BLE001 - status indisponível conta como provedor fora do ar
        return False


def _cliente_do_agente(agente: str, model: Optional[str]) -> HybridLLMClient:
    """Modo automático, por agente: o padrão do agente (`get_llm_client(agente=...)`: Haiku no Adaptador/Auditor
    quando `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true` e há chave da Anthropic; provedor geral local nos demais,
    salvo `IRIS_LLM_PROVIDER_<AGENTE>`). Sem opt-in externo, nunca cai silenciosamente na Anthropic."""
    externo_ok = external_adaptation_allowed()
    fabricas: list[Any] = [lambda: get_llm_client(agente=agente, model=model)]
    if externo_ok:
        fabricas.append(lambda: get_llm_client(provider="anthropic", model=model))
    else:
        fabricas.append(lambda: get_llm_client(provider="ollama", model=model))

    for fabrica in fabricas:
        try:
            cliente = fabrica()
        except Exception:  # noqa: BLE001
            continue
        prov = str(getattr(cliente, "provider_name", "")).lower()
        if not externo_ok and prov in PROVEDORES_EXTERNOS:
            continue
        if _disponivel(cliente):
            return cliente
    return get_llm_client(provider="extractive")


def _resolver_clientes_por_agente(
    provider: Optional[str],
    model: Optional[str],
    explicit_client: Optional[HybridLLMClient],
) -> dict[str, HybridLLMClient]:
    """Um cliente por agente. Cliente explícito ou provedor pedido valem para os quatro, como antes; no modo
    automático, cada agente usa o seu padrão (ver `_cliente_do_agente`)."""
    if explicit_client is not None or (provider is not None and provider != "auto"):
        unico = _resolver_cliente_llm(provider, model, explicit_client)
        return {agente: unico for agente in AGENTES_DA_CORRENTE}
    return {agente: _cliente_do_agente(agente, model) for agente in AGENTES_DA_CORRENTE}


def get_agents_privacy_status() -> dict[str, Any]:
    """Resumo da política de privacidade e roteamento efetivo do modo automático dos agentes (#106 / ADR-11)."""
    externo_ok = external_adaptation_allowed()
    ollama_online = OllamaLLMProvider().is_available()
    anthropic_ok = AnthropicLLMProvider().is_available()
    groq_ok = GroqLLMProvider().is_available()

    def _prov_disponivel(prov: str) -> bool:
        p = prov.lower()
        if p == "ollama":
            return ollama_online
        if p in {"anthropic", "claude", "sonnet"}:
            return externo_ok and anthropic_ok
        if p == "groq":
            return externo_ok and groq_ok
        return True

    default_providers: dict[str, str] = {}
    for agente in AGENTES_DA_CORRENTE:
        try:
            prov_cfg = str(get_llm_client(agente=agente).provider_name).lower()
        except ExternalLLMDisabledError:
            prov_cfg = "ollama"
        if _prov_disponivel(prov_cfg):
            default_providers[agente] = prov_cfg
        elif externo_ok and anthropic_ok:
            default_providers[agente] = "anthropic"
        elif ollama_online:
            default_providers[agente] = "ollama"
        else:
            default_providers[agente] = "extractive"

    auto_uses_external = any(prov in PROVEDORES_EXTERNOS for prov in default_providers.values())
    return {
        "external_adaptation_allowed": externo_ok,
        "anthropic_configured": anthropic_ok,
        "groq_configured": groq_ok,
        "ollama_online": ollama_online,
        "default_providers_by_agent": default_providers,
        "auto_uses_external_llm": auto_uses_external,
        "dados_enviados_quando_externo": list(DADOS_ENVIADOS_QUANDO_EXTERNO),
        "dados_nunca_enviados": list(DADOS_NUNCA_ENVIADOS),
        "aviso_docente_externo": AVISO_DOCENTE_EXTERNO,
        "aviso_docente_local": AVISO_DOCENTE_LOCAL,
    }


def _construir_juiz(llm_client: Any) -> Any:
    provider_name = str(getattr(llm_client, "provider_name", "custom")).lower()
    if provider_name in PROVEDORES_SEM_MODELO:
        return _JuizDeterministicoOffline()
    return _JuizResiliente(llm_client)


def _montar_texto_questao(
    statement: str,
    options: list[Any],
    raw_text: str,
    original_number: str,
    contexto_apoio: Optional[str],
) -> str:
    partes = [statement.strip()]
    if options:
        partes.extend(f"{opt.letter}) {opt.text}".strip() for opt in options)
    texto = "\n".join(p for p in partes if p).strip()
    if len(texto) >= 15:
        return texto
    if raw_text.strip() and len(raw_text.strip()) >= 15:
        return raw_text.strip()
    if contexto_apoio and len(f"{contexto_apoio}\n{texto}".strip()) >= 15:
        return f"{contexto_apoio}\n{texto}".strip()
    prefixado = f"Questão {original_number}: {texto}".strip()
    return prefixado if len(prefixado) >= 15 else (texto or raw_text).ljust(15)


def _sabotar_para_demonstracao(minuta: str, conceitos: list[str]) -> str:
    """Produz uma violação objetiva na 1ª tentativa para demonstrar a auto-correção pelo Auditor."""
    for conceito in conceitos:
        c = conceito.strip()
        if not c or c == _CONCEITO_GENERICO:
            continue
        padrao = re.compile(re.escape(c), flags=re.IGNORECASE)
        if padrao.search(minuta):
            alterado = padrao.sub("[termo omitido]", minuta)
            if alterado != minuta:
                return alterado
    return f"{minuta.rstrip()}\nGabarito: A"


def _escolher_caracteristica_principal(selected_ids: list[str]) -> str:
    if ID_COMANDOS_MULTIPLOS in selected_ids:
        return ID_COMANDOS_MULTIPLOS
    return selected_ids[0]


def _extrair_titulo_padrao(
    titulo_solicitado: Optional[str],
    header: Optional[str],
    prose_title: Optional[str] = None,
) -> str:
    if titulo_solicitado and titulo_solicitado.strip():
        return titulo_solicitado.strip()[:120]
    if prose_title and prose_title.strip():
        return prose_title.strip()[:120]
    if header and header.strip():
        primeira_linha = next((ln.strip() for ln in header.splitlines() if ln.strip()), "")
        if primeira_linha:
            return primeira_linha[:120]
    return "Atividade Pedagógica Adaptada"


def _texto_no_prosa(node: StructuralNode) -> str:
    """Extrai o texto preservado de um nó estrutural sem perder quebras nem marcadores."""
    if node.element_type == "paragraph" and node.metadata and node.metadata.get("raw_text"):
        return str(node.metadata["raw_text"]).strip()
    return (node.content or "").strip()


def _coletar_partes_no(node: StructuralNode) -> list[str]:
    """Serializa um nó e seus descendentes em ordem de ocorrência sem duplicar itens de lista."""
    partes: list[str] = []
    texto = _texto_no_prosa(node)
    if texto:
        partes.append(texto)
    # Em `prose_organizer.py`, o nó `list` já carrega todas as linhas dos seus `list_item` em `content`.
    if node.element_type == "list":
        return partes
    for filho in node.children or []:
        partes.extend(_coletar_partes_no(filho))
    return partes


def _fatiar_texto_longo(texto: str, max_chars: int = PROSE_BLOCK_MAX_CHARS) -> list[str]:
    """Divide um bloco longo respeitando limites de parágrafo/linha/palavra sem perder conteúdo (Zero-Loss)."""
    limpo = texto.strip()
    if not limpo:
        return []
    if len(limpo) <= max_chars:
        return [limpo]

    paragrafos = [p.strip() for p in re.split(r"\n\s*\n", limpo) if p.strip()]
    blocos: list[str] = []
    atual = ""

    def _adicionar_fragmento(frag: str) -> None:
        nonlocal atual
        if len(frag) <= max_chars:
            if not atual:
                atual = frag
            elif len(atual) + 2 + len(frag) <= max_chars:
                atual = f"{atual}\n\n{frag}"
            else:
                blocos.append(atual)
                atual = frag
            return

        if atual:
            blocos.append(atual)
            atual = ""

        # Parágrafo único acima do teto: divide por sentenças ou palavras
        palavras = frag.split()
        pedaco = ""
        for palavra in palavras:
            candidato = f"{pedaco} {palavra}".strip() if pedaco else palavra
            if len(candidato) <= max_chars:
                pedaco = candidato
            else:
                if pedaco:
                    blocos.append(pedaco)
                # Palavra gigante isolada (caso extremo)
                while len(palavra) > max_chars:
                    blocos.append(palavra[:max_chars])
                    palavra = palavra[max_chars:]
                pedaco = palavra
        if pedaco:
            atual = pedaco

    for p in paragrafos:
        _adicionar_fragmento(p)
    if atual:
        blocos.append(atual)

    # Evita fatia final abaixo do mínimo de 15 caracteres exigido por AdaptationRequest.
    # Como len(blocos[-1]) <= max_chars e len(cauda) < 15, o bloco mesclado fica em no máximo max_chars + 16.
    if len(blocos) >= 2 and len(blocos[-1]) < MIN_ADAPTATION_CHARS:
        cauda = blocos.pop()
        blocos[-1] = f"{blocos[-1]}\n\n{cauda}"

    return blocos


def _segmentar_prose_structure(
    prose: Optional[ProseStructure],
    texto_fallback: str,
    max_chars: int = PROSE_BLOCK_MAX_CHARS,
) -> list[tuple[str, str, str, Optional[str], str, str]]:
    """Converte `ProseStructure` em blocos adaptáveis preservando ordem, hierarquia e limite de sessão.

    Retorna tuplas ``(id, numero_original, texto_bloco, contexto_apoio, tipo_unidade, rotulo_unidade)``.
    """
    blocos_brutos: list[tuple[str, str, str]] = []  # (tipo_unidade, rotulo, texto)

    def _emitir_bloco(tipo: str, rotulo: str, partes: list[str]) -> None:
        texto = "\n\n".join(p for p in partes if p and p.strip()).strip()
        if texto:
            blocos_brutos.append((tipo, rotulo.strip()[:90], texto))

    if prose and prose.root_nodes:
        buffer_solto: list[str] = []

        def _descarregar_solto() -> None:
            if not buffer_solto:
                return
            _emitir_bloco("bloco", f"Bloco {len(blocos_brutos) + 1}", list(buffer_solto))
            buffer_solto.clear()

        for root in prose.root_nodes:
            filhos = list(root.children or [])
            if root.element_type == "title":
                _descarregar_solto()
                secoes_filhas = [f for f in filhos if f.element_type in ("section", "subtitle")]
                if secoes_filhas:
                    titulo_txt = _texto_no_prosa(root)
                    partes_iniciais: list[str] = []
                    encontrou_secao = False
                    for filho in filhos:
                        if filho.element_type in ("section", "subtitle"):
                            if not encontrou_secao:
                                encontrou_secao = True
                                if partes_iniciais:
                                    _emitir_bloco("secao", titulo_txt or "Introdução", [titulo_txt, *partes_iniciais])
                                    partes_iniciais = []
                                    _emitir_bloco("secao", _texto_no_prosa(filho) or f"Seção {len(blocos_brutos) + 1}", _coletar_partes_no(filho))
                                else:
                                    partes_sec = _coletar_partes_no(filho)
                                    if titulo_txt:
                                        partes_sec = [titulo_txt, *partes_sec]
                                    _emitir_bloco("secao", _texto_no_prosa(filho) or titulo_txt or f"Seção {len(blocos_brutos) + 1}", partes_sec)
                            else:
                                _emitir_bloco("secao", _texto_no_prosa(filho) or f"Seção {len(blocos_brutos) + 1}", _coletar_partes_no(filho))
                        else:
                            if not encontrou_secao:
                                partes_iniciais.extend(_coletar_partes_no(filho))
                            else:
                                _emitir_bloco("bloco", f"Bloco {len(blocos_brutos) + 1}", _coletar_partes_no(filho))
                else:
                    _emitir_bloco("secao", _texto_no_prosa(root) or "Texto Principal", _coletar_partes_no(root))
            elif root.element_type in ("section", "subtitle", "subsection"):
                _descarregar_solto()
                _emitir_bloco("secao", _texto_no_prosa(root) or f"Seção {len(blocos_brutos) + 1}", _coletar_partes_no(root))
            else:
                partes_no = _coletar_partes_no(root)
                texto_no = "\n\n".join(partes_no)
                if not texto_no:
                    continue
                if buffer_solto and sum(len(x) for x in buffer_solto) + len(texto_no) + 2 * len(buffer_solto) > max_chars:
                    _descarregar_solto()
                buffer_solto.append(texto_no)

        _descarregar_solto()

    if not blocos_brutos:
        _emitir_bloco("bloco", "Bloco 1", [texto_fallback])

    # Mescla blocos muito curtos (< MIN_ADAPTATION_CHARS) ao bloco vizinho para evitar rejeição no Adaptador
    normalizados: list[tuple[str, str, str]] = []
    idx_b = 0
    while idx_b < len(blocos_brutos):
        tipo, rotulo, texto = blocos_brutos[idx_b]
        if len(texto) < MIN_ADAPTATION_CHARS:
            if idx_b + 1 < len(blocos_brutos):
                next_tipo, next_rotulo, next_texto = blocos_brutos[idx_b + 1]
                blocos_brutos[idx_b + 1] = (next_tipo, next_rotulo or rotulo, f"{texto}\n\n{next_texto}")
                idx_b += 1
                continue
            if normalizados:
                prev_tipo, prev_rotulo, prev_texto = normalizados[-1]
                normalizados[-1] = (prev_tipo, prev_rotulo, f"{prev_texto}\n\n{texto}")
                idx_b += 1
                continue
        normalizados.append((tipo, rotulo, texto))
        idx_b += 1

    # Fallback para textos curtos válidos (>= 15 chars) que encolheram após remoção de marcadores (ex.: "# Título")
    if (
        len(normalizados) == 1
        and len(normalizados[0][2]) < MIN_ADAPTATION_CHARS
        and len(texto_fallback.strip()) >= MIN_ADAPTATION_CHARS
    ):
        tipo_u, rotulo_u, _ = normalizados[0]
        normalizados[0] = (tipo_u, rotulo_u, texto_fallback.strip())

    # Fatiamento seguro para respeitar MAX_ENUNCIADO na Etapa 5 (com margem para marcações de andaime)
    unidades: list[tuple[str, str, str, Optional[str], str, str]] = []
    contador = 1
    for tipo, rotulo, texto in normalizados:
        fatias = _fatiar_texto_longo(texto, max_chars=max_chars)
        total_fatias = len(fatias)
        for pos, fatia in enumerate(fatias, start=1):
            rotulo_final = f"{rotulo} (parte {pos}/{total_fatias})" if total_fatias > 1 else rotulo
            unidades.append(
                (
                    f"prose_{contador}",
                    str(contador),
                    fatia,
                    None,
                    tipo,
                    rotulo_final or f"Bloco {contador}",
                )
            )
            contador += 1

    return unidades


class MultiAgentOrchestrator:
    """Coordena Extrator Curricular, Estrategista RAG, Adaptador e Auditor em sequência."""

    def __init__(
        self,
        llm_client: Optional[HybridLLMClient] = None,
        juiz_client: Optional[Any] = None,
    ) -> None:
        self._explicit_llm = llm_client
        self._explicit_juiz = juiz_client

    def run(self, request: MultiAgentMaterialRequest | dict[str, Any]) -> MultiAgentMaterialResponse:
        """Executa o fluxo completo multiagentes sobre um material e retorna trace + entrada da Etapa 5."""
        req = (
            request
            if isinstance(request, MultiAgentMaterialRequest)
            else MultiAgentMaterialRequest.model_validate(request)
        )

        # Valida previamente as características contra o catálogo oficial (SSOT)
        nao_selecionadas = caracteristicas_nao_selecionadas(req.selected_ids)

        clientes = _resolver_clientes_por_agente(req.provider, req.model, self._explicit_llm)
        llm_client = clientes["adaptador"]           # o agente de maior efeito: é o provedor que a resposta informa
        juiz = self._explicit_juiz if self._explicit_juiz is not None else _construir_juiz(clientes["auditor"])

        extrator = CurriculumExtractorAgent(llm_client=clientes["extrator"])
        estrategista = StrategistAgent(llm_client=clientes["estrategista"])
        adaptador = AdapterAgent(llm_client=clientes["adaptador"])
        auditor = AgenteAuditor(
            juiz=juiz,
            limiar=0.95,
            intrusao_bloqueia=req.intrusao_bloqueia,
        )

        t_inicio = time.perf_counter()

        with sentinel_context(req.text):
            # 1. Sanitização preventiva de PII antes de qualquer processamento ou chamada de IA
            texto_sanitizado, pii_substituicoes = sanitize_pii(req.text)
            texto_limpo = texto_sanitizado.strip()
            if len(texto_limpo) < 15:
                raise ValueError("Após sanitização, o texto ficou abaixo do mínimo de 15 caracteres.")

            trava_manual_sanitizada: Optional[list[str]] = None
            if req.trava_manual_docente:
                trava_manual_sanitizada = []
                for item in req.trava_manual_docente:
                    limpo_item, n_sub = sanitize_pii(item)
                    pii_substituicoes += n_sub
                    if limpo_item.strip():
                        trava_manual_sanitizada.append(limpo_item.strip())

            disciplina_sanitizada: Optional[str] = None
            if req.disciplina:
                disc_limpa, n_sub = sanitize_pii(req.disciplina)
                pii_substituicoes += n_sub
                disciplina_sanitizada = disc_limpa.strip() or None

            ano_escolar_sanitizado: Optional[str] = None
            if req.ano_escolar:
                ano_limpo, n_sub = sanitize_pii(req.ano_escolar)
                pii_substituicoes += n_sub
                ano_escolar_sanitizado = ano_limpo.strip() or None

            invariantes_etapa3_sanitizadas: Optional[dict[str, Any]] = None
            if req.invariantes_etapa3:
                invariantes_etapa3_sanitizadas = dict(req.invariantes_etapa3)
                for chave_lista in ("conceitos_obrigatorios", "termos_tecnicos_intocaveis"):
                    valores_orig = req.invariantes_etapa3.get(chave_lista)
                    if isinstance(valores_orig, list):
                        lista_limpa: list[str] = []
                        for val in valores_orig:
                            v_limpo, n_sub = sanitize_pii(str(val))
                            pii_substituicoes += n_sub
                            if v_limpo.strip():
                                lista_limpa.append(v_limpo.strip())
                        invariantes_etapa3_sanitizadas[chave_lista] = lista_limpa
                for chave_str in ("habilidade_bncc", "alerta_anti_muleta_auditor"):
                    val_str = req.invariantes_etapa3.get(chave_str)
                    if isinstance(val_str, str) and val_str.strip():
                        s_limpa, n_sub = sanitize_pii(val_str)
                        pii_substituicoes += n_sub
                        invariantes_etapa3_sanitizadas[chave_str] = s_limpa.strip()

            # 2. Decomposição estrutural determinística do material (questões numeradas ou texto corrido)
            id_carac_principal = _escolher_caracteristica_principal(req.selected_ids)
            prose_struct: Optional[ProseStructure] = None
            modo_efetivo = "questions"
            itens_questoes: list[tuple[str, str, str, Optional[str], str, Optional[str]]] = []

            if req.content_mode == "prose":
                prose_struct = organize_prose_structure(texto_limpo)
                modo_efetivo = "prose"
                titulo_final = _extrair_titulo_padrao(req.titulo, None, prose_title=prose_struct.title)
                itens_questoes = _segmentar_prose_structure(prose_struct, texto_limpo)
            else:
                estrutura = decompose_material(texto_limpo)
                ctx_por_id = {cb.id: cb for cb in estrutura.context_blocks}
                tem_alternativas_mc = len(_RE_ALTERNATIVA_MC.findall(texto_limpo)) >= 2
                usar_prosa = (
                    req.content_mode == "auto"
                    and not estrutura.questions
                    and not tem_alternativas_mc
                    and estrutura.prose_structure is not None
                    and bool(estrutura.prose_structure.root_nodes)
                )

                if usar_prosa:
                    prose_struct = estrutura.prose_structure
                    modo_efetivo = "prose"
                    titulo_final = _extrair_titulo_padrao(
                        req.titulo,
                        estrutura.header,
                        prose_title=prose_struct.title if prose_struct else None,
                    )
                    itens_questoes = _segmentar_prose_structure(prose_struct, texto_limpo)
                else:
                    titulo_final = _extrair_titulo_padrao(req.titulo, estrutura.header)
                    if estrutura.questions:
                        for idx, q in enumerate(estrutura.questions, start=1):
                            contextos = [
                                ctx_por_id[cid].text
                                for cid in (q.context_refs or [])
                                if cid in ctx_por_id and ctx_por_id[cid].text.strip()
                            ]
                            ctx_apoio = "\n\n".join(contextos) if contextos else None
                            enunciado_q = _montar_texto_questao(
                                statement=q.statement,
                                options=list(q.options or []),
                                raw_text=q.raw_text,
                                original_number=q.original_number,
                                contexto_apoio=ctx_apoio,
                            )
                            itens_questoes.append(
                                (
                                    q.id or f"q_{idx}",
                                    q.original_number or str(idx),
                                    enunciado_q,
                                    ctx_apoio,
                                    "questao",
                                    None,
                                )
                            )
                    else:
                        itens_questoes.append(("q_1", "1", texto_limpo, None, "questao", None))

            traces: list[QuestionMultiAgentTrace] = []
            etapa5_questoes: list[dict[str, Any]] = []
            modelos_usados: list[str] = []
            modelos_adaptador: list[str] = []
            total_tokens = 0
            prompt_tokens_total = 0
            completion_tokens_total = 0
            trcc_scores: list[float] = []
            fallbacks_ocorridos: list[str] = []
            violacoes_ocorridas: list[str] = []
            rag_metodos_efetivos: list[str] = []
            rag_fallbacks_busca: list[bool] = []
            rag_top1_scores: list[float] = []

            for qid, num_orig, enunciado_q, ctx_apoio, tipo_unidade, rotulo_unidade in itens_questoes:
                # --- Agente 1: Extrator Curricular (#17) ---
                extracao = extrator.extract_with_telemetry(
                    request=enunciado_q,
                    contexto_apoio=ctx_apoio,
                    disciplina=disciplina_sanitizada,
                    ano_escolar=ano_escolar_sanitizado,
                    trava_manual_docente=trava_manual_sanitizada,
                    question_id=qid,
                )

                if invariantes_etapa3_sanitizadas and invariantes_etapa3_sanitizadas.get("blindagem_ativa"):
                    inv = extracao.invariants
                    conceitos_etapa3 = [
                        str(c).strip()
                        for c in (invariantes_etapa3_sanitizadas.get("conceitos_obrigatorios") or [])
                        if str(c).strip()
                    ]
                    if conceitos_etapa3:
                        inv.conceitos_obrigatorios = list(
                            dict.fromkeys([*inv.conceitos_obrigatorios, *conceitos_etapa3])
                        )
                    intocaveis_etapa3 = [
                        str(t).strip()
                        for t in (invariantes_etapa3_sanitizadas.get("termos_tecnicos_intocaveis") or [])
                        if str(t).strip()
                    ]
                    if intocaveis_etapa3:
                        inv.termos_tecnicos_intocaveis = list(
                            dict.fromkeys([*inv.termos_tecnicos_intocaveis, *intocaveis_etapa3])
                        )
                    habilidade_etapa3 = str(invariantes_etapa3_sanitizadas.get("habilidade_bncc") or "").strip()
                    if habilidade_etapa3 and not inv.habilidade_bncc_sugerida:
                        inv.habilidade_bncc_sugerida = habilidade_etapa3
                    alerta_etapa3 = str(invariantes_etapa3_sanitizadas.get("alerta_anti_muleta_auditor") or "").strip()
                    if alerta_etapa3:
                        inv.alerta_anti_muleta = (
                            f"{inv.alerta_anti_muleta} | {alerta_etapa3}"
                            if inv.alerta_anti_muleta
                            else alerta_etapa3
                        )

                # --- Agente 2: Estrategista RAG (#16) ---
                estrategia = estrategista.strategize(
                    StrategyRequest(
                        caracteristicas=req.selected_ids,
                        nivel=req.nivel,
                        invariantes=extracao.invariants,
                        enunciado=enunciado_q,
                        metodo=req.metodo_rag,
                        question_id=qid,
                    )
                )
                if estrategia.telemetry.metodo_efetivo:
                    rag_metodos_efetivos.append(estrategia.telemetry.metodo_efetivo)
                rag_fallbacks_busca.append(bool(estrategia.telemetry.fallback_busca))
                if estrategia.telemetry.top1_score is not None:
                    rag_top1_scores.append(float(estrategia.telemetry.top1_score))

                # --- Agente 3 (Adaptador #18) <-> Agente 4 (Auditor #19) ---
                pedido_adapt = AdaptationRequest(
                    enunciado=enunciado_q,
                    id_caracteristica=id_carac_principal,
                    nivel=req.nivel,
                    invariantes=extracao.invariants,
                    diretiva_psicopedagogica=estrategia.diretiva or None,
                    question_id=qid,
                )
                ciclo = CicloComAuditor(adaptador, pedido_adapt)
                textos_avaliados: list[str] = []
                simulado_na_primeira = False

                def _adaptar_com_rastreio(
                    feedback: Optional[str],
                    minuta_anterior: Optional[str],
                    _ciclo: CicloComAuditor = ciclo,
                    _invariantes: CurriculumInvariants = extracao.invariants,
                    _textos: list[str] = textos_avaliados,
                ) -> str:
                    nonlocal simulado_na_primeira
                    minuta = _ciclo(feedback, minuta_anterior)
                    if req.simular_autocorrecao and feedback is None and not simulado_na_primeira:
                        simulado_na_primeira = True
                        minuta = _sabotar_para_demonstracao(minuta, _invariantes.conceitos_obrigatorios)
                    _textos.append(minuta)
                    return minuta

                relatorio = auditor.executar_ciclo(
                    original=enunciado_q,
                    travas=extracao.invariants,
                    adaptar=_adaptar_com_rastreio,
                    nao_selecionadas=nao_selecionadas,
                    max_tentativas=req.max_tentativas,
                )

                trava_lista = [
                    *extracao.invariants.conceitos_obrigatorios,
                    *extracao.invariants.termos_tecnicos_intocaveis,
                ]
                tentativas_trace: list[AuditAttemptTrace] = []
                for idx_t, (res_aud, res_adap, texto_aval) in enumerate(
                    zip(relatorio.tentativas, ciclo.resultados, textos_avaliados), start=1
                ):
                    escopo_eval: ScopeReport = (
                        verificar_escopo(enunciado_q, texto_aval, id_carac_principal, req.nivel, trava_lista)
                        if texto_aval != res_adap.texto_adaptado
                        else res_adap.escopo
                    )
                    violacoes_ocorridas.extend(categorizar_violacoes_escopo(escopo_eval))
                    tentativas_trace.append(
                        AuditAttemptTrace(
                            tentativa=idx_t,
                            texto_minuta=texto_aval,
                            justificativas=list(res_adap.justificativas),
                            escopo_aprovado=escopo_eval.aprovado,
                            violacoes_escopo=list(escopo_eval.violacoes),
                            trcc=res_aud.trcc.trcc,
                            conceitos_retidos=list(res_aud.trcc.encontrados),
                            conceitos_ausentes=list(res_aud.trcc.ausentes),
                            intocaveis_ausentes=list(res_aud.intocaveis_ausentes),
                            resolucao_indevida=res_aud.resolucao_indevida,
                            intrusoes=list(res_aud.intrusoes),
                            aprovado_auditor=res_aud.aprovado,
                            motivos_auditor=list(res_aud.motivos),
                            feedback_gerado=None if res_aud.aprovado else res_aud.feedback(),
                            total_ms=res_adap.telemetry.total_ms,
                        )
                    )

                if relatorio.tentativas and relatorio.tentativas[-1].trcc.trcc is not None:
                    trcc_scores.append(float(relatorio.tentativas[-1].trcc.trcc))

                resumo_q = resumir_ciclo(
                    [extracao.telemetry, estrategia.telemetry, *ciclo.telemetrias],
                    req.nivel,
                )
                total_tokens += int(resumo_q["total_tokens"])
                prompt_tokens_total += int(resumo_q.get("prompt_tokens", 0))
                completion_tokens_total += int(resumo_q.get("completion_tokens", 0))

                for tel in (extracao.telemetry, estrategia.telemetry, *ciclo.telemetrias):
                    if tel.model and tel.model != "deterministic-fallback":
                        modelos_usados.append(tel.model)
                    if getattr(tel, "used_fallback", False) and getattr(tel, "motivo_fallback", None):
                        fallbacks_ocorridos.append(str(tel.motivo_fallback))
                for tel in ciclo.telemetrias:
                    if tel.model and tel.model != "deterministic-fallback":
                        modelos_adaptador.append(tel.model)

                ultimo_adap = ciclo.resultados[-1]
                adaptacao_aplicada = relatorio.texto_final.strip() != enunciado_q.strip()
                # Texto fixo do nível escolhido (orientação de aplicação): vale mesmo quando o original é mantido.
                recomendacao_docente = ultimo_adap.recomendacao_docente

                traces.append(
                    QuestionMultiAgentTrace(
                        id=qid,
                        numero_original=num_orig,
                        original=enunciado_q,
                        adaptado=relatorio.texto_final,
                        justificativas=list(ultimo_adap.justificativas),
                        recomendacao_docente=recomendacao_docente,
                        id_caracteristica=id_carac_principal,
                        caracteristicas_selecionadas=list(req.selected_ids),
                        nivel=req.nivel,
                        adaptacao_aplicada=adaptacao_aplicada,
                        aprovado_final=relatorio.aprovado,
                        requer_revisao_humana=relatorio.requer_revisao_humana,
                        tipo_unidade=tipo_unidade,
                        rotulo_unidade=rotulo_unidade,
                        extrator=extracao,
                        estrategista=estrategia,
                        tentativas=tentativas_trace,
                        ciclo_resumo=resumo_q,
                    )
                )
                item_etapa5: dict[str, Any] = {
                    "id": qid,
                    "original": enunciado_q,
                    "adaptado": relatorio.texto_final,
                    "justificativas": list(ultimo_adap.justificativas),
                    "recomendacao_docente": recomendacao_docente,
                    "id_caracteristica": id_carac_principal,
                    "nivel": req.nivel,
                    "adaptacao_aplicada": adaptacao_aplicada,
                    "tipo_unidade": tipo_unidade,
                }
                if rotulo_unidade:
                    item_etapa5["rotulo"] = rotulo_unidade
                etapa5_questoes.append(item_etapa5)

            total_ms = round((time.perf_counter() - t_inicio) * 1000, 2)
            aprovadas = sum(1 for t in traces if t.aprovado_final)
            revisao_humana = sum(1 for t in traces if t.requer_revisao_humana)
            provider_str = str(getattr(llm_client, "provider_name", "custom"))
            model_str = (
                modelos_adaptador[0]
                if modelos_adaptador
                else (modelos_usados[0] if modelos_usados else "deterministic-fallback")
            )

            rag_metodo_efetivo = rag_metodos_efetivos[0] if rag_metodos_efetivos else req.metodo_rag
            if any(rag_fallbacks_busca):
                rag_backend = "fallback_bm25"
            elif rag_metodo_efetivo == "bm25":
                rag_backend = "bm25"
            else:
                rag_backend = "pgvector"
            rerank_top1_score = round(max(rag_top1_scores), 4) if rag_top1_scores else None

            provedores_por_agente = {a: str(getattr(c, "provider_name", "custom")) for a, c in clientes.items()}
            usa_provedor_externo = any(
                prov.lower() in PROVEDORES_EXTERNOS for prov in provedores_por_agente.values()
            )

            log_agent_operational_event(
                nivel=req.nivel,
                selected_ids=req.selected_ids,
                total_questoes=len(traces),
                pii_substituicoes=pii_substituicoes,
                total_tokens=total_tokens,
                prompt_tokens=prompt_tokens_total,
                completion_tokens=completion_tokens_total,
                latency_s=total_ms / 1000.0,
                trcc_scores=trcc_scores,
                aprovadas_auditor=aprovadas,
                requerem_revisao_humana=revisao_humana,
                provider=provider_str,
                model=model_str,
                fallbacks=fallbacks_ocorridos,
                violacoes=violacoes_ocorridas,
                rag_backend=rag_backend,
                rag_metodo_efetivo=rag_metodo_efetivo,
                rerank_top1_score=rerank_top1_score,
                external_llm_used=usa_provedor_externo,
                providers_by_agent=provedores_por_agente,
            )

        prose_dump = prose_struct.model_dump() if prose_struct is not None else None
        etapa5_payload: dict[str, Any] = {
            "titulo": titulo_final,
            "content_mode": modo_efetivo,
            "questoes": etapa5_questoes,
        }
        if prose_dump is not None:
            etapa5_payload["prose_structure"] = prose_dump

        return MultiAgentMaterialResponse(
            status="success",
            titulo=titulo_final,
            content_mode=modo_efetivo,
            prose_structure=prose_dump,
            provider=provider_str,
            model=model_str,
            provedores_por_agente=provedores_por_agente,
            usa_provedor_externo=usa_provedor_externo,
            nivel=req.nivel,
            selected_ids=list(req.selected_ids),
            pii_substituicoes=pii_substituicoes,
            total_questoes=len(traces),
            aprovadas_auditor=aprovadas,
            requerem_revisao_humana=revisao_humana,
            total_ms=total_ms,
            total_tokens=total_tokens,
            etapa5_entrada=etapa5_payload,
            questoes_trace=traces,
        )


def run_multiagent_adaptation(
    request: MultiAgentMaterialRequest | dict[str, Any],
    llm_client: Optional[HybridLLMClient] = None,
    juiz_client: Optional[Any] = None,
) -> MultiAgentMaterialResponse:
    """Atalho funcional para executar o fluxo completo dos 4 agentes."""
    return MultiAgentOrchestrator(llm_client=llm_client, juiz_client=juiz_client).run(request)
