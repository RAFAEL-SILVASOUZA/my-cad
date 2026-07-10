# CAD 2D Web — Prompt de Construção

Construir uma aplicação web completa de desenho técnico 2D (CAD) inspirada no AutoCAD, utilizando HTML5 Canvas, JavaScript vanilla e CSS. O projeto deve ser modular, com separação clara de responsabilidades em arquivos e pastas organizados.

## Tecnologias

- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Renderização:** Canvas 2D API (não use SVG para o desenho; SVG apenas para ícones e exportação)
- **Ícones:** SVG inline no HTML (não criar arquivos de ícone separados)
- **Sem frameworks e sem dependências externas** — código vanilla para performance máxima
- **Arquitetura modular:** cada módulo em seu próprio arquivo

## Regras de Integridade (obrigatórias)

Estas regras têm prioridade sobre qualquer outra instrução deste documento:

1. **Proibido criar UI morta.** Todo item de menu, botão de toolbar, atalho de teclado e comando digitado deve executar uma ação real e completa. Se uma funcionalidade não for implementada, ela NÃO deve aparecer na interface.
2. **Proibido deixar stubs.** Nenhum `// TODO`, `// implementar depois` ou função vazia. Cada módulo entregue deve funcionar de ponta a ponta.
3. **Toda funcionalidade deve ser acessível por pelo menos duas vias** quando aplicável: menu superior, toolbar/atalho de teclado ou linha de comando.
4. **Construa e teste incrementalmente.** Siga o Plano de Construção em Fases no final deste documento; cada fase tem uma definição de pronto verificável antes de avançar.

## Estrutura de Pastas

```
my-cad/
├── index.html
├── css/
│   ├── main.css
│   ├── theme-light.css
│   ├── theme-dark.css
│   └── components/
│       ├── toolbar.css
│       ├── canvas.css
│       ├── sidebar.css
│       ├── menu-bar.css
│       └── dimension-labels.css
└── js/
    ├── main.js                  # Entry point, inicialização, roteamento de ações
    ├── core/
    │   ├── engine.js             # Motor de renderização principal (loop, redraw)
    │   ├── scene-graph.js        # Árvore de objetos do desenho + camadas
    │   └── coordinate-system.js  # Conversão mundo ↔ tela, zoom, origem
    ├── tools/
    │   ├── tool-base.js          # Classe base para ferramentas
    │   ├── selection-tool.js     # Seleção de objetos (clique e janela)
    │   ├── line-tool.js          # Linha reta
    │   ├── polyline-tool.js      # Polilinha
    │   ├── rectangle-tool.js     # Retângulo
    │   ├── circle-tool.js        # Círculo
    │   ├── arc-tool.js           # Arco
    │   ├── polygon-tool.js       # Polígono regular
    │   ├── text-tool.js          # Texto
    │   ├── modify-tools.js       # Mover, Copiar, Rotacionar, Escalar, Espelhar
    │   └── trim-extend-tools.js  # Recortar (Trim), Estender (Extend), Unir (Join)
    ├── features/
    │   ├── osnap.js              # Object Snap (extremidade, meio, centro, interseção, perpendicular)
    │   ├── autocomplete.js       # Ghost lines, fechamento automático, extensão inteligente
    │   ├── grid.js               # Grade visual e snap à grade
    │   ├── dimensioning.js       # Cotas (horizontal, vertical, alinhada, angular)
    │   ├── undo-redo.js          # Histórico de ações
    │   └── zoom-pan.js           # Zoom e pan da câmera
    ├── ui/
    │   ├── menu-bar.js           # Menu superior (Arquivo, Editar, Ver, etc.)
    │   ├── toolbar.js            # Barra de ferramentas
    │   ├── properties-panel.js   # Painel de propriedades do objeto selecionado
    │   ├── layers-panel.js       # Painel de camadas
    │   ├── command-line.js       # Linha de comando estilo AutoCAD (rodapé)
    │   ├── status-bar.js         # Barra de status (coordenadas, snaps ativos)
    │   └── theme-toggle.js       # Alternância Light/Dark
    ├── io/
    │   ├── save-load.js          # Salvar/carregar projetos (JSON)
    │   ├── export-svg.js         # Exportar para SVG
    │   ├── export-png.js         # Exportar para PNG
    │   └── import-dxf.js         # Importar DXF (básico)
    └── utils/
        ├── math.js               # Funções matemáticas (distância, ângulo, interseção, etc.)
        ├── color.js              # Utilitários de cor
        └── storage.js            # LocalStorage para auto-save
```

