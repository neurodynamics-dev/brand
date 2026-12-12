/* Coordenadas em unidades do SVG oficial (1552,77 × 264). */
const desenho = { quadrado: 264, eixoN: 344.01, topoMarca: 70.64, intervalo: 64, base: 192.64, maiuscula: 120.6, segundaBase: 370, fim: 1488.57 };
const direcoes = [
  { id: 'linha', nome: 'Linha contínua', nota: 'Uso preferencial. A marca e o nome compartilham a linha de base.' },
  { id: 'coluna', nome: 'Coluna monocromática', nota: 'Para espaços estreitos. O quadrado acompanha as duas linhas e o nome começa sob o N.' },
];
const produto = document.querySelector('#produto');
const direcao = document.querySelector('#direcao');
for (const p of assinaturas.platforms) produto.add(new Option(p.name, p.id));
produto.value = 'soma';
direcao.add(new Option('Conforme o espaço', 'auto'));
for (const d of direcoes) direcao.add(new Option(d.nome, d.id));
direcao.value = 'auto';

const fonte = new FontFace('NRO Letra', 'url(data:font/woff2;base64,' + assinaturas.font + ')');
document.fonts.add(fonte);
fonte.load();

function assinatura(p, d, tema, exportar = false) {
  const linha = d.id === 'linha';
  const escala = desenho.maiuscula / p.top;
  // O quadrado acompanha o corpo das letras. A descendente permanece na área do SVG.
  const lado = desenho.segundaBase - p.bodyBottom * escala - desenho.topoMarca;
  const eixo = lado + desenho.intervalo;
  const inicio = linha ? desenho.fim + 65 : eixo;
  const x = inicio - p.left * escala;
  const y = linha ? desenho.base : desenho.segundaBase - desenho.topoMarca;
  const w = Math.ceil(Math.max(linha ? desenho.fim : eixo + desenho.fim - desenho.eixoN, x + p.width * escala));
  const h = linha ? desenho.quadrado : y - p.bottom * escala;
  const tinta = tema === 'dark' ? 'white' : 'black';
  const nome = exportar
    ? '<g transform="translate('+x+' '+y+') scale('+escala+' '+(-escala)+')" fill="'+tinta+'">' +
      p.outlines.map(([dx,path])=>'<path transform="translate('+dx+' 0)" d="'+path+'"/>').join('')+'</g>'
    : '<text x="'+p.positions.map(pos=>x+pos*escala).join(' ')+'" y="'+y+'" fill="'+tinta+'" font-family="NRO Letra" font-size="'+escala*1000+'" font-weight="400" style="font-kerning:none">'+p.name+'</text>';
  const {square, wordmark} = assinaturas[tema];
  const fator = linha ? 1 : lado / desenho.quadrado;
  const deslocamento = linha ? '0 0' : (eixo - desenho.eixoN) + ' ' + (-desenho.topoMarca);
  const logo = '<path transform="scale('+fator+')" d="'+square+'"/>' +
    '<g transform="translate('+deslocamento+')"><path d="'+wordmark+'"/></g>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="NeuroDynamics '+p.name+'"><title>NeuroDynamics '+p.name+'</title><g fill="'+tinta+'">'+logo+'</g>'+nome+'</svg>';
}

function baixar(p, d, tema) {
  const url = URL.createObjectURL(new Blob([assinatura(p,d,tema,true)], {type:'image/svg+xml'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = p.id+'-'+d.id+'-fundo-'+(tema==='dark'?'escuro':'claro')+'.svg';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}

function atualizar() {
  const p = assinaturas.platforms.find(item=>item.id===produto.value);
  const tema = document.querySelector('input[name=tema]:checked').value;
  document.body.classList.toggle('claro',tema==='light');
  const grade = document.querySelector('#opcoes');
  grade.replaceChildren();
  for (const d of direcoes) {
    const svg = assinatura(p,d,tema);
    const artigo = document.createElement('article');
    // Altura reservada para cada formato na barra de cabeçalho.
    artigo.style.setProperty('--altura', d.id==='linha'?alturaLinha+'px':'40px');
    artigo.innerHTML = '<div class="amostra">'+svg+'</div><div class="escala" aria-label="Tamanho de cabeçalho">'+svg+'</div>' +
      '<div class="ficha"><h3>'+d.nome+'</h3><p>'+d.nota+'</p><button class="baixar" type="button">Baixar SVG</button></div>';
    artigo.querySelector('button').setAttribute('aria-label','Baixar SVG de '+p.name+' em '+d.nome);
    artigo.querySelector('button').onclick = ()=>baixar(p,d,tema);
    grade.append(artigo);
  }
  const colecao = document.querySelector('#colecao');
  colecao.replaceChildren();
  assinaturas.platforms.forEach(plataforma => {
    const mini = document.createElement('div');
    mini.className = 'mini';
    const automatico = direcao.value === 'auto';
    for (const formato of direcoes) {
      if (!automatico && direcao.value !== formato.id) continue;
      mini.insertAdjacentHTML('beforeend', assinatura(plataforma, formato, tema));
      mini.lastElementChild.dataset.formato = formato.id;
    }
    colecao.append(mini);
    if (automatico) observador.observe(mini);
  });
}
const alturaLinha = 32;
const observador = new ResizeObserver(entradas => {
  for (const {target, contentRect} of entradas) {
    const linha = target.querySelector('[data-formato="linha"]');
    const larguraLinha = linha.viewBox.baseVal.width * alturaLinha / linha.viewBox.baseVal.height;
    target.dataset.ativo = contentRect.width >= larguraLinha ? 'linha' : 'coluna';
  }
});
document.addEventListener('change', () => {
  observador.disconnect();
  atualizar();
});
atualizar();
