# NRO UI

Os blocos que montam as plataformas internas da NeuroDynamics: SOMA, Projects e as próximas. Um CSS, um JavaScript, sem dependência e sem build no sistema que usa.

A pasta começa com `_` para o GitHub Pages não a publicar. O site da marca não a mostra; o repositório, sim.

## O que há aqui

| Pasta | O que é |
|---|---|
| `fonte/` | Onde se edita. Seis folhas em ordem de camada, `ui.js` e um par `.css` e `.js` por bloco grande em `blocos/` |
| `react/` | Os mesmos blocos em componentes, para os sistemas com React |
| `icones/` | O conjunto de ícones, com gerador e licença |
| `fontes/`, `marca/` | As letras e as assinaturas |
| `dist/` | O que os sistemas recebem. É gerado: não edite |
| `revisao-templates/` | Os templates de hoje ao lado da proposta na marca de dezembro, com o que falta decidir |
| `proposta-marca/` | A mesma lógica aplicada a cartaz, apresentação, crachá, relatório, post e e-mail |
| `guardado/` | O que saiu de uso e não existe em outro lugar |

## Mudar um bloco

1. Edite `fonte/`.
2. Na raiz de `brand`, leve aos sistemas, com `membro/` e `projects/` ao lado:

```bash
node scripts/distribuir-biblioteca.mjs
```

3. Confira a página viva, `#/interface` no SOMA: ela é desenhada pelo próprio código que as telas usam.
4. Passe os auditores (`scripts/auditoria/LEIAME.md`).

`node scripts/distribuir-biblioteca.mjs --check` acusa uma cópia de `ui/` diferente da daqui. Rode antes de juntar.

## Usar num sistema

```html
<link rel="stylesheet" href="ui/nro-ui.css">
<script src="ui/nro-ui.js" defer></script>
```

- `UI.*` devolve HTML: `UI.cab`, `UI.lista`, `UI.linha`, `UI.pares`, `UI.caminho`, `UI.metricas`, `UI.vazio`, `UI.selo`, `UI.barrinhas`, `UI.instrumento`, `UI.fios`.
- `NRO.*` faz acontecer: `NRO.menu`, `NRO.janela`, `NRO.folha`, `NRO.busca`, `NRO.tema`, `NRO.base`.
- O CSS próprio de uma tela entra na camada `telas` e só arruma o que é daquela tela.

### Com React

`react/` tem os mesmos blocos em componentes tipados: a casca inteira (menu, plataformas, busca, sino, conta e entrada), cabeçalho, seção, abas, campo, escolha, janela, folha, lista, widget, estados e o mapa de ramos (`MapaDeRamos`: um tronco, o que espera decisão em cima da linha do agora e o histórico embaixo). Vai junto com a biblioteca para a pasta que o sistema indicar em `scripts/auditoria/apps/<sistema>/app.json`:

```json
"react": "src/nro"
```

```tsx
import { Botao, Cabecalho, Casca, Secao } from './nro';
```

- A cópia não se edita no sistema. Falta algo que outro sistema também usaria? Entra aqui.
- O que é só de um sistema fica em volta: no Projects, `src/ui/blocos.tsx` acrescenta o rosto pelo número de registro e nada mais.
- O que ainda não tem componente entra por `<Html html={UI.caminho(etapas)} />`. `UI.*` escapa o texto que recebe; HTML de outra origem não passa por ali.
- Os componentes esperam Vite (`import.meta.env.BASE_URL`), React 18 ou mais novo e `nro-ui.js` já carregado na página.

### Navegadores

Sistema de um tema só escreve `data-tema="escuro" data-tema-fixo="escuro"` no `<html>`. Sem `data-tema-fixo`, vale a escolha da pessoa.

O mínimo é Safari 17, Chrome 114 e Firefox 125: os menus e os recados dependem de `popover`, sem alternativa. Sistema que precise de aparelho mais antigo confere isso antes de adotar a biblioteca.

## As regras em uma página

