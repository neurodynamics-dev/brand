# Broadcast

`matheusmarcondes1/broadcast-software`, interface em `web/`. React 19, Vite 8 e TypeScript. Três páginas: `/` (controle, no celular), `/estudio` (computador) e a de conexão do app de computador.

A interface está pronta: todas as telas foram refeitas com a NRO UI e rodam com o celular de mentira. O trabalho agora é aplicar, provar com um celular de verdade e juntar. A proposta é uma só.

![Mesa do estúdio, ao vivo](telas/broadcast-mesa.webp)

## Aplicar

Em `brand`, com o Broadcast clonado ao lado. O patch vale sobre `8e1a7e2`.

```bash
git -C ../broadcast-software apply "$PWD/sistema-visual/passagem/partida/broadcast.patch"
```

```bash
cp -r sistema-visual/passagem/partida/broadcast-auditoria scripts/auditoria/apps/broadcast
```

```bash
node scripts/preparar-sistema.mjs ../broadcast-software --id broadcast --nome Broadcast --ui src/nro-ui
```

```bash
npm ci --prefix ../broadcast-software/web
```

O patch não leva a biblioteca, as skills nem o workflow: quem os põe é o `preparar-sistema`. Sem ele, o build não passa. A pasta `scripts/auditoria/apps/broadcast` entra num commit de `brand`, senão o workflow do Broadcast não acha a ficha.

## Ver antes de ligar um celular

```bash
npm run vitrine --prefix ../broadcast-software/web
```

Gera `web/vitrine/dist`, páginas soltas que abrem em qualquer servidor de arquivos. São as telas de verdade com um celular simulado: o estúdio e o controle mexem no mesmo aparelho, e a barra de cima escolhe a situação (ao vivo, transmissão caída, celular quente, sem conexão). Não entra no APK nem no app do computador.

Para desenvolver, dois terminais em `web/`: `npm run mock` e `npm run dev`. O PIN do celular de mentira é 246810.

## Como ficou

### Estúdio

Três abas no alto. Gravar, Transmitir e foto ficam sempre no mesmo lugar, à direita, em todas elas.

| Aba | O que tem |
|---|---|
| **Mesa** | Um painel sinóptico, sem rolar: o que entra (câmera e microfones) à esquerda, o programa no centro, o que sai (gravação, transmissão, OBS) e os aparelhos à direita |
| **Preparar** | Cenas, movimentos, telas, tarjas, áudio, câmera, transmissão e, no app do computador, este computador. O programa e o manche continuam à vista |
| **Gravações** | Vídeos e fotos do celular |

"Histórico", no bloco do celular, abre a folha com os gráficos ao longo do tempo; as pessoas conectadas abrem a folha com o QR do controle.

Os fios entre as colunas mostram o caminho do sinal. Correm quando há sinal, apagam quando não há e aparecem cortados quando a transmissão cai ou um microfone está mudo. O fio de cada microfone anda com o som dele.

| Medida | Forma | Onde |
|---|---|---|
| Som do programa e dos microfones | régua em dois canais e onda, com as zonas de atenção e de estouro | Mesa, Preparar, Controle |
| Taxa da gravação e da transmissão | histórico, uma barrinha por leitura | Mesa |
| Temperatura do celular | mostrador, com as zonas nos limites de aviso ajustados no celular | Mesa, Controle, folha do celular |
| Bateria, espaço, folga térmica | régua, com o tempo que ainda dura escrito | Mesa, Controle, folha do celular |
| Bateria, processador, memória e disco do computador | régua | Mesa e Conexão, só no app do computador |
| Bateria do microfone e do gimbal | régua curta ao lado do nome | Mesa, Controle |
| Giro, inclinação e zoom | mostrador com agulha e réguas de pé, com as cenas marcadas no arco | Mesa, Controle |
| Quadros por segundo da imagem na rede | histórico | Mesa |

O número vai sempre escrito. Medida que o aparelho não informa não aparece.

![Preparar: cenas e áudio](telas/broadcast-preparar.webp)

| Janela | O que muda na mesa |
|---|---|
| De 1100 × 700 em diante | Cinco colunas: entradas, fios, programa, fios, saídas. Cabe sem rolar, conferido em 1100 × 700, 1280 × 720, 1440 × 900 e 1920 × 1080 |
| Celular em pé (9:16) | Programa e câmera inteira lado a lado no palco |
| Menos de 1100 px de largura | Uma coluna, que rola, sem os fios |

