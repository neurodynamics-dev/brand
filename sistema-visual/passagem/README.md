# Passagem: Broadcast, Docs e Studio

Instruções para os times que vão levar o sistema visual da NeuroDynamics aos três sistemas que faltam. Escrito em 27/12/2026, para quem não acompanhou o trabalho.

| Sistema | Repositório | Guia | Ponto de partida |
|---|---|---|---|
| Docs | `neurodynamics-dev/docs` | [docs.md](docs.md) | [partida/docs.patch](partida/docs.patch): casca, blocos e o mapa das change requests prontos |
| Broadcast | `matheusmarcondes1/broadcast-software` | [broadcast.md](broadcast.md) | [partida/broadcast.patch](partida/broadcast.patch): todas as telas prontas, com a mesa em painel sinóptico e uma vitrine navegável. Falta provar com um celular de verdade |
| Studio | `matheusmarcondes1/studio` | [studio.md](studio.md) | [partida/studio.patch](partida/studio.patch): casca, início, analytics, interações, publicados, feed e integrações prontos, com os gráficos novos e a satisfação em cada indicador. Falta a interface dos três módulos que vieram do SOMA |
| SOMA e Projects | `neurodynamics-dev/membro` e `projects` | `membro/_3.0/PASSAGEM.md` | branch `claude/funny-feynman-iqlw6c` |

Um time por sistema. Os três podem correr ao mesmo tempo: não dividem arquivo, a não ser a biblioteca, em `brand/_biblioteca`.

## O objetivo

Todos os sistemas internos com a mesma linguagem, os mesmos blocos e a mesma conta, como partes de um lugar só. O SOMA reúne pessoas, acessos, solicitações, contas, senhas e aprovações. Projects, Docs, Studio e Broadcast são as plataformas dedicadas, no mesmo ecossistema.

A biblioteca chama NRO UI e mora em [`_biblioteca`](../../_biblioteca/LEIAME.md). Tela nova se monta com ela. O que faltar e servir a mais de um sistema entra nela.

## Começar