1. **Três planos.** `--fundo` é a mesa, `--superficie` é um assunto, `--miolo` é um grupo dentro dele. Nunca superfície dentro de superfície.
2. **Um espaço.** `--vao` (12 px) entre superfícies. Na mesma fileira, mesma altura.
3. **Cor por função.** `--marca` (Cortex) age, `--acento` (Axon) aponta, `--destaque` (Synapse) chama ou confirma.
4. **Cor por assunto.** `UI.quadro(icone)` já traz a família certa: Íon na agenda, Retina em atividades, Nexo em acessos.
5. **Uma `.luz` por tela**, na pergunta principal. Lista e formulário passam sem ela.
6. **Cheio aconteceu, hachurado falta.** Em etapa, gráfico e reserva.
7. **Todo estado diz com quem está** e desde quando.
8. **Todo fim tem próximo passo.** Vazio, erro e sucesso.

9. **Quatro cantos.** 14, 10, 8 e 5 px (`--raio-g`, `--raio-m`, `--raio`, `--raio-p`). Pílula só em `UI.escolhas({ varias:true })`, como grupos de acesso.
10. **A onda é uma conta.** `UI.onda` enche até a proporção certa e a conta vai escrita ao lado. Sem total, não há onda. É a linha de onda da marca com um serviço.
11. **A pintura acompanha, não informa.** `UI.pintura(cena)` desenha a luz da casa atrás de um aviso ou de um widget, na cor da família em volta. O número ou o nome vai sempre escrito. Uma por bloco, nunca atrás de tabela, lista ou quadro.

## Pinturas

| Cena | Quando | Opções |
|---|---|---|
| `veu` | uma meta, uma proporção | `v` de 0 a 1: até onde enche |
| `horizonte` | quanto falta para uma data, uma festa | `v`: o quanto o halo já subiu |
| `fitas` | aviso ou pendência comum | `semente`: outro desenho |
| `seda` | um destaque | `noite:true` para a versão escura |
| `ceu` | a agenda, uma citação | `hora` de 0 a 24; sem ela, nuvens na cor da família |

- **Cor.** Vem de `--p1` a `--p5`, que cada `.tom-<família>` já define. Não se passa cor na chamada.
- **Texto por cima.** O CSS do lugar declara `--pintura-texto:1` quando o texto fica à esquerda, ou `2` quando o bloco é cheio de texto. A luz sai do caminho, também em movimento.
- **Movimento.** `vivo:true` anda sozinha enquanto está à vista. Sem isso, só com o ponteiro ou o foco no bloco. Para com movimento reduzido, na aba escondida, em aparelho sem placa de vídeo, com `NRO.pinturas.parar(true)` e quando a pessoa desliga (`NRO.pinturas.movimento = false`).
- **Custo.** Um contexto de vídeo para a página toda, até 30 quadros por segundo; se cada quadro passar de 9 ms, congela. Sem WebGL, fica o degradê do CSS.

## Barrinhas e sinóptico

Para tela de medida: transmissão, aparelho, redes sociais, bancada. O traço aceso é o que há, o apagado é o que cabe. O número vai sempre escrito; o gráfico o repete.

| Forma | Quando | Exemplo |
|---|---|---|
| `regua` | uma medida numa escala | bateria, disco, som; `casas` quando cada traço é uma unidade |
| `historico` | a medida no tempo | taxa de envio, alcance por dia; `previsto` apaga o que ainda não veio |
| `arco` | uma medida com faixas de risco, ou uma posição | temperatura; com `agulha`, o giro da câmera |
| `onda` | som | microfone |

- `UI.barrinhas({ forma, v, de, ate, zonas, meta, casas, … })` desenha, e `el.pinta({ v })` troca o valor ao vivo. `UI.instrumento` junta nome, número e gráfico. Os campos estão no alto de `fonte/blocos/barrinhas.js`.
- **Cor.** Sem `tom`, a da casa. `zonas` muda para atenção e erro no ponto em que a pessoa precisa agir, e só ali.
- **Sinóptico.** `.n-sinoptico[data-sinoptico]` põe blocos em colunas, na ordem em que a coisa acontece, e `UI.fios` liga um `data-no` a outro: `vivo` corre, `parado` apaga, `cortado` abre no meio. Serve quando há caminho de verdade, da câmera ao ar ou da ideia à publicação. Sem caminho, é uma grade.
- Um traço por coisa conta melhor que uma barra cheia quando são poucas: 3 publicações, 5 cenas.

