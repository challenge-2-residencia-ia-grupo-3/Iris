# Métricas finais (Semana 7)

Bateria consolidada dos requisitos RNF-04 a RNF-08. Página **gerada** por `python -m iris.eval.bateria_final` em 2026-12-02T20:35:14+00:00 (UTC); não edite à mão.

Cada linha diz de onde vem o número: **reexecutado** (calculado de novo por este script, sem rede), **relatório** (lido de um relatório versionado em `reports/`, que esta bateria não refaz) ou **não medido**.

| Requisito | Situação | Origem |
|---|---|---|
| RNF-04 — Retenção de conceitos-chave (TRCC ≥ 95%) | conforme | reexecutado |
| RNF-05 — Complexidade sintática (Flesch PT-BR; redução do ASL nos Níveis 2 e 3) | conforme | reexecutado |
| RNF-06 — Qualidade do RAG (Faithfulness ≥ 0,90; Context Precision ≥ 0,85; Answer Relevancy ≥ 0,88) | **não conforme** | relatorio |
| RNF-07 — Latência da prova (15 s / 40 s) | **não conforme** | relatorio |
| RNF-08 — Tokens por ciclo de 5 questões (8.000) | **não conforme** | relatorio |

## RNF-04 — Retenção de conceitos-chave (TRCC ≥ 95%)

**Situação:** conforme

**Escopo:** Saída de reserva do Adaptador (regras, sem modelo), 30 questões do Golden Benchmark × 3 níveis, trava do gabarito.

**Ressalva:** Vale para o texto entregue, que cai na saída de reserva quando o Auditor reprova o texto do modelo. Não mede o texto bruto do modelo gerador, que passou no escopo em poucas saídas (ver abaixo).

**Como reproduzir:** `python -m iris.eval.isolamento_escopo`

| Nível | Saídas | TRCC ≥ 0,95 | TRCC médio |
|---:|---:|---:|---:|
| 1 | 30 | 30 | 1.0 |
| 2 | 30 | 30 | 1.0 |
| 3 | 30 | 30 | 1.0 |

Com o modelo `llama3.1:8b` (90 chamadas, relatório `adaptador_com_modelo`): 55 saídas caíram na reserva. Desfechos por nível:

- Nível 1: aprovada e adaptou: 27, aprovada sem adaptar: 1, reprovada no escopo: 2, falha do modelo: 0
- Nível 2: aprovada e adaptou: 7, aprovada sem adaptar: 0, reprovada no escopo: 23, falha do modelo: 0
- Nível 3: aprovada e adaptou: 0, aprovada sem adaptar: 0, reprovada no escopo: 30, falha do modelo: 0

**Limitações:**

- O TRCC acima é do texto de reserva (regras), que mantém todas as palavras do original por construção; com o modelo `llama3.1:8b` o escopo reprovou boa parte das saídas e a reserva entregou o texto (ver `com_modelo`). A garantia de entrega vem do Auditor fail-closed, não do modelo gerador.
- A trava curricular do gabarito foi marcada pela equipe; não há conferência de especialista externo.


## RNF-05 — Complexidade sintática (Flesch PT-BR; redução do ASL nos Níveis 2 e 3)

**Situação:** conforme

**Escopo:** Questões adaptadas pela saída de reserva (regras) nos Níveis 2 e 3, só as que o Adaptador alterou; diferença emparelhada (adaptado − original), IC 95% por bootstrap (2000 reamostras, semente 20261202).

**Ressalva:** Vale para a saída de reserva (regras), não para o texto do modelo gerador; e é medida de forma, não de compreensão.

**Como reproduzir:** `python -m iris.eval.bateria_final`

| Nível | Pares | ΔASL (palavras/frase) | ΔFlesch | ASL reduz? |
|---:|---:|---|---|:---:|
| 2 | 17 | -5.5 [-6.92, -4.09] | 2.08 [-0.82, 6.11] | sim |
| 3 | 17 | -8.36 [-9.51, -7.2] | 11.48 [7.45, 16.1] | sim |

**Limitações:**

- Mede o texto de regras, não o do modelo gerador. O separador de frases conta cada etapa listada como uma frase, o que reduz o ASL pela forma da lista; a medida diz que a lista é mais curta por frase, não que o aluno entende melhor (isso exigiria teste com estudantes).
- 'Estatisticamente significativa' aqui é: o IC 95% do ΔASL exclui o zero. Sem teste com leitores reais.


## RNF-06 — Qualidade do RAG (Faithfulness ≥ 0,90; Context Precision ≥ 0,85; Answer Relevancy ≥ 0,88)

**Situação:** **não conforme**

**Escopo:** Fidelidade por frase com juízes de IA (dois Claude Sonnet e o Codex, Opus nas frases divididas), sem conferência humana; precisão de contexto por identificador contra um gabarito marcado por modelo.

