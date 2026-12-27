# Docs

`neurodynamics-dev/docs`, app em `web/`. React 19, Vite 8, TypeScript 7, TanStack Router e Query. Porta 5180. Sem login: tudo é demonstração (`SimuladaApi`). Antes de mexer, leia `CONCEITO.md` e `GLOSSARIO.md`: os termos de PLM ficam em inglês (Change Request, Change Order, Released, check-out, lock).

![Mapa das change requests](telas/docs-mapa.png)

## O que o ponto de partida já traz

- Casca, busca e menu da biblioteca, em `src/casca/`. Os lugares do menu estão em `lugares.ts`.
- `src/ui/base.tsx`, `sobreposicoes.tsx` e `dica.tsx` viraram capas: os nomes de antes, com os blocos por dentro. Todas as telas já aparecem novas.
- `public/antigo.css` e `src/estilos/index.css` põem `ds/` e `app.css` na camada `antigo`. `src/estilos/docs.css` é o que é só do Docs, na camada `telas`.
- `public/tema.js`: claro, escuro e do sistema, sem piscar.
- O **mapa das change requests** e a **triagem**, que não existia.

## O mapa das change requests

Pedido de quem coordena, com base [neste vídeo](https://x.com/tanbirdsgndev/status/2136158820384833981), que mostra um repositório como mapa vivo de quem está fazendo o quê.

| No desenho | No Docs |
|---|---|
| Tronco | o que está Released |
| Ramo | um Change Request e a Change Order que nasce dele, com a mesma cor do começo ao fim |
| Acima da linha do agora | o que espera decisão: triagem e assinatura. Tracejado, porque ainda não aconteceu |
| Linha do agora | a hora da sessão |
| Abaixo da linha | o histórico, com o rosto de quem fez sobre o ramo e o ato à direita |
| Nó cheio no tronco | o release |
| Nó com X | o pedido recusado, que termina sem entrar no tronco |
| Ponto cheio no ramo | há uma cópia de trabalho em check-out agora |

O cartão abre na própria linha, com itens afetados e a decisão. A assinatura de uma CO continua na página dela, porque pede a senha. Não há "desfazer": numa decisão de sistema controlado, a correção é outro registro.

| Arquivo | Papel |
|---|---|
| `brand/_biblioteca/react/ramos.tsx`, `fonte/blocos/ramos.css` | `MapaDeRamos`, que desenha. Serve a qualquer sistema |
| `src/dominio/mapa.ts` | `montarMapa`, pura: transforma pedidos e ordens em ramos, espera e histórico |
| `src/telas/MapaPedidos.tsx` | a tela e os cartões |
| `src/telas/Pedidos.tsx` | Mapa ou Lista. `?vista=lista` e `?sel=CR-0121` ficam no endereço |
| `src/api/DocsApi.ts` | `triarPedido`: aceitar abre a CO, juntar leva a uma CO em Draft, recusar pede motivo |
| `src/testes/mapa.test.ts` | 9 testes do mapa e da triagem |

**Falta nele:**

1. `CascadiaApi.triarPedido` responde "não implementado", como as outras escritas. Entra na etapa 1 de `ARQUITETURA.md`.
2. `montarMapa` lê o tipo do evento pelo texto ("fez check-in da..."). Quando a API real existir, dê um campo `tipo` a `Evento` e troque o `ler`.
3. Levar o mapa a `/mudancas/ordens`, no lugar da lista, e um mapa de um ramo só à página da CO. O bloco já aceita.
4. Com mais de uns dez ramos abertos, as faixas estreitam demais no celular. Defina o corte (só os da pessoa, por exemplo) com dados reais.

## Telas que faltam rever

As capas deram a aparência; falta a organização. Ordem sugerida:

| Tela | Linhas | O que fazer |
|---|---|---|
| `Inicio.tsx` | 321 | `Widget` e lista de pendências no topo. Hoje os rótulos vêm em caixa alta e o botão estica no celular |
| `Ordem.tsx` | 740 | Dividir em três arquivos. Assinaturas quebradas em duas linhas; "Análise de impacto" e "Cópias controladas" em caixa alta viram `Campo` ou `UI.pares` |
| `Acervo.tsx` e `ui/FilterBar.tsx` | 407 | Tabela da biblioteca; filtros como `Marcavel`. A lista de séries repete o menu lateral: fica uma |
| `Documento.tsx` | 613 | Cabeçalho com código, revisão e estado; "CÓPIA DE TRABALHO" e "ITENS RELACIONADOS" em caixa de frase; histórico com o mesmo desenho do mapa |
| `NovoPedido.tsx` | 287 | `UI.caminho` nas etapas. Hoje elas empilham no celular |
| `Midia.tsx` | 1499 | O maior. Dividir por rota antes de mexer |
| `Qualidade.tsx` | 389 | `Abas` e `Metrica`. As métricas passavam 9 px da largura em 390: conferir. Repete o menu lateral |
| `Exportar.tsx`, `Validar.tsx`, `Avisos.tsx`, `Projeto.tsx`, `Ordens.tsx`, `EmBreve.tsx` | 967 | Blocos diretos |
| `ui/grafos.tsx` | 510 | Os grafos de revisão e de fluxo: cores pelos tokens `--serie-1..6`; ver se `MapaDeRamos` substitui o de revisões |
| `ui/VisorPdf.tsx` | 149 | A barra com `BotaoIcone`; fundo e foco nos dois temas |

Em todas: `eyebrow` do `Cabecalho` sai quando repete o menu, e os ícones de `lucide-react` (12 arquivos) viram `<Ic n="..." />`. Depois disso, tire o `lucide-react` do `package.json`.

## Da capa para o bloco

| Capa em `src/ui` | Bloco em `src/nro` |
|---|---|
| `Pill`, `PillDef`, `PillEstado` | `Estado`, com `Info` ao lado quando há definição |
| tons `nominal`, `caution`, `critical`, `signal`, `idle` | `ok`, `atencao`, `erro`, `info`, `neutro` |
| `Alerta` | `Nota` |
| `Botao variante="solid, ghost, claro, danger"` | `Botao tipo="solid, ghost, ghost, perigo"`, e `confirma` para o ato que conclui |
| `SectionNav`, `Abas` | `Abas` |
| `Segmented` | `Recorte` |
| `Chip` | `Marcavel` |
| `Campo` | `Campo` |
| `Spec` | `UI.pares`, por `<Html>` |
| `Etapas` | `UI.caminho`, por `<Html>` |
| `Vazio`, `Esqueleto`, `ErroTela` | `Vazio`, `Esqueleto`, `Erro` |
| `Avatar` | `Retrato` |
| `Metrica`, `Barras` | `Metrica`, `Progresso` |
| `Cartao` | `Secao` |
| `Dialogo` | `Janela`, ou `Folha` para conteúdo longo |
| `useToast` | `avisar`, `falhou` |
| `Selecao` | `Escolha` |
| `Dica`, `Termo` | `Info` |

## Testar

```bash
npm test
```

```bash
npm run build
```

- Códigos que existem na demonstração: `NRO-PRO-015`, `NRO-PRO-004-2`, `CO-0042`, `CR-0121`. O relógio dela começa em 04/12/2026, 09:10.
- Em Conta, "Trocar pessoa" muda de sessão. Ana é da Qualidade e vê os botões de triagem; Carla, dona da CO-0042, vê o caso de quem só acompanha.
- O `tsconfig` é estrito (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`). `src/nro` passa nele.

## Não mude sem combinar

- `src/exportacao/docnro.ts` é uma porta de `membro/doc-nro.js` e gera o PDF oficial. O arquivo que sai não muda.
- Os nomes dos campos da API seguem o Cascadia (`ARQUITETURA.md`).

## Entrada única

Ainda não. O Docs já está em `destinos` do `nro-sso`, mas depende de duas coisas: o motor (Cascadia) aceitar o token do SOMA, o que falta desenhar, e a sessão única estar ligada em produção (`SSO.md`, passo 9). Até lá, a demonstração segue sem login.

Quando as duas existirem, a parte 8 do [`SSO.md`](https://github.com/neurodynamics-dev/membro/blob/claude/funny-feynman-iqlw6c/_3.0/SSO.md) traz arquivo por arquivo o que trocar: `exigirSessao()` em `main.tsx`, menos em `/validar`; o token no cabeçalho em `CascadiaApi.ts`; `exigirNivel('aal2')` ao aprovar e ao dar Release em `Ordem.tsx`.

## Branches abertas

`design/fundacao-identidade-v1` ([PR 2](https://github.com/neurodynamics-dev/docs/pull/2)), que usa a NRO Serif e conflita com este trabalho, e `claude/cool-tesla-a4v5m3`. Veja o que há nas duas antes de começar.
