# Studio

`matheusmarcondes1/studio`, no ar em `studio.neurodynamics.dev`, versão 1.6.0. Vite 5 e TypeScript, sem React, com três módulos grandes que vieram do SOMA. Mesma conta e **mesmo banco** do portal, em produção. Leia `README.md` e `PLANO.md` do repositório.

As telas de números e a casca estão prontas, com os gráficos em barrinhas. Faltam os três módulos que vieram do SOMA: publicação, banco de imagens e criador. O portal já migrou os dois primeiros, e [studio-no-portal.md](studio-no-portal.md) mostra onde: **copie o desenho de lá**.

![Início, com o caminho da ideia à publicação](telas/studio-inicio.webp)

## Aplicar

Em `brand`, com o Studio clonado ao lado. O patch vale sobre `b92e49c`.

```bash
git -C ../studio apply "$PWD/sistema-visual/passagem/partida/studio.patch"
```

```bash
cp -r sistema-visual/passagem/partida/studio-auditoria scripts/auditoria/apps/studio
```

```bash
node scripts/preparar-sistema.mjs ../studio --nome Studio
```

```bash
npm ci --prefix ../studio
```

O patch não leva a biblioteca (`public/ui`), as skills nem o workflow: quem os põe é o `preparar-sistema`. A pasta `scripts/auditoria/apps/studio` entra num commit de `brand`.

O patch se apresenta como **1.10.0**, porque `feat/mesa-editorial` já usa 1.7.0 e 1.8.0, e a 1.9.0 é a tela Interações. Se ela não entrar antes, mude o número em `package.json`, `package-lock.json`, `src/config.ts` e `src/versoes.ts`.

## Ver sem conta nem banco

```bash
cd ../studio && node ../brand/sistema-visual/passagem/partida/studio-vitrine.mjs ../studio-vitrine
```

Gera páginas soltas, que abrem em qualquer servidor de arquivos, com as telas de verdade e dados inventados.

## Como ficou

| Tela | O que tem |
|---|---|
| **Início** | Um sinóptico: ideias, produção, aprovação, pronta para publicar e a conta no Instagram, um traço por publicação. Abaixo, seguidores, alcance, engajamento num mostrador, o último post, os próximos 7 dias numa régua de horas e o que saiu no prazo nos últimos 30 |
| **Quadro** | Quatro contagens em régua e, em cada coluna, um traço por cartão na cor do pilar. O menu leva a contagem do que espera a pessoa |
| **Analytics** | Nove indicadores contra a meta, com a série de cada um; o melhor pilar, formato, dia e horário contra a média; barras por pilar e formato; o relógio de 24 horas; seguidores por dia; idade e cidade; os melhores posts |
| **Publicados** | Alcance por post, e em cada cartão as quatro medidas em régua, na escala do maior |
| **Interações** | O mês num calendário, com o raio de cada dia na medida das interações, cada tipo com o seu peso; o relatório do dia, ao clicar; a semana hora a hora, com a hora em que cada post saiu; as curtidas por minuto nas primeiras 12 horas |
| **Prévia do feed, Integrações** | A grade com o que está programado; o estado de cada conta e de cada execução |

![Analytics e publicados](telas/studio-dados.webp)

![Interações: o mês, a semana e as primeiras 12 horas](telas/studio-interacoes.webp)

![Interações: o relatório de um dia](telas/studio-relatorio-do-dia.webp)

![A análise de um indicador: alcance, prazo e engajamento do último post](telas/studio-metas.webp)

![Quadro e prévia do feed](telas/studio-quadro-e-feed.webp)

![Tema claro](telas/studio-claro.webp)

![Celular](telas/studio-celular.webp)

Todo gráfico tem o número escrito, a dica ao passar o ponteiro ou com as setas do teclado, e "Ver os números", que abre a tabela. As funções estão em `src/graficos/graficos.ts`, sobre `UI.barrinhas`.

Regras que os números seguem:

