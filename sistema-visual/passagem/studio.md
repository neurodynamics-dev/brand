# Studio

`matheusmarcondes1/studio`, no ar em `studio.neurodynamics.dev`, versão 1.6.0. Vite 5 e TypeScript, sem React, com três módulos grandes que vieram do SOMA. Mesma conta e **mesmo banco** do portal, em produção. Leia `README.md` e `PLANO.md` do repositório.

Não há ponto de partida em código. Em troca, o portal tem as mesmas telas já migradas, e [studio-no-portal.md](studio-no-portal.md) mostra onde: **copie o desenho de lá**.

## Situação medida em 27/12

17 telas, em 1440 e em 390 px. Nenhuma estoura a largura e nenhuma dá erro.

| Problema | Onde |
|---|---|
| Alvos com menos de 36 px | calendário (67 de 86), criador (66 de 110), ideias (34 de 68), configurações (25 de 48) |
| Rótulo em caixa alta acima do título | `mod-criador.js` (8), `soma.js` (3), `pacote.ts` (1) |
| Synapse como botão principal em quase toda tela | troque por Cortex; Synapse só em "Aprovar" e "Publicar" |
| Mancha de luz no fundo, navegação repetida, descrição da própria tela | casca e início |
| Zoom bloqueado | `index.html:5`, `user-scalable=no`: libere, com fonte de 16 px nos campos |
| Título da aba igual em todas as telas | `casca.ts` |

## Ordem de trabalho

1. **Instale** com `preparar-sistema.mjs`. Em `index.html`, `tema.js`, `nro-ui.css`, `antigo.css` e `nro-ui.js` entram no lugar das folhas de `ds/`. `soma-base.css` vai para a camada `antigo`; `studio.css`, para `telas`. Apague o `* { margin:0; padding:0 }` de `soma-base.css`.
2. **Casca** (`src/nucleo/casca.ts`, 465 linhas). Menu, busca, plataformas, conta e tema com `NRO.*` e as classes `n-*`. O modelo é `membro/index.html` e `membro/nucleo/menu.js`. Os itens de baixo no celular são cinco, no máximo.
3. **`soma.js`** (790 linhas) é cópia das utilidades antigas do portal. Troque as que desenham (`cabecalho`, `ibtn`, `abreModal`, `confirma`, `toast`, `chip`) por funções de mesmo nome sobre `UI.*` e `NRO.*`. Isso muda quase todas as telas de uma vez.
4. **Telas novas**, em TypeScript, nesta ordem: `inicio.ts` 166, `publicados.ts` 124, `analytics.ts` 95, `feed.ts` 58, `integracoes.ts` 124, `revisao.ts` 200, `fora.ts` 97, `publicacao-ig.ts` 103, `banco.ts` 631. Gráficos com `--serie-1..6`, com legenda e tabela.
5. **`mod-studio.js`** (1099) e **`mod-fotos.js`** (705): quadro, calendário, ideias, publicação, configurações e banco de imagens. O portal já fez: `NRO.quadro`, `NRO.calendario`, `UI.campo`, `NRO.folha`.
6. **O criador de peças** (`mod-criador.js`, 3175) por último, e só a interface em volta. Ver abaixo.

`membro/_3.0/ONDA2.md` descreve o vocabulário e a forma de cada tipo de tela em JavaScript sem React.

## O criador de peças

Do começo até a função `crPaginaCriar` está o motor que desenha a arte publicada, com 26 modelos. **Nenhum pixel muda.** No portal, a prova é `REF=<commit> node testes/pecas-iguais.mjs`, que compara 289 saídas por hash. Leve esse teste para `testes/soma/` antes de tocar no arquivo.

As cores de tema e de acento do canvas são conteúdo da peça e ficam fixas. Os textos de exemplo dos modelos também são conteúdo. O arquivo que se dá a uma IA (`crREADME`) entra na mesma conferência.

Pendências de acesso, medidas: a lâmina tem `aria-label="Lâmina 1"` diferente do texto à vista; no celular, os acentos têm 28 px, os temas 42 e a chave "Área segura" 20.

O portal também não migrou o criador. Faça aqui, e não lá: ver "Qual Studio vale".

## Qual Studio vale

O portal ainda carrega um Studio próprio (`nucleo/rotas.js`, `menu.js`, `modulos.js`, `mod-studio*.js`, `mod-criador.js`, `mod-fotos.js`). Os PRs [72](https://github.com/neurodynamics-dev/membro/pull/72) e [77](https://github.com/neurodynamics-dev/membro/pull/77) o tiram e redirecionam os endereços. Assumimos que o canônico é este repositório. Só depois que ele estiver na linguagem nova e no ar, o do portal sai. Não apague nada do portal antes disso.

## Testar

```bash
npm test
```

```bash
npx vite build --mode teste
```

- `npm test` faz o build falso e roda 13 arquivos, 386 verificações. Leva alguns minutos. `node testes/rodar.mjs casca legado` roda só alguns.
- O build falso sai em `dist-teste`, com `testes/stub-supabase.js` no lugar do banco. As publicações que existem nele são `POST-2` a `POST-6`; `POST-14` cai em "não encontrada".
- **`npm run dev` usa o banco de verdade.** Trabalhe pelo build de teste.

## Banco

As tabelas `studio_*`, `fotos` e `foto_temas` são as mesmas do portal. Escrita de publicação e foto só por função do banco. As regras de aprovação moram lá, e a tela só antecipa o que o banco responde. Migração nova: `db/studio-<versão>_<assunto>.sql`, testada com `bash db/testes/rodar.sh`, nunca aplicada por agente.

## Entrada única

Em duas etapas. O Studio já está em `destinos` do `nro-sso`.

**Agora**, sem mudar nada para quem usa:

1. Copiar `nro-sso.js` e `nro-sso.mjs` de `membro/sso/` e `nro-sso.d.mts` do Projects para `src/sso/`.
2. Subir `@supabase/supabase-js` para 2.120.0.
3. Em `src/nucleo/estado.ts:68`, criar o cliente com `NROSSO.cliente({ url, chave, modo:'local', fluxo:'implicit', criarCliente:createClient })`.
4. Em `src/nucleo/casca.ts:390`, `signOut({ scope:'local' })`: hoje, sair do Studio encerra os outros aparelhos da pessoa.

**Só quando a sessão única estiver ligada em produção** (`SSO.md`, passo 9): `NROSSO.iniciar` com `modo:'cookie'`, `exigirSessao()` em `boot()` e fim do formulário próprio. Antes disso, `exigirSessao()` e `irParaEntrada()` deixariam a pessoa indo e voltando entre os dois endereços.

## Branches abertas

| Branch | O que é | O que fazer |
|---|---|---|
| `feat/mesa-editorial` | 1.8.0: campanhas, pautas e entregas por canal, com migração. Mexe em 16 arquivos de código, entre eles `mod-studio.js`, `mod-criador.js` e `casca.ts` | **Pergunte antes de começar.** Se for entrar, comece depois dela, ou a migração visual terá de ser refeita |
| `design/fundacao-identidade-v1` ([PR 3](https://github.com/matheusmarcondes1/studio/pull/3)) | NRO Serif na interface | Não use como base |
