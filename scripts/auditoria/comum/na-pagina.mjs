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
    zoomPreso: /user-scalable\s*=\s*(no|0)/.test(v) || maximo && maximo < 2 ? v : null,
  };
}

/** Alvos menores que o mínimo. Conta a área que de fato responde ao toque, com rótulo e ::after. */
export function alvos({ minimo, linha }) {
  const { visivel, soLeitor, nome, rotulo, ALVOS } = __aud, r = [];
  const noTexto = e => { /* link no meio de uma frase é exceção da WCAG */
    if (!e.matches('a,button') || getComputedStyle(e).display !== 'inline') return false;
    const t = [...e.parentElement.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('');
    return t.length > 3;
  };
  for (const e of document.querySelectorAll(ALVOS)) {
    if (!visivel(e) || soLeitor(e) || e.disabled || noTexto(e) || e.closest('[aria-hidden=true]')) continue;
    const c = e.getBoundingClientRect(); let w = c.width, h = c.height;
    const rot = e.matches('input,select,textarea') && (e.closest('label') || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)));
    if (rot && e.matches('[type=checkbox],[type=radio],[type=file]')) { const x = rot.getBoundingClientRect(); w = Math.max(c.right, x.right) - Math.min(c.left, x.left); h = Math.max(c.bottom, x.bottom) - Math.min(c.top, x.top); }
    if (e.matches('[type=checkbox],[type=radio]') && w <= 2) continue;
    if (Math.round(w) >= minimo && Math.round(h) >= minimo) continue;
    /* a área pode ser maior que a caixa: confere os quatro lados */
    e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, m = minimo / 2 - 1;
    const pega = (a, b) => { const o = document.elementFromPoint(a, b); return o && (o === e || e.contains(o) || rot && rot.contains(o) || (o.matches?.('label') && o.control === e)); };
    if (pega(x, y) && (h >= minimo || pega(x, y - m) && pega(x, y + m)) && (w >= minimo || pega(x - m, y) && pega(x + m, y))) continue;
    r.push({ alvo: nome(e), texto: rotulo(e), w: Math.round(w), h: Math.round(h), pequeno: Math.min(w, h) < linha });
  }
  scrollTo(0, 0);
  return r;
}

/** Texto a 200%: dobra cada letra e procura o que ficou cortado ou empurrou a página. */
export function dobrarTexto() {
  const { visivel, soLeitor, nome, rotulo } = __aud;
  const comTexto = [...document.body.querySelectorAll('*')].filter(e => !e.closest('svg,script,style') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && visivel(e) && !soLeitor(e));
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
  const olhar = e => { const c = getComputedStyle(e); return [c.outlineStyle === 'none' ? '' : `${c.outlineStyle}${c.outlineWidth}${c.outlineColor}`, c.boxShadow, c.borderTopColor + c.borderTopWidth + c.borderBottomColor + c.borderBottomWidth, c.backgroundColor, c.textDecorationLine].join('|'); };
  const m = new WeakMap(); for (const e of document.body.querySelectorAll('*')) m.set(e, olhar(e));
  __aud.olhar = olhar; __aud.repouso = m; __aud.passou = [];
}
/** O que está em foco agora e como aparece. */
export function emFoco() {
  const e = document.activeElement, { nome, rotulo, visivel, soLeitor, olhar, repouso } = __aud;
  if (!e || e === document.body || e === document.documentElement) return null;
  const r = e.getBoundingClientRect(), n = __aud.passou.indexOf(e); __aud.passou.push(e);
  let marcou = false;
  for (let a = e, i = 0; a && i < 4 && !marcou; a = a.parentElement, i++) if (repouso.has(a) ? repouso.get(a) !== olhar(a) : i === 0) marcou = true;
  /* rádio e caixa escondidos passam a marca para o vizinho ou para o rótulo */
  if (!marcou) for (const v of [e.nextElementSibling, e.closest('label')]) if (v && repouso.has(v) && repouso.get(v) !== olhar(v)) marcou = true;
  const x = Math.max(0, Math.min(innerWidth - 1, r.left + r.width / 2)), y = Math.max(0, Math.min(innerHeight - 1, r.top + r.height / 2));
  const o = document.elementFromPoint(x, y);
  const coberto = !!o && !(o === e || e.contains(o) || o.contains(e) || o.closest('label')?.control === e) && !(o.closest('label') && e.closest('label') === o.closest('label'));
  const escondido = !visivel(e) || (soLeitor(e) && !e.matches('input') && !marcou), fora = r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth;
  return { repetiu: n >= 0, alvo: nome(e), texto: rotulo(e), marcou, coberto, escondido, fora, topo: Math.round(r.top + scrollY), esq: Math.round(r.left), alt: Math.round(r.height), menu: !!e.closest('header,nav,footer,aside,[role=dialog],dialog') };
}

/** A janela que acabou de abrir, se houver. */
export function janelaAberta() {
  const l = [...document.querySelectorAll('dialog[open],[role=dialog],[role=alertdialog]')].filter(e => __aud.visivel(e) && !e.dataset.audAntes);
  const d = l.pop(); if (!d) return null;
  d.dataset.audJanela = '1';
  return { alvo: __aud.nome(d), dentro: d.contains(document.activeElement), foco: __aud.nome(document.activeElement), modal: d.matches('dialog:modal') || d.getAttribute('aria-modal') === 'true', nome: !!(d.getAttribute('aria-label') || d.getAttribute('aria-labelledby')) };
}