## Formato do Documento (contrato de dados)

Todos os módulos devem ler e escrever objetos neste formato único. O arquivo salvo (JSON) segue este esquema:

```json
{
  "version": 1,
  "settings": { "unit": "mm", "gridSize": 10, "theme": "dark" },
  "layers": [
    { "id": 0, "name": "Camada 0", "color": "#FFFFFF", "visible": true, "locked": false }
  ],
  "objects": [
    { "id": 1, "type": "line", "layer": 0, "x1": 0, "y1": 0, "x2": 100, "y2": 50,
      "color": null, "lineWidth": 1, "lineStyle": "solid" },
    { "id": 2, "type": "circle", "layer": 0, "cx": 50, "cy": 50, "r": 25 },
    { "id": 3, "type": "arc", "layer": 0, "cx": 0, "cy": 0, "r": 30,
      "startAngle": 0, "endAngle": 1.5708 },
    { "id": 4, "type": "polyline", "layer": 0, "closed": false,
      "points": [ { "x": 0, "y": 0 }, { "x": 10, "y": 20 }, { "x": 30, "y": 20 } ] },
    { "id": 5, "type": "text", "layer": 0, "x": 10, "y": 10, "text": "Exemplo", "fontSize": 12 },
    { "id": 6, "type": "dimension", "dimType": "horizontal", "layer": 0,
      "p1x": 0, "p1y": 0, "p2x": 100, "p2y": 0, "offset": 30, "label": "100.00 mm" }
  ]
}
```

Regras do contrato:

- `color: null` significa "herda a cor da camada".
- Retângulos e polígonos são armazenados como `polyline` com `closed: true`.
- Ângulos em radianos internamente; graus apenas na exibição.
- Todo objeto novo recebe `id` sequencial único gerado pelo scene-graph.

## Funcionalidades Obrigatórias

### 1. Menu Superior (Menu Bar)

Barra de menus estilo AutoCAD com os seguintes itens (todos funcionais — ver Regras de Integridade):

- **Arquivo:** Novo, Abrir, Salvar, Salvar Como, Importar DXF, Exportar SVG, Exportar PNG
- **Editar:** Desfazer (Ctrl+Z), Refazer (Ctrl+Y), Excluir, Selecionar Tudo
- **Visualizar:** Zoom (Entrar/Sair/Ajustar à Tela), Grade (ligar/desligar), Snap à Grade, Alternar Tema (Light/Dark)
- **Desenhar:** Linha, Polilinha, Retângulo, Círculo, Arco, Polígono, Texto
- **Modificar:** Mover, Copiar, Rotacionar, Escalar, Espelhar, Recortar (Trim), Estender (Extend), Unir (Join)
- **Anotar:** Cota Horizontal, Cota Vertical, Cota Alinhada, Cota Angular
- **Janelas:** Alternar painéis (Propriedades, Camadas)
- **Ajuda:** Sobre, Atalhos de Teclado

### 2. Barra de Ferramentas

Ícones clicáveis (SVG inline, estilo outline, 24×24px) para acesso rápido:
Selecionar, Mover, Linha, Polilinha, Retângulo, Círculo, Arco, Polígono, Texto, Cota, Recortar, Estender.

### 3. Canvas Principal (Área de Desenho)

- Fundo branco (tema claro) ou cinza escuro (tema escuro)
- Grade visual opcional com snap configurável
- Cursor cruzado (crosshair) estilo AutoCAD
- Renderização suave e performática a 60fps
- Suporte a centenas de objetos sem degradação de performance (redesenhar apenas quando necessário)

### 4. Ferramentas de Desenho

| Ferramenta | Comportamento |
|---|---|
| Linha | Clique para ponto inicial, mova o mouse, clique para ponto final. Linha em tempo real segue o cursor (rubber banding) |
| Polilinha | Múltiplos segmentos consecutivos. Enter/Esc para finalizar; clicar no ponto inicial fecha o polígono |
| Retângulo | Dois cliques (diagonal). Opção de digitar dimensões via linha de comando |
| Círculo | Clique no centro, arraste para definir raio. Ou digite o raio via linha de comando |
| Arco | Três cliques: ponto inicial, ponto final, ponto por onde o arco passa |
| Polígono | Número de lados digitado na linha de comando, depois centro e raio |
| Texto | Clique no ponto de inserção, digite o texto, Enter confirma |

