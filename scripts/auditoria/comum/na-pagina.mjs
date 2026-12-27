/* ============================================================
   na-pagina.mjs · o que roda dentro da tela aberta

   Cada função é mandada ao navegador como texto: não pode usar nada de
   fora dela, a não ser o window.__aud que o instalar() cria.
   ============================================================ */

export function instalar() {
  const visivel = e => {
    if (!e.isConnected || e.closest('[inert],[hidden]')) return false;
    if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false;
    const r = e.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  /* só para leitor de tela: caixa de 1 px ou recortada */
  const soLeitor = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width <= 2 || r.height <= 2 || /inset\(50%\)/.test(c.clipPath) || c.clip === 'rect(0px, 0px, 0px, 0px)'; };
  /* um nome curto e estável: id, classes e o texto, sem número que muda */
  const nome = e => {
    if (!e || e === document.body) return 'body';
    const cls = [...e.classList].filter(c => !/^(on|open|ativo|aberto|sel)$/.test(c)).slice(0, 3).map(c => '.' + c).join('');
    const id = e.id && !/\d{2,}/.test(e.id) ? '#' + e.id : '';
    const pai = !id && !cls && e.parentElement && e.parentElement !== document.body ? nome(e.parentElement) + ' > ' : '';
    return `${pai}${e.tagName.toLowerCase()}${id || cls}`.slice(-90);
  };
  const rotulo = e => (e.getAttribute('aria-label') || e.innerText || e.value || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const ALVOS = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link],[role=menuitem],[role=option],[role=switch],[role=checkbox],[role=radio],[onclick]:not(tr):not(div#veil)';
  window.__aud = { visivel, soLeitor, nome, rotulo, ALVOS };
}

/** A tela abriu? O que ela diz de si. */
export function saude() {
  const m = document.querySelector('main,#main,#raiz') || document.body, h1 = [...document.querySelectorAll('h1')].filter(__aud.visivel);
  const v = document.querySelector('meta[name=viewport]')?.content || '';
  const maximo = +(v.match(/maximum-scale\s*=\s*([\d.]+)/) || [])[1];
  return {
    texto: m.innerText.trim().length, h1: h1.map(e => e.innerText.trim())[0] || null, titulo: document.title, rota: location.hash,
    quebrou: /^(Não carregou|Tela indisponível)$/.test(h1[0]?.innerText.trim() || ''),
    login: [...document.querySelectorAll('input[type=password],input[autocomplete~=username],input[autocomplete~=one-time-code]')].some(__aud.visivel),
    zoomPreso: /user-scalable\s*=\s*(no|0)/.test(v) || maximo && maximo < 2 ? v : null,
  };
}

/** Alvos menores que o mínimo. Conta a área que de fato responde ao toque, com rótulo e ::after. */
export function alvos({ minimo, linha, dentro }) {
  const { visivel, soLeitor, nome, rotulo, ALVOS } = __aud, r = [];
  const noTexto = e => { /* link no meio de uma frase é exceção da WCAG */
    if (!e.matches('a,button') || getComputedStyle(e).display !== 'inline') return false;
    const t = [...e.parentElement.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('');
    return t.length > 3;
  };
  for (const e of (dentro ? document.querySelector(dentro) : document).querySelectorAll(ALVOS)) {
    if (!visivel(e) || soLeitor(e) || e.disabled || noTexto(e) || e.closest('[aria-hidden=true]')) continue;
    const c = e.getBoundingClientRect(); let w = c.width, h = c.height;
    const rot = e.matches('input,select,textarea') && (e.closest('label') || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)));
    if (rot && e.matches('[type=checkbox],[type=radio],[type=file]')) { const x = rot.getBoundingClientRect(); w = Math.max(c.right, x.right) - Math.min(c.left, x.left); h = Math.max(c.bottom, x.bottom) - Math.min(c.top, x.top); }
    if (e.matches('[type=checkbox],[type=radio]') && w <= 2) continue;
    if (Math.round(w) >= minimo && Math.round(h) >= minimo) continue;
    /* link só de texto, numa palavra curta ("Tour"): basta a altura */
    if (e.matches('a') && !e.querySelector('svg,img') && nome(e) && Math.round(h) >= minimo && w >= linha) continue;
    /* a área pode ser maior que a caixa: confere os quatro lados. O que nem rolando aparece (o "pular para o conteúdo") só existe no teclado */
    e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const q = e.getBoundingClientRect(); if (q.bottom <= 0 || q.right <= 0) continue;
    const x = q.left + q.width / 2, y = q.top + q.height / 2, m = minimo / 2 - 1;
    const pega = (a, b) => { const o = document.elementFromPoint(a, b); return o && (o === e || e.contains(o) || rot && rot.contains(o) || (o.matches?.('label') && o.control === e)); };
    if (pega(x, y) && (h >= minimo || pega(x, y - m) && pega(x, y + m)) && (w >= minimo || pega(x - m, y) && pega(x + m, y))) continue;
    r.push({ alvo: nome(e), texto: rotulo(e), w: Math.round(w), h: Math.round(h), pequeno: Math.min(w, h) < linha });
  }
  scrollTo(0, 0);
  return r;
}

