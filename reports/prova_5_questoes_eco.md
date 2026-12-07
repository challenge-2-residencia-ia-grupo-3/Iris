# Prova de 5 questões — latência (RNF-07) e tokens (RNF-08)

- **Gerado em (UTC):** 2026-12-02T19:51:19+00:00
- **Provedor / modelo:** `eco` / `eco-stub-deterministico`
- **Prova:** `prova_padrao_5_questoes_v1.txt` — [5] questões, 146 palavras (dentro do escopo do RNF-07: sim)
- **Ambiente:** Linux-6.18.44-fc-v1098-x86_64-with-glibc2.39 (x86_64, 2 núcleos, Python 3.12.3)
- **Repetições por nível:** 20 (aquecimento descartado: 0)
- **Veredito RNF-07 (p95 ≤ limite):** NAO_CONCLUSIVO (provedor sem modelo: mede só o encanamento)
- **Veredito RNF-08 (máx. ≤ 8000 tokens):** NAO_CONCLUSIVO (provedor sem modelo: mede só o encanamento)

> **Atenção — execução sem modelo.** Este provedor não chama LLM: o tempo é só o do encanamento (decomposição, RAG, travas, Auditor) e os "tokens" são contagem de palavras. **Não prova** o RNF-07 nem o RNF-08. Mas o tamanho dos prompts é real: se a contagem em palavras já passa de 8.000, a contagem em tokens do modelo (maior que a de palavras em português) também passa. A medição conclusiva é a com Ollama ou API (comando no fim).

## Latência da prova inteira (RNF-07)

| Nível | Limite | p50 | p95 | Máx. | p95 ≤ limite | Máx. ≤ limite |
|---:|---:|---:|---:|---:|:---:|:---:|
| 1 | 15.00 s | 0.48 s | 0.60 s | 1.07 s | sim | sim |
| 2 | 40.00 s | 0.49 s | 0.62 s | 0.67 s | sim | sim |
| 3 | 40.00 s | 0.50 s | 0.62 s | 0.65 s | sim | sim |

## Tokens por ciclo de 5 questões (RNF-08)

| Nível | p50 | p95 | Máx. | Limite | Máx. ≤ limite | Chamadas ao modelo (mediana) | Tokens |
|---:|---:|---:|---:|---:|:---:|---:|---|
| 1 | 13359 | 13359 | 13359 | 8000 | não | 15 | reportados pelo provedor |
| 2 | 13311 | 13311 | 13311 | 8000 | não | 14 | reportados pelo provedor |
| 3 | 12954 | 12954 | 12954 | 8000 | não | 14 | reportados pelo provedor |

### Tokens por agente (mediana por prova)

| Nível | Extrator | Estrategista | Adaptador | Auditor (juiz) |
|---:|---:|---:|---:|---:|
| 1 | 1644 | 9482 | 0 | 2233 |
| 2 | 1644 | 9803 | 0 | 1864 |
| 3 | 1644 | 9370 | 0 | 1940 |

### Alavanca: trechos do RAG no Estrategista (`k`, padrão 5; Nível 2)

| k | Tokens do Estrategista (5 questões) | Total projetado do ciclo |
|---:|---:|---:|
| 5 | 9963 | 13471 |
| 3 | 6657 | 10165 |
| 2 | 5286 | 8794 |
| 1 | 3496 | 7004 |

## Como ler

- A latência é o tempo de parede da prova inteira (do texto bruto ao payload da Etapa 5), pelo orquestrador da API.
- Os tokens somam **todas** as chamadas ao modelo, inclusive as do juiz do Auditor e as de cada nova tentativa. O `total_tokens` do orquestrador não conta o juiz; a mediana dele aparece no JSON (`tokens_orquestrador_sem_juiz_mediana`) para conferência.
- O veredito usa o p95 (RNF-07) e o máximo (RNF-08). Com poucas repetições o p95 é quase o máximo; o número de repetições está no topo do relatório.

## Reproduzir

```bash
PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider ollama --repeticoes 5 --aquecimento 1
PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider anthropic --repeticoes 5
```
