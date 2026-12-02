"""Medição da #111 (`iris.eval.irmas_intrusao`): contagem de acusações a irmãs, com modelos simulados."""

import json

from iris.agents.auditor import AgenteAuditor
from iris.eval.benchmark import GoldenQuestion
from iris.eval.irmas_intrusao import BASELINE_ACUSACOES, CARACTERISTICAS, medir_irmas

Q = GoldenQuestion(
    id="Q1",
    disciplina="Ciências",
    ano="6",
    tema="t",
    enunciado="Defina ecossistema, cite dois exemplos e explique a biodiversidade.",
    comando_conjugado_esperado=True,
    trava_curricular=("ecossistema", "biodiversidade"),
)


class Juiz:
    """Acusa sempre as características listadas, citando um trecho novo da minuta."""

    def __init__(self, acusa):
        self.acusa = acusa

    def generate(self, prompt, temperature=0.0, max_tokens=1500):
        mods = [{"caracteristica": c, "evidencia": "Parte A"} for c in self.acusa if c in prompt]
        txt = json.dumps({"resolveu_questao": False, "evidencia_resolucao": "", "modificacoes_intrusivas": mods})
        return type("R", (), {"text": txt})()


def _adaptar(q, cid):
    return f"Parte A\nParte B\n{q.enunciado}"


def test_conta_acusacao_a_irma_e_separa_por_caracteristica():
    irma = CARACTERISTICAS[1]
    rel = medir_irmas([Q], _adaptar, AgenteAuditor(Juiz([irma])))
    assert rel["adaptacoes"] == 3 and rel["juiz_invalido"] == 0
    # a primeira e a terceira características são acusadas de aplicar a segunda; a segunda não acusa a si mesma
    assert rel["acusou_irma"] == 2
    assert rel["por_caracteristica"][irma]["acusou_irma"] == 0
    assert rel["baseline"]["acusou_irma"] == BASELINE_ACUSACOES


def test_acusacao_fora_do_grupo_nao_conta_como_irma():
    rel = medir_irmas([Q], _adaptar, AgenteAuditor(Juiz(["impulsividade_leitura_superficial_negacoes"])))
    assert rel["acusou_irma"] == 0
    assert all(r["outras_acusacoes"] for r in rel["registros"])


def test_sem_acusacao_da_zero():
    assert medir_irmas([Q], _adaptar, AgenteAuditor(Juiz([])))["acusou_irma"] == 0
