"""Camada de abstração híbrida de LLM (História 4.2.3 / Issue #43).

Permite alternar transparentemente entre:
1. `ollama`: Execução 100% local (Llama 3.1 8B, Qwen 3 8B, etc.) via Ollama HTTP API,
   garantindo privacidade estrita (LGPD / RNF-01) e custo zero de API para toda a equipe.
2. `groq`: Execução via API externa compatível com OpenAI (Groq Cloud) para testes rápidos em nuvem.
3. `anthropic`: API da Anthropic (Claude). Padrão `claude-haiku-5-5`, esforço baixo. Os modelos novos pensam antes de
   responder, recusam `temperature` e contam o pensamento no limite de tokens: o limite tem piso de 4.000.
4. `extractive`: Modo determinístico offline para testes automatizados (CI/CD) sem GPU ou rede,
   sintetizando respostas diretamente das sentenças dos trechos `[T1]..[Tk]` entregues no prompt.
"""
from __future__ import annotations

import inspect
import json
import math
import os
import re
import time
import urllib.error
import urllib.request
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any

from iris.config import get_settings

FRASE_SEM_RESPOSTA = "Não encontrei nos documentos da base informação suficiente para responder."


@dataclass(frozen=True)
class LLMResponse:
    """Resposta padronizada de qualquer provedor de LLM da plataforma Íris."""

    text: str
    provider: str
    model: str
    prompt_tokens: int = 0
    completion_tokens: int = 0
    latency_ms: float = 0.0
    raw_usage: dict[str, Any] = field(default_factory=dict)

    @property
    def llm_id(self) -> str:
        return f"{self.provider}:{self.model}"


def motivo_de_falha(erro: BaseException, limite: int = 160) -> str:
    """Motivo da queda na reserva para a telemetria: o tipo do erro e o começo da mensagem.

    Só o tipo escondia a causa: o modo JSON do Ollama aborta com "token repeat limit reached" e o agente caía na reserva
    registrando apenas o tipo do erro (reproduzido em 15/11/2026)."""
    msg = " ".join(str(erro).split())[:limite]
    return f"falha_llm:{type(erro).__name__}" + (f": {msg}" if msg else "")


# --- Janela de contexto do Ollama (Issue #89) ---------------------------------------------------------------
# Sem `num_ctx` na chamada vale a janela padrão do servidor (4.096 tokens). Quando o prompt não cabe, o Ollama
# descarta o começo dele sem erro nem aviso, e o começo é onde ficam as regras do sistema. Por isso toda chamada
# envia `num_ctx`: o piso configurado, ou a primeira janela da escada que comporta prompt + resposta.
JANELAS_OLLAMA = (4096, 8192, 16384, 32768)
JANELA_PISO_PADRAO = 8192
# O cliente não tem o tokenizador do modelo; estima por caracteres, para cima, porque errar para mais custa
# memória e errar para menos corta o prompt. Medido no `llama3.1:8b` com texto em português do repositório:
# de 3,03 a 3,65 caracteres por token (prosa com markdown, prosa simples e JSON; 4 mil a 30 mil caracteres).
CARACTERES_POR_TOKEN_ESTIMATIVA = 2.5
FOLGA_TOKENS = 256
# Para acusar corte depois da chamada. Um prompt lido inteiro fica em até 3,65 caracteres por token; um prompt
# cortado fica acima de 6, porque o Ollama lê só metade da janela (2.050 tokens com a janela de 4.096).
CARACTERES_POR_TOKEN_TETO = 5.0


class PromptCortadoError(RuntimeError):
    """O Ollama leu menos tokens do que o prompt enviado comporta: o começo do prompt foi descartado."""


def estimar_tokens(texto: str | None) -> int:
    """Estimativa conservadora (para cima) do número de tokens de um texto."""
    return math.ceil(len(texto or "") / CARACTERES_POR_TOKEN_ESTIMATIVA)


def escolher_janela(prompt: str, system_prompt: str | None, max_tokens: int, piso: int = JANELA_PISO_PADRAO) -> int:
    """Menor janela da escada que comporta prompt + sistema + resposta + folga, nunca abaixo do piso.

    Manter o piso evita que o Ollama recarregue o modelo a cada chamada: ele recarrega sempre que `num_ctx` muda.
    """
    necessario = estimar_tokens(prompt) + estimar_tokens(system_prompt) + max(0, int(max_tokens)) + FOLGA_TOKENS
    alvo = max(necessario, piso)
    for janela in JANELAS_OLLAMA:
        if janela >= alvo:
            return janela
    return JANELAS_OLLAMA[-1]