### Controle no celular

O programa e o transporte ficam fixos. Embaixo, quatro abas ao alcance do polegar: Cenas, Câmera, Áudio e Telas. Deitado, a imagem vai para a esquerda e o resto para a direita. Temperatura e bateria ficam no alto, e o som do programa é uma régua sob a imagem. A entrada pede PIN e nome.

![Controle e entrada](telas/broadcast-celular.webp)

### Conexão, no app do computador

Um sinóptico do celular ao OBS, com o fio aberto no ponto em que falta algo. Quatro passos (cabo, autorização, app, pronto), um título com o que falta e um botão. A rede, o Lark, o OBS, a cópia para o OneDrive e o registro ficam abaixo.

![Conexão: sem cabo, instalar, pronto](telas/broadcast-conexao.webp)

### Quando algo sai do normal

| Situação | O que aparece |
|---|---|
| Transmissão caída | Aviso no alto com o motivo no (i), o fio da transmissão aparece cortado e Transmitir vira "Voltar ao ar". A gravação segue |
| Tela no ar | Etiqueta com "Tirar" sobre o programa, e a saída marca Mudo |
| Celular quente ou bateria no fim | Aviso no alto, com o que fazer no (i). No controle, por extenso |
| Sem conexão | A última imagem fica apagada, os medidores descem e nada responde ao toque |
| Gimbal desligado | O manche fica cinza, com "Procurar" |

![Tela no ar, transmissão caída, celular em pé, sem conexão](telas/broadcast-situacoes.webp)

## As regras desta interface

1. **Synapse é o que está no ar:** a cena, a tela, a tarja e o recorte da câmera. Fora isso, só no botão que confirma ("Transmitir", "Entrar", "Abrir o estúdio").
2. **Impulso (vermelho) é gravação e transmissão ligadas:** os dois botões e a moldura do programa.
3. **O escolhido que não está no ar** usa a cor da casa.
4. **Nada muda de lugar** quando a transmissão começa. Os botões têm largura fixa.
5. **Uma palavra para cada coisa:** cena, movimento, tela, tarja, transmissão. "Enquadramento" e "live" saíram.
6. **Só o tema escuro.** Tela clara atrapalha quem opera.
7. **Quem não se desfaz pergunta:** parar a gravação, transmitir, encerrar e excluir. Trocar de cena, não.

## Onde está cada coisa

| Pasta | O que tem |
|---|---|
| `src/shared` | O que o estúdio e o controle dividem: `Cenas`, `Telas`, `Canais`, `Camera`, `Tarja`, `Transporte`, `Vitais`, `Medidor`, `Historico`, `Bloco`, `Entrada`, `Monitor` |
| `src/lib/medidas.ts` | A conta de cada medida: histórico, taxa a partir dos bytes, quanto a bateria dura. Uma medida nova entra aqui |
| `src/estudio` | `Topo`, `Mesa`, `Saidas`, `Palco`, `Preparar` e as seções em `preparar/`, `Gravacoes`, `Pessoas`, `atalhos.ts` |
| `src/controle`, `src/computador` | As duas outras páginas |
| `src/ui` | O que faltou na biblioteca: ajuste deslizante, linha com chave e a ponte para `NRO.perguntar` e os recados |
| `src/shared/tarja.css` | A tarja aprovada, com as medidas do render do celular. Não muda |
| `mock/celular.mjs` | O celular de mentira, usado pelo `npm run mock` e pela vitrine |

Tailwind, `lucide-react`, `clsx`, `tailwind-merge` e três pacotes do Radix saíram. Fica só `@radix-ui/react-slider`.

## O que é diferente neste sistema

1. **A biblioteca entra pelo pacote do Vite.** O celular que grava só responde a `/`, `/estudio`, `/app`, `/marca`, `/manifest.webmanifest` e `/icon.svg` (`android/.../remote/RemoteServer.kt`). Uma pasta `/ui` daria 404 no aparelho e funcionaria no seu computador.
2. **Rede local, sem internet garantida e sem https.** Nada de CDN, fonte externa, `navigator.clipboard` sem alternativa ou service worker.
3. **A primeira tela está no HTML.** `controle.html` e `estudio.html` trazem a entrada antes do JavaScript. Mudou `Entrada.tsx`, mude os dois.
4. **O build mira `safari17`, `chrome114` e `firefox125`.** Antes era `safari15`: confira o navegador dos celulares da equipe.