- post sem pilar aparece nas barras, mas não disputa "melhor pilar" nem entra na média;
- com um só valor, a tela diz "sem outro para comparar", em vez de uma porcentagem;
- **cor por formato**, sempre com o nome por perto: azul é imagem, amarelo é carrossel, rosa é reels, lilás é stories; vídeo no feed e o que não é do Instagram ficam neutros. Estão em `src/instagram/formatos.ts` e em `--fmt-*` (`src/estilos/graficos.css`), medidas nos dois temas para quem não distingue todas as cores;
- no calendário de Interações não há número escrito: ele está na dica, no leitor de tela, na tabela e no relatório do dia;
- a hora de cada interação só existe nas primeiras 48 horas do post, com leitura de hora em hora. Depois disso a leitura é diária, e a tela diz quanto ficou "sem hora";
- a agenda do relatório traz só o que a equipe toda vê: nem evento de convidados, nem cancelado, nem marco pessoal;
- conta de coisas (publicações, posts) é um traço por coisa, com no mínimo 12 casas; medida grande é régua contínua.

## Satisfação e tendência

Cada indicador do Início, de Interações, do Analytics e da barra do Calendário tem um rosto ao lado: verde e satisfeito na meta, vermelho e insatisfeito abaixo dela. A seta é outra medida: subiu ou caiu desde o período anterior. O rosto abre a análise numa folha.

| Regra | Como é |
|---|---|
| **Meta** | A mediana dos períodos do mesmo tamanho nos 12 meses anteriores, sem o atual. Igual ou acima é verde. Zero nunca é verde |
| **Pouco histórico** | Com 2 períodos já há meta, e a análise diz quantos são. Com menos, o rosto fica neutro |
| **O que se compara** | O número escrito, arredondado como aparece: 4,3% contra 4,3% está na meta |
| **Último post** | Contra os outros posts, cada um lido no mesmo tempo no ar |
| **Dia, semana e mês** | O dia, contra o mesmo dia da semana; a semana e o mês, até o mesmo dia |
| **No prazo** | O que saiu no dia marcado ou até 2 horas da hora marcada. O que venceu sem sair conta contra, mesmo remarcado depois |
| **Alcance e contas engajadas** | O total da Meta contra o total da Meta. Onde ele não existe, a soma dos dias contra a soma dos dias, e a tela avisa |
| **Outra base** | 90 dias, período anterior, um ano antes, melhor período e, no post, o formato dele. Muda o rosto só dentro da análise |
| **Destaques** | Cada frase tem uma amostra mínima e um teste. Sem amostra, não aparece. Nenhuma diz causa |

Três situações para conferir ao mexer: **sem conta do Instagram**, ficam só No prazo e Posts por semana, que vêm do Studio; **sem histórico**, os rostos são neutros; **sem a migração**, as telas ficam como na 1.9.0.

O código está em `src/instagram/metas.ts` (as contas, sem tela) e `src/telas/satisfacao.ts` (o rosto e a folha).

**Proposta para a biblioteca:** o rosto e a linha de meta servem a qualquer sistema com indicador. Se o Projects ou o portal precisarem, suba os dois para a NRO UI (`UI.rosto`, `NRO.analise`) em vez de copiar. Hoje são do Studio, e o auditor de marca acusa os dois desenhos como ícone fora da biblioteca.

## O que já está feito

1. **Instalação.** `tema.js`, `nro-ui.css`, `antigo.css` e `nro-ui.js` no `index.html`; as folhas do Studio em camadas (`src/estilos/index.css`). O zoom com os dedos foi liberado.
2. **Casca** (`src/nucleo/casca.ts`): menu, plataformas, busca, conta e tema da biblioteca. O título da aba muda com a tela.
3. **`soma.js`**: `cabecalho`, janela, confirmação, recado e etiqueta desenham com a biblioteca, com os mesmos nomes. O (i) entra por `cabecalho({ info })`.
4. **Início, analytics, publicados, feed e integrações**, refeitos.
5. **Interações** (`src/telas/interacoes.ts` e `interacoes-dia.ts`, contas puras em `src/instagram/interacoes.ts`). Pede a migração `db/studio-1.9.0_interacoes.sql`; sem ela, a tela diz qual falta e o resto do Studio segue igual.
6. **Satisfação e tendência** (seção acima). Pede a migração `db/studio-1.10.0_tendencias.sql` e a Edge Function `studio-instagram` publicada de novo.
7. **Quadro e calendário** só com a organização nova por cima do módulo antigo. A escala de letras, os cantos e o contraste dos três módulos antigos já usam os valores da biblioteca.