def prompt_foi_cortado(prompt: str, system_prompt: str | None, tokens_lidos: int) -> bool:
    """Verdadeiro quando os tokens lidos são poucos demais para o texto enviado (sinal de corte silencioso)."""
    if tokens_lidos <= 0:  # servidor não informou (ex.: resposta em cache): sem evidência de corte
        return False
    minimo_plausivel = (len(prompt) + len(system_prompt or "")) / CARACTERES_POR_TOKEN_TETO
    return tokens_lidos < minimo_plausivel


def strip_thinking_tags(text: str) -> str:
    """Remove blocos `<think>...</think>` emitidos por modelos de raciocínio (ex.: Qwen3/DeepSeek)."""
    return re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()


class BaseLLMProvider(ABC):
    """Interface base para provedores de modelos de linguagem."""

    provider_name: str = "base"

    @abstractmethod
    def generate(
        self,
        prompt: str,
        temperature: float = 0.0,
        max_tokens: int = 1500,
        system_prompt: str | None = None,
        json_mode: bool = False,
    ) -> LLMResponse:
        """Gera texto a partir de um prompt com temperatura controlada."""

    @abstractmethod
    def is_available(self) -> bool:
        """Verifica se o provedor está acessível e configurado no ambiente."""


class OllamaLLMProvider(BaseLLMProvider):
    """Provedor para execução de LLM local via Ollama (`http://127.0.0.1:11434`)."""

    provider_name = "ollama"

    def __init__(
        self,
        model: str | None = None,
        base_url: str | None = None,
        timeout_seconds: int = 300,
        keep_alive: str = "15m",
        num_ctx: int | None = None,
    ) -> None:
        settings = get_settings()
        self.base_url = (base_url or os.environ.get("OLLAMA_URL") or settings.ollama_url).rstrip("/")
        self.num_ctx_piso = self._ler_piso(num_ctx)
        self.timeout_seconds = timeout_seconds
        self.keep_alive = keep_alive
        self._resolved_model_cache: str | None = None

        explicit_model = model or os.environ.get("IRIS_LLM_MODEL") or os.environ.get("RAG_LLM_MODELO")
        if explicit_model:
            self.model = explicit_model
        else:
            # Detecta automaticamente modelos Llama 3 já instalados no Ollama local
            installed = self.list_installed_models()
            if settings.llm_model in installed:
                self.model = settings.llm_model
            elif "llama3:latest" in installed:
                self.model = "llama3:latest"
            elif any("llama3" in m for m in installed):
                self.model = next(m for m in installed if "llama3" in m)
            elif installed:
                self.model = installed[0]
            else:
                self.model = settings.llm_model

    @staticmethod
    def _ler_piso(num_ctx: int | None) -> int:
        """Piso da janela: argumento, depois `OLLAMA_NUM_CTX`, depois o padrão. Valor inválido cai no padrão."""
        bruto = num_ctx if num_ctx is not None else os.environ.get("OLLAMA_NUM_CTX")
        try:
            valor = int(bruto) if bruto not in (None, "") else JANELA_PISO_PADRAO
        except (TypeError, ValueError):
            return JANELA_PISO_PADRAO
        return valor if valor > 0 else JANELA_PISO_PADRAO

    def list_installed_models(self) -> list[str]:
        """Retorna a lista de modelos instalados no servidor Ollama local."""
        req = urllib.request.Request(
            f"{self.base_url}/api/tags",
            headers={"Accept": "application/json"},
        )
        try:
            with urllib.request.urlopen(req, timeout=3) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return [m.get("name", "") for m in data.get("models", []) if m.get("name")]
        except Exception:
            return []

    def is_available(self) -> bool:
        """Verifica se o daemon do Ollama responde na porta local."""
        req = urllib.request.Request(
            f"{self.base_url}/api/tags",
            headers={"Accept": "application/json"},
        )
        try:
            with urllib.request.urlopen(req, timeout=2) as resp:
                return resp.status == 200
        except Exception:
            return False

    def _resolve_model(self) -> str:
        """Seleciona o modelo configurado com cache em instância para evitar `/api/tags` repetido."""
        if self._resolved_model_cache is not None:
            return self._resolved_model_cache

        installed = self.list_installed_models()
        if not installed:
            return self.model
        if self.model in installed:
            self._resolved_model_cache = self.model
            return self.model
        # Verifica correspondência por prefixo (ex.: 'llama3.1' -> 'llama3.1:latest')
        base_prefix = self.model.split(":")[0]
        for candidate in installed:
            if candidate.startswith(base_prefix):
                self._resolved_model_cache = candidate
                return candidate
        # Se houver outro modelo instalado (ex.: qwen3:8b), usa-o como fallback local
        self._resolved_model_cache = installed[0]
        return installed[0]

    def warmup(self) -> float:
        """Pré-carrega os pesos do modelo na GPU/RAM para evitar cold start na 1ª medição."""
        t0 = time.perf_counter()
        effective_model = self._resolve_model()
        payload = json.dumps(
            {
                "model": effective_model,
                "prompt": "",
                "stream": False,
                "keep_alive": self.keep_alive,
            }
        ).encode("utf-8")
        req = urllib.request.Request(
            f"{self.base_url}/api/generate",
            data=payload,
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=self.timeout_seconds) as resp:
            resp.read()
        return round((time.perf_counter() - t0) * 1000, 2)

    def generate(
        self,
        prompt: str,
        temperature: float = 0.0,
        max_tokens: int = 1500,
        system_prompt: str | None = None,
        json_mode: bool = False,
    ) -> LLMResponse:
        t0 = time.perf_counter()
        effective_model = self._resolve_model()
        num_ctx = escolher_janela(prompt, system_prompt, max_tokens, piso=self.num_ctx_piso)
        body: dict[str, Any] = {
            "model": effective_model,
            "prompt": prompt,
            "stream": False,
            "keep_alive": self.keep_alive,
            "options": {
                "temperature": temperature,
                "num_predict": max_tokens,
                "num_ctx": num_ctx,
                "seed": 42,
            },
        }
        if system_prompt:
            body["system"] = system_prompt
        if json_mode:
            body["format"] = "json"

        payload = json.dumps(body).encode("utf-8")

        req = urllib.request.Request(
            f"{self.base_url}/api/generate",
            data=payload,
            headers={"Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout_seconds) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.URLError as exc:
            raise RuntimeError(
                f"Não foi possível conectar ao Ollama em {self.base_url} (modelo '{effective_model}'). "
                f"Execute './scripts/setup_ollama.sh {self.model}' ou 'ollama serve'. Detalhe: {exc}"
            ) from exc

        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        cleaned = strip_thinking_tags(data.get("response", ""))
        prompt_tokens = int(data.get("prompt_eval_count") or 0)
        completion_tokens = int(data.get("eval_count") or 0)
        if prompt_foi_cortado(prompt, system_prompt, prompt_tokens):
            # Sem o texto do prompt na mensagem: ela pode ir para log (RNF-01).
            raise PromptCortadoError(
                f"O Ollama leu {prompt_tokens} tokens de um prompt de {len(prompt) + len(system_prompt or '')} "
                f"caracteres com num_ctx={num_ctx}: o começo do prompt foi descartado. "
                "Reduza o prompt ou aumente OLLAMA_NUM_CTX."
            )
        load_ms = round((data.get("load_duration") or 0) / 1e6, 2)
        prompt_eval_ms = round((data.get("prompt_eval_duration") or 0) / 1e6, 2)
        eval_ms = round((data.get("eval_duration") or 0) / 1e6, 2)
        inference_ms = round(prompt_eval_ms + eval_ms, 2) if (prompt_eval_ms or eval_ms) else round(max(0.0, latency_ms - load_ms), 2)
        tokens_per_sec = round(completion_tokens / (eval_ms / 1000.0), 2) if eval_ms > 0 else 0.0
        usage = {
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "load_ms": load_ms,
            "prompt_eval_ms": prompt_eval_ms,
            "eval_ms": eval_ms,
            "inference_ms": inference_ms,
            "tokens_per_sec": tokens_per_sec,
            "num_ctx": num_ctx,
            "done_reason": data.get("done_reason"),
        }
        return LLMResponse(
            text=cleaned,
            provider=self.provider_name,
            model=effective_model,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            latency_ms=latency_ms,
            raw_usage=usage,
        )


class GroqLLMProvider(BaseLLMProvider):
    """Provedor para execução via API externa (Groq Cloud compatível com OpenAI)."""

    provider_name = "groq"

    def __init__(
        self,
        model: str | None = None,
        api_key: str | None = None,
        base_url: str = "https://api.groq.com/openai/v1/chat/completions",
        timeout_seconds: int = 120,
    ) -> None:
        settings = get_settings()
        default_groq_model = "llama-3.3-70b-versatile"
        env_model = os.environ.get("IRIS_LLM_MODEL") or os.environ.get("RAG_LLM_MODELO")
        self.model = model or env_model or default_groq_model
        self.api_key = api_key if api_key is not None else (os.environ.get("GROQ_API_KEY") or settings.groq_api_key)
        self.base_url = base_url
        self.timeout_seconds = timeout_seconds

    def is_available(self) -> bool:
        return bool(self.api_key and self.api_key.strip())

    def generate(
        self,
        prompt: str,
        temperature: float = 0.0,
        max_tokens: int = 1500,
        system_prompt: str | None = None,
        json_mode: bool = False,
    ) -> LLMResponse:
        if not self.is_available():
            raise RuntimeError(
                "GROQ_API_KEY não configurada no ambiente. Configure no .env ou use IRIS_LLM_PROVIDER=ollama."
            )

        t0 = time.perf_counter()
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        body: dict[str, Any] = {
            "model": self.model,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "messages": messages,
        }
        if json_mode:
            body["response_format"] = {"type": "json_object"}

        payload = json.dumps(body).encode("utf-8")

        req = urllib.request.Request(
            self.base_url,
            data=payload,
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
                "User-Agent": "iris-rag/0.1",
            },
        )

        data: dict[str, Any] = {}
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=self.timeout_seconds) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                break
            except urllib.error.HTTPError as exc:
                if exc.code == 429 and attempt < 3:
                    time.sleep(5 * (attempt + 1))
                    continue
                raise

        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        raw_content = data["choices"][0]["message"]["content"]
        cleaned = strip_thinking_tags(raw_content)
        usage = dict(data.get("usage", {}))
        comp_tokens = int(usage.get("completion_tokens") or 0)
        usage.setdefault("load_ms", 0.0)
        usage.setdefault("inference_ms", latency_ms)
        usage.setdefault(
            "tokens_per_sec",
            round(comp_tokens / (latency_ms / 1000.0), 2) if latency_ms > 0 else 0.0,
        )
        return LLMResponse(
            text=cleaned,
            provider=self.provider_name,
            model=self.model,
            prompt_tokens=int(usage.get("prompt_tokens") or 0),
            completion_tokens=comp_tokens,
            latency_ms=latency_ms,
            raw_usage=usage,
        )


