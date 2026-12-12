import { pagina, esc } from '../layout.mjs';

/* Índice: a capa com uma foto aprovada, a busca e os destinos do manual,
   tudo na primeira tela. A busca lê /site/busca.json (gerado pelo montar). */
const destinos = [
  ['/fundamentos/assinaturas', 'Logos', ['/assets/logo-imagotipo-black.svg', 'Baixar SVG', 'Baixar o imagotipo preto em SVG']],
  ['/fundamentos/cor', 'Cores'],
  ['/fundamentos/tipografia', 'Tipografia'],
  ['/fundamentos/assinaturas#plataformas', 'Assinaturas'],
  ['/fundamentos/elementos', 'Elementos'],
  ['/fundamentos/redacao', 'Escrita'],
  ['/aplicacoes', 'Aplicações'],
  ['/fotos', 'Fotos'],
  ['/downloads', 'Downloads'],
  ['/interface', 'Interface'],
  ['/imprensa', 'Imprensa'],
  ['/fundamentos', 'Todos os fundamentos'],
];

export default function () {
  const itens = destinos.map(([h, t, baixar]) => baixar
    ? `<div class="i-dest i-dest-duplo" data-busca="${esc(t)}"><a href="${h}">${esc(t)}</a><a class="i-baixar" href="${baixar[0]}" download aria-label="${esc(baixar[2])}">${esc(baixar[1])} <span aria-hidden="true">↓</span></a></div>`
    : `<a class="i-dest" href="${h}" data-busca="${esc(t)}">${esc(t)}<span aria-hidden="true">→</span></a>`).join('');
  const hero = `<div class="i-wrap i-home">
  <section class="i-capa" aria-labelledby="i-titulo">
    <div class="i-capa-tx"><h1 id="i-titulo">Manual da marca</h1>
      <p>Regras, arquivos e exemplos para usar a marca NeuroDynamics.</p>
      <a class="i-capa-link" href="/fundamentos/assinaturas#plataformas">Ver assinaturas <span aria-hidden="true">→</span></a></div>
    <div class="i-capa-foto"><img src="/downloads/banco/hero-eeg-perfil.jpg" alt="Pessoa de perfil com a touca de EEG acesa, em fundo escuro" width="1920" height="1080" fetchpriority="high"></div>
  </section>
  <div class="i-busca" role="search"><label for="i-q" class="i-sr">Buscar no manual</label>
    <input id="i-q" type="search" placeholder="Buscar no manual" autocomplete="off" spellcheck="false" aria-controls="i-res" aria-describedby="i-dica"><kbd id="i-dica" aria-label="Atalho: barra">/</kbd></div>
  <nav class="i-destinos" id="i-destinos" aria-label="Destinos do manual">${itens}</nav>
  <ol class="i-res" id="i-res" hidden></ol>
  <p class="i-vazio" id="i-vazio" role="status" aria-live="polite"></p>
</div>`;
  return pagina({ rota: '/', titulo: 'Manual da marca', descricao: 'Regras, arquivos e exemplos para usar a marca NeuroDynamics: logos, cores, tipografia, assinaturas, aplicações e downloads.', hero, corpo: '', classe: 'i-pg-home' });
}