## O que mudou no contrato com o celular

O protocolo é o mesmo (versão 2). O que entrou é opcional, e a interface funciona com o aplicativo de antes:

| Medida nova | De onde vem | Sem ela |
|---|---|---|
| `stream.bytes` e `stream.dropped`: a taxa real da transmissão e os quadros perdidos | `State.kt` e `Engine.kt`, no patch. Compila; não rodou num aparelho | a mesa mostra a taxa ajustada |
| Bateria, processador, memória e disco do computador | `desktop/src/maquina.cjs`, no app do computador, com três testes | o bloco Computador não aparece no navegador |

Em `link.ts` e `auth.ts`:

- `hello` deixou de mandar `soma`, que já era opcional. O nome vem do campo Nome da entrada.
- Sem nome, o estúdio se apresenta como "Estúdio", e não mais como "Controle".
- `api` e `apiFetch` foram para `src/lib/api.ts`.

**Falta no Android:** tirar a conta do SOMA do aplicativo. A lista de arquivos está na parte 8 do [`SSO.md`](https://github.com/neurodynamics-dev/membro/blob/claude/funny-feynman-iqlw6c/_3.0/SSO.md), em "Broadcast". A interface nova funciona antes e depois disso. O `nro-sso` não serve aqui: o controle roda num endereço de rede local.

## Conferir

```bash
npm run build --prefix ../broadcast-software/web
```

```bash
npm run build:desktop --prefix ../broadcast-software/web
```

```bash
node scripts/auditoria/marca.mjs --app broadcast
```

```bash
node scripts/auditoria/acesso.mjs --app broadcast
```

```bash
node scripts/auditoria/carga.mjs --app broadcast
```

Medido em 27/12 num clone limpo, com este mesmo caminho: tipos e os dois builds passam; marca sem desvio, com 44 exceções justificadas na linha; acesso sem nada a corrigir; carga dentro do orçamento, com 226 kB no controle e 310 kB no estúdio, comprimidos; 16 testes do app do computador passam.

O zoom com os dedos fica bloqueado em `controle.html`, por decisão de quem coordena: o manche e a alavanca pedem dois dedos ao mesmo tempo. A exceção está em `rotas.json`, com o motivo, e o auditor a escreve em cada relatório. Não a leve para outra página.

**Só um celular de verdade prova o resto.** O roteiro é `docs/TESTE.md`. Olhe com atenção:

- [ ] o gesto do manche e da alavanca do zoom, com o gimbal ligado;
- [ ] a imagem do programa e da câmera inteira ao mesmo tempo, por meia hora: temperatura e quadros por segundo;
- [ ] "Ouvir" no navegador, que só começa depois de um toque;
- [ ] a rede externa desligada: recarregue, e as letras têm de continuar certas;
- [ ] o controle num iPhone e num Android, em pé e deitado;
- [ ] o app do computador no Windows: cabo, instalação, OBS, cópia para o OneDrive e Lark na porta USB;
- [ ] os números da mesa contra os do aparelho: temperatura, bateria, taxa da transmissão no painel do YouTube e bateria do computador na barra do Windows;
- [ ] a mesa aberta por uma hora no computador que roda o OBS: o processador não pode subir por causa dos gráficos;
- [ ] a imagem de cada cena, que aparece depois que a cena vai ao ar pela primeira vez naquele aparelho.

## Combinar com quem opera

A mesa mudou de desenho: entradas à esquerda, saídas à direita. Gravar e Transmitir mudaram de lugar, e as cenas no estúdio respondem às teclas de 1 a 9. Mostre a vitrine a quem opera antes de trocar a versão em uso, e não troque em dia de transmissão.

## Branches abertas

`design/fundacao-identidade-v1` ([PR 4](https://github.com/matheusmarcondes1/broadcast-software/pull/4)): põe a NRO Serif na interface, o que quem coordena recusou. Não use como base.