/** Texto a 200%: dobra cada letra e procura o que ficou cortado ou empurrou a página. */
export function dobrarTexto(dentro) {
  const { visivel, soLeitor, nome, rotulo } = __aud;
  const comTexto = [...(dentro ? document.querySelector(dentro) : document.body).querySelectorAll('*')].filter(e => !e.closest('svg,script,style') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && visivel(e) && !soLeitor(e));
  const cortes = () => {
    const r = new Map();
    for (const e of comTexto) {
      if (!e.isConnected) continue;
      const faixa = document.createRange(); faixa.selectNodeContents(e);
      const t = faixa.getBoundingClientRect(); if (!t.width) continue;
      for (let a = e; a && a !== document.body; a = a.parentElement) {
        const c = getComputedStyle(a); if (c.overflow === 'visible') continue;
        const q = a.getBoundingClientRect(), x = /hidden|clip/.test(c.overflowX) && (t.right > q.right + 3 || t.left < q.left - 3), y = /hidden|clip/.test(c.overflowY) && (t.bottom > q.bottom + 4 || t.top < q.top - 4);
        if (/auto|scroll/.test(c.overflowX + c.overflowY)) break;
        if (x && c.textOverflow === 'ellipsis' && (e.title || a.title)) break;
        if (x || y) { r.set(e, x && c.textOverflow === 'ellipsis' ? 'reticências' : 'cortado'); break; }
      }
    }
    return r;
  };
  const antes = cortes(), larguraAntes = document.documentElement.scrollWidth;
  const medidas = comTexto.map(e => { const c = getComputedStyle(e); return [e, parseFloat(c.fontSize), c.lineHeight === 'normal' ? null : parseFloat(c.lineHeight) / parseFloat(c.fontSize)]; });
  /* sem isto, a transição de font-size devolve o tamanho antigo na medida seguinte */
  for (const [e] of medidas) e.style.setProperty('transition', 'none', 'important');
  for (const [e, f, l] of medidas) { e.style.setProperty('font-size', `${f * 2}px`, 'important'); if (l) e.style.setProperty('line-height', String(l), 'important'); }
  const depois = cortes(), r = [];
  for (const [e, como] of depois) if (!antes.has(e)) r.push({ alvo: nome(e), texto: rotulo(e), como });
  return { cortes: r, rolagem: Math.max(0, document.documentElement.scrollWidth - Math.max(larguraAntes, innerWidth)) };
}

/** A página é mais larga que a janela? Quem empurra. */
export function rolagemLateral() {
  const sobra = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth;
  if (sobra <= 2) return null;
  const preso = e => { for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible' && a !== document.body) return true; return false; };
  const quem = [...document.body.querySelectorAll('*')].filter(e => __aud.visivel(e) && e.getBoundingClientRect().right > innerWidth + 2 && !preso(e)).sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right).pop();
  return { sobra: Math.round(sobra), alvo: quem ? __aud.nome(quem) : 'página' };
}