1. Clone o sistema ao lado de `brand`, e fique em `brand` na branch `claude/funny-feynman-iqlw6c`, enquanto o [PR 37](https://github.com/neurodynamics-dev/brand/pull/37) não for juntado.
2. Aplique o ponto de partida **antes** de instalar a biblioteca, porque os dois criam alguns dos mesmos arquivos:

```bash
git -C ../docs apply "$PWD/sistema-visual/passagem/partida/docs.patch"
```

```bash
git -C ../broadcast-software apply "$PWD/sistema-visual/passagem/partida/broadcast.patch"
```

```bash
git -C ../studio apply "$PWD/sistema-visual/passagem/partida/studio.patch"
```

3. Instale a biblioteca, as skills e os auditores. O comando não troca nada que já exista:

```bash
node scripts/preparar-sistema.mjs ../docs --nome Docs
```

```bash
node scripts/preparar-sistema.mjs ../broadcast-software --id broadcast --nome Broadcast --ui src/nro-ui
```

```bash
node scripts/preparar-sistema.mjs ../studio --nome Studio
```

   O Broadcast e o Studio pedem uma cópia a mais entre os passos 2 e 3, a ficha dos auditores: os comandos estão em [broadcast.md](broadcast.md) e em [studio.md](studio.md), "Aplicar".

4. Meça antes de mudar qualquer tela e guarde a medida como linha de base. O comando está no fim da saída do passo 3 e em [`scripts/auditoria/LEIAME.md`](../../scripts/auditoria/LEIAME.md), "Sistema novo".

Este caminho foi ensaiado em clones limpos em 27/12: Docs em `aed943d` (tipos, 70 testes e build passam), Broadcast em `8e1a7e2` (tipos, os dois builds e a vitrine passam), Studio em `b92e49c` (tipos, build, 55 testes e 386 verificações passam). Se a `main` andou, confira o patch com `git apply --check` e aplique com `--3way`.

**Acesso.** Os três repositórios se leem sem credencial. Para enviar, a sessão precisa anexá-los com escrita (`add_repo` com `access: "push"`). Broadcast e Studio estão na conta pessoal de quem coordena, e não na organização.

## Decisões já tomadas

São de quem coordena o projeto, na ordem em que vieram. A mais nova vale mais. Não reabra.

1. **Letra.** Instrument Sans no texto e Archivo nos títulos. A NRO Serif não entra em interface, nem como título de entrada.
2. **Synapse** só em destaque: confirmar, a contagem do que é da pessoa, o que está no ar. A ação principal comum é Cortex.
3. **Cada informação com começo e fim visíveis.** Superfícies claras sobre um fundo, com espaço entre elas. A queixa que originou isto: "é difícil notar onde uma informação começa e onde ela acaba".
4. **Mudança sem ruptura.** A paleta e os traços da Neuro continuam; o que muda é a organização.
5. **Cantos pequenos e poucas pílulas.** Pílula só em seleção de múltiplas opções, como grupos de acesso. Estado e etiqueta têm canto pequeno.
6. **Sem desenho de pulso** e sem ilustração na entrada.
7. **Avisos e widgets podem ter pintura** (`NRO.pinturas`), e as pendências da pessoa vêm primeiro.
8. **Textos** pelo contrato [`TEXTOS.md`](https://github.com/neurodynamics-dev/membro/blob/claude/funny-feynman-iqlw6c/_3.0/TEXTOS.md): "Solicitar acesso", e não "Pedir um acesso"; "Quadro de atividades", e não "O quadro de atividades". Frase que não muda o que a pessoa faz sai; a que muda e não se vê vai no (i).
9. **Change requests do Docs como um mapa vivo de ramos.** Pronto, no ponto de partida.
10. **Dado de medida vira gráfico, com o número ao lado.** Transmissão, temperatura, microfone, bateria, processador, disco e rede no Broadcast; alcance, seguidores e filas no Studio. O gráfico repete o número, e não o substitui.
11. **Barrinhas.** O gráfico da casa é feito de traços, como na marca de antes: `UI.barrinhas`, em quatro formas. Onde a coisa tem um caminho, da câmera ao ar ou da ideia à publicação, a tela é um painel sinóptico.
12. **O zoom com os dedos fica bloqueado no controle do Broadcast**, e só ali. O motivo está na ficha dos auditores.

## Como a biblioteca funciona

| Peça | O que é |
|---|---|
| `nro-ui.css` | tokens e blocos, em camadas: `base, antigo, tokens, blocos, padroes, casca, telas, utilidades` |
| `nro-ui.js` | `UI.*` devolve HTML; `NRO.*` faz acontecer (menu, janela, folha, busca, quadro, calendário, tabela, tema) |
| `react/` | os mesmos blocos em componentes: `Casca`, `Cabecalho`, `Secao`, `Abas`, `Campo`, `Escolha`, `Janela`, `Folha`, `Item`, `Estado`, `Nota`, `Widget`, `MapaDeRamos` e outros |

O jeito de migrar sem quebrar, provado no SOMA, no Projects e no Docs:

1. **O CSS de antes desce para a camada `antigo`.** Ele continua valendo onde a biblioteca não diz nada, e perde onde ela diz. Nenhuma tela quebra no primeiro dia.
2. **O CSS do sistema vai para a camada `telas`.** CSS fora de camada vence a biblioteca inteira: é o erro mais comum.
3. **Os componentes de antes viram uma capa fina** sobre os da biblioteca, com os mesmos nomes. As telas não mudam e já aparecem novas.
4. **Tela por tela**, troque a capa pelos blocos, reveja a organização e os textos, e apague o CSS que sobrou.
5. Quando a última tela sair, apague a capa, `antigo.css` e a cópia de `ds/`.

Regras da biblioteca:

- `ui/`, `src/nro-ui/` e `src/nro/` são cópias. Não se editam no sistema: mude `_biblioteca/fonte` ou `_biblioteca/react` e rode `node scripts/distribuir-biblioteca.mjs`.
- Sem argumento, `distribuir-biblioteca.mjs` e `levar-skills.mjs` gravam em **todos** os sistemas com ficha que estiverem ao lado. Para um só, diga a pasta: `node scripts/distribuir-biblioteca.mjs ../docs`.
- `UI.*` escapa o que recebe. Texto de fora nunca entra por HTML montado à mão.
- O mínimo é Safari 17, Chrome 114 e Firefox 125, por causa de `popover`.
- Sistema de um tema só escreve `data-tema="escuro" data-tema-fixo="escuro"` no `<html>`. Sem `data-tema-fixo`, vale a escolha da pessoa, que nasce clara.
- `UI.tabela` precisa de `nomeDe`.
- Em `onclick` e `oninput` escritos no HTML, `dir`, `name`, `title`, `form` e `value` são propriedades do elemento, e não as suas variáveis.

Para ver tudo desenhado: a página viva `#/interface`, no SOMA.

## Uma tela está pronta quando

- [ ] é feita só de blocos da biblioteca, e o CSS próprio está na camada `telas`;
- [ ] o título é o nome da coisa, e nenhuma frase descreve a própria tela;
- [ ] tem os estados vazio, carregando, erro e sem permissão;
- [ ] funciona em 1440 e em 390 px, no claro e no escuro, com alvo de toque de 44 px;
- [ ] funciona só com o teclado, com foco visível, e a janela devolve o foco a quem a abriu;
- [ ] os três auditores passam com `--base ultima`;
- [ ] os testes que já existiam passam, sem afrouxar nenhum;
- [ ] alguém olhou a captura: script não vê desalinho, repetição nem sobra.

As skills `nro-interface`, `nro-escrever` e `nro-revisar-interface`, e os agentes `auditor-*` e `revisor-de-interface`, chegam com o passo 3 e guiam esse ciclo.

## Entrada única

O SOMA é a porta. A biblioteca `membro/sso/nro-sso.js` (e `.mjs`) lê a sessão compartilhada e leva à entrada quando não há uma. Está **desligada** (`modo: 'local'`) até a configuração em produção, descrita em [`SSO.md`](https://github.com/neurodynamics-dev/membro/blob/claude/funny-feynman-iqlw6c/_3.0/SSO.md), parte 9. Cada guia diz o que o sistema precisa fazer. Não construa outro login.

## Limites

- **Nada em produção sem autorização de quem coordena:** banco, funções, Cloudflare, e-mail, publicação e merge. Migração se escreve e se testa em PostgreSQL local.
- Os repositórios são públicos. Sem segredo, sem dado pessoal, só nomes inventados em teste e captura.
- Falha de segurança vai direto a quem coordena, nunca para um arquivo ou PR.
- Trabalhe na branch designada, abra o PR como rascunho e não junte.
- Nunca pule nem afrouxe um teste para passar.

## Ordem sugerida

1. **Docs.** É o mais adiantado e não toca produção: não tem login, e os dados são de demonstração.
2. **Studio.** As telas de números estão prontas; restam o quadro, o calendário, o banco de imagens e o criador. Mesmo banco do SOMA, então exige mais cuidado.
3. **Broadcast.** A interface está pronta; o que resta é prova com um celular de verdade e a mudança no aplicativo Android. Operação ao vivo: combine o dia da troca.

## Perguntas para quem coordena

Nenhuma impede de começar.

1. **Studio, qual vale?** O portal ainda tem um Studio próprio, já migrado, menos o criador. Dois PRs abertos ([72](https://github.com/neurodynamics-dev/membro/pull/72) e [77](https://github.com/neurodynamics-dev/membro/pull/77)) o tiram de lá. Assumimos que o canônico é o repositório `studio`.
2. **PRs `design/fundacao-identidade-v1`**, abertos nos três sistemas e em `brand`, `membro` e `projects`: usam a NRO Serif na interface, o que a decisão 1 contraria. Fechar?
3. **Studio, a mesa editorial entra antes?** `feat/mesa-editorial` leva o sistema à 1.8.0 e mexe em 16 dos mesmos arquivos. O patch já se apresenta como 1.9.0, contando que ela entre primeiro.

## O que não foi conferido

Safari, Firefox, iPhone e Android de verdade, leitor de tela, e a transmissão real do Broadcast. Tudo o que se afirma aqui foi visto no Chromium, com dados de demonstração.