### 5. Ferramentas de Modificação

Todas operam sobre a seleção atual e registram uma entrada no histórico de undo:

| Ferramenta | Comportamento |
|---|---|
| Mover | Clique no ponto base, clique no destino. Preview em tempo real |
| Copiar | Igual a Mover, mas duplica os objetos |
| Rotacionar | Ponto de pivô, depois ângulo (arrastando ou digitado) |
| Escalar | Ponto base, depois fator de escala (arrastando ou digitado) |
| Espelhar | Dois pontos definem o eixo de espelhamento |
| Recortar (Trim) | Ver algoritmo abaixo |
| Estender (Extend) | Ver algoritmo abaixo |
| Unir (Join) | Segmentos conectados pelas extremidades viram uma única polilinha |

**Algoritmo do Trim** (implementar exatamente estes passos):

1. O usuário clica sobre o trecho do objeto que deseja remover.
2. Calcular todas as interseções do objeto clicado com os demais objetos visíveis (linha×linha, linha×círculo, linha×arco — funções em `utils/math.js`).
3. Ordenar as interseções pelo parâmetro `t` ao longo do objeto clicado.
4. Encontrar as duas interseções que cercam o ponto do clique e remover o trecho entre elas. Se houver interseção de apenas um lado, remover do clique até a extremidade.
5. Substituir o objeto original por zero, um ou dois novos objetos. Se não houver nenhuma interseção, informar na linha de comando: "Nenhuma interseção encontrada."

**Algoritmo do Extend:**

1. O usuário clica na metade do objeto mais próxima da extremidade que deseja estender.
2. Projetar a reta (ou o arco) além dessa extremidade e encontrar a primeira interseção com outro objeto visível.
3. Mover a extremidade até esse ponto. Se não houver interseção, informar na linha de comando: "Nenhum objeto de fronteira encontrado."

### 6. Autocomplete Inteligente (Ghost Lines / Preview)

- Ao desenhar, mostrar preview fantasma (tracejado) do segmento sendo desenhado
- Fechamento automático: se o cursor estiver perto do ponto inicial de uma polilinha, destacar o ponto e fechar ao clicar
- Extensão inteligente: ao mover o mouse alinhado a uma extremidade existente, mostrar linha guia pontilhada projetada (tracking, similar ao AutoCAD)
- Restrição de ângulo: segurar Shift restringe a incrementos de 45° (0°, 45°, 90°, ...)

### 7. Object Snap (OSNAP)

Snaps automáticos com indicador visual distinto por tipo (ativáveis individualmente):

| Snap | Indicador | Descrição |
|---|---|---|
| Extremidade (Endpoint) | Quadrado | Ponta de linha/arco |
| Meio (Midpoint) | Triângulo | Ponto médio de segmento |
| Centro (Center) | Círculo | Centro de círculos/arcos |
| Interseção (Intersection) | X | Cruzamento entre dois objetos |
| Perpendicular | Símbolo ⊥ | Projeção perpendicular ao objeto mais próximo |
| Grade (Grid) | Ponto | Pontos da grade, quando snap à grade ativo |

### 8. Sistema de Cotas (Dimensioning)

| Tipo | Descrição |
|---|---|
| Cota Horizontal | Mede distância horizontal entre dois pontos |
| Cota Vertical | Mede distância vertical entre dois pontos |
| Cota Alinhada | Mede distância real ao longo da direção entre os pontos |
| Cota Angular | Mede ângulo entre duas linhas (vértice + dois pontos) |

Regras de cota:

- Linha de cota com setas nas extremidades (estilo ANSI)
- Texto centralizado mostrando a medida (ex: `150.00 mm`)
- Linhas de extensão dos pontos medidos até a linha de cota
- Cotas editáveis — clique duplo para editar o texto
- Unidade configurável: mm, cm, m, polegadas
- Cor e escala da cota configuráveis no painel de propriedades

### 9. Linha de Comando (Command Line)

Painel inferior estilo AutoCAD:

- Aceita comandos digitados: `linha`, `circulo`, `retangulo`, `mover`, `recortar`, `desfazer`, `salvar`, etc.
- Mostra prompts interativos: "Especifique primeiro ponto:"
- Aceita coordenadas digitadas no formato `x,y` e valores numéricos (raio, ângulo, fator)
- Histórico de comandos com setas ↑/↓
- Tab para autocompletar comandos

