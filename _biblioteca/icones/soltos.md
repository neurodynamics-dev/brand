# Desenhos soltos e o ícone de cada um

Tudo o que hoje é SVG copiado à mão, ou caractere no papel de ícone, no portal e no Projects. Caminhos a partir de `membro/`, salvo os que começam por `projects/`. As linhas são do dia em que a lista foi feita, com vários agentes editando: confira pelo desenho, não só pelo número.

Como trocar:

- Em módulo e em `nucleo/`: `${ic('nome')}`. Num botão só de ícone, o rótulo continua no `aria-label` do botão.
- Em HTML parado (`index.html`, `sala.html`): copie o miolo de `svg/<nome>.svg`.
- Situação de alguma coisa (aprovado, em espera, vencido) não é ícone: use `UI.estado()` ou `estadoIcone()`.
- Nome antigo em `ic('plus')` continua funcionando pelos apelidos. Ao mexer na tela, escreva o nome novo.

## SVG copiados à mão

| Onde | Ícone | Nota |
|---|---|---|
| `index.html:154` | `recolher` e `expandir` | um por situação do menu |
| `index.html:162` | `ordenar` | seletor da conta |
| `index.html:169` | `menu` |  |
| `index.html:157`, `index.html:172`, `index.html:194` | `buscar` | toda ocorrência |
| `index.html:184` | `inicio` | barra do celular |
| `index.html:185` | `caixa` | barra do celular |
| `index.html:186` | `mais` | barra do celular |
| `index.html:187` | `agenda` | barra do celular |
| `index.html:188` | `pessoas` | barra do celular |
| `index.html:196` | `fechar` |  |
| `nucleo/servicos.js:314`, `nucleo/servicos.js:375` | `visto` | no resultado de um envio, prefira `estadoIcone('aprovado')` |
| `nucleo/organizacao.js:123` | `documento` | é o `IC_DOC` |
| `nucleo/checkin.js:25` | `visto` |  |
| `nucleo/checkin.js:26` | `alerta` |  |
| `nucleo/checkin.js:27` | `local` |  |
| `nucleo/icones.js:4` | todos | sai inteiro: `ic()`, `NRO_ICONES` e os apelidos vêm de `ui/nro-ui.js`; fica só o `ibtn` |
| `nucleo/inicio.js:207` | `NRO_ICONES[x.i]` | lê o objeto antigo; os nomes guardados no navegador seguem valendo pelos apelidos |
| `mod-admin.js:35` | seção `admin` do `apelidos.json` | 18 desenhos; troque `icAdm(k)` por `ic(...)` |
| `mod-admin.js:119` | `estrela` | cheia: `fill:currentColor` no CSS |
| `mod-relatorios.js:97` | seção `relatorios` do `apelidos.json` | 7 desenhos; troque `icRel(i)` por `ic(...)` |
| `mod-atividades.js:275` | `baixo` |  |
| `mod-atividades.js:294` | `cadeado` | o tamanho vai em `{ tamanho:px }` |
| `mod-biometria-rosto.js:117` | `visto` | `BIO_ICO` |
| `mod-biometria-rosto.js:118` | `fechar` | `BIO_ICO` |
| `mod-criador.js:2322` | `arrastar` |  |
| `mod-recursos.js:22` | `estrela` | cheia: `fill:currentColor` no CSS |
| `mod-recursos.js:56`, `mod-recursos.js:57`, `mod-recursos.js:263` | `estrela` |  |
| `deslizar.js:13` | `seta-direita` |  |
| `quiosque.js:82` | `sol` |  |
| `quiosque.js:83` | `sol-nuvem` |  |
| `quiosque.js:84` | `nuvem` |  |
| `quiosque.js:85` | `neblina` |  |
| `quiosque.js:86` | `chuva` |  |
| `quiosque.js:87` | `tempestade` |  |
| `sala.html:31` | `opcoes` |  |
| `sala.html:39` | `porta` |  |
| `sala.html:63` | `qr` |  |
| `sala.html:74` | `fechar` |  |
| `labbio/labbio.js:22` | `estrela` | cheia: `fill:currentColor` no CSS |
| `labbio/labbio.js:333` | seção `labbio` do `apelidos.json` | 9 desenhos e um `ic()` próprio |
| `tour.html:791` | seção `tour` do `apelidos.json` | cópia dos ícones do portal (seção `portal`) e mais 17 do tour (seção `tour`), com `ic()` próprio |
| `quiz/quiz.js:32` | `visto` |  |
| `quiz/quiz.js:33` | `fechar` |  |
| `quiz/quiz.js:643` | `cima` e `baixo` |  |
| `quiz/quiz.js:644` | `editar` |  |
| `quiz/quiz.js:645` | `copiar` |  |
| `quiz/quiz.js:646` | `excluir` |  |
| `ds/casca.js:89` | `copiar` | arquivo distribuído pelo brand: troque na origem, `brand/design-system/casca.js`, que tem ainda a seta da lista suspensa (`baixo`) |
| `ds/casca.js:90` | `visto` | idem |
| `ds/neuro.css:306`, `css/00-antigo.css:284`, `css/arquivos.css:57`, `projects/ds/neuro.css:306` | `visto` | caixa marcada, em `data:` no CSS |
| `projects/src/ui/icones.tsx` | seção `projects` do `apelidos.json` | 58 desenhos. `caixa` e `recursos` mudam de sentido: vão para `tarefa` e `pessoas` |

