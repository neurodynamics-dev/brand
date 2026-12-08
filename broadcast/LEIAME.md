# NeuroDynamics Broadcast

Telas de espera, tarjas e aberturas para a transmissão, feitas só de HTML e CSS (leves, sem biblioteca).
Abra `index.html` para montar cada URL e ver a prévia; no OBS, use **Fonte de navegador**, 1920x1080, e cole a URL.

| Página | Para quê | Parâmetros |
|---|---|---|
| `espera.html` | Iniciaremos em breve, voltamos já, intervalo, fim, problema técnico | `modo`, `lang` (pt, en, fr), `min` (contagem), `sub`, `logo=simbolo` |
| `tarja.html` | Nome e título (e tema da conversa) sobre o vídeo | `nome`, `titulo`, `detalhe`, `estilo` (vidro, solido, claro), `pos`, `tipo` (pessoa, tema), `dur` |
| `abertura.html` | Cartão de título em tela cheia | `titulo`, `sub`, `data`, `bg` |

Para o sistema de transmissão: `NDBroadcast.tarja.entrar({nome, titulo, detalhe}, 7)`, `.sair()` e `.trocar()`,
ou, de fora da página, `postMessage({nd:'tarja', acao:'entrar', dados:{...}, dur:7}, '*')`. Tudo o que entra é escapado.

Decisões: o fundo é quase todo preto e tem poucos pontos acesos (economiza energia e não marca telas OLED);
a tela de espera desloca-se alguns pixels ao longo de minutos; só `transform` e `opacity` animam; tudo escala por `vmin`.
A fonte é a Archivo (OFL), embutida em `fontes/` para funcionar sem internet. `marca.js` traz o imagotipo inline,
porque no OBS (arquivo local) uma máscara carregada de arquivo é bloqueada.

`render.mjs` gera os vídeos quadro a quadro (laço de 12 s sem emenda, ou WebM com transparência para a tarja):
`NODE_PATH=$(npm root -g) node broadcast/render.mjs espera "modo=breve&lang=pt" saida.mp4`.
A tarja em vídeo usa `estilo=solido`, porque o desfoque do vidro não tem o que desfocar sobre o transparente.
