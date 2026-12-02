# Agente Auditor (História 2.1.4, #19)

Valida a minuta de questão adaptada antes de ela chegar ao professor (RF-12, RNF-04, RNF-05).

## Uso

```python
from iris.agents.auditor import AgenteAuditor, caracteristicas_nao_selecionadas
from iris.core.llm_client import get_llm_client

auditor = AgenteAuditor(get_llm_client())            # juiz = qualquer objeto com .generate(prompt)
nao_sel = caracteristicas_nao_selecionadas(ids_do_professor)   # lê rag/catalogs/

# auditoria de uma minuta
r = auditor.auditar(original, minuta, travas, nao_sel)
r.aprovado, r.trcc.trcc, r.resolucao_indevida, r.intrusoes, r.motivos

# ciclo de auto-correção; `adaptar` é o Agente Adaptador (#18)
rel = auditor.executar_ciclo(original, travas, adaptar, nao_sel, max_tentativas=3)
rel.aprovado, rel.texto_final, rel.requer_revisao_humana, rel.tentativas
```

`adaptar(feedback, minuta_anterior) -> str`: na primeira chamada ambos são `None`.

## Integração com o Extrator (#17)

O argumento `travas` aceita uma lista de conceitos **ou** o `CurriculumInvariants` do Extrator:

```python
inv = get_curriculum_extractor().extract(enunciado, disciplina="Matemática")
rel = auditor.executar_ciclo(enunciado, inv, adaptar, nao_sel)
```

- `conceitos_obrigatorios` vira a trava da TRCC (o conceito genérico `conteudo_curricular` é ignorado);
- `alerta_anti_muleta` entra no prompt do juiz como o que não pode ser entregue;
- `termos_tecnicos_intocaveis` ausentes reprovam, sem a tolerância de 5% da TRCC.

## Regras

| Verificação | Como | Reprova quando |
|---|---|---|
| TRCC | `iris.eval.trcc.avaliar_trcc` (determinístico) | < 95%; trava vazia também reprova |
| Termos intocáveis | `avaliar_trcc` sobre `termos_tecnicos_intocaveis` | qualquer termo ausente |
| Resolução indevida | regras + juiz LLM | marca de gabarito nova, cálculo já resolvido (`12 × 25 = 300`), alternativas reduzidas a ≤ 1 (contadas pelo conteúdo, não pela letra: renumerar `a)` como `1.` não é eliminar), ou juiz aponta |
| Intrusão | juiz LLM, só com características NÃO selecionadas | juiz aponta (ou só avisa, com `intrusao_bloqueia=False`) |
| Juiz inválido | JSON inválido após 2 tentativas (a 2ª com temperatura 0,3 e o dobro de tokens) | sempre reprova (falha fechada) |

Ciclo esgotado nunca é aprovado: devolve a última minuta com `requer_revisao_humana=True`.

## Como o juiz é protegido de alucinar

1. **Diff determinístico** (`trechos_novos`): o juiz só vê os trechos que a minuta acrescentou ou alterou. Minuta
   sem acréscimos nem chama o juiz.
2. **Citação literal obrigatória**: toda acusação (resolução ou intrusão) precisa citar um desses trechos.
   Acusação sem citação é descartada e registrada em `motivos`.

## Medindo o juiz

```bash
PYTHONPATH=backend/src python -m iris.eval.juiz_auditor --provider groq
PYTHONPATH=backend/src python -m iris.eval.juiz_auditor --provider ollama --model llama3.1:8b
```

Roda 19 minutas rotuladas (`data/benchmarks/juiz_auditor_v1.json`) e imprime JSON inválido, precisão/recall da
resolução e da intrusão, latência e as minutas em que o juiz divergiu.

### Resultado medido (llama3.1:8b, Ollama local)

| Métrica | Valor |
|---|---|
| JSON inválido | 1/18 (antes da correção da nova tentativa) |
| Resolução: precisão / recall | 1,0 / 0,4 |
| Intrusão por minuta: precisão / recall | 0,36 / 0,8 |
| Intrusão por característica: precisão / recall | 0,125 / 0,4 |
| Latência média | 12,5 s por minuta |

Conclusão: o 8b local **não é confiável** como juiz de intrusão (acusa `sobrecarga_memoria_trabalho_comandos_multiplos`
quase sempre) e perde dicas de resposta em texto. Não foi medido com um modelo maior (Groq 70B, Qwen). Enquanto não
houver juiz validado, considerar `AgenteAuditor(juiz, intrusao_bloqueia=False)`.

## Limites conhecidos

