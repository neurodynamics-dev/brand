# Inventário das interfaces

Portal do Membro e Projects, medidos em 23/12/2026 a partir do `main`.

**O principal:** as duas plataformas já partem do mesmo sistema e acertam na navegação. Divergem no que veio depois, sobretudo botões, seletores, textos pequenos e janelas. E as duas estão um passo atrás do visual novo, que o manual e o site já usam.

## O que foi medido

| | Portal | Projects |
|---|---:|---:|
| Rotas | 55 | 16 |
| Capturas (computador escuro e claro, celular escuro) | 165 | 48 |
| Tecnologia | HTML e JS, sem build | React 19, Vite |
| Classes próprias em CSS | 1.615 | 433 |
| Dessas, quantas redefinem uma classe do sistema | 116 | 68 |

**Limites.** São dados de demonstração e a conta do portal é de administração. As formas foram contadas em repouso, no computador e no tema escuro. Ficaram de fora: hover e foco, a maior parte das janelas (11 abertas para conferência), o celular no tema claro e as páginas avulsas (quiosque, sala, tour, validação, login). A frequência real de uso pela equipe não foi medida.

## Mapa dos elementos

"Formas" são combinações diferentes do que se vê: altura, raio e tipo de letra, ou raio e fundo nos contêineres.

| Família | Classe hoje | Formas | Portal | Projects | Em comum | Destino sugerido |
|---|---|---:|---:|---:|---:|---|
| Item de menu | `.lt-item`, `.lt-filho` | 3 | 3 | 3 | 3 | Fica |
| Abas | `.abas` | 1 | 1 | 1 | 1 | Fica |
| Contador | `.n` | 1 | 1 | 1 | 1 | Fica |
| Rótulo de seção | `.eyebrow` | 1 | 1 | 1 | 1 | Sai: o Índice não usa |
| Seções | `.nav1` | 4 | 4 | 2 | 2 | Fica, uma altura |
| Segmentado | `.seg` | 2 | 1 | 2 | 1 | Fica, uma altura |
| Chip | `.chip` | 3 | 3 | 2 | 2 | Fica |
| Botão | `.btn` | 7 | 7 | 1 | 1 | Reduzir a dois tamanhos |
| **Botão sem classe** | nenhuma | **57** | 49 | 9 | 1 | Virar botão, item de lista ou dia de calendário |
| Botão de ícone | `.icbtn`, `.icon-btn` | 5 | 5 | 2 | 2 | Fundir as duas classes |
| Campo | `.fld input` | 15 | 14 | 4 | 3 | Dois tamanhos |
| **Seletor** | `.nro-select-button` | 7 | 3 | 4 | **0** | Unificar |
| **Marca de estado** | `.pill` | 3 | 2 | 1 | **0** | Unificar; diferem por 1 px |
| Código | `.cod`, `.md-cod`, `.tag` | 13 | 8 | 7 | 2 | Um tamanho por contexto |
| Cartão | `.card`, `.painel`, `.metrica` | 4 | 3 | 3 | 2 | Trocar caixa por linha onde der |
| **Aviso** | `.aviso-box`, `.alerta` | 4 | 3 | 1 | **0** | Unificar |
| Vazio | `.vazio`, `.empty` | 2 | 2 | não visto | | Fundir |
| Título interno | `h2` a `h4` | 18 | 16 | 5 | 3 | Escala de três |
| Rótulo de campo | `label` | 11 | 11 | 3 | 3 | Um |
| Cabeçalho de tabela | `th` | 7 | 2 | 6 | 1 | Um |
| Célula de tabela | `td` | 12 | 6 | 10 | 4 | Texto e número, em duas densidades |
| Janela | `#modal`, `.dlg` | 2 | 1 | 1 | 0 | Uma, sobre `<dialog>` |
| Ícones | `ICONS`, `icones.tsx` | 135 nomes | 77 | 58 | 7 nomes | Um conjunto |

Existem só no Projects: cronograma de Gantt, mapa de calor, curva S, matriz de risco e editor Markdown completo. Existem só no portal: agenda, organograma, árvore de OKRs, pastas, cofre e criador de artes. O quadro kanban existe nos dois.

## Achados

### 1. Uma cor causa 99% das falhas de contraste no escuro

O token `--dim` (`#616C68`) tem contraste de 3,69 sobre o fundo e 3,48 sobre os painéis. O mínimo é 4,5. Ele responde por **3.373 das 3.411** ocorrências nas duas plataformas e aparece em todas as telas escuras. O próprio `tokens.css` avisa que a cor reprova em texto corrido, mas ela virou a cor de rótulos, datas e textos de apoio.