## O que falta, na ordem

1. **`mod-studio.js`** (1103 linhas): quadro, calendário, ideias, publicação e configurações com `NRO.quadro`, `NRO.calendario`, `UI.campo` e `NRO.folha`. Toque: calendário e configurações ainda têm alvos menores que 44 px no celular.
2. **`mod-fotos.js`** (705) e **`banco.ts`** (631): o banco de imagens. O auditor acusa um botão dentro de outro em `.ft-cartao`, na avaliação.
3. **`revisao.ts`, `fora.ts`, `publicacao-ig.ts`**: usam os blocos por meio de `soma.js`; troque pelas chamadas da biblioteca.
4. **O criador de peças** (`mod-criador.js`, 3175) por último, e só a interface em volta. Ver abaixo.
5. **Carga.** A folha da abertura tem 85 kB, para uma meta de 50, porque `antigo.css` e `soma-base.css` ainda descem inteiros: some quando os módulos saírem. `mod-criador.js` tem 56 kB, para 30: divida por etapa. As logos do criador são PNG grandes: 291 kB na abertura de `/criar`.

`membro/_3.0/ONDA2.md` descreve o vocabulário e a forma de cada tipo de tela em JavaScript sem React.

## Situação medida em 27/12

Num clone limpo, com o caminho acima: tipos e build passam, 120 testes de unidade e 535 verificações de navegador. No banco, 357, das quais 55 da migração 1.9.0 e 58 da 1.10.0.

| Auditor | Antes | Agora |
|---|---|---|
| Marca | 759 desvios, 78 que impedem | 538, nenhum que impeça. Quatro em cada cinco nos dois módulos antigos e na folha que veio com eles |
| Acesso | | Contraste, nome, teclado e movimento com 10, também no relatório do dia e na análise. Falta toque no calendário, nas configurações e no criador |
| Carga | | Pedidos, velocidade e estabilidade com 10. Fora da meta, o que está no item 5 |

O banco falso agora responde cada leitura do Instagram numa tarefa própria, como a rede. Antes respondia tudo de uma vez, e isso escondia um pulo no Início enquanto os números chegavam, já corrigido.

Mudança nos testes, para revisar: em `fotos.mjs`, `studio.mjs` e `studio-artes.mjs`, de `testes/soma`, a espera pelo menu passou de "visível" a "presente", porque no celular ele agora é uma gaveta fechada. Nenhuma verificação saiu.

## O criador de peças

Do começo até a função `crPaginaCriar` está o motor que desenha a arte publicada, com 26 modelos. **Nenhum pixel muda.** A prova compara as peças do Studio de antes com as de agora, uma a uma, por hash. Rode a cada mudança no arquivo ou nas fontes, com um clone intocado ao lado:

```bash
git -C ../studio worktree add ../studio-antes b92e49c
```

```bash
npm ci --prefix ../studio-antes
```

```bash
(cd ../studio-antes && npx vite build --mode teste); (cd ../studio && npx vite build --mode teste)
```

```bash
cd ../studio && node ../brand/sistema-visual/passagem/partida/studio-pecas-iguais.mjs ../studio-antes .
```

Com o patch, 263 de 263 saem iguais. Usa a internet, para as fontes que a versão de antes carrega.

**Cuidado com o peso da letra.** Antes, a página só tinha o Archivo em 500, 600 e 700, e um pedido de 400 no canvas saía em 500. A biblioteca tem o 400 de verdade, e o crédito da foto ficou mais fino em 72 peças até o código pedir 500. Peso novo no canvas pede a prova.