- O conjunto de avaliação é pequeno (19 minutas sintéticas, 5 questões) e é só um termômetro.
- `retencao_dados_intermediarios_problemas_multietapas`, `sobrecarga_memoria_trabalho_comandos_multiplos`,
  `organizacao_sequencial_expressao_escrita` e `bloqueio_iniciacao_tarefas_abertas` produzem, no nível 2, adaptações de
  mesma forma visível (lista em etapas, campos numerados) e nenhum juiz as distingue de forma confiável. Decisão da
  [#111](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/111): ver a seção abaixo.

## Grupo de forma parecida (decisão da #111)

Medido: nas adaptações corretas dessas características, o avaliador acusou uma irmã em 14 de 30 casos (Haiku, 18/11), e
reescrever o texto do catálogo não mudou o resultado. Como a intrusão já é só aviso, o efeito era um aviso falso ao
professor em cerca de metade dos casos.

**Decisão (caminho 3 agora, 2 depois).** Quando o professor seleciona **uma** característica do grupo
(`GRUPOS_FORMA_PARECIDA` em `iris/agents/auditor.py`), as outras três **saem da checagem de intrusão**
(`caracteristicas_nao_selecionadas(..., agrupar_forma_parecida=True`, o padrão). O grupo continua verificado contra
todas as demais características do catálogo (impulsividade, ritmo, atenção…).

O que se perde: uma adaptação que aplique uma irmã no lugar da pedida (ex.: campo de ancoragem quando se pediu
só separar comandos) **não gera mais aviso**. Isso fica para a revisão do docente na Etapa 5.

**Caminho 1 (juntar numa só) descartado**: quebra o princípio de intervenção atômica por característica e invalida ids
em perfis `.json` já exportados.

**Caminho 2 (feito no catálogo, falta medir).** As ações do nível 2 foram reescritas para cada característica deixar uma
marca visível própria e para proibir a marca das irmãs:

| Característica | Marca própria (nível 2) | Onde |
|---|---|---|
| comandos múltiplos | lista de caixas `[ ]`, um verbo por item | enunciado |
| organização da escrita | rótulos "Parte A / Parte B" sobre linhas em branco | área de resposta |
| iniciação de tarefas abertas | um único campo "Para começar: ___" | antes das linhas de resposta |
| dados intermediários | quadro "Dados identificados no texto / O que a questão pede" | separado do enunciado |

**Medição (pendente, precisa de juiz real).** `iris.eval.irmas_intrusao` adapta 10 questões do Golden Benchmark x 3
características no nível 2 e conta quantas adaptações corretas são acusadas de aplicar uma irmã (baseline da #111: 14 de 30).
Rodar no `dev` (catálogo antigo) e no catálogo novo, com o mesmo juiz:

```bash
uv run python -m iris.eval.irmas_intrusao --provider-adaptador <p> --provider-auditor <p> --model-auditor <haiku> --saida reports/irmas_<estado>.json
```

Se a contagem cair de forma clara, remova a característica de `GRUPOS_FORMA_PARECIDA` (ou passe a usar
`agrupar_forma_parecida=False`) para as irmãs voltarem à checagem, e feche a #111. Se não cair, o grupo continua
fora da checagem e a decisão registrada acima segue valendo. Até a medição, o agrupamento permanece ligado.

O benchmark `juiz_auditor_v1.json` reflete a decisão: `JUIZ-Q4-irma` (adaptação com forma de irmã, esperado: sem aviso)
e `JUIZ-Q4-intrusao` agora testa uma intrusão fora do grupo (`ritmo_processamento_pressao_temporal`).

**Notas operacionais e próximos passos (#111):**
- O script `iris.eval.irmas_intrusao` aceita `--todas-irmas` para incluir também `retencao_dados_intermediarios_problemas_multietapas` (4 características) e registra `fallbacks_original` no JSON para separar adaptações reais de retornos idênticos ao enunciado original.
- Com a governança de LLM externo (`#106`) ativa, executar `--provider-auditor anthropic` exigirá `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true`.
- Como acompanhamento da `#111`, vale avaliar se `descricao_observavel` dessas 4 características no catálogo também precisa de refinamento, pois o juiz lê `descricao_observavel` e não apenas as ações do nível 2.
- TRCC não lematiza: flexões devem ser listadas como alternativas (`a|b`) na trava.
- Integrado ao Agente Adaptador (#18) via `CicloComAuditor` no `MultiAgentOrchestrator`. Para a metodologia completa de avaliação dos 4 agentes, consulte [Como Auditamos os Agentes](auditoria_agentes.md).