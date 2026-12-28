# Auditoria das interfaces

Medida em 2026-12-28 por `scripts/auditoria/tudo.mjs`. A nota vai de 0 a 10 e é a parte do que foi conferido que está certa: 10 quer dizer nenhum desvio que peça correção. Só as telas principais; `--todas` abre todas.

## Studio

Commit `d26f038`.

| Critério | Nota | Fora | Conferido |
|---|---:|---:|---:|
| Marca: cor | 8,5 | 178 | 1.163 usos conferidos |
| Marca: letra | 9,1 | 36 | 388 usos conferidos |
| Marca: forma | 9,2 | 21 | 267 usos conferidos |
| Marca: biblioteca | 9,0 | 150 | 1.511 usos conferidos |
| Marca: texto | 9,6 | 122 | 3.206 usos conferidos |
| Acesso: funciona | 10,0 | 0 | 39 telas |
| Acesso: contraste | 10,0 | 0 | 39 telas |
| Acesso: nome e papel | 10,0 | 0 | 39 telas |
| Acesso: teclado | 10,0 | 0 | 39 telas |
| Acesso: toque | 6,9 | 4 | 13 telas |
| Acesso: ampliar | 9,6 | 1 | 26 telas |
| Acesso: movimento | 10,0 | 0 | 26 telas |
| Carga: peso | 7,4 | 17 | 65 medidas |
| Carga: pedidos | 10,0 | 0 | 13 medidas |
| Carga: velocidade | 9,4 | 1 | 16 medidas |
| Carga: estabilidade | 10,0 | 0 | 14 medidas |

Marca: 46 arquivos e 17 telas abertas, 546 desvios, 46 exceções com motivo.

### O que mais atrapalha

Primeiro o que impede uma tela de subir; dentro de cada gravidade, o que aparece em mais lugares.