## Medidas e metas

Para relatório e painel de acompanhamento: o número, a meta e se está bem. Os gráficos são os do Studio e do Broadcast, em traços, sem biblioteca de fora.

| Chamada | Quando |
|---|---|
| `UI.medidas.colunas(dados, { meta })` | quanto em cada período ou categoria, até 16; a linha tracejada é a meta |
| `UI.medidas.linha(dados, o)` | uma medida ao longo do tempo |
| `UI.medidas.barras(dados, o)` | categorias com nome longo |
| `UI.medidas.relogio(dados, o)` | a distribuição pelas 24 horas |
| `UI.medidas.regua(v, ate, { meta })` | um valor na escala, com a meta num traço alto |
| `UI.medidas.mes(dias, { aoEscolher })` | o calendário do mês: um círculo por dia, o raio na medida do valor; com `aoEscolher`, cada dia é um botão |
| `UI.meta.numero(i)` e `UI.meta.linha(i)` | um indicador em destaque, ou uma lista deles; clicar abre a análise com as bases de comparação |
| `UI.meta.placar(l)` e `UI.meta.mudancas(l)` | quantos na meta, perto e longe; o que melhorou e o que piorou |

- **O indicador** é um objeto: `{ id, nome, valor, un, casas, sentido, antes, metas, serie, info }`. Em `metas`, a primeira é a meta; as outras são bases para comparar. `sentido:'menos'` quando o menor é o melhor.
- **Cor.** Verde na meta, âmbar até 20% de distância, vermelho além disso. A cor nunca vai só: o rosto tem três feições, e a seta aponta o lado.
- **Sem meta, sem julgamento.** Período em andamento e amostra pequena ficam sem cor.
- Os campos estão no alto de `fonte/blocos/medidas.js`.

## Escala

`NRO.escala(el, { colunas, casas, aoEscolher })`: quem está em cada horário. Linhas são horários, colunas são dias, salas ou estandes, e as colunas podem ter horários diferentes. É o mapa de calor com nomes dentro, e as casas se escolhem com clique, arraste, toque ou teclado.

- **Nível.** `vazia` sai hachurada, porque falta; `parcial`, `completa` e `alem` sobem o tom; `livre` não pede ninguém. Quem decide o nível é a tela. A nota da casa diz o que falta em até três palavras.
- **Escolha.** O bloco só entrega as chaves. As ações ficam numa `.n-decisao` da tela, que aparece quando há escolha.
- **Legenda.** `g.legenda()` traz só os níveis que aparecem.
- Só números, sem nomes nem escolha, é `UI.calor`.

## Galeria

`UI.galeria([{ href, icone, tom, titulo, detalhe, fimHtml, apagado }], { rotulo })`: de três a doze escolhas que merecem mais que uma linha. O ícone fica à esquerda do texto, e o cartão inteiro é o link. Ação sobre a coisa fica dentro dela, não no cartão. Lista longa é `UI.lista`.

## Ligação com a marca

As cores são as do manual, sem tom novo nas famílias. O que a biblioteca acrescenta é a função de cada uma e o campo de cor com luz e pontos, mostrado em `proposta-marca/`. Se a proposta for aceita, estas partes do manual mudam:

- o Synapse deixa de ser o botão principal da interface e passa ao que chama e confirma;
- os cantos passam a quatro medidas: 14 px na superfície, 10 no recorte, 8 no que se aperta e 5 na etiqueta. A pílula fica só na escolha entre várias opções;
- rótulos em caixa alta com espaço aberto saem da interface;
- a grade e as linhas de onda dos cartazes e do crachá passam a pontos.