MODELO_ANTHROPIC_PADRAO = "claude-haiku-5-5"
PISO_TOKENS_ANTHROPIC = 4000      # o pensamento conta no limite; com 1.500 a resposta saía vazia (medido em 16/11/2026)


def _modelo_anthropic_legado(modelo: str) -> bool:
    """Famílias 3 e 4 aceitam `temperature`; as mais novas recusam e usam `output_config.effort`."""
    return bool(re.search(r"claude-(?:3|(?:sonnet|opus|haiku)-4)", modelo))


class AnthropicLLMProvider(BaseLLMProvider):
    """Provedor para a API da Anthropic (Claude), sem SDK: a mesma chamada HTTP do gerador do RAG."""

    provider_name = "anthropic"

    def __init__(
        self,
        model: str | None = None,
        api_key: str | None = None,
        base_url: str = "https://api.anthropic.com/v1/messages",
        timeout_seconds: int = 120,
        esforco: str | None = None,
    ) -> None:
        settings = get_settings()
        env_model = os.environ.get("IRIS_LLM_MODEL") or ""
        pedido = model or env_model
        # o servidor pode ter deixado o nome de um modelo local na variável: só nome de modelo Claude vale aqui
        self.model = pedido if pedido.startswith("claude") else MODELO_ANTHROPIC_PADRAO
        self.api_key = api_key if api_key is not None else (os.environ.get("ANTHROPIC_API_KEY") or settings.anthropic_api_key)
        self.base_url = base_url
        self.timeout_seconds = timeout_seconds
        self.esforco = esforco or os.environ.get("IRIS_ANTHROPIC_ESFORCO") or "low"

    def is_available(self) -> bool:
        return bool(self.api_key and self.api_key.strip())

    def _corpo(self, prompt: str, temperature: float, max_tokens: int, system_prompt: str | None, json_mode: bool) -> dict[str, Any]:
        sistema = system_prompt or ""
        if json_mode:
            sistema = (sistema + "\n\n" if sistema else "") + "Responda apenas com o JSON pedido, sem texto antes ou depois."
        corpo: dict[str, Any] = {"model": self.model, "messages": [{"role": "user", "content": prompt}]}
        if sistema:
            corpo["system"] = sistema
        if _modelo_anthropic_legado(self.model):
            corpo |= {"temperature": temperature, "max_tokens": max_tokens}
        else:
            corpo |= {"max_tokens": max(max_tokens, PISO_TOKENS_ANTHROPIC), "output_config": {"effort": self.esforco}}
        return corpo

    def generate(
        self,
        prompt: str,
        temperature: float = 0.0,
        max_tokens: int = 1500,
        system_prompt: str | None = None,
        json_mode: bool = False,
    ) -> LLMResponse:
        if not self.is_available():
            raise RuntimeError("ANTHROPIC_API_KEY não configurada no ambiente. Configure no .env ou use outro provedor.")
        t0 = time.perf_counter()
        req = urllib.request.Request(
            self.base_url,
            data=json.dumps(self._corpo(prompt, temperature, max_tokens, system_prompt, json_mode)).encode("utf-8"),
            headers={"x-api-key": self.api_key.strip(), "anthropic-version": "2023-06-01",
                     "content-type": "application/json", "User-Agent": "iris-agentes/0.1"},
        )
        data: dict[str, Any] = {}
        for tentativa in range(4):
            try:
                with urllib.request.urlopen(req, timeout=self.timeout_seconds) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                break
            except urllib.error.HTTPError as exc:
                if exc.code in (429, 529) and tentativa < 3:      # limite de taxa ou serviço sobrecarregado
                    time.sleep(5 * (tentativa + 1))
                    continue
                raise
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        texto = "\n".join(b.get("text", "") for b in (data.get("content") or [])
                           if isinstance(b, dict) and b.get("type") == "text").strip()
        if not texto or data.get("stop_reason") == "max_tokens":
            # resposta vazia ou cortada não vale: o agente cai na saída de reserva dele, com o motivo
            raise RuntimeError(f"resposta do modelo {self.model} vazia ou cortada (stop_reason={data.get('stop_reason')})")
        uso = dict(data.get("usage") or {})
        entrada = int(uso.get("input_tokens") or 0)
        saida = int(uso.get("output_tokens") or 0)
        uso.setdefault("prompt_tokens", entrada)
        uso.setdefault("completion_tokens", saida)
        uso.setdefault("load_ms", 0.0)
        uso.setdefault("inference_ms", latency_ms)
        uso.setdefault("tokens_per_sec", round(saida / (latency_ms / 1000.0), 2) if latency_ms > 0 else 0.0)
        return LLMResponse(
            text=strip_thinking_tags(texto),
            provider=self.provider_name,
            model=data.get("model") or self.model,
            prompt_tokens=entrada,
            completion_tokens=saida,
            latency_ms=latency_ms,
            raw_usage=uso,
        )