### 10. Barra de Status

Rodapé mostrando:

- Coordenadas X, Y do cursor em tempo real
- Distância e ângulo desde o último ponto (em modo de desenho)
- Botões toggle com estado visual: OSNAP (F3), Grade (F7), Ortho (F8)
- Ferramenta ativa atual

### 11. Painel de Propriedades

Painel lateral direito com as propriedades do objeto selecionado:

- Tipo do objeto e coordenadas dos pontos
- Cor, espessura da linha, estilo (sólida, tracejada, pontilhada)
- Camada (dropdown para mover de camada)
- Todos os valores editáveis numericamente — ao editar, o canvas atualiza em tempo real

### 12. Sistema de Camadas

- Criar, renomear e excluir camadas (a camada 0 não pode ser excluída)
- Ligar/desligar visibilidade por camada (ícone de olho)
- Bloquear/desbloquear camada (objetos bloqueados não são selecionáveis)
- Cor padrão por camada (herdada pelos objetos com `color: null`)
- Camada ativa selecionável — novos objetos nascem nela

### 13. Tema Light / Dark

| Elemento | Light | Dark |
|---|---|---|
| Canvas fundo | `#FFFFFF` | `#2B2B2B` |
| Grade | `#E0E0E0` | `#3A3A3A` |
| Objetos desenhados | `#000000` | `#FFFFFF` |
| Toolbar/Menus | `#F5F5F5` borda `#DDD` | `#3C3C3C` borda `#555` |
| Texto UI | `#333333` | `#E0E0E0` |
| Highlight/Seleção | `#0066FF` | `#4DA6FF` |
| Cotas | `#CC0000` | `#FF6666` |
| Preview fantasma | `#999999` tracejado | `#888888` tracejado |

- Toggle via menu e botão dedicado na toolbar
- Preferência salva no localStorage; `prefers-color-scheme` do sistema como padrão inicial
- Implementar com variáveis CSS (`--canvas-bg`, `--stroke-color`, ...) para o canvas ler via JS

### 14. Zoom e Pan

- Scroll do mouse: zoom centrado no cursor (com suavização)
- Arrastar com botão central (ou Shift+esquerdo): pan
- Duplo clique com ferramenta de seleção: Ajustar à Tela (Zoom Extents)
- Teclas +/−: zoom in/out

### 15. Undo / Redo

- Pilha de histórico com limite configurável (padrão: 100 ações)
- Ctrl+Z desfaz, Ctrl+Y refaz
- Cada ação atômica (criar, mover, apagar, editar propriedade, trim...) é uma entrada no histórico
- Implementação por snapshot do estado dos objetos afetados antes da ação

### 16. Salvar / Carregar / Exportar

- **Salvar:** JSON no formato do contrato de dados, incluindo camadas e configurações
- **Abrir:** carregar o JSON restaurando o desenho completamente
- **Exportar SVG:** vetor com todos os objetos visíveis e cotas
- **Exportar PNG:** rasterização do canvas (opções de escala 1x, 2x, 4x)
- **Importar DXF:** leitura básica (entidades LINE, CIRCLE, ARC, LWPOLYLINE)
- **Auto-save:** rascunho no localStorage a cada 30 segundos, com oferta de recuperação ao abrir

## Atalhos de Teclado

| Tecla | Ação |
|---|---|
| L | Ferramenta Linha |
| C | Ferramenta Círculo |
| R | Ferramenta Retângulo |
| P | Ferramenta Polilinha |
| V | Ferramenta Seleção |
| M | Ferramenta Mover |
| Delete | Excluir selecionado |
| Ctrl+Z / Ctrl+Y | Desfazer / Refazer |
| Ctrl+S | Salvar |
| Ctrl+A | Selecionar tudo |
| F3 | Toggle OSNAP |
| F7 | Toggle Grade |
| F8 | Toggle Ortho (restrição ortogonal) |
| Shift (segurando) | Restringir ângulo durante desenho |
| Esc | Cancelar operação atual |
| Enter / Space | Confirmar / Repetir último comando |
| Ctrl+1 | Toggle Painel de Propriedades |
| Ctrl+9 | Toggle Linha de Comando |

## Regras de Design Visual

