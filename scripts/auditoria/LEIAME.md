# Auditores das interfaces

Conferem se uma tela segue a marca, funciona para todo mundo e abre depressa. Node 22, com os sistemas ao lado de `brand/`.

```bash
npm ci --prefix scripts/auditoria                               # uma vez
node scripts/auditoria/tudo.mjs --app membro                    # os três, um depois do outro
node scripts/auditoria/tudo.mjs --app membro --base ultima      # só falha no que é novo
node scripts/auditoria/tudo.mjs --app projects --rotas /p/EQUIO --capturas /tmp/telas
```

| Script | Confere | O que significa cada código |
|---|---|---|
| `marca.mjs` | cor, letra, forma, blocos e texto, no código e, com `--telas`, na tela aberta | `--regras` |
| `acesso.mjs` | contraste, nomes, teclado, toque, letra a 200%, movimento; abre também busca, menus e janelas | `--verificacoes` |
| `carga.mjs` | quanto cada tela baixa, por arquivo, e em quanto tempo aparece | `--medidas` |

Todos aceitam `--json`, `--base`, `--rotas`, `--todas` e `--raiz`, e saem com 1 quando há falha. Sugestão não derruba. Sem `--todas`, abrem as telas marcadas `principal`, de um a cinco minutos ao todo.

- **Regra nova ou exceção:** `regras.json`. Os raios são lidos de `_biblioteca/fonte/10-tokens.css`.
- **Palavra nova:** `membro/_3.0/TEXTOS.md`, `regras.json` e `membro/testes/textos.mjs`, que falha se os dois divergirem.
- **Tela, janela ou menu novo:** `apps/<sistema>/rotas.json`. O que não está lá não é aberto.
- **Metas de peso e tempo:** `apps/<sistema>/orcamento.json`.
- **Exceção numa linha:** `/* auditar: ok, <motivo> */`. Sem motivo, vira desvio.
- **Exceção numa tela, só no acesso:** em `rotas.json`, `{ "rota": "/controle.html", "aceitos": { "A10": "<motivo>" } }`. Vale para aquela verificação naquela tela, sem motivo não vale, e o relatório sempre a escreve. É decisão de quem responde pelo sistema.
- **Linha de base:** `sistema-visual/auditoria/base-AAAA-MM-DD.json`, de todos, ou `base-<sistema>-AAAA-MM-DD.json`, de um. `--base ultima` usa a mais recente que tem o sistema; sem nenhuma, tudo conta. Refaça com `tudo.mjs --app membro --app projects --sair <caminho sem extensão>` quando os números caírem, nunca para deixar passar um desvio.

Mudou uma regra? `npm test --prefix scripts/auditoria`: cada uma tem um caso certo e um errado.

## Sistema novo

Com o repositório ao lado de `brand/`, ou numa pasta ao lado (`../organizacao/docs`), na pasta `brand`:

| Sistema | Comando | Endereço | Dados de mentira |
|---|---|---|---|
| Docs | `node scripts/preparar-sistema.mjs ../docs --nome Docs` | caminho, app em `web/` | já vêm do código |
| Studio | `node scripts/preparar-sistema.mjs ../studio --nome Studio` | `#` | no build, `npx vite build --mode teste` |
| Broadcast | `node scripts/preparar-sistema.mjs ../broadcast-software --id broadcast --nome Broadcast --ui src/nro-ui` | páginas, app em `web/`, só escuro | `web/mock/server.mjs`, que `testes/preparar.mjs` sobe |

1. **Instale.** O comando leva a biblioteca (e a camada React, se o `package.json` tem `react`), as skills e os agentes; cria a ficha em `apps/<id>/`, `tema.js`, `antigo.css` para quem ainda tem `ds/` e, sem `testes.yml`, o fluxo do GitHub. Não troca nada que já exista. Pasta vazia ganha uma casca com duas telas. No fim, ele imprime os passos 2 a 5 com os nomes de arquivo do sistema.
2. **Ligue.** No `<head>`: `tema.js`, `nro-ui.css`, `antigo.css` se houver, `nro-ui.js`. As folhas de `ds/` e o script de tema de antes saem. O celular do Broadcast só serve `/`, `/estudio`, `/app` e `/marca`: lá a biblioteca fica em `src/nro-ui` e entra por `import`, e o tema vai escrito na página.
3. **Ponha o CSS do sistema em `@layer telas { }`.** CSS fora de camada vence a biblioteca inteira. Com Tailwind, só as regras soltas: `@import`, `@theme`, `@custom-variant` e os `@layer` que já existem ficam. Um `* { margin:0; padding:0 }` sai: na camada, ele zera o espaço dos blocos.
4. **Confira a ficha.** `app.json`: a pasta servida, o endereço, o que fica fora; em `pecas`, o que é arte (tarja, publicação, PDF). Em `deLonge`, as folhas de TV e painel de parede, onde a letra acompanha a tela. `rotas.json`: as telas, até 12 principais, uma de cada rota que pede valor, e as janelas. `orcamento.json`: as metas de peso, as mesmas dos outros.
5. **Dê a sessão.** Se há `testes/preparar.mjs`, complete com a conta e os dados, só com nomes inventados. O `acesso.mjs` acusa quando só o login aparece.
6. **Meça antes de mudar as telas**, e guarde como linha de base:

```bash
npm ci --prefix scripts/auditoria
node scripts/auditoria/tudo.mjs --app docs --capturas /tmp/telas --sair sistema-visual/auditoria/base-docs-AAAA-MM-DD
```

7. **Mude tela por tela**, com as skills `nro-interface` e `nro-escrever`, e feche cada uma com `--base ultima`. Quando os números caírem, refaça a base.
8. **Mande os dois repositórios, o `brand` antes.** A ficha e a linha de base ficam nele: o fluxo do sistema só passa depois que elas chegam à `main` de lá.

`node scripts/preparar-sistema.mjs ../docs --check` diz o que falta. Daí em diante, `distribuir-biblioteca.mjs` e `levar-skills.mjs`, sem argumento, já incluem o sistema.
