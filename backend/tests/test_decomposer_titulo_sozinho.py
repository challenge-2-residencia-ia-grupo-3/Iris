"""Título de questão sozinho na linha e lista numerada dentro de uma questão (separador estrutural, RF-02).

Dois erros opostos, corrigidos juntos:
- título sozinho na linha ("QUESTÃO 130", como no ENEM) não era reconhecido, e a prova inteira seguia como um texto só;
- uma lista numerada dentro de uma questão ("1.", "2.", "3.") era lida como questões novas.
"""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
SRC_DIR = BACKEND_DIR / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from iris.parsers.structural_decomposer import decompose_material

CORPOS = [
    "Leia o trecho e explique por que as gotas se formaram no vidro da janela.",
    "Uma caixa tem 1.000 litros. Evaporam 2,5 litros por hora, durante 8 horas. Calcule quantos litros restam.\n"
    "A) 980\nB) 990\nC) 975\nD) 1.000",
    "Sobre o ciclo da água, assinale a alternativa correta.\n"
    "a) A evaporação só ocorre a 100 °C.\nb) A condensação é a passagem do vapor para o líquido.",
    "Cite dois fatores que alteram a velocidade da evaporação.",
    "Explique a diferença entre chuva e granizo.",
]

# (nome, título da questão n, título fica sozinho na linha?)
FORMATOS = [
    ("1. texto na mesma linha", lambda n: f"{n}. ", False),
    ("1) texto na mesma linha", lambda n: f"{n}) ", False),
    ("01. texto na mesma linha", lambda n: f"{n:02d}. ", False),
    ("1 - texto na mesma linha", lambda n: f"{n} - ", False),
    ("Questão 1: texto na mesma linha", lambda n: f"Questão {n}: ", False),
    ("Questão 1 - texto na mesma linha", lambda n: f"Questão {n} - ", False),
    ("QUESTÃO 1 texto na mesma linha", lambda n: f"QUESTÃO {n} ", False),
    ("Q1. texto na mesma linha", lambda n: f"Q{n}. ", False),
    ("1ª Questão: texto na mesma linha", lambda n: f"{n}ª Questão: ", False),
    ("Questão 1 sozinho na linha", lambda n: f"Questão {n}", True),
    ("Questão 1: sozinho, com dois-pontos", lambda n: f"Questão {n}:", True),
    ("QUESTÃO 130 sozinho, como no ENEM", lambda n: f"QUESTÃO {129 + n}", True),
    ("QUESTÃO 01 sozinho, com zero", lambda n: f"QUESTÃO {n:02d}", True),
    ("**Questão 1** sozinho, em negrito", lambda n: f"**Questão {n}**", True),
    ("1. número sozinho na linha", lambda n: f"{n}.", True),
    ("Questão 1 seguido de linha em branco", lambda n: f"Questão {n}\n", True),
]


def _prova(titulo, sozinho: bool) -> str:
    partes = [titulo(i + 1) + ("\n" if sozinho else "") + corpo for i, corpo in enumerate(CORPOS)]
    return "Avaliação de Ciências - 7º ano\n\n" + "\n\n".join(partes)


def _palavras(texto: str) -> list[str]:
    return texto.split()


