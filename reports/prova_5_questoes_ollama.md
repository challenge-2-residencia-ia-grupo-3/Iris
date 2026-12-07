# Prova de 5 questões — latência (RNF-07) e tokens (RNF-08)

- **Gerado em (UTC):** 2026-12-02T19:10:53+00:00
- **Provedor / modelo:** `ollama` / `llama3.1:8b`
- **Prova:** `prova_padrao_5_questoes_v1.txt` — [5] questões, 146 palavras (dentro do escopo do RNF-07: sim)
- **Repetições por nível:** 2 (aquecimento descartado: 0)
- **Veredito RNF-07 (p95 ≤ limite):** NAO_CONFORME
- **Veredito RNF-08 (máx. ≤ 8000 tokens):** NAO_CONFORME

## Latência da prova inteira (RNF-07)

| Nível | Limite | p50 | p95 | Máx. | p95 ≤ limite | Máx. ≤ limite |
|---:|---:|---:|---:|---:|:---:|:---:|
| 1 | 15.00 s | 212.00 s | 236.94 s | 239.71 s | não | não |
| 2 | 40.00 s | 239.51 s | 241.60 s | 241.83 s | não | não |
| 3 | 40.00 s | 370.76 s | 463.79 s | 474.12 s | não | não |

## Tokens por ciclo de 5 questões (RNF-08)

| Nível | p50 | p95 | Máx. | Limite | Máx. ≤ limite | Chamadas ao modelo (mediana) | Tokens |
|---:|---:|---:|---:|---:|:---:|---:|---|
| 1 | 31957 | 31957 | 31957 | 8000 | não | 17 | reportados pelo provedor |
| 2 | 31680 | 31680 | 31680 | 8000 | não | 16 | reportados pelo provedor |
| 3 | 31517 | 31517 | 31517 | 8000 | não | 16 | reportados pelo provedor |

### Tokens por agente (mediana por prova)

| Nível | Extrator | Estrategista | Adaptador | Auditor (juiz) |
|---:|---:|---:|---:|---:|
| 1 | 5178 | 19634 | 0 | 7145 |
| 2 | 5178 | 20057 | 0 | 6445 |
| 3 | 5178 | 19801 | 0 | 6538 |

## Como ler

- A latência é o tempo de parede da prova inteira (do texto bruto ao payload da Etapa 5), pelo orquestrador da API.
- Os tokens somam **todas** as chamadas ao modelo, inclusive as do juiz do Auditor e as de cada nova tentativa. O `total_tokens` do orquestrador não conta o juiz; a mediana dele aparece no JSON (`tokens_orquestrador_sem_juiz_mediana`) para conferência.
- O veredito usa o p95 (RNF-07) e o máximo (RNF-08). Com poucas repetições o p95 é quase o máximo; o número de repetições está no topo do relatório.

## Reproduzir

```bash
PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider ollama --repeticoes 5 --aquecimento 1
PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider anthropic --repeticoes 5
```