**Como reproduzir:** `python -m iris.eval.fidelidade_frases ; python -m iris.eval.precisao_contexto (os veredictos dos juízes estão versionados; não foram re-executados nesta bateria)`

Fidelidade (meta 0.9):

| Gerador | Média | IC 95% | Respostas | Leitura |
|---|---:|---|---:|---|
| haiku | 0.905 | [0.858, 0.947] | 38 | não se distingue da meta |
| opus | 0.95 | [0.922, 0.978] | 35 | atinge a meta |

Precisão de contexto (meta 0.85):

| Método | Precisão | IC 95% | Teto no gabarito |
|---|---:|---|---:|
| bm25 | 0.147 | [0.089, 0.221] | 0.821 |
| qwen3+rerank50 | 0.326 | [0.258, 0.395] | 0.821 |

Answer Relevancy (meta 0.88; notas por pergunta em `rag/iris-rag/pacote/avaliacao_versoes/ragas_*.jsonl`, medidas em 18/11/2026):

| Configuração | Média | IC 95% | Perguntas | Com nota ≥ meta |
|---|---:|---|---:|---:|
| Haiku 5.5 com 20 trechos (padrão quando há chave da Anthropic) | 0.678 | [0.6, 0.745] | 38 | 5 |
| Haiku 5.5 com 5 trechos | 0.646 | [0.546, 0.74] | 38 | 5 |
| Llama 3.1 8B local, prompt anterior | 0.66 | [0.552, 0.759] | 38 | 12 |

**Limitações:**

- Answer Relevancy: medida em 18/11/2026 (juiz claude-sonnet-5-5), antes da ampliação da base (#157); não foi refeita na `dev` atual. Quando o RAG recusa, o RAGAS dá nota baixa de relevância mesmo que recusar seja o certo, o que puxa a média para baixo; só nas respondidas, o relatório `rag/iris-rag/pacote/outputs/40-comparacao-versoes.txt` traz 0,73 a 0,77, ainda abaixo da meta. É nota de juiz-modelo: serve para comparar configurações, não como nível absoluto (`docs/rag/forma_de_julgar.md`).
- A precisão de contexto usa gabarito marcado por modelo e tem teto de 0,82; o melhor método medido (`qwen3+rerank50`) fica abaixo de 0,85 mesmo no teto, então a meta não é alcançável com este gabarito.
- Fidelidade: o IC 95% de um dos geradores inclui a meta; não dá para afirmar que ela foi atingida.


## RNF-07 — Latência da prova (15 s / 40 s)

**Situação:** **não conforme**

**Como reproduzir:** `python -m iris.eval.prova_5_questoes --provider <ollama|anthropic> --repeticoes 2`

`prova_5_questoes_ollama.json` — ollama/llama3.1:8b:

- Repetições por nível: 2
- Nível 1: p95 236.9 s (limite 15 s)
- Nível 2: p95 241.6 s (limite 40 s)
- Nível 3: p95 463.8 s (limite 40 s)

**Limitações:**

- Poucas repetições: o p95 é praticamente o máximo.
- Uma só característica; a medição atual cobre apenas modelo local (falta API externa).


## RNF-08 — Tokens por ciclo de 5 questões (8.000)

**Situação:** **não conforme**

**Como reproduzir:** `python -m iris.eval.prova_5_questoes --provider <ollama|anthropic> --repeticoes 2`

`prova_5_questoes_ollama.json` — ollama/llama3.1:8b:

- Nível 1: máx. 31957 tokens (limite 8000); por agente {'extrator': 5178.0, 'estrategista': 19634.0, 'adaptador': 0.0, 'auditor': 7145.0}
- Nível 2: máx. 31680 tokens (limite 8000); por agente {'extrator': 5178.0, 'estrategista': 20057.0, 'adaptador': 0.0, 'auditor': 6445.0}
- Nível 3: máx. 31517 tokens (limite 8000); por agente {'extrator': 5178.0, 'estrategista': 19801.0, 'adaptador': 0.0, 'auditor': 6538.0}

**Limitações:**

- Poucas repetições: o p95 é praticamente o máximo.
- Uma só característica; a medição atual cobre apenas modelo local (falta API externa).

## Âncora de concordância humana (#108)

- Frases rotuladas por pessoas: **32 de 86** (1 pessoa(s)); mínimo para calcular concordância: 20.
- Concordância calculada: sim.
- Juiz `A`: kappa -0.118 em 32 frases (19 iguais).
- Juiz `B`: kappa -0.118 em 32 frases (19 iguais).
- Juiz `X`: kappa 0.007 em 31 frases (22 iguais).
- Juiz `final`: kappa 0.133 em 32 frases (23 iguais).
- Até haver rótulos de mais de uma pessoa, nenhuma métrica de juiz desta página tem conferência humana completa.