class TestTituloSozinhoNaLinha(unittest.TestCase):
    def test_os_16_formatos_de_titulo_separam_a_prova_em_5_questoes(self) -> None:
        for nome, titulo, sozinho in FORMATOS:
            with self.subTest(formato=nome):
                estrutura = decompose_material(_prova(titulo, sozinho))
                self.assertEqual(estrutura.total_questions, 5)

    def test_enunciado_e_alternativas_saem_inteiros_em_todo_formato(self) -> None:
        for nome, titulo, sozinho in FORMATOS:
            with self.subTest(formato=nome):
                questoes = decompose_material(_prova(titulo, sozinho)).questions
                self.assertEqual(len(questoes), 5)
                for corpo, q in zip(CORPOS, questoes):
                    primeira_linha = corpo.split("\n")[0]
                    self.assertEqual(q.statement.strip(), primeira_linha)   # o título não sobra no enunciado
                    for palavra in _palavras(corpo):                         # nenhuma palavra do corpo se perde
                        self.assertIn(palavra, q.raw_text)
                self.assertEqual(len(questoes[1].options), 4)
                self.assertEqual(len(questoes[2].options), 2)

    def test_numeracao_original_do_enem_e_preservada(self) -> None:
        questoes = decompose_material(_prova(lambda n: f"QUESTÃO {129 + n}", True)).questions
        self.assertEqual([q.original_number for q in questoes], [f"QUESTÃO {n}" for n in range(130, 135)])


class TestListaNumeradaDentroDaQuestao(unittest.TestCase):
    UMA = (
        "Questão 1: Considere as afirmações sobre o ciclo da água.\n"
        "1. A evaporação ocorre só a 100 °C.\n"
        "2. A condensação forma as nuvens.\n"
        "3. A precipitação é sempre chuva.\n"
        "Estão corretas apenas:\n"
        "A) 1 e 2\nB) 2\nC) 2 e 3"
    )

    def test_afirmacoes_numeradas_ficam_dentro_da_questao(self) -> None:
        estrutura = decompose_material(self.UMA)
        self.assertEqual(estrutura.total_questions, 1)
        q = estrutura.questions[0]
        for trecho in ("A evaporação ocorre só a 100 °C.", "A condensação forma as nuvens.", "Estão corretas apenas:"):
            self.assertIn(trecho, q.raw_text)
        self.assertEqual(len(q.options), 3)

    def test_afirmacoes_em_romanos_continuam_dentro_da_questao(self) -> None:
        romanos = self.UMA.replace("\n1. ", "\nI. ").replace("\n2. ", "\nII. ").replace("\n3. ", "\nIII. ")
        self.assertEqual(decompose_material(romanos).total_questions, 1)

    def test_prova_com_titulos_e_lista_numerada_em_uma_das_questoes(self) -> None:
        prova = (
            "QUESTÃO 1\nExplique o que é evaporação.\n\n"
            "QUESTÃO 2\nConsidere as afirmações:\n1. A água ferve a 100 °C ao nível do mar.\n2. O gelo é mais denso que a água.\n\n"
            "QUESTÃO 3\nCite um exemplo de condensação."
        )
        estrutura = decompose_material(prova)
        self.assertEqual(estrutura.total_questions, 3)
        self.assertIn("O gelo é mais denso que a água.", estrutura.questions[1].raw_text)


class TestNaoRegride(unittest.TestCase):
    """Casos que já separavam certo e têm de continuar assim."""

    def test_titulo_da_folha_seguido_de_questoes_numeradas_separadas_por_linha_em_branco(self) -> None:
        # "Atividade 2 - Ciências" já era lido como título com rótulo; as questões numeradas abaixo dele são questões.
        prova = "Atividade 2 - Ciências\n\n" + "\n\n".join(f"{i + 1}. {c}" for i, c in enumerate(CORPOS))
        numeros = [q.original_number for q in decompose_material(prova).questions]
        for n in ("1", "2", "3", "4", "5"):
            self.assertIn(n, numeros)

    def test_questoes_numeradas_em_linhas_seguidas_sem_titulo_com_rotulo(self) -> None:
        prova = "1. Cite um estado físico da água.\n2. Cite um exemplo de evaporação.\n3. Cite um exemplo de condensação."
        self.assertEqual(decompose_material(prova).total_questions, 3)

    def test_questoes_com_rotulo_em_linhas_seguidas(self) -> None:
        prova = "Questão 1: Cite um estado físico da água.\nQuestão 2: Cite um exemplo de evaporação."
        self.assertEqual(decompose_material(prova).total_questions, 2)


if __name__ == "__main__":
    unittest.main()
