# Novos stings e animações da logo

Gerador dos stings. Os oficiais, em `assets/sting/`, saem de `linha/` desde 29 de dezembro de 2026: a entrada e a saída na `irradia`, em piano elétrico. As cenas logo abaixo são estudos da primeira rodada.

Cada versão tem a logo, um gesto e o fundo. A logo sai sempre do vetor oficial (`assets/logo-imagotipo-white.svg`): nada é redesenhado.

| Sting | Gesto | Completa | Curta | Logo completa em tela |
|---|---|---|---|---|
| `traco` | A onda se desenha e o quadrado se abre em volta dela | 5,5 s | 3,0 s | 2,55 a 4,19 s; 1,32 a 2,26 s |
| `ponto` | Um ponto cresce até virar o símbolo | 5,4 s | 3,0 s | 2,54 a 4,24 s; 1,41 a 2,24 s |
| `cursor` | Um cursor pisca, vira o símbolo e digita o nome | 5,1 s | 2,9 s | 2,45 a 3,95 s; 1,24 a 2,28 s |
| `recuo` | A câmera sai de dentro da onda até a logo inteira | 5,0 s | 2,9 s | 2,60 a 4,10 s; 1,35 a 2,35 s |
| `foco` | A logo entra em foco e sai do mesmo jeito | 4,2 s | 2,2 s | 1,60 a 3,45 s; 0,72 a 1,75 s |

| Meio de vídeo | Gesto | Laço |
|---|---|---|
| `pulso` | Um impulso percorre a onda | 4,0 s |
| `recolhe` | O nome entra no símbolo e volta | 4,4 s |
| `respira` | A onda afina até um fio e volta | 4,0 s |
| `mergulho` | A câmera entra na onda, faz a curva e sai | 5,6 s |

As animações de meio de vídeo não têm som, e a logo está em tela do primeiro ao último quadro. `pulso`, `respira` e `mergulho` têm também a versão `-simbolo`, sem o nome.

Fundos: `preto` (#050807), `verde` (#00352F) e `branco`. Formatos: 16x9, 9x16, 4x5 e 1x1.

## Gerar

```sh
python3 scripts/sting/gerar.py saida/ --cenas traco --tamanho 4K
python3 scripts/sting/gerar.py saida/ --cenas traco --tamanho 4K --conferir
```

`--tamanho` aceita HD, 4K (H.264) e 8K (HEVC 10-bit). `--alfa` gera fundo transparente em ProRes 4444 e WebM. Sem filtros, sai a coleção inteira.

Precisa de gcc, ffmpeg e, no Python, numpy, scipy e Pillow.

## Arquivos

- `geometria.py` lê o SVG oficial e mede a onda: linha central, largura e distâncias.
- `sting.c` desenha as cenas. Os tempos de cada uma estão na tabela `K` da função dela.
- `som.py` sintetiza as quatro notas do sting atual (lá 3, mi 5, si 4, lá 5), presas à imagem, com pico em -9 dBFS. Mudou o tempo de uma cena? Mude também em `TEMPOS`.
- `gerar.py` monta os vídeos. `--conferir` testa se o sting começa e termina no fundo limpo e se o laço fecha sem salto.

## Linha de círculos (o sting oficial)

Escolhido: entrada e saída na `irradia`, som em piano elétrico no tom original. É o que `gerar.mjs` grava sem opções. A alternativa guardada é o som em cordas, com `--som cordas`.

`linha/` traz o sting pedido no esboço: a onda chega como uma linha de círculos, no desenho do "sinal em pontos", forma a onda da logo e vira o vão da caixa. O mesmo código desenha no navegador e nos vídeos.

- `linha.js`: `Linha.entra` (5 s, termina na logo), `Linha.sai` (4 s, começa na logo, dá uma volta ampla por baixo e sai pela direita) e `Linha.fica` (laço de 10 s, com logo ou texto).
- Na `Linha.fica`, os pontos crescem e diminuem em toda a tela e a luz passa pela linha duas vezes por laço. Perto da logo ou do texto eles se aquietam. A força da respiração está em `ONDAS` e no raio, em `linha.js`. No fundo preto (`void`), as manchas verdes também passeiam devagar (`passeia`). No fundo branco, a logo usa o verde dos pontos.
- No 16x9 a linha chega do canto inferior esquerdo. No 9x16, no 4x5 e no 1x1 ela surge da lateral, na altura da logo, para não cruzar a tela inteira.
- `caminho`: `direta` (uma curva só, o padrão) ou `volta` (uma onda grande antes da logo).
- `troca`: como a onda vira o vão. `escoa`, `varre`, `abre`, `fecha` ou `irradia`.
- `gerar.mjs`: grava os vídeos, também com fundo transparente (`--transparente`: ProRes 4444 e WebM). Antes, em `scripts/`, rode `npm i --no-save @napi-rs/canvas`.
- `dados.js` sai da logo oficial, por `dados.py`.
- `trilha.py`: o som. É o motivo do primeiro sting oficial (lá 3, mi 5, si 4, lá 5, no mesmo ritmo) em violão, harpa, vibrafone, celesta, marimba, cordas, piano elétrico, quarteto e piano, em três tons: `grave` (mi), `original` (lá) e `agudo` (ré). Tudo em -20 LUFS.
- Os instrumentos são gravações do banco MuseScore General (licença MIT, com partes em CC0 e domínio público). Antes, rode `apt-get install fluidsynth musescore-general-soundfont`.
- O si cai quando a caixa se fecha, na entrada, ou se abre, na saída. O instante de cada troca está em `GOLPE`, em `trilha.py`. Mudou o tempo da imagem? Mude ali e em `TEMPOS`.