class ExtractiveFallbackLLMProvider(BaseLLMProvider):
    """Provedor extrativo determinístico para execução offline / CI sem GPU ou API externa.

    Analisa os blocos `[T1]..[Tk]` entregues no prompt do RAG, seleciona as sentenças com
    maior aderência lexical à pergunta (ignorando trechos com `AVISO DE USO`) e formata
    cada frase com sua respectiva citação `[Tn]`.
    """

    provider_name = "extractive"

    def __init__(self, model: str = "deterministic-bm25-extractive") -> None:
        self.model = model

    def is_available(self) -> bool:
        return True

    def generate(
        self,
        prompt: str,
        temperature: float = 0.0,
        max_tokens: int = 1500,
        system_prompt: str | None = None,
        json_mode: bool = False,
    ) -> LLMResponse:
        t0 = time.perf_counter()
        q_match = re.search(r"PERGUNTA:\s*(.+?)\s*\n\nRESPOSTA:", prompt, flags=re.DOTALL)
        pergunta = q_match.group(1).strip() if q_match else ""

        # Extrai blocos [T1]..[Tk]
        partes = re.split(r"\n(?=\[T\d+\]\s)", prompt)
        blocos: list[tuple[int, str, bool]] = []
        for p in partes:
            m = re.match(r"\[T(\d+)\]\s*([^\n]+)\n(.*)", p.strip(), flags=re.DOTALL)
            if not m:
                continue
            idx = int(m.group(1))
            corpo = m.group(3)
            corpo_sem_pergunta = corpo.split("\n\nPERGUNTA:")[0].strip()
            tem_aviso = "AVISO DE USO:" in corpo_sem_pergunta
            if tem_aviso:
                linhas = [ln for ln in corpo_sem_pergunta.splitlines() if not ln.startswith("AVISO DE USO:")]
                corpo_sem_pergunta = "\n".join(linhas).strip()
            blocos.append((idx, corpo_sem_pergunta, tem_aviso))

        q_tokens = {
            w.lower()
            for w in re.findall(r"[a-zA-ZÀ-ÿ]{4,}", pergunta)
            if w.lower() not in {"como", "para", "qual", "quais", "aluno", "professores", "sobre", "fazer", "pode"}
        }

        candidatas: list[tuple[float, int, str]] = []
        for idx, texto_bloco, tem_aviso in blocos:
            if tem_aviso:
                continue
            frases = [
                f.strip()
                for f in re.split(r"(?<=[.!?])\s+|\n+", texto_bloco)
                if 35 <= len(f.strip()) <= 320 and not f.strip().startswith("#")
            ]
            for pos, f in enumerate(frases):
                f_tokens = {w.lower() for w in re.findall(r"[a-zA-ZÀ-ÿ]{4,}", f)}
                inter = len(q_tokens & f_tokens)
                score = inter * 2.0 + (1.0 / (idx + pos * 0.2))
                if inter > 0 or (not q_tokens and idx <= 2):
                    frase_limpa = f.rstrip(".!?").strip()
                    candidatas.append((score, idx, f"{frase_limpa} [T{idx}]."))

        candidatas.sort(key=lambda x: x[0], reverse=True)
        selecionadas: list[str] = []
        usados: set[str] = set()
        for score, idx, frase_citada in candidatas:
            chave = frase_citada[:50].lower()
            if chave not in usados and score >= 1.5:
                usados.add(chave)
                selecionadas.append(frase_citada)
            if len(selecionadas) >= 3:
                break

        if not selecionadas:
            texto_final = FRASE_SEM_RESPOSTA
        else:
            texto_final = " ".join(selecionadas)

        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        p_toks = len(prompt.split())
        c_toks = len(texto_final.split())
        return LLMResponse(
            text=texto_final,
            provider=self.provider_name,
            model=self.model,
            prompt_tokens=p_toks,
            completion_tokens=c_toks,
            latency_ms=latency_ms,
            raw_usage={"prompt_tokens": p_toks, "completion_tokens": c_toks},
        )


