# Broadcast

`matheusmarcondes1/broadcast-software`, interface em `web/`. React 19, Vite 8, TypeScript, Tailwind 4 e Radix. Duas páginas, `/` (controle, no celular) e `/estudio` (computador), mais a de conexão do app de computador. Leia `docs/protocolo.md` antes: a interface conversa com o celular por HTTP e WebSocket, e o protocolo não muda aqui.

![Controle e estúdio com o ponto de partida](telas/broadcast.png)

## O que é diferente neste sistema

1. **A biblioteca entra pelo pacote do Vite.** O celular que grava serve as páginas, e só responde a `/`, `/estudio`, `/app`, `/marca`, `/manifest.webmanifest` e `/icon.svg` (`android/.../remote/RemoteServer.kt`). Uma pasta `/ui` daria 404 no aparelho e funcionaria no seu computador. Por isso ela mora em `web/src/nro-ui` e entra por `import`.
2. **Tailwind e a biblioteca convivem por camadas.** A primeira linha de `styles.css` fixa a ordem. Não a mova para depois do `@import "tailwindcss"`.
3. **Só o tema escuro.** `data-tema-fixo="escuro"` nos três HTML. Tela clara atrapalha quem opera.
4. **Rede local, sem internet garantida e sem https.** Nada de CDN, fonte externa, `navigator.clipboard` sem alternativa ou service worker.
5. **É operação ao vivo.** Um toque errado vai ao ar. Botão que muda a transmissão não muda de lugar sem combinar.
6. **Impulso (vermelho) é o que está gravando.** Synapse é a régua da tarja e o ato que confirma. O que está escolhido usa a marca da casa.

## O que o ponto de partida já traz

- `src/styles.css`: os nomes `--nd-*` viraram apelidos dos tokens da biblioteca, então as telas em Tailwind já têm as cores, letras e cantos novos. O vidro virou superfície chapada.
- `src/ui/{button,field,menu,segmented,sheet,slider,switch,toaster}.tsx` reescritos sobre os blocos, com os mesmos nomes e propriedades.
- Dependências sem uso retiradas: as duas `fontsource`, `sonner`, `class-variance-authority`, `react-switch` e `react-toggle-group`.
- Alvo do build em `safari17`, `chrome114` e `firefox125`. Antes era `safari15`: **confira o navegador dos celulares da equipe.**
- **Um defeito antigo corrigido:** com o celular deitado, a imagem do programa sumia e os widgets eram cortados (`Programa.tsx` e `Controle.tsx`).

Medido depois: nenhuma tela estoura a largura em 390, 844, 1024 e 1440 px, e não há erro no console. O pacote passou de 768 kB para 1 MB, sem compressão; na rede local não pesa, mas a biblioteca inteira entra, e metade não é usada.

## Depois de instalar

O `preparar-sistema` imprime os passos. Dos que ele lista, o ponto de partida já fez o tema, os `import` nos `main.tsx` e as camadas de `styles.css`. Faltam dois:

1. Em `web/testes/preparar.mjs`, `LOCAL = { 'nd.token': 'mock-token' }`. Sem isso, os auditores só veem o PIN.
2. Em `brand/scripts/auditoria/apps/broadcast/app.json`, pôr `src/shared/Tarja.tsx` e `src/shared/Fundos.tsx` em `pecas`: são arte que vai ao ar, com regra própria.

Se usar a `Casca` ou a `Porta` da camada React: elas buscam a assinatura em `ui/marca/`, que aqui não existe (`react/casca.tsx`, linhas 162 e 326). Primeiro, dê a elas uma propriedade para receber o SVG importado, na biblioteca.

## O que falta

| Onde | O que fazer |
|---|---|
| `src/estudio/Topo.tsx` | Em 390 px a barra quebra e o seletor de quadros por segundo é cortado |
| `src/estudio/Cenas.tsx` (294 linhas) | Dois nomes de cena se sobrepõem no mapa: desloque o rótulo ou mostre só o da cena sob o ponteiro. A frase abaixo do mapa vai para o (i) |
| `src/estudio/*` | 55 alvos com menos de 36 px em 1440, a maioria nas linhas de cena e de áudio. No toque, 44 |
| `src/estudio/Painel.tsx` | Trocar pela `Secao` da biblioteca, com o quadro de ícone (`UI.quadro`) |
| `src/controle/{Barra,Doca,Widgets,Ajustes}.tsx` | `Abas`, `Folha` e `Botao` da camada React. As abas de baixo continuam ao alcance do polegar |
| `src/shared/Meter.tsx`, `LineChart.tsx`, `Vitals.tsx` | Cores `--serie-*` e os estados `ok`, `atencao`, `erro`, com texto junto da cor |
| `src/shared/Joystick.tsx`, `ZoomRocker.tsx` | Só cor e foco. O gesto fica igual |
| `src/shared/TelaMenu.tsx` | `NRO.menu` no lugar do Radix; depois sai `react-dropdown-menu` |
| `src/computador/Conexao.tsx` (331 linhas) | É a primeira tela que a pessoa vê: use `Porta`. Os passos da depuração USB são `UI.caminho` |
| Ícones | 24 arquivos com `lucide-react` viram `<Ic n="..." />`. Faltando um desenho, ele entra em `brand/_biblioteca/icones` |
| `/broadcast` em `brand` | Aberturas, espera e tarja já seguem a marca. A tarja aprovada (régua Synapse, duas linhas, sem caixa) não muda |

Diga "enquadramento" ou "cena", nunca os dois para a mesma coisa. `Live` é "Transmissão". Decimais com vírgula, já é assim.

## Testar

Dois terminais, em `web/`:

```bash
npm run mock
```

```bash
npm run dev
```

O PIN do celular de mentira é 246810. Abra `http://localhost:5173/#pin=246810` e `/estudio#pin=246810` (a porta é a que o Vite disser).

```bash
npm run build
```

```bash
npm run build:desktop
```

- `npm run build` gera `web/dist`, que o Gradle põe no APK. O GitHub gera o APK e o instalador a cada envio para `main` e `claude/**`.
- **Não dê por pronto sem um celular de verdade.** O simulador não prova a rede, a câmera nem o aquecimento. O roteiro é `docs/TESTE.md`; peça a quem coordena.
- Confira o caso sem internet: desligue a rede externa e recarregue. As letras têm de continuar certas.

## Não mude sem combinar

- `docs/protocolo.md`, `src/lib/link.ts` e `src/lib/types.ts`: o celular em uso pode estar numa versão anterior.
- O bloqueio de zoom em `controle.html`: existe para o dedo não ampliar a tela no meio da operação.
- `src/lib/auth.ts` e `android/.../soma/Soma.kt`: a conta do SOMA é opcional, e a transmissão tem de funcionar sem ela.

## Entrada única

O controle roda num endereço de rede local, onde o cookie de `neurodynamics.dev` não existe: o `nro-sso` **não serve aqui**, e o acesso continua sendo o PIN. A conta do SOMA só dava o nome de quem opera, e por isso **sai do controle**: fica o campo Nome. Faça isso junto com a tela de entrada. A lista de arquivos, no controle e no aplicativo Android, está na parte 8 do [`SSO.md`](https://github.com/neurodynamics-dev/membro/blob/claude/funny-feynman-iqlw6c/_3.0/SSO.md), em "Broadcast".

## Branches abertas

`design/fundacao-identidade-v1` ([PR 4](https://github.com/matheusmarcondes1/broadcast-software/pull/4)): põe a NRO Serif na interface, o que quem coordena recusou. Não use como base.