/** Com "menos movimento" ligado, o que ainda se mexe. */
export function movimento() {
  const r = new Map(), por = (e, o) => { const k = `${__aud.nome(e)}: ${o}`; r.set(k, (r.get(k) || 0) + 1); };
  for (const a of document.getAnimations()) {
    const t = a.effect?.getComputedTiming(), e = a.effect?.target;
    if (!e || a.playState !== 'running' || t.duration < 200 || !__aud.visivel(e)) continue;
    por(e, a.animationName ? `animação ${a.animationName}` : `transição ${a.transitionProperty}`);
  }
  for (const e of document.body.querySelectorAll('*')) {
    const c = getComputedStyle(e); if (c.transitionDuration === '0s') continue;
    const ps = c.transitionProperty.split(', '), ds = c.transitionDuration.split(', ').map(parseFloat);
    ps.forEach((p, i) => { if (/^(all|transform|translate|scale|rotate|left|top|right|bottom|width|height|margin.*|max-height|grid.*)$/.test(p) && ds[i % ds.length] > .05 && __aud.visivel(e)) por(e, `transição de ${p}`); });
  }
  return [...r].map(([alvo, n]) => ({ alvo, n })).slice(0, 40);
}

/** Guarda a aparência de tudo que recebe foco, antes de focar. */
export function guardarRepouso() {
  document.activeElement?.blur(); /* a tela pode ter aberto com um campo já focado */
  const olhar = e => { const c = getComputedStyle(e); return [c.outlineStyle === 'none' ? '' : `${c.outlineStyle}${c.outlineWidth}${c.outlineColor}`, c.boxShadow, c.borderTopColor + c.borderTopWidth + c.borderBottomColor + c.borderBottomWidth, c.backgroundColor, c.textDecorationLine, e.closest('svg') ? c.fill + c.stroke + c.strokeWidth : '', ...['::before', '::after'].map(p => { const x = getComputedStyle(e, p); return x.content === 'none' || x.content === 'normal' ? '' : `${x.outlineStyle}${x.outlineWidth}${x.boxShadow}${x.borderTopColor}${x.backgroundColor}`; })].join('|'); };
  const m = new WeakMap(); for (const e of document.body.querySelectorAll('*')) m.set(e, olhar(e));
  __aud.olhar = olhar; __aud.repouso = m; __aud.passou = [];
}
/** O que está em foco agora e como aparece. */
export async function emFoco(denovo) {
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const e = document.activeElement, { nome, rotulo, visivel, soLeitor, olhar, repouso } = __aud;
  if (!e || e === document.body || e === document.documentElement) return null;
  const r = e.getBoundingClientRect(), n = denovo ? -1 : __aud.passou.indexOf(e); if (!denovo) __aud.passou.push(e);
  let marcou = false;
  for (let a = e, i = 0; a && i < 4 && !marcou; a = a.parentElement, i++) if (repouso.has(a) ? repouso.get(a) !== olhar(a) : i === 0) marcou = true;
  /* rádio e caixa escondidos passam a marca para o vizinho ou para o rótulo */
  if (!marcou) for (const v of [e.nextElementSibling, e.closest('label')]) if (v && repouso.has(v) && repouso.get(v) !== olhar(v)) marcou = true;
  const x = Math.max(0, Math.min(innerWidth - 1, r.left + r.width / 2)), y = Math.max(0, Math.min(innerHeight - 1, r.top + r.height / 2));
  const o = document.elementFromPoint(x, y);
  const coberto = !!o && !(o === e || e.contains(o) || o.contains(e) || o.closest('label')?.control === e) && !(o.closest('label') && e.closest('label') === o.closest('label'));
  /* o campo transparente dentro de um rótulo à vista (UI.escolhas): quem se vê e se toca é o cartão */
  const cartao = e.matches('input') && e.closest('label'), escondido = !visivel(e) && !(cartao && visivel(cartao)) || (soLeitor(e) && !e.matches('input') && !marcou), fora = r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth;
  return { repetiu: n >= 0, alvo: nome(e), texto: rotulo(e), marcou, coberto, escondido, fora, topo: Math.round(r.top + scrollY), esq: Math.round(r.left), alt: Math.round(r.height), menu: !!e.closest('header,nav,footer,aside,[role=dialog],dialog') };
}