class HybridLLMClient:
    """Cliente unificado de LLM com seleção de provedor e fallback resiliente."""

    def __init__(
        self,
        provider: str | None = None,
        model: str | None = None,
        allow_fallback_to_extractive: bool = False,
        esforco: str | None = None,
    ) -> None:
        settings = get_settings()
        raw_provider = (
            provider
            or os.environ.get("IRIS_LLM_PROVIDER")
            or os.environ.get("RAG_LLM")
            or settings.llm_provider
        ).lower()
        self.provider_name = "anthropic" if raw_provider in {"anthropic", "claude", "sonnet"} else raw_provider
        if raw_provider == "sonnet" and not model:
            env_llm_model = os.environ.get("IRIS_LLM_MODEL") or ""
            if not env_llm_model.startswith("claude"):
                model = os.environ.get("IRIS_JUDGE_MODEL") or settings.judge_model
        self.model = model
        self.allow_fallback_to_extractive = allow_fallback_to_extractive
        self.esforco = esforco
        self._primary = self._build_provider(self.provider_name, self.model, esforco)

    @staticmethod
    def _build_provider(
        provider_name: str, model: str | None = None, esforco: str | None = None
    ) -> BaseLLMProvider:
        if provider_name == "ollama":
            return OllamaLLMProvider(model=model)
        if provider_name == "groq":
            return GroqLLMProvider(model=model)
        if provider_name in {"anthropic", "claude", "sonnet"}:
            return AnthropicLLMProvider(model=model, esforco=esforco)
        if provider_name in {"extractive", "mock", "offline"}:
            return ExtractiveFallbackLLMProvider(model=model or "deterministic-bm25-extractive")
        raise ValueError(
            f"Provedor de LLM desconhecido: {provider_name!r}. Use 'ollama', 'groq', 'anthropic' ou 'extractive'."
        )

    @staticmethod
    def _invoke_provider(
        prov: BaseLLMProvider,
        prompt: str,
        temperature: float,
        max_tokens: int,
        system_prompt: str | None,
        json_mode: bool,
    ) -> LLMResponse:
        sig = inspect.signature(prov.generate)
        params = sig.parameters
        accepts_kwargs = any(p.kind == inspect.Parameter.VAR_KEYWORD for p in params.values())
        if accepts_kwargs or ("system_prompt" in params and "json_mode" in params):
            return prov.generate(
                prompt=prompt,
                temperature=temperature,
                max_tokens=max_tokens,
                system_prompt=system_prompt,
                json_mode=json_mode,
            )
        combined = f"{system_prompt}\n\n{prompt}" if system_prompt else prompt
        return prov.generate(prompt=combined, temperature=temperature, max_tokens=max_tokens)

    def warmup(self) -> dict[str, Any]:
        """Pré-aquece o provedor ativo caso suporte warmup (ex.: Ollama local)."""
        warmup_fn = getattr(self._primary, "warmup", None)
        if callable(warmup_fn):
            try:
                ms = float(warmup_fn())
                return {"warmed": True, "provider": self.provider_name, "latency_ms": ms}
            except Exception as exc:
                return {"warmed": False, "provider": self.provider_name, "erro": str(exc)}
        return {"warmed": False, "provider": self.provider_name, "latency_ms": 0.0}

    def generate(
        self,
        prompt: str,
        temperature: float = 0.0,
        max_tokens: int = 1500,
        system_prompt: str | None = None,
        json_mode: bool = False,
    ) -> LLMResponse:
        try:
            return self._invoke_provider(
                self._primary,
                prompt=prompt,
                temperature=temperature,
                max_tokens=max_tokens,
                system_prompt=system_prompt,
                json_mode=json_mode,
            )
        except Exception:
            if self.allow_fallback_to_extractive and not isinstance(
                self._primary, ExtractiveFallbackLLMProvider
            ):
                fallback = ExtractiveFallbackLLMProvider()
                return fallback.generate(prompt=prompt, temperature=temperature, max_tokens=max_tokens)
            raise

    def status(self) -> dict[str, Any]:
        """Retorna diagnóstico de conectividade dos provedores de LLM."""
        ollama_prov = OllamaLLMProvider(model=self.model)
        groq_prov = GroqLLMProvider(model=self.model)
        anthropic_prov = AnthropicLLMProvider(model=self.model)
        return {
            "configured_provider": self.provider_name,
            "primary_available": self._primary.is_available(),
            "ollama_online": ollama_prov.is_available(),
            "ollama_url": ollama_prov.base_url,
            "ollama_installed_models": ollama_prov.list_installed_models(),
            "groq_configured": groq_prov.is_available(),
            "anthropic_configured": anthropic_prov.is_available(),
            "external_adaptation_allowed": external_adaptation_allowed(),
        }


