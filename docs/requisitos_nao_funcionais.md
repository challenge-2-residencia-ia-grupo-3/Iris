# Requisitos Não Funcionais (RNF) — Íris

Este documento estabelece os **Requisitos Não Funcionais** da plataforma Íris, definindo as restrições arquiteturais, critérios de qualidade, parâmetros de segurança, conformidade com a LGPD e metas de validação quantitativa estabelecidas pelo Challenge 2.

---

## 1. Privacidade, Segurança e Conformidade Regulatória (LGPD)

### RNF-01: Arquitetura *Zero-Database* para Dados de Estudantes e Histórico Docente Sanitizado
* **Categoria:** Privacidade e Governança de Dados (LGPD).
* **Descrição:** A arquitetura do sistema deve ser estritamente *stateless* em relação a dados identificáveis de estudantes. É terminantemente vedada a criação de bancos de dados centrais (SQL/NoSQL) em servidores que armazenem nomes, cadastros, laudos ou históricos individualizados de menores de idade. Contas de professores (cadastro local e/ou OAuth 2.0 Google) e o histórico de materiais pedagógicos adaptados podem ser persistidos em schema isolado (`docente`), desde que passem por gate preventivo anti-PII e anti-clínico antes da gravação e sem vínculo com identificadores de alunos.
* **Critério de Aceite:** O armazenamento persistente no PostgreSQL restringe-se exclusivamente à base vetorial científica do RAG (`iris_trechos`) e ao schema isolado do histórico docente (`docente.*`, sem dados de estudantes). O modo convidado sem login permanece 100% em memória.
* **Validação:** Inspeção de segurança e auditoria automatizada de schema e AST (`scripts/audit_zero_database.py`) na suíte de testes e CI/CD.

### RNF-02: Sanitização Preventiva e Descarte Imediato de PII (Zero-Retention Scrubber)
* **Categoria:** Segurança da Informação e Privacidade.
* **Descrição:** A plataforma não solicita nem processa dados cadastrais de estudantes. Para prevenir a exposição de dados decorrente de inserções acidentais pelo docente (como cabeçalhos de provas antigas contendo nomes de alunos ou citações de nomes próprios em notas orais transcritas), todo insumo submetido deve passar por um módulo local de detecção e descarte imediato de PII (*Personally Identifiable Information*) antes de qualquer transmissão para APIs externas de modelos de linguagem.
* **Critério de Aceite:** Nomes próprios de pessoas e identificadores escolares devem ser substituídos de forma irreversível por marcadores genéricos estruturados (ex.: `[ESTUDANTE]`, `[ESCOLA]`). O módulo não deve gerar nem manter tabelas ou dicionários de reidratação em memória no servidor (*Zero-Retention*). A taxa de descarte preventivo de identificadores em testes sintéticos deve ser $\ge 98\%$.
* **Validação:** Testes unitários com dataset controlado de avaliações contendo nomes e cabeçalhos escolares sintéticos.

### RNF-03: Desacoplamento entre Dados Pedagógicos e Dados Clínicos
* **Categoria:** Ética e Proteção de Dados Sensíveis.
* **Descrição:** Os arquivos do Perfil Pedagógico Portátil (`.json` e `.pdf`) não devem armazenar laudos médicos, CID, histórico de medicação ou relatórios clínicos confidenciais. O arquivo deve conter exclusivamente **descrições de barreiras funcionais pedagógicas** e o histórico de intervenções didáticas adotadas.
* **Critério de Aceite:** O schema JSON do perfil portátil deve rejeitar qualquer atributo destinado a dados médicos ou diagnósticos clínicos formais.
* **Validação:** Validação estrita por Pydantic Schema com rejeição de campos não declarados (`extra = "forbid"`).

---

## 2. Confiabilidade Pedagógica, Métricas e Avaliação Objetiva

### RNF-04: Taxa de Retenção de Conceitos-Chave (TRCC)
* **Categoria:** Integridade Curricular.
* **Descrição:** O sistema deve assegurar quantitativamente que as travas curriculares e conceitos obrigatórios da atividade original permaneçam intactos no material adaptado em qualquer um dos três níveis.
* **Critério de Aceite:**
  $$\text{TRCC} = \frac{|\text{Conceitos da Trava Curricular no Material Adaptado}|}{|\text{Conceitos da Trava Curricular no Material Original}|} \ge 0.95 \quad (95\%)$$