## Nomes a rever

Chamadas em que o desenho antigo não dizia o que o botão faz, ou não aparecia.

| Onde | Ícone | Nota |
|---|---|---|
| `mod-fotos.js:198`, `mod-fotos.js:232` | `desfazer` | hoje é `refazer`, que gira para a frente |
| `mod-cofre.js:176` | `trocar` | trocar a senha |
| `mod-patrimonio.js:544`, `mod-patrimonio.js:857`, `mod-patrimonio.js:858` | `trocar` | movimentar, registrar saída e retorno |
| `mod-agenda.js:872` | `email` | `email` não existia no conjunto antigo: o ícone saía vazio |
| `mod-admin.js:878` | `subir` | `upload` não existia no conjunto antigo: o ícone saía vazio |

## Caracteres no papel de ícone

Troque ao migrar a tela. Em link de texto corrido, `↗` e `→` podem só sair.

| Caractere | Ícone | Onde |
|---|---|---|
| ↗ | `externo` | `mod-admin.js:115` `mod-cadastro.js:176,202` `mod-criador.js:1941` `mod-feed.js:173` `mod-marca.js:59,67,116` `mod-ri-financiamento.js:427` `mod-selecao.js:426,1422,1423` `mod-studio.js:1122` `mod-termo.js:30,142,162` `mod-treinamentos.js:284,1616` `labbio/labbio.js:641` |
| × | `fechar` | `mod-admin.js:1612` `mod-arquivos.js:770` `mod-atividades.js:554,1105,1111,1609` `mod-gestao.js:378` `mod-presenca.js:64` `mod-recursos.js:386` `mod-ri.js:444,493,546,775,913` `mod-trabalhos.js:401,673,789` `nucleo/avisos.js:21` `nucleo/config.js:131` `nucleo/telas.js:104` `projects/src/ui/comum.tsx:76` |
| ✕ | `fechar` | `mod-agenda.js:49` |
| ✓ | `visto` | `mod-agenda.js:49` `mod-aproveitamento.js:640` `mod-documentos.js:273` `mod-studio.js:225` `mod-treinamentos.js:468,950` `projects/src/ui/comum.tsx:76` |
| → | `seta-direita` | `mod-criador.js:1969` `mod-ri.js:100,965` `mod-sala.js:118` `mod-treinamentos.js:925,1098,1150,1151,1272` `nucleo/inicio.js:79,86,274` `nucleo/servicos.js:51,57,63,69,75,84,93,99,105,111,117,123,137,143` |
| ↑ | `cima` | `mod-feed.js:197` `mod-formularios.js:221` |
| ↓ | `baixo` | `mod-feed.js:198` |
| ← | `esquerda` | `mod-sala.js:91` `nucleo/inicio.js:275` `projects/src/ui/comum.tsx:31` |

## Ficam como estão

Não são ícones de interface: os pontos e fios de `mod-ri.js` e `mod-okrs.js`, os gráficos de `projects/src/ui/graficos.tsx`, `Gantt.tsx` e `Carteira.tsx`, o arco do sol em `quiosque.html`, a arte das festas em `nucleo/inicio.js`, as formas das respostas em `quiz/quiz.js`, o QR Code de `tour.html`, o pulso de `ui/nro-ui.js` e a folha de formatos de `nucleo/acervo.js` (32×40, com a cor da família).