AGENTES = ("extrator", "estrategista", "adaptador", "auditor")
PROVEDORES_EXTERNOS = frozenset({"anthropic", "claude", "sonnet", "groq"})


class ExternalLLMDisabledError(ValueError):
    """Provedor externo solicitado com IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=false (ADR-11 / #106)."""


def external_adaptation_allowed() -> bool:
    """Indica se a escola habilitou o envio de enunciados/perfil funcional a LLMs externos (ADR-11 / #106).

    Privacy by Default: permanece `False` mesmo quando `ANTHROPIC_API_KEY` está configurada para o
    Juiz RAG, exigindo `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true` de forma explícita.
    """
    raw = os.environ.get("IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM")
    if raw is not None and raw.strip() != "":
        norm = raw.strip().lower()
        if norm in {"1", "true", "yes", "on", "sim"}:
            return True
        if norm in {"0", "false", "no", "off", "nao", "não"}:
            return False
    return bool(getattr(get_settings(), "allow_external_adaptation_llm", False))


# Padrão por etapa, pelo que foi medido (diário do RAG, 15 e 16/11/2026): o Adaptador com o Haiku faz 0,97 de
# adaptações boas contra 0,57 do Llama local nas características sem regra (270 pedidos). Extrator e Estrategista
# ficam no provedor geral (local por padrão): no Extrator o local basta; no Estrategista o Haiku só foi medido em piloto.
# O padrão só vale quando `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true` E há chave da Anthropic (ADR-11 / #106);
# sem opt-in explícito, tudo permanece local.
# Onde o Haiku entra por padrão quando habilitado pela escola + chave (cada linha com a medida que a sustenta):
# - adaptador: adaptações boas 0,97 contra 0,57 do Llama em 270 pedidos (16/11/2026);
# - auditor: acha 8 de 13 adaptações que entregam a resposta ao aluno, contra 0 do Llama, sem alarme falso em 25
#   adaptações limpas (18/11/2026, decisão do Matheus; o Sonnet achou 10, a dez vezes o preço).
PADRAO_POR_AGENTE = {"adaptador": "anthropic", "auditor": "anthropic"}