* **Validação:** Execução automatizada no pipeline de testes e pelo Agente Auditor em tempo de execução via contagem e verificação semântica de entidades-chave.

### RNF-05: Monitoramento de Complexidade Sintática (Flesch-Kincaid PT-BR)
* **Categoria:** Adequação Linguística.
* **Descrição:** O sistema deve mensurar o impacto das adaptações na legibilidade textual utilizando a fórmula do Índice de Facilidade de Leitura Flesch calibrada para o Português Brasileiro (Martins et al.):
  $$\text{Flesch}_{\text{PT-BR}} = 248.835 - (1.015 \times \text{ASL}) - (84.6 \times \text{ASW})$$
  *(onde $\text{ASL}$ é o comprimento médio das frases e $\text{ASW}$ é o número de sílabas por palavra)*.
* **Critério de Aceite:** O material adaptado em Nível 2 e Nível 3 deve apresentar redução estatisticamente significativa do $\text{ASL}$ (frases mais curtas e diretas), aumentando o índice Flesch em direção à faixa "Fácil" / "Muito Fácil" de compreensão de comandos, sem reduzir a presença dos termos técnicos curriculares (conforme RNF-04).
* **Validação:** Script de avaliação de legibilidade integrado ao módulo `evaluations/metrics/readability_ptbr.py`.

### RNF-06: Qualidade e Rastreabilidade do Pipeline RAG (RAGAS)
* **Categoria:** Precisão e Explicabilidade do Modelo.
* **Descrição:** O mecanismo de recuperação e geração aumentada por evidências deve ser avaliado sistematicamente pelo framework RAGAS (*Retrieval Augmented Generation Assessment*).
* **Critérios de Aceite:**
  * **Faithfulness (Fidelidade):** $\ge 0.90$ (garantia de que as intervenções sugeridas têm respaldo estrito nos manuais do DUA/MEC recuperados, sem invenção de estratégias).
  * **Context Precision (Precisão de Contexto):** $\ge 0.85$ (relevância dos trechos pedagógicos recuperados para as barreiras funcionais informadas).
  * **Answer Relevancy (Relevância da Resposta):** $\ge 0.88$ (aderência do material adaptado às restrições fornecidas pelo professor).
* **Validação:** Benchmark quantitativo executado nas Semanas 3 e 7 contra dataset anotado por especialistas pedagógicos.

---

## 3. Desempenho e Eficiência Operacional

### RNF-07: Tempo de Resposta da Pipeline de Adaptação (Latência)
* **Categoria:** Desempenho.
* **Descrição:** O processamento completo de uma atividade didática padrão (composta por até 5 questões ou até 1.500 palavras) pelo pipeline multiagentes não deve exceder os limites operacionais toleráveis em ambiente docente.
* **Critério de Aceite:**
  * Adaptação em Nível 1: Tempo total de resposta $\le 15$ segundos.
  * Adaptação em Níveis 2 e 3 (com orquestração completa e auditoria): Tempo total $\le 40$ segundos para requisições síncronas.
* **Validação:** Testes de carga e medição de latência ponta a ponta na API.

### RNF-08: Eficiência no Uso de Tokens e Contexto
* **Categoria:** Otimização de Recursos.
* **Descrição:** Os prompts dos agentes devem utilizar técnicas de *few-shot prompting* compacto e injeção estruturada de contexto recuperado pelo RAG, evitando saturação desnecessária da janela de contexto dos modelos.
* **Critério de Aceite:** O volume de tokens consumidos em cada ciclo de adaptação de 5 questões não deve exceder $8.000$ tokens no total da cadeia de agentes.
* **Validação:** Telemetria de consumo de tokens por ciclo de geração.

#### Evidência de RNF-07 e RNF-08 (prova de 5 questões)

Medição reproduzível em `backend/src/iris/eval/prova_5_questoes.py`, sobre a prova-padrão versionada
`data/benchmarks/prova_padrao_5_questoes_v1.txt` (5 questões, 146 palavras, dentro do escopo do RNF-07), nos Níveis 1, 2 e 3,
pelo mesmo orquestrador da API. Resultados em `reports/prova_5_questoes_<provedor>.{json,md}`.

```bash
PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider ollama --repeticoes 5 --aquecimento 1
IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider anthropic --repeticoes 5
```