| | Desvio | Gravidade | Alcance | Vezes | Exemplo | Como corrigir |
|---:|---|---|---:|---:|---|---|
| 1 | M09 Synapse fora de contador, "agora" e .confirma | impede | 4 de 17 telas | 4 | `tela /criar button.cr-ac` | para o que se aperta e a etapa atual, --marca; para link, hoje e item aberto, --acento |
| 2 | C05 acima do orçamento: imagens na abertura | impede | 2 de 13 telas | 2 | `/criar 291 KB para 60 KB` | webp ou avif, no tamanho em que aparece, e loading="lazy" abaixo da dobra |
| 3 | C03 acima do orçamento: CSS na abertura | corrigir | 13 de 13 telas | 13 | `/ 85 KB para 50 KB` | apague o que a biblioteca já dá; CSS de módulo desce com o módulo |
| 4 | M17 palavra fora do vocabulário | corrigir | 11 de 46 arquivos | 40 | `public/privacidade.html:26 Como apagar` | veja a palavra certa ao lado |
| 5 | M13 estilo solto em style="" | corrigir | 8 de 46 arquivos | 72 | `src/exportar/kit.ts:77 style="justify-content:flex-end"` | classe da biblioteca; para um valor que só se sabe na hora, style="--v:…" |
| 6 | C01 acima do orçamento: peso da abertura | corrigir | 2 de 13 telas | 2 | `/criar 668 KB para 450 KB` | comece pelo tipo que mais pesa, na lista abaixo |
| 7 | M15 ponto médio como separador | corrigir | 6 de 46 arquivos | 15 | `src/exportar/kit.ts:75 ·` | vírgula, quebra de linha ou elementos separados |
| 8 | A08 alvo menor que 44 px no celular | corrigir | 4 de 39 telas | 81 | `/calendario button.calm-n` | aumente a área, não o desenho: padding ou min-height: var(--alvo) |
| 9 | M01 cor escrita à mão | corrigir | 4 de 46 arquivos | 173 | `src/estilos/soma-base.css:795 .cr-mini span{background:rgba(0,0,0,.55)}` | use um papel da biblioteca: --tinta, --linha, --superficie, --miolo, --marca, --acento, --erro |
| 10 | M33 título com artigo, pergunta ou frase | corrigir | 4 de 46 arquivos | 36 | `public/privacidade.html:20 O que o Studio lê da Meta` | o nome da coisa ou o ato: "Solicitar acesso", "Entradas e saídas"; pergunta só em NRO.perguntar |
| 11 | M04 raio fora dos quatro da biblioteca | corrigir | 4 de 46 arquivos | 17 | `src/estilos/soma-base.css:402 .tl-item::before{border-radius:50%}` | --raio-g na superfície, --raio-m no miolo, --raio no item e no que se aperta, --raio-p no miúdo; 50% só em retrato, ponto e marca de estado |
| 12 | M03 tamanho de letra fora da escala | corrigir | 4 de 46 arquivos | 11 | `public/privacidade.html:9 body{font:16px/1.65 var(--font-body, 'Instrument Sans'),sans-serif}` | use --t-nota, --t-menor, --t-base, --t-guia ou --t-1 a --t-4 |
| 13 | C10 acima do orçamento: tempo em que a tela não responde | corrigir | 1 de 13 telas | 1 | `/ 537 ms para 300 ms` | quebre a tarefa longa; o que passa de 50 ms trava o toque |
| 14 | M12 classe da biblioteca redefinida na tela | corrigir | 3 de 46 arquivos | 69 | `src/estilos/graficos.css:249 :is(.pub-data,.tx) .cab-cod{padding-block}` | use uma variante do bloco; se falta, proponha na biblioteca |
| 15 | M16 travessão como separador | corrigir | 3 de 46 arquivos | 31 | `src/exportar/kit.ts:42 Um take por linha: "Título do take — o que se fala". O título vai para a` | vírgula, dois-pontos ou duas frases |
| 16 | M11 ícone copiado à mão | corrigir | 3 de 46 arquivos | 9 | `index.html:80 <svg class="n-ic" viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></svg></button>` | chame pelo nome: UI.ic('lixo'), ou <Ic n="lixo"/> com React; falta um? peça na biblioteca |
| 17 | C11 acima do orçamento: maior módulo sob demanda | corrigir | 1 de 20 módulos | 1 | `mod-criador.js 56,3 KB para 30 KB` | divida o módulo por tela |
| 18 | M18 fonte escrita à mão | corrigir | 2 de 46 arquivos | 5 | `public/privacidade.html:9 body{font:16px/1.65 var(--font-body, 'Instrument Sans'),sans-serif}` | use --f-titulo, --f-texto ou --f-codigo |
| 19 | M07 sombra em repouso | corrigir | 2 de 46 arquivos | 4 | `src/estilos/soma-base.css:142 .sel-pop{box-shadow:0 18px 40px -12px rgba(var(--sombra-rgb),calc(.7 * var(--som` | tire; só o que flutua (janela, menu, recado, cartão arrastado) usa --sombra |
| 20 | A11 texto cortado a 200% | corrigir | 1 de 39 telas | 2 | `/quadro div.kb-tit` | min-height no lugar de height, e deixe quebrar a linha |
| 21 | A04 janela não fecha com Esc ou não devolve o foco | corrigir | 1 de 39 telas | 1 | `/analytics dialog.n-folha.in-rel` | use NRO.janela() e abra a partir do botão |
| 22 | M08 caixa alta por estilo | corrigir | 1 de 46 arquivos | 20 | `src/estilos/soma-base.css:62 .adm-grupo{text-transform:uppercase}` | frase normal: só a primeira letra maiúscula |
| 23 | M26 cor de família fora de .tom-*, UI.quadro e dado | corrigir | 1 de 46 arquivos | 1 | `src/estilos/soma-base.css:406 .tl-item .tp a{color:var(--ion)}` | UI.quadro(icone) já escolhe a família; fora dele, .tom-<familia> com --tf, --tt e --tc; em dado, uma propriedade --x |
| 24 | A09 alvo menor que 32 px no computador | sugestão | 16 de 39 telas | 168 | `/ button.n-info` | use o tamanho padrão do bloco |
| 25 | C14 acima do orçamento: domínios de fora na abertura | sugestão | 4 de 13 telas | 4 | `/banco 2 para 0` | sirva do próprio domínio: a biblioteca já traz as fontes |
| 26 | M19 texto centralizado | sugestão | 4 de 46 arquivos | 17 | `src/estilos/graficos.css:49 .gr-meio{text-align:center}` | alinhe à esquerda |
| 27 | M21 Plex Mono fora de código, protocolo e hora | sugestão | 1 de 46 arquivos | 20 | `src/estilos/soma-base.css:67 .tile-n{font-family:var(--fm)}` | use --f-texto; número de tabela pede font-variant-numeric: tabular-nums |
| 28 | M20 movimento longo | sugestão | 1 de 46 arquivos | 2 | `src/estilos/soma-base.css:922 .ft-cartao.saindo{transition:transform .26s var(--ease),opacity .26s var(--ease)` | de 120 a 220 ms: --rapido ou --medio |