- Interface limpa e profissional, inspirada no AutoCAD moderno
- Ícones SVG inline consistentes em estilo (outline, 24×24px)
- Hover states claros nos botões; tooltip descritivo em cada ícone
- Cursor crosshair no canvas
- Indicadores de snap com formas e cores distintas por tipo
- Transição suave na troca de tema (0.3s ease)

## Regras Matemáticas

- Sistema de coordenadas de mundo com eixo Y para cima (converter para o Y invertido da tela no coordinate-system)
- Precisão: 2 casas decimais no display, precisão máxima nos cálculos internos
- `utils/math.js` deve conter, no mínimo: distância entre pontos, ângulo entre vetores, interseção segmento×segmento, interseção segmento×círculo, projeção ortogonal de ponto em segmento, ponto mais próximo em segmento, restrição de ângulo (ortho/45°), teste de proximidade com tolerância em pixels de tela (independente do zoom)

## Critérios de Aceitação

O projeto só está completo quando TODOS os itens abaixo forem verificáveis manualmente:

1. Desenhar linhas com preview em tempo real (rubber banding)
2. Polilinha com fechamento automático ao clicar no ponto inicial
3. Círculo, retângulo, arco, polígono e texto funcionais
4. Ghost lines e tracking de extensão funcionais
5. OSNAP com pelo menos 5 tipos funcionando, com indicadores visuais distintos
6. Mover, Copiar, Rotacionar, Escalar e Espelhar funcionais com preview
7. **Trim recorta o trecho clicado até as interseções mais próximas**
8. **Extend estende a extremidade até o primeiro objeto de fronteira**
9. Cotas horizontal, vertical, alinhada e angular com texto editável
10. Tema light e dark alternáveis, salvando preferência
11. **Todo item de menu, botão e atalho executa uma ação real — nenhuma UI morta**
12. Zoom centrado no cursor e pan suaves; Zoom Extents funcional
13. Undo/Redo para todas as ações, incluindo modificações e trim
14. Salvar JSON e reabrir restaurando o desenho identicamente
15. Exportar SVG e PNG com o conteúdo do desenho
16. Importar um DXF simples com linhas e círculos
17. Linha de comando aceita comandos, coordenadas digitadas e tem histórico
18. Barra de status com coordenadas em tempo real e toggles F3/F7/F8
19. Painel de propriedades editável refletindo no canvas em tempo real
20. Sistema de camadas completo (criar, ocultar, bloquear, cor, camada ativa)

## Plano de Construção em Fases

Construa nesta ordem. **Não avance de fase sem cumprir a definição de pronto (DoD) da fase atual.**

| Fase | Escopo | Definição de Pronto |
|---|---|---|
| 1 — Fundação | `index.html`, CSS completo, layout dos painéis, temas light/dark | Layout íntegro nos dois temas; toggle de tema funciona e persiste |
| 2 — Motor | engine, coordinate-system, scene-graph, grid, zoom/pan, barra de status | Grade visível; zoom no scroll centrado no cursor; pan; coordenadas em tempo real |
| 3 — Desenho básico | tool-base, linha, retângulo, círculo, seleção, delete, undo/redo | Desenhar, selecionar, apagar e desfazer funcionam em sequência |
| 4 — Desenho avançado | polilinha, arco, polígono, texto, ortho/Shift, ghost lines | Todas as ferramentas de desenho com preview; F8 e Shift restringem ângulos |
| 5 — OSNAP | osnap.js com todos os tipos e indicadores | Desenhar uma linha a partir da extremidade exata de outra usando snap |
| 6 — Modificação | mover, copiar, rotacionar, escalar, espelhar, trim, extend, join | Trim e Extend funcionam entre duas linhas que se cruzam; tudo com undo |
| 7 — Cotas | dimensioning.js, 4 tipos, edição de texto | Cotar uma linha inclinada com cota alinhada exibindo a medida correta |
| 8 — Camadas e Propriedades | layers-panel, properties-panel | Ocultar camada esconde objetos; editar coordenada no painel move o objeto |
| 9 — Linha de comando | command-line.js completa, comandos, histórico, tab | Desenhar um círculo digitando `circulo`, centro `50,50` e raio `25` |
| 10 — I/O | save/load, export SVG/PNG, import DXF, auto-save | Salvar, recarregar a página, abrir o arquivo e ver o desenho idêntico |

Ao final de cada fase, revise os Critérios de Aceitação cobertos por ela e as Regras de Integridade antes de prosseguir.