* **Latência:** tempo de parede da prova inteira; p50, p95 e máximo por nível. Veredito pelo p95 contra 15 s (Nível 1) e 40 s (Níveis 2 e 3).
* **Tokens:** todas as chamadas ao modelo, por agente e somadas, **incluindo o juiz do Auditor** e as novas tentativas. O `total_tokens`
  do orquestrador não conta o juiz; o script o conta com um invólucro do cliente. Veredito pelo máximo contra 8.000.
* **Execução sem modelo (`eco`, `extractive`):** prova que o script roda e mede o encanamento; o veredito sai como
  `NAO_CONCLUSIVO`. Não substitui a medição com Ollama ou API.

**Resultado medido (Ollama local, `llama3.1:8b`, 2 repetições por nível, 2 de dezembro de 2026):**

| Nível | Limite RNF-07 | Latência p50 | p95 | Máx. | Tokens no ciclo (RNF-08: 8.000) |
|---:|---:|---:|---:|---:|---:|
| 1 | 15 s | 212 s | 237 s | 240 s | 31.957 |
| 2 | 40 s | 240 s | 242 s | 242 s | 31.680 |
| 3 | 40 s | 371 s | 464 s | 474 s | 31.517 |

Tokens por agente (mediana por prova): Extrator ~5.200; Estrategista ~19.600 a 20.100 (62%); Auditor (juiz) ~6.400 a 7.100;
Adaptador 0 (nesta característica ele usa regra determinística, sem chamar o modelo). Foram 16 ou 17 chamadas ao modelo por prova,
e os tokens são os reportados pelo provedor, não estimados.

**Veredito: RNF-07 e RNF-08 não são cumpridos nesta configuração.** A latência passa o limite em 6 a 16 vezes, e os tokens em cerca de 4 vezes.

**Causas técnicas:**

1. **O Estrategista concentra o custo.** Para cada questão ele envia ao modelo ~4.000 tokens (5 trechos do RAG, `k = 5`) e
   é a chamada mais lenta (de 12 s a 73 s). Reduzir `k` sozinho não basta: mesmo com `k = 1` o ciclo ficou em ~19.000 tokens (medição anterior, Nível 2).
2. **Tudo é sequencial.** As 5 questões passam pela cadeia uma após a outra; o tempo da prova é a soma, não o da questão mais lenta.
3. **O nível quase não muda o custo.** O Nível 1 gasta os mesmos tokens do 2 e 3, porque o prompt do RAG domina; por isso o limite de 15 s do
   Nível 1 é o mais distante de ser atingido.
4. **Cada questão repete o Extrator (~1.000 tokens) e o Auditor (1 a 3 chamadas).** Mesmo se o Estrategista custasse zero, o ciclo ficaria em ~12.000.

**Alavancas, ainda não aplicadas (estimativas, não medições):**

* Buscar e sintetizar o RAG **uma vez por prova** para a mesma característica e nível, em vez de uma vez por questão (5 chamadas viram 1): corta
  ~16.000 tokens e ~100 s. A busca usa o enunciado como pergunta adicional; é preciso reconferir a fidelidade das citações.
* Processar as questões **em paralelo**: a latência passa a ser a da questão mais lenta, não a soma.
* Dispensar o Extrator por modelo em enunciados curtos (já existe `_extracao_deterministica_fallback`) e encurtar o prompt de sistema.
* Modelo mais rápido ou API (Haiku): o tempo por chamada cai bastante; o número de tokens não muda por isso.
* Somadas, as duas primeiras ainda deixam o ciclo em ~15.000 tokens: o 8.000 do RNF-08 provavelmente exige rever a arquitetura **ou o próprio requisito**, decisão do time.

**Qualidade na mesma medição:** em todas as passadas uma questão (a 3, com texto de apoio) saiu com TRCC 0,75 e foi para revisão humana; o Estrategista
caiu em `nenhuma_intervencao_aprovada` em parte das passadas nos Níveis 2 e 3. O modelo de 8B não produz sempre o formato esperado.