As cores de tema e de acento do canvas são conteúdo da peça e ficam fixas. Os textos de exemplo dos modelos também são conteúdo. O arquivo que se dá a uma IA (`crREADME`) entra na mesma conferência.

Pendências de acesso, medidas: no celular, os acentos têm 28 px, os temas 42 e a chave "Área segura" 20.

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

- `npm test` faz o build falso e roda 15 arquivos, 535 verificações. Leva alguns minutos. `node testes/rodar.mjs casca legado` roda só alguns.
- `npx vitest run` roda os 120 de unidade.
- O build falso sai em `dist-teste`, com `testes/stub-supabase.js` no lugar do banco. As publicações que existem nele são `POST-2` a `POST-6`; `POST-14` cai em "não encontrada". As situações sem conta, sem histórico e sem migração se escolhem em `window.__teste`: `semInstagram`, `semHistorico`, `semMetas`.
- **`npm run dev` usa o banco de verdade.** Trabalhe pelo build de teste.

## Banco

As tabelas `studio_*`, `fotos` e `foto_temas` são as mesmas do portal. Escrita de publicação e foto só por função do banco. As regras de aprovação moram lá, e a tela só antecipa o que o banco responde. Migração nova: `db/studio-<versão>_<assunto>.sql`, testada com `bash db/testes/rodar.sh`, nunca aplicada por agente.

Para pôr a 1.10.0 no ar, nesta ordem:

1. Aplicar `db/studio-1.10.0_tendencias.sql`. Só acrescenta: quatro colunas em `studio_integracoes` e funções de leitura.
2. Publicar de novo a Edge Function `studio-instagram`. Sem a migração, ela segue lendo só o dia, como antes.
3. Publicar o site.

O passado chega aos poucos: a cada execução do relógio, até 30 dias da conta e 50 posts, começando pelos buracos recentes. A Meta guarda 90 dias das métricas da conta e 2 anos das de post; o que passou disso não volta. Por isso a meta de 12 meses se completa com o uso, e a análise diz de quando é o histórico. Os limites da Meta, com as fontes, estão no `README.md` da função.

## Entrada única

Em duas etapas. O Studio já está em `destinos` do `nro-sso`.

**Agora**, sem mudar nada para quem usa:

1. Copiar `nro-sso.js` e `nro-sso.mjs` de `membro/sso/` e `nro-sso.d.mts` do Projects para `src/sso/`.
2. Subir `@supabase/supabase-js` para 2.120.0.
3. Em `src/nucleo/estado.ts:68`, criar o cliente com `NROSSO.cliente({ url, chave, modo:'local', fluxo:'implicit', criarCliente:createClient })`.
4. Em `src/nucleo/casca.ts:353`, `signOut({ scope:'local' })`: hoje, sair do Studio encerra os outros aparelhos da pessoa.

**Só quando a sessão única estiver ligada em produção** (`SSO.md`, passo 9): `NROSSO.iniciar` com `modo:'cookie'`, `exigirSessao()` em `boot()` e fim do formulário próprio. Antes disso, `exigirSessao()` e `irParaEntrada()` deixariam a pessoa indo e voltando entre os dois endereços.

## Branches abertas

| Branch | O que é | O que fazer |
|---|---|---|
| `feat/mesa-editorial` | 1.8.0: campanhas, pautas e entregas por canal, com migração. Mexe em 16 arquivos de código, entre eles `mod-studio.js`, `mod-criador.js` e `casca.ts` | **Pergunte antes de começar.** Se for entrar, aplique o patch depois dela, com `git apply --3way`. Ensaiado sobre `6b42e38`: 9 conflitos pequenos em 7 arquivos, quatro deles só do número da versão. Os outros são `casca.ts`, `inicio.ts` (2) e `integracoes.ts` |
| `design/fundacao-identidade-v1` ([PR 3](https://github.com/matheusmarcondes1/studio/pull/3)) | NRO Serif na interface | Não use como base |