`#7A8682` passa em todas as superfícies escuras (de 4,62 a 5,32). É mudança de uma linha no `brand` e não precisa esperar o visual novo.

### 2. Letras demais e pequenas demais

O portal usa 31 tamanhos, em média 14 por tela. Dos elementos com texto, 35% no portal e 51% no Projects têm 11,5 px ou menos. O visual novo faz o contrário: poucos tamanhos, com salto grande entre título e texto.

### 3. Tudo está dentro de caixa

Cartões contêm cartões, que contêm métricas em caixa. No celular, a visão do plano mostra um número por bloco e exige rolar várias telas. O Índice separa com linha e espaço.

### 4. A janela do portal não cuida do foco

`abreModal()` mostra a janela, mas não leva o foco para dentro, não o prende e não o devolve ao fechar. Quem usa teclado ou leitor de tela continua na página de trás. A do Projects recebe o foco. Com `<dialog>`, isso vem do navegador.

### 5. O portal impede ampliar a tela

A tag `viewport` de `membro/index.html` tem `user-scalable=no`. É barreira direta para baixa visão.

### 6. A cor de destaque perdeu o destaque

No portal, Synapse está no botão principal, no ícone ativo, no quadrado do rótulo, no contador, em códigos e em links. Quando tudo acende, nada orienta. O Projects já usa botão claro e fica mais perto do site.

### 7. A mesma tarefa, caminhos diferentes

As tarefas aparecem no portal (Atividades) e no Projects (Quadro) com cartões parecidos e filtros montados de outro jeito: no portal, campos altos com rótulo; no Projects, chips e seletores baixos.

### 8. Outras falhas de acessibilidade

| Plataforma | Falha | Telas medidas |
|---|---|---:|
| Portal | Seletor sem nome | 15 |
| Portal | Campo sem rótulo | 3 |
| Portal | Alvo menor que 24 px sem espaço em volta | 3 |
| Projects | Barra de progresso sem nome | 6 |
| Projects | Papel ARIA fora do contêiner certo (Gantt) | 3 |

No celular, `/arquivos/visao` passa 165 px da largura da tela e `/servicos/afastamento`, 9 px.

## Distância até o visual novo

| | Índice e site | Portal e Projects |
|---|---|---|
| Título | Archivo 400, grande | Archivo 600, 42 px |
| Rótulo acima do título | Não tem | Quadrado Synapse e caixa alta |
| Fundo | Chapado: papel ou preto | Portal com gradiente e brilho verde; Projects chapado |
| Separação | Linha de 1 px e espaço | Cartão com borda, raio de 12 a 18 px |
| Raio | 4 a 6 px no Índice | 19 e 15 valores |
| Ação principal | Tinta ou papel | Synapse no portal; claro no Projects |
| Imagem | Fotografia grande | Quase nenhuma |
| Tema claro | Papel quente (Medula) | Cinza frio (Pia) |

### As regras escritas ainda descrevem o visual anterior

`design-system/v3/interface-rules.md` manda usar fundo escuro sempre, botão sólido em Synapse, cartões de raio 18, títulos em peso 600 e quadrado Synapse no rótulo. Quem seguir as regras hoje, pessoa ou IA, produz o visual antigo. **Atualizá-las faz parte da Fase 2**, antes de migrar qualquer tela.

O rascunho da NRO Serif mostra o mesmo risco do outro lado: ele troca os raios nos tokens para 4 px, mas parte dos elementos tem o raio escrito à mão. Na mesma tela do Projects ficam painéis retos com botões e caixas arredondados.

## O que vale preservar

- Menu lateral idêntico nas duas plataformas, com busca por teclado no portal.
- Papéis de cor bem separados dos valores, o que torna a troca de tema viável.
- Estado sempre com texto, não só cor.
- Vazios e erros que oferecem uma saída.
- Testes que rodam sem banco, nos dois repositórios.

## Telas-piloto sugeridas

Quatro telas que, juntas, usam quase todas as famílias do mapa:

| Tela | Exercita |
|---|---|
| Portal, Início | Avisos, semana, tarefas, fotografia; é a que todos veem |
| Portal, Quadro de pessoal | Tabela, filtros, métricas |
| Projects, Visão geral do plano | Métricas, gráficos, hierarquia |
| Quadro, no portal e no Projects | Prova de que o mesmo elemento serve aos dois |
