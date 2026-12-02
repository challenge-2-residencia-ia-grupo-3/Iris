# Forma de julgar das avaliações com juiz

Registro da issue [#108](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/108): quando um modelo faz o
papel de juiz (fidelidade das frases do RAG, utilidade das respostas, adaptações do Agente Adaptador), **o número depende
de como ele foi chamado**, e não só do modelo. Esta página fixa a regra do grupo e diz o que já foi medido.

## O que foi medido

As mesmas 114 respostas do RAG, o mesmo juiz (Codex, modelo fixado, mesma instrução), julgadas de dois jeitos:

| Forma de julgar | Respostas consideradas úteis |
|---|---:|
| Em lotes de 6 respostas por chamada | 84 de 114 |
| Uma resposta por chamada, maioria de três julgamentos | 96 de 114 |

- As 12 discordâncias vão todas para o mesmo lado.
- Rejulgando nos mesmos lotes, o juiz repete 111 de 114 vereditos; julgando uma por vez, três vezes, 107 de 114 são
  unânimes: **o juiz é estável dentro de cada forma, e as duas formas dão níveis diferentes**.
- Sem uma amostra rotulada por pessoas, não há como dizer qual dos dois níveis está certo, nem comparar o número de um
  relatório com o de outro se a forma de julgar mudou.

## Regra do grupo

1. **Toda avaliação com juiz registra**: o modelo pedido e o que respondeu, o esforço, a temperatura de cada juiz, o limite
   de tokens, **quantas respostas vão por chamada**, quantas chamadas foram feitas e a impressão digital (sha256) da
   regra do juiz. No código: `registro_do_juiz()` em `iris/eval/sonnet_judge.py`. Em 16/11/2026 descobrimos que roteiros
   usavam o modelo que estivesse configurado na máquina, sem gravar o nome.
2. **Só se comparam números de relatórios com a mesma forma de julgar** (mesmo modelo, esforço, respostas por chamada e
   regra). Se algum desses mudou, o número novo é outra medida, não uma melhora ou piora.
3. **Nível absoluto** ("X% das respostas são úteis", "fidelidade 9,0/10") só entra em relatório depois que a
   concordância desse juiz com as pessoas estiver calculada em [Concordância juiz × pessoas](concordancia_juiz_pessoa.md).
   Antes disso, o número vale apenas como comparação entre sistemas julgados da mesma forma.
4. **Preferir uma resposta por chamada.** Julgar em lote é mais barato, mas foi a forma que deu o nível mais baixo na
   medição acima; se for usada, o lote entra no registro (regra 1).

## Formas em uso hoje

| Avaliação | Quem julga | Forma | Onde está registrado |
|---|---|---|---|
| Fidelidade das frases do RAG | Claude Sonnet (A e B), Codex (X), Claude Opus nas frases divididas | uma frase por veredito, com a passagem transcrita e conferida por script | `rag/iris-rag/pacote/regra_juiz_respostas_v2.md` |
| Respostas do RAG (juiz do Benchmark Escolar) | `claude-sonnet-5-5` | **uma resposta por chamada** | `registro_do_juiz()` grava o registro em cada julgamento |
| 50 adaptações da amostra para conferência por pessoas | Codex, esforço médio, **lotes de 8**, modelo não registrado na época (16/11) | em lote; refazer com `registro_do_juiz()` antes de citar nível absoluto | `rag/iris-rag/bancada/calibracao/amostra_adaptacoes_v1.json` |
| Auditor do Agente Adaptador | juiz LLM (Haiku quando há chave da Anthropic e opt-in de LLM externo ativo, conforme #106) sobre os trechos novos | uma minuta por chamada | `docs/agente_auditor.md` |

## Amostra rotulada por pessoas

- **Onde se rotula:** tela "Juízes x pessoas" do playground (`/api/v1/eval/avaliacao-humana/*`). A pessoa não vê o veredito
  do juiz nem quem escreveu a adaptação.
- **O que há para rotular:** 86 frases de respostas do RAG, estratificadas (todas as divididas, todas as 2 contra 1, todas
  as unânimes "não sustenta" e 40 sorteadas das unânimes "sustenta"), 50 adaptações sorteadas por estrato e 168
  exemplos do banco do Adaptador.
- **Duas pessoas por item**, sem ver o veredito do juiz. Em caso de empate vale o lado rígido.
- **Quando a concordância aparece:** a partir de 20 itens avaliados. Menos que isso, o kappa vira sorteio e o relatório
  só diz quantos faltam. Referências de calibração de concordância e juízes LLM — como Sim & Wright (2005), sobre tamanho
  amostral para estabilidade do kappa de Cohen, e Zheng et al. (2023), sobre alinhamento humano em LLM-as-a-Judge —
  apontam faixas da ordem de 150 a 300 itens; 100 é o começo viável e já mostra se o juiz está muito fora.
- **Versionar as respostas:** `rag/iris-rag/bancada/calibracao/rotulos-humanos-*.jsonl` só crescem (ninguém reescreve) e
  entram no git. O `.gitattributes` usa `merge=union` neles, para dois colegas que rotularam em paralelo não terem
  conflito: as linhas dos dois ficam. Para evitar expor dados pessoais no repositório público, usar apenas apelido ou
  iniciais no identificador do avaliador (nunca nome completo ou e-mail).
- **Gerar o relatório:** `uv run python -m iris.eval.relatorio_concordancia` reescreve
  [`concordancia_juiz_pessoa.md`](concordancia_juiz_pessoa.md) com o estado atual das respostas.
