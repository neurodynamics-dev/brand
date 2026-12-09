/* Coordenadas em unidades do SVG oficial (1552,77 × 264). */
const desenho = { quadrado: 264, eixoN: 344.01, topoMarca: 70.64, intervalo: 64, base: 192.64, maiuscula: 120.6, segundaBase: 370, fim: 1552.77 };
const direcoes = [
  { id: 'coluna', nome: 'Coluna monocromática', nota: 'O quadrado acompanha as duas linhas. O nome começa sob o N, em peso regular.' },
  { id: 'cor', nome: 'Coluna em cor', nota: 'A mesma coluna, com uma família de cor fixa para cada plataforma.' },
  { id: 'linha', nome: 'Linha contínua', nota: 'Marca e sistema compartilham a linha de base e a altura das maiúsculas.' },
];
const produto = document.querySelector('#produto');
const direcao = document.querySelector('#direcao');
for (const p of assinaturas.platforms) produto.add(new Option(p.name, p.id));
for (const d of direcoes) direcao.add(new Option(d.nome, d.id));
direcao.value = 'cor';

const fonte = new FontFace('NRO Letra', 'url(data:font/woff2;base64,' + assinaturas.font + ')');
document.fonts.add(fonte);
fonte.load();

function assinatura(p, d, tema, exportar = false) {
  const linha = d.id === 'linha';
  const escala = desenho.maiuscula / p.top;
  // Mede a tinta até o ponto mais baixo do nome, inclusive o j de Projects.
  const lado = desenho.segundaBase - p.bottom * escala - desenho.topoMarca;
  const eixo = lado + desenho.intervalo;
  const inicio = linha ? desenho.fim + 65 : eixo;
  const x = inicio - p.left * escala;
  const y = linha ? desenho.base : desenho.segundaBase - desenho.topoMarca;
  const w = Math.ceil(Math.max(linha ? desenho.fim : eixo + desenho.fim - desenho.eixoN, x + p.width * escala));
  const h = linha ? desenho.quadrado : lado;
  const tinta = tema === 'dark' ? 'white' : 'black';
  const cor = d.id === 'cor' ? p[tema] : tinta;
  const nome = exportar
    ? '<g transform="translate('+x+' '+y+') scale('+escala+' '+(-escala)+')" fill="'+cor+'">' +
      p.outlines.map(([dx,path])=>'<path transform="translate('+dx+' 0)" d="'+path+'"/>').join('')+'</g>'
    : '<text x="'+x+'" y="'+y+'" fill="'+cor+'" font-family="NRO Letra" font-size="'+escala*1000+'" font-weight="400">'+p.name+'</text>';
  const {square, wordmark, registered} = assinaturas[tema];
  const fator = linha ? 1 : lado / desenho.quadrado;
  const deslocamento = linha ? '0 0' : (eixo - desenho.eixoN) + ' ' + (-desenho.topoMarca);
  const logo = '<path transform="scale('+fator+')" d="'+square+'"/>' +
    '<g transform="translate('+deslocamento+')"><path d="'+wordmark+'"/><path d="'+registered+'"/></g>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="NeuroDynamics® '+p.name+'"><title>NeuroDynamics® '+p.name+'</title><g fill="'+tinta+'">'+logo+'</g>'+nome+'</svg>';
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
    artigo.style.setProperty('--altura', d.id==='linha'?'31.68px':'40px');
    if (d.id === 'cor') artigo.style.setProperty('--prova', tema === 'dark' ? p.light : p.paper);
    artigo.innerHTML = '<div class="amostra">'+svg+'</div><div class="escala" aria-label="Tamanho de cabeçalho">'+svg+'</div>' +
      '<div class="ficha"><h3>'+d.nome+'</h3><p>'+d.nota+(d.id==='cor'?' '+p.name+' usa '+p.family+'.':'')+'</p><button class="baixar" type="button">Baixar SVG</button></div>';
    artigo.querySelector('button').setAttribute('aria-label','Baixar SVG de '+p.name+' em '+d.nome);
    artigo.querySelector('button').onclick = ()=>baixar(p,d,tema);
    grade.append(artigo);
  }
  const d = direcoes.find(item=>item.id===direcao.value);
  const colecao = document.querySelector('#colecao');
  colecao.style.setProperty('--altura',d.id==='linha'?'31.68px':'40px');
  colecao.innerHTML = assinaturas.platforms.map(p => {
    const fundo = d.id === 'cor' ? (tema === 'dark' ? p.light : p.paper) : 'var(--prova)';
    return '<div class="mini" style="background:'+fundo+'">'+assinatura(p,d,tema)+'</div>';
  }).join('');
}
document.addEventListener('change',atualizar);
atualizar();