/** A camada que acabou de abrir: janela, folha, busca ou menu. */
export function camadaAberta() {
  const l = [...document.querySelectorAll('dialog[open],[role=dialog],[role=alertdialog],[popover][role=menu],[role=menu]')].filter(e => __aud.visivel(e) && !e.dataset.audAntes);
  const d = l.pop(); if (!d) return null;
  d.dataset.audJanela = '1';
  return { alvo: __aud.nome(d), dentro: d.contains(document.activeElement), foco: __aud.nome(document.activeElement), nome: !!(d.getAttribute('aria-label') || d.getAttribute('aria-labelledby')) };
}

/** As regras da marca que dependem da tela montada: planos, linhas, luz, Synapse e serifa. */
export function marcaNaTela({ synapse, redondo, dentro }) {
  const { visivel, nome } = __aud, r = new Map();
  const por = (regra, alvo, detalhe) => { const k = `${regra}|${alvo}`; const x = r.get(k) || r.set(k, { regra, alvo, detalhe, n: 0 }).get(k); x.n++; };
  const vazia = 'rgba(0, 0, 0, 0)';
  /* uma sonda nova por cor: trocar a cor da mesma dispara transição e o valor lido é o antigo */
  const cor = v => { const i = document.createElement('i'); i.style.backgroundColor = v; document.body.append(i); const c = getComputedStyle(i).backgroundColor; i.remove(); return c; };
  const folha = cor('var(--superficie)'), miolo = cor('var(--miolo)'), mesa = cor('var(--fundo)'), lima = cor(synapse);
  const raiz = dentro ? document.querySelector(dentro) : document.body, todos = [raiz, ...raiz.querySelectorAll('*')].filter(e => !e.closest('svg') && visivel(e));
  const caixa = e => e.getBoundingClientRect(), fundo = e => getComputedStyle(e).backgroundColor;
  const CONTROLE = 'button,input,select,textarea,summary,kbd,.btn,.chip,.n-filtro,[role=tab],[role=option],[role^=menuitem]';
  const camada = e => e.matches('dialog,[role=dialog],[role=alertdialog],[role=menu],[popover]');
  const grande = e => { const q = caixa(e); return q.width >= 160 && q.height >= 48; };
  /* a barra que gruda repete a cor da folha para cobrir o que rola: não é outra folha */
  const ehFolha = e => folha !== vazia && fundo(e) === folha && grande(e) && getComputedStyle(e).position !== 'sticky' && !e.matches(`td,th,${CONTROLE}`);
  /* um plano é o que dá começo e fim a um assunto: folha, miolo, luz, camada, ou qualquer fundo cheio que não seja a mesa */
  const plano = e => e.matches('.luz') || camada(e) || ![vazia, mesa].includes(fundo(e)) && grande(e);
  const acima = (e, teste) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (teste(a)) return a; return null; };

  /* 1. uma folha nunca mora dentro de outra, nem do miolo, da luz ou de uma camada */
  for (const e of todos) if (ehFolha(e)) { const f = acima(e, a => ehFolha(a) || a.matches('.luz') || camada(a) || miolo !== vazia && fundo(a) === miolo && grande(a)); if (f) por('M23', nome(e), `dentro de ${nome(f)}`); }

  /* 2. linha e borda só existem dentro de um plano */
  const conteudo = dentro ? null : document.querySelector('main,#main,#raiz'), cheia = c => { const m = c.match(/[\d.]+/g) || []; return m.length < 4 || +m[3] > .02; };
  if (folha !== vazia && conteudo) for (const e of conteudo.querySelectorAll('*')) {
    if (!visivel(e) || e.closest('svg') || e.closest(CONTROLE)) continue;
    const c = getComputedStyle(e), q = caixa(e);
    const tem = l => c[`border${l}Style`] !== 'none' && c[`border${l}Style`] !== 'hidden' && parseFloat(c[`border${l}Width`]) > 0 && cheia(c[`border${l}Color`]);
    const lados = ['Top', 'Right', 'Bottom', 'Left'].filter(tem); if (!lados.length) continue;
    const contorno = lados.length === 4 && q.width >= 160 && q.height >= 48, deitada = lados.some(l => /Top|Bottom/.test(l)) && lados.length < 4 && q.width >= 80, emPe = lados.some(l => /Left|Right/.test(l)) && lados.length < 4 && q.height >= 60;
    if (!contorno && !deitada && !emPe || plano(e) || acima(e, plano)) continue;
    const t = e.closest('table') || e; por('M24', nome(t), contorno ? 'caixa de borda direto na mesa' : 'linha direto na mesa');
  }

  /* 3. uma luz por tela */
  const luzes = dentro ? [] : [...document.querySelectorAll('.luz')].filter(e => visivel(e) && !e.parentElement.closest('.luz'));
  if (luzes.length > 1) r.set('M25', { regra: 'M25', alvo: luzes.map(nome).join(' e '), detalhe: `${luzes.length} na mesma tela`, n: 1 });

  /* 4. Synapse e 5. serifa, do jeito que chegaram à tela */
  const pode = e => e.closest('.n-n,.confirma,.vivo,[class*="agora"],.n-topo .n-marca');
  for (const e of todos) {
    const c = getComputedStyle(e);
    const usa = c.backgroundColor === lima || ['Top', 'Right', 'Bottom', 'Left'].some(l => c[`border${l}Color`] === lima && parseFloat(c[`border${l}Width`]) > 0) || c.color === lima && getComputedStyle(e.parentElement).color !== lima
      || ['::before', '::after'].some(p => { const x = getComputedStyle(e, p); return x.content !== 'none' && x.content !== 'normal' && x.backgroundColor === lima; });
    if (usa && !pode(e)) por('M09', nome(e), 'à vista na tela');
    if (/^["']?(NRO Serif|Instrument Serif)/.test(c.fontFamily) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) por('M10', nome(e), 'à vista na tela');
  }

  /* 6. pílula só na escolha de várias opções; círculo só em retrato, ponto e marca de estado */
  const pintado = c => c.backgroundColor !== vazia && cheia(c.backgroundColor) || ['Top', 'Bottom'].some(l => c[`border${l}Style`] !== 'none' && parseFloat(c[`border${l}Width`]) > 0 && cheia(c[`border${l}Color`]));
  const eRedondo = new RegExp(redondo, 'i');
  for (const e of todos) {
    const c = getComputedStyle(e), q = caixa(e), t = c.borderTopLeftRadius, raio = t.endsWith('%') ? parseFloat(t) / 100 * Math.min(q.width, q.height) : parseFloat(t);
    if (!raio || q.height < 14 || raio * 2 < q.height - .5 || !pintado(c) || e.matches('input[type=radio],input[type=checkbox]') || e.closest('.n-escolhas.varias,.n-escolha:has(input[type=checkbox])')) continue;
    if (q.width > q.height * 1.25) por('M27', nome(e), `raio ${Math.round(raio) > 99 ? 'de pílula' : Math.round(raio)} em ${Math.round(q.height)} px de altura`);
    else if (!eRedondo.test(`${e.getAttribute('class') || ''} ${e.parentElement.getAttribute('class') || ''}`)) por('M04', nome(e), 'círculo que não é retrato, ponto nem marca de estado');
  }

  /* pintura: uma por bloco, com o valor escrito, e com a luz fora do caminho do texto */
  const BLOCO = 'n-pintura,.n-mz,.n-widget,.n-superficie,.luz,.card,.n-secao,.n-miolo,.slide,li,a,section,article';
  const donos = new Map();
  for (const x of raiz.querySelectorAll('n-pintura')) { if (!visivel(x)) continue; const d = x.parentElement.closest(BLOCO) || x.parentElement; (donos.get(d) || donos.set(d, []).get(d)).push(x); }
  for (const [d, l] of donos) {
    if (l.length > 1) por('M30', nome(d), `${l.length} pinturas: ${l.map(x => x.getAttribute('cena')).join(' e ')}`);
    const tx = (d.innerText || '').trim(), medida = l.some(x => x.hasAttribute('v') && !x.hasAttribute('hora'));
    if (medida ? !/\d/.test(tx) : !/\p{L}{2}|\d/u.test(tx)) por('M31', nome(d), medida ? 'a pintura mostra uma medida e o bloco não traz número' : 'o bloco não tem texto');
    for (const x of l) {
      if (parseFloat(getComputedStyle(x).getPropertyValue('--pintura-texto')) > 0) continue;
      const q = caixa(x), tw = document.createTreeWalker(d, 4), sob = [];
      while (tw.nextNode()) { const e = tw.currentNode.parentElement; if (!tw.currentNode.data.trim() || !visivel(e) || x.contains(e) || e.closest('.sr')) continue; const g = document.createRange(); g.selectNodeContents(tw.currentNode); const t = g.getBoundingClientRect(); if (t.width > 3 && t.left < q.right - 4 && t.right > q.left + 4 && t.top < q.bottom - 4 && t.bottom > q.top + 4) sob.push(tw.currentNode.data.trim()); }
      if (sob.length) por('M32', nome(d), `${x.getAttribute('cena')} atrás de "${sob[0].slice(0, 30)}"`);
    }
  }

  /* 7. rótulo em caixa acima do título */
  for (const h of raiz.querySelectorAll('h1,h2,h3')) {
    if (!visivel(h)) continue;
    const a = caixa(h), perto = h.parentElement?.parentElement || h.parentElement;
    for (const e of perto.querySelectorAll('*')) {
      if (e.contains(h) || h.contains(e) || e.closest('svg') || !visivel(e) || !pintado(getComputedStyle(e))) continue;
      const q = caixa(e), tx = e.innerText?.trim() || '';
      if (q.height <= 36 && tx.length > 1 && tx.length <= 48 && /\p{L}/u.test(tx) && q.bottom <= a.top + 2 && a.top - q.bottom <= 28 && Math.abs(q.left - a.left) <= 24 && !e.matches('button,a.btn,input,select')) por('M28', nome(e), `"${tx.slice(0, 30)}" acima de "${h.innerText.trim().slice(0, 30)}"`);
    }
  }
  return [...r.values()];
}

/** Os textos que ficam sobre pintura, luz ou outra imagem de fundo, com cor, tamanho e retângulos. Marca cada bloco com data-aud-sobre. */
export function textosSobreImagem(dentro) {
  const raiz = (dentro && document.querySelector(dentro)) || document.body, blocos = new Set();
  for (const e of raiz.querySelectorAll('n-pintura,.luz,[style*="background-image"]')) if (__aud.visivel(e)) blocos.add(e.localName === 'n-pintura' ? e.parentElement : e);
  /* o axe não calcula contraste sobre gradiente nem sobre foto de fundo: esses blocos também vão para os pontos */
  for (const e of raiz.querySelectorAll('*')) if (!blocos.has(e) && /gradient|url\(/.test(getComputedStyle(e).backgroundImage) && e.textContent.trim() && __aud.visivel(e)) blocos.add(e);
  const soltos = [...blocos].filter(b => ![...blocos].some(o => o !== b && o.contains(b)));
  document.querySelectorAll('[data-aud-sobre]').forEach(e => delete e.dataset.audSobre); soltos.forEach((b, i) => { b.dataset.audSobre = i; });
  return soltos.map((b, i) => ({ i, nome: __aud.nome(b) }));
}
/** Cada cena é compilada à parte e entra esmaecendo: espera as do bloco ficarem prontas e paradas. Devolve quantas não chegaram a desenhar. */
export async function pinturasProntas({ i, limite }) {
  const r = document.querySelector(`[data-aud-sobre="${i}"]`); if (!r) return 0;
  r.scrollIntoView({ block: 'center', behavior: 'instant' });
  const l = [...r.querySelectorAll('n-pintura')].filter(x => x.clientWidth && x.clientHeight && getComputedStyle(x).display !== 'none'), fim = performance.now() + limite;
  while (l.some(x => !x.classList.contains('pronta')) && performance.now() < fim) await new Promise(ok => setTimeout(ok, 50));
  await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
  await Promise.race([Promise.allSettled(l.flatMap(x => x.getAnimations({ subtree: true })).map(a => a.finished)), new Promise(ok => setTimeout(ok, 1500))]);
  return l.filter(x => !x.classList.contains('pronta')).length;
}
export function retangulosDoBloco(i) {
  const r = document.querySelector(`[data-aud-sobre="${i}"]`); if (!r || !__aud.visivel(r)) return null;
  r.scrollIntoView({ block: 'center', behavior: 'instant' });
  const o = [], tw = document.createTreeWalker(r, 4), cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), q = r.getBoundingClientRect();
  while (tw.nextNode()) {
    const t = tw.currentNode, e = t.parentElement; if (!t.data.trim() || e.closest('.sr,[aria-hidden=true],[inert],[hidden],script,style')) continue;
    const c = getComputedStyle(e); if (c.visibility === 'hidden' || +c.opacity === 0) continue;
    cv.clearRect(0, 0, 1, 1); cv.fillStyle = e.closest('svg') ? c.fill : c.color; cv.fillRect(0, 0, 1, 1); const [R, G, B, A] = cv.getImageData(0, 0, 1, 1).data, g = document.createRange(); g.selectNodeContents(t);
    for (const x of g.getClientRects()) {
      if (x.width <= 3 || x.left < 0 || x.top < 0 || x.right > innerWidth + 1 || x.bottom > innerHeight + 1) continue;
      const z = document.elementFromPoint(x.x + x.width / 2, x.y + x.height / 2); if (z && !r.contains(z)) continue;
      o.push({ t: t.data.trim().slice(0, 40), alvo: __aud.nome(e), x: x.x, y: x.y, w: x.width, h: x.height, c: [R, G, B, A / 255], grande: parseFloat(c.fontSize) >= 24 || parseFloat(c.fontSize) >= 18.6 && +c.fontWeight >= 700 });
    }
  }
  return { textos: o, caixa: { x: Math.max(0, q.x), y: Math.max(0, q.y), width: Math.min(innerWidth, q.right) - Math.max(0, q.x), height: Math.min(innerHeight, q.bottom) - Math.max(0, q.y) } };
}
/** Lê a captura e devolve, para cada texto, o contraste dos 5% de pontos piores. Roda numa página em branco. */
export async function lerPontos({ png, textos, caixa }) {
  const im = new Image(); im.src = `data:image/png;base64,${png}`; await im.decode();
  const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x2 = cv.getContext('2d', { willReadFrequently: true }); x2.drawImage(im, 0, 0);
  const d = x2.getImageData(0, 0, cv.width, cv.height).data, k = im.width / caixa.width, f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, L = (r, g, b) => .2126 * f(r) + .7152 * f(g) + .0722 * f(b);
  return textos.map(t => {
    const l = [], [r, g, b, a] = t.c;
    for (let y = Math.max(0, t.y - caixa.y); y < t.y - caixa.y + t.h; y += 2) for (let x = Math.max(0, t.x - caixa.x); x < t.x - caixa.x + t.w; x += 2) {
      const X = Math.round(x * k), Y = Math.round(y * k); if (X >= cv.width || Y >= cv.height) continue;
      const i = (Y * cv.width + X) * 4, [R, G, B] = [d[i], d[i + 1], d[i + 2]], p = L(r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)), q = L(R, G, B);
      l.push([(Math.max(p, q) + .05) / (Math.min(p, q) + .05), R, G, B]);
    }
    if (!l.length) return null;
    l.sort((m, n) => m[0] - n[0]); const p = l[Math.floor(l.length * .05)];
    return { razao: p[0], fundo: '#' + p.slice(1).map(v => v.toString(16).padStart(2, '0')).join('') };
  });
}