### Peso e tempo por tela

Celular, 4G lento (1.638 kbps, 150 ms), processador 4 vezes mais lento, sem nada guardado.

| Tela | Total, KB | JS | CSS | Fontes | Imagens | Pedidos | Trava, ms | LCP, ms | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Orçamento | 450 | 220 | 50 | 130 | 60 | 45 | 300 | 2.500 | 0,1 |
| `/` | 310 | 139 | 85 | 78 | 6 | 22 | 537 | 2.100 | 0,049 |
| `/quadro` | 312 | 141 | 85 | 78 | 6 | 20 |  |  |  |
| `/calendario` | 328 | 158 | 85 | 78 | 6 | 21 |  |  |  |
| `/ideias` | 312 | 141 | 85 | 78 | 6 | 17 |  |  |  |
| `/criar` | 668 | 212 | 85 | 78 | 291 | 24 |  |  |  |
| `/modelos` | 654 | 197 | 85 | 78 | 291 | 22 |  |  |  |
| `/banco` | 300 | 130 | 85 | 78 | 6 | 20 |  |  |  |
| `/publicados` | 298 | 127 | 85 | 78 | 6 | 21 |  |  |  |
| `/analytics` | 294 | 137 | 85 | 64 | 6 | 21 |  |  |  |
| `/interacoes` | 299 | 143 | 85 | 64 | 6 | 20 |  |  |  |
| `/feed` | 281 | 125 | 85 | 64 | 6 | 19 |  |  |  |
| `/config` | 297 | 141 | 85 | 64 | 6 | 18 |  |  |  |
| `/config/contas` | 297 | 141 | 85 | 64 | 6 | 16 |  |  |  |

### O que `/` baixa na primeira carga

| Arquivo | Tipo | KB |
|---|---|---:|
| `ui/nro-ui.js` | js | 75,3 |
| `assets/index-jcV3i1O1.js` | js | 38,4 |
| `ui/nro-ui.css` | css | 35,3 |
| `ui/fontes/archivo.woff2` | fontes | 34,2 |
| `ui/fontes/instrument-sans.woff2` | fontes | 29,4 |
| `assets/index-BG4euO9U.css` | css | 20,9 |
| `ds/neuro.css` | css | 19,3 |
| `ui/fontes/plex-mono.woff2` | fontes | 14,4 |
| `assets/satisfacao-1Bdb7q0l.js` | js | 10,3 |
| `assets/inicio-t-DS8AMJ.js` | js | 6,0 |
| `ui/marca/studio.svg` | imagens | 5,5 |
| `ds/tokens.css` | css | 4,5 |
| `assets/graficos-BurijlD0.js` | js | 4,4 |
| `ds/casca.css` | css | 3,7 |
| `index.html` | html | 2,4 |
| `ds/select.js` | js | 2,4 |
| `assets/api-B58twDnl.js` | js | 1,3 |
| `ds/select.css` | css | 0,8 |
| `assets/formatos-BvsTiWw-.js` | js | 0,6 |
| `tema.js` | js | 0,4 |
| `antigo.css` | css | 0,3 |
| `assets/vocabulario-BlNZHPKy.js` | js | 0,2 |

### Onde a marca mais desvia

| Arquivo | Desvios |
|---|---:|
| `src/legado/mod-criador.js` | 240 |
| `src/estilos/soma-base.css` | 144 |
| `src/legado/mod-studio.js` | 53 |
| `public/privacidade.html` | 13 |
| `src/telas/banco.ts` | 13 |
| `src/telas/revisao.ts` | 12 |
| `src/estilos/studio.css` | 9 |
| `src/exportar/kit.ts` | 8 |
| `src/versoes.ts` | 8 |
| `src/nucleo/soma.js` | 7 |
