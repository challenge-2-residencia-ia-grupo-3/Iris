# Central de Acessibilidade da Íris

A **Central de Acessibilidade da Íris** oferece personalização transversal de leitura, contraste, percepção de cores, escala visual e movimento em toda a plataforma docente (do login à revisão lado a lado e histórico), mantendo integralmente a identidade visual institucional (roxo profundo `#0D0221`, azul petróleo `#335C67`, coral `#C9411F`/`#E35336`, fundo claro `#F5EDF0` e `Plus Jakarta Sans`) e a arquitetura **Zero-Database de Estudantes**.

---

## 1. Arquitetura e Camadas

1. **Estado Global (`AccessibilityContext` + ponte com `ThemeContext`)**
   - Arquivo: `frontend/src/contexts/AccessibilityContext.tsx`
   - Ponte de compatibilidade: `frontend/src/contexts/ThemeContext.tsx`
   - Detecta preferências do sistema operacional (`prefers-color-scheme` e `prefers-reduced-motion`) sem sobrescrever escolhas manuais do usuário.
   - Persiste **apenas preferências visuais e interativas não sensíveis** na chave `iris.a11y.preferences.v1` em `localStorage` (nunca armazena materiais, textos extraídos ou dados de estudantes).

2. **Camada de Apresentação (`globals.css` e `.iris-reading-surface`)**
   - Arquivo: `frontend/src/app/globals.css`
   - Atua exclusivamente na apresentação (CSS custom properties, classes em `<html>` e superfície `.iris-reading-surface`), preservando sem alteração o texto original, o texto adaptado, a ordem das questões e os elementos visuais/mídias dos documentos pedagógicos.

3. **Interface da Central (`AccessibilityTriggerButton` e `AccessibilityCenter`)**
   - Gatilho acessível disponível no cabeçalho (`IrisHeader`), na barra lateral (`IrisSidebar`), na tela de Login (`/`) e em `Minhas Atividades` (`/historico`).
   - Diálogo modal (`role="dialog"`, `aria-modal="true"`) com gerenciamento de foco, *focus trap*, fechamento via `Escape`, retorno de foco ao gatilho, pré-visualização em tempo real, botão **Restaurar padrões** e região `aria-live="polite"`.

---

## 2. Preferências Disponíveis

| Categoria | Preferências | Comportamento |
| :--- | :--- | :--- |
| **Temas e Contraste** | Tema (`Seguir sistema`, `Claro`, `Escuro`) + `Alto contraste` | Alto contraste opera de forma **independente** dos modos claro e escuro. |
| **Daltonismo** | `Padrão Íris`, `Protanopia`, `Deuteranopia`, `Tritanopia` | Remapeia tokens de botões, foco e badges sem aplicar filtros globais sobre imagens, diagramas ou documentos enviados. Todos os estados usam ícone + texto + cor. |
| **Leitura e Dislexia** | Fonte `Atkinson Hyperlegible / Lexend`, tamanho (`100%`–`150%`), espaçamento entre letras/palavras, altura de linha (`1.5`–`2.0`), largura confortável (`68ch`) | Opcional e reversível; aplicado à interface e aos blocos de leitura de atividades (`.iris-reading-surface`). |
| **Baixa Visão** | Escala proporcional (`100%`, `110%`, `125%`) + `Reforço visual de bordas e links` | Sublinha links, reforça contornos e mantém compatibilidade com zoom nativo de até 200%. |
| **Movimento e Teclado** | Movimento (`Seguir sistema`, `Reduzir movimento`, `Normal`) + Guia rápido de teclado | Controla animações CSS e a abertura cinematográfica da Íris (`IrisIntroOverlay`). |

---

## 3. Diretrizes de Referência

- **WCAG 2.1 AA e evolução para WCAG 2.2 AA:** foco visível com duplo contraste, `scroll-margin-top` para evitar foco encoberto (*Focus Not Obscured*), alvos mínimos `>= 44px`, hierarquia semântica, sem armadilhas de teclado.
- **Heurísticas de Nielsen:** controle e liberdade do usuário (restaurar padrões e reversibilidade imediata), visibilidade do estado (`aria-live` e pré-visualização), consistência transversal e prevenção de erros.
- **DUA (Design Universal para Aprendizagem):** múltiplos meios de percepção e apresentação para os docentes sem comprometer o conteúdo pedagógico destinado aos alunos.

---

## 4. Testes Automatizados e Pendências Manuais

- **Suíte automatizada:** `frontend/tests/accessibilityCenter.test.tsx` e `frontend/tests/wcagAllRoutes.test.tsx`, cobrindo `axe-core`, gerenciamento de foco, independência de alto contraste, combinação de preferências, persistência e preservação do conteúdo pedagógico na Etapa 5.
- **Limitações dos testes em `jsdom`:** contraste computado real, renderização tipográfica, zoom a 200% e comportamento com leitores de tela dependem de navegador real e tecnologias assistivas.
- **Validações manuais obrigatórias pendentes em ambiente local/homologação:**
  - Navegação integral exclusivamente por teclado nas rotas reais (`/`, `/etapa-1` a `/etapa-5`, `/historico`);
  - Leitura completa com **NVDA** (Windows) e **VoiceOver** (macOS);
  - Inspeção visual em zoom de **200%** e larguras responsivas (320 px, 375 px, 768 px, 1280 px);
  - Conferência visual de alto contraste (claro e escuro), paletas de daltonismo, fonte de leitura e movimento reduzido.
