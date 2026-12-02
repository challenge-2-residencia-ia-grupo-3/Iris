# Auditoria WCAG 2.1 AA e Responsividade — Plataforma Íris (Issue #149 / RNF-09)

- **Executado em:** 2026-11-30T01:15:34.570Z
- **Frontend:** `http://127.0.0.1:3000`
- **Combinações auditadas:** 84 (7 rotas + subetapas B/C da Etapa 2 × 3 temas × viewports mobile/desktop)
- **Score médio axe-core (WCAG 2.1 AA):** **100/100** (mínimo observado: **100/100**)
- **Violações WCAG 2.1 AA (incluindo `color-contrast`):** **0**
- **Estouros horizontais (responsividade):** **0**
- **Alvos interativos < 44px:** **0**
- **Falhas de navegação por teclado / foco visível:** **0**
- **Status geral:** **APROVADO**

## Resumo por Rota

| Rota | Temas | Viewports | Violações WCAG | Overflow | Alvos < 44px | Teclado | Score axe-core |
|---|---|---|---:|---:|---:|---|---:|
| Tela de Acesso (/) | claro, escuro, alto-contraste | 320, 375, 1280px | 0 | 0 | 0 | OK | **100/100** |
| Etapa 1 (/etapa-1 — preenchida) | claro, escuro, alto-contraste | 320, 375, 1280px | 0 | 0 | 0 | OK | **100/100** |
| Etapa 2 (/etapa-2 — Passo A + Perfil Portátil) | claro, escuro, alto-contraste | 320, 375, 1280px | 0 | 0 | 0 | OK | **100/100** |
| Etapa 2 (/etapa-2 — Passo B: Interesses ativos) | claro, escuro, alto-contraste | 320, 375, 1280px | 0 | 0 | 0 | OK | **100/100** |
| Etapa 2 (/etapa-2 — Passo C: Resumo) | claro, escuro, alto-contraste | 320, 375, 1280px | 0 | 0 | 0 | OK | **100/100** |
| Etapa 3 (/etapa-3) | claro, escuro, alto-contraste | 320, 375, 1280px | 0 | 0 | 0 | OK | **100/100** |
| Etapa 4 (/etapa-4) | claro, escuro, alto-contraste | 320, 375, 1280px | 0 | 0 | 0 | OK | **100/100** |
| Etapa 5 (/etapa-5?demo=1) | claro, escuro, alto-contraste | 320, 375, 768, 1280px | 0 | 0 | 0 | OK | **100/100** |
| Histórico (/historico) | claro, escuro, alto-contraste | 320, 375, 1280px | 0 | 0 | 0 | OK | **100/100** |

## Auditoria Google Lighthouse (Accessibility — Meta >= 95/100)

- **Executado em:** 2026-11-30T01:17:20.606Z (via `npm --prefix frontend run a11y:lighthouse`)
- **Evidência JSON:** `reports/lighthouse_a11y_report.json`
- **Score médio:** **100/100** (mínimo observado: **100/100**)

| Rota | Score Lighthouse Accessibility | Auditorias com falha | Status |
|---|---:|---:|---|
| Tela de Acesso (/) | **100/100** | 0 | APROVADO |
| Etapa 1 (/etapa-1) | **100/100** | 0 | APROVADO |
| Etapa 2 (/etapa-2) | **100/100** | 0 | APROVADO |
| Etapa 3 (/etapa-3) | **100/100** | 0 | APROVADO |
| Etapa 4 (/etapa-4) | **100/100** | 0 | APROVADO |
| Etapa 5 (/etapa-5?demo=1) | **100/100** | 0 | APROVADO |
| Histórico (/historico) | **100/100** | 0 | APROVADO |

## Notas de reprodutibilidade e cobertura

- **Pré-requisito de execução local:** os scripts `npm --prefix frontend run a11y:audit` e `npm --prefix frontend run a11y:lighthouse` esperam que o pacote `playwright` (com Chromium disponível) esteja acessível no ambiente ou `NODE_PATH` (fora de `frontend/package.json`, conforme configurado no job `e2e-real` do CI).
- **Telemetria `incomplete` do axe-core:** a partir desta revisão, `frontend/e2e/wcag-audit.mjs` passa a registrar no JSON/resumo a contagem de itens `incomplete` (ex.: checagens de contraste sobre gradientes que exigem inspeção visual), mantendo o portão bloqueante focado em violações confirmadas (`violations`), overflow, alvos `< 44px` e navegação por teclado.