**Medição complementar com API e em outra máquina** (comentário do PR #168, Apple M5 Pro, 6 provas de ~86 palavras, 1 execução por prova e nível,
código anterior ao #158; relatórios a serem incluídos no repositório): nenhuma das 54 provas ficou dentro do limite de tempo ou de tokens.
Com a chave da Anthropic no padrão atual a prova não fica mais rápida (o Estrategista continua no modelo local; só o Adaptador e o juiz vão para a API,
e nesta característica o Adaptador não chama modelo). Com o Estrategista também na API (`IRIS_LLM_PROVIDER_ESTRATEGISTA=anthropic`), ele cai de ~63 s para ~27 s e
a prova de ~95 s para ~55 s, ainda acima de 40 s, e os tokens **sobem** (de ~30 mil para até ~47 mil por prova; cada provedor conta tokens à sua maneira). O modelo local
deu 90 a 98 s por prova nessa máquina contra 212 a 371 s no Mac desta medição, com tokens próximos: a diferença é da máquina e do modo de energia.

**Limitações da medição:** (1) a medição própria é só com Ollama local e um modelo; a com API é a complementar acima, de outra autora e ainda sem relatório versionado aqui.
(2) 2 repetições por nível: o p95 praticamente é o máximo, e o Nível 3 variou de 267 s a 474 s entre duas
passadas, então o valor exato tem margem grande (a conclusão, não). (3) A prova usa uma só característica
(`sobrecarga_memoria_trabalho_comandos_multiplos`); outras podem consumir mais, inclusive no Adaptador. (4) O tempo de modelo local depende da máquina: o relatório agora registra
o ambiente e aceita uma nota (`--ambiente "Apple M5 Pro, energia normal"`); compare tempos só entre execuções com o mesmo ambiente.

---

## 4. Usabilidade e Acessibilidade

### RNF-09: Conformidade com Acessibilidade Digital (WCAG 2.1 AA)
* **Categoria:** Acessibilidade.
* **Descrição:** A interface web da plataforma Íris deve seguir os critérios de sucesso das Diretrizes de Acessibilidade para Conteúdo Web (WCAG 2.1) em nível AA.
* **Critério de Aceite:**
  * Contraste mínimo de texto de $4.5:1$ em relação ao fundo.
  * Suporte integral a navegação por teclado (sem armadilhas de foco).
  * Tipografia sem serifa com dimensionamento escalável e espaçamento configurável.
  * Disponibilização de modo escuro e modo de alto contraste para docentes com fotossensibilidade.
* **Validação:** Auditoria automatizada via Lighthouse / Axe Core com score de acessibilidade $\ge 95/100$.

### RNF-10: Carga Cognitiva Reduzida na Interface do Professor
* **Categoria:** Experiência do Usuário (UX).
* **Descrição:** O fluxo de trabalho deve ser estruturado em no máximo 5 passos guiados e lineares (*Identificação de Material $\rightarrow$ Barreiras $\rightarrow$ Calibragem de Nível e Travas $\rightarrow$ Adaptação $\rightarrow$ Revisão Lado a Lado*).
* **Critério de Aceite:** O professor deve ser capaz de parametrizar e submeter uma atividade em menos de 3 minutos de interação na interface.
* **Validação:** Testes de usabilidade com gravação de tempo de tarefa em amostra de usuários.

---

## 5. Arquitetura, Portabilidade e Manutenibilidade

### RNF-11: Gerenciamento Moderno de Dependências via UV
* **Categoria:** Engenharia de Software e Reprodutibilidade.
* **Descrição:** Todo o ciclo de vida de empacotamento, resolução de dependências e execução de ferramentas do projeto deve ser orquestrado exclusivamente via **`uv`**, garantindo resolução determinística e velocidade de instalação.
* **Critério de Aceite:** Existência de arquivo `pyproject.toml` compatível com os padrões PEP 517/518/621 e `uv.lock` com hashes criptográficos validados. Instalação e execução de comandos exclusivamente por `uv run` ou `uv sync`.
* **Validação:** Verificação em ambiente limpo executando `uv sync` com sucesso em tempo inferior a 30 segundos.

### RNF-12: Modularidade e Desacoplamento dos Componentes
* **Categoria:** Arquitetura de Software.
* **Descrição:** A arquitetura deve separar rigidamente o motor de regras de negócio, a base vetorial RAG, os agentes de linguagem e a camada de interface web.
* **Critério de Aceite:** Cada componente deve possuir interfaces abstratas e tipadas (Pydantic / protocolos Python). A substituição de um modelo de LLM ou do banco vetorial não deve exigir alterações nas regras pedagógicas de andaime ou nos contratos da API.
* **Validação:** Testes unitários isolados com mock da camada de LLM e do banco vetorial.