def get_llm_client(
    provider: str | None = None,
    model: str | None = None,
    allow_fallback_to_extractive: bool = False,
    agente: str | None = None,
) -> HybridLLMClient:
    """Factory padrão para obter o cliente híbrido de LLM.

    Com `agente`, cada agente pode ter o seu provedor, o seu modelo e o seu esforço de raciocínio:
    IRIS_LLM_PROVIDER_<AGENTE>, IRIS_LLM_MODEL_<AGENTE> e IRIS_ANTHROPIC_ESFORCO_<AGENTE> (por exemplo
    IRIS_LLM_PROVIDER_ADAPTADOR=ollama). A promoção padrão para Anthropic (`adaptador`, `auditor`) só
    ocorre quando `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true` e `ANTHROPIC_API_KEY` estão ativos (ADR-11).
    O esforço padrão é o baixo: medido em 16/11/2026, baixo e médio empataram no gerador do RAG
    (52 de 63 cada) e no Adaptador (0,97 cada).
    """
    esforco = None
    if agente:
        if agente not in AGENTES:
            raise ValueError(f"Agente desconhecido: {agente!r}. Use um de {AGENTES}.")
        sufixo = agente.upper()
        provider = provider or os.environ.get(f"IRIS_LLM_PROVIDER_{sufixo}") or None
        model = model or os.environ.get(f"IRIS_LLM_MODEL_{sufixo}") or None
        esforco = os.environ.get(f"IRIS_ANTHROPIC_ESFORCO_{sufixo}") or None
        padrao = PADRAO_POR_AGENTE.get(agente)
        if (
            provider is None
            and padrao == "anthropic"
            and external_adaptation_allowed()
            and AnthropicLLMProvider().is_available()
        ):
            provider = "anthropic"
        resolved_provider = (
            provider
            or os.environ.get("IRIS_LLM_PROVIDER")
            or os.environ.get("RAG_LLM")
            or getattr(get_settings(), "llm_provider", None)
            or "ollama"
        ).strip().lower()
        if resolved_provider in PROVEDORES_EXTERNOS and not external_adaptation_allowed():
            raise ExternalLLMDisabledError(
                f"Envio do agente {agente!r} para provedor de IA externo ({resolved_provider!r}) "
                "está desativado pela política de privacidade deste servidor "
                "(IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=false). Use 'ollama', 'extractive' ou habilite a variável "
                "com ciência institucional."
            )
    return HybridLLMClient(
        provider=provider,
        model=model,
        allow_fallback_to_extractive=allow_fallback_to_extractive,
        esforco=esforco,
    )
