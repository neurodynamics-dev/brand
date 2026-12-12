/* Manual da marca: copiar, índice do capítulo e filtros do catálogo. Sem JS o conteúdo continua lendo. */
(function () {
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  /* copiar */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copiar]'); if (!b) return;
    /* numa amostra de cor, só o código vira "Copiado"; o nome e o RGB ficam. O
       conteúdo original é guardado uma vez (clique repetido não grava "Copiado"). */
    var t = b.dataset.copiar, alvo = b.querySelector('.h') || b;
    var ok = function () {
      if (alvo._antes == null) alvo._antes = alvo.innerHTML;
      clearTimeout(alvo._volta);
      alvo.textContent = 'Copiado'; b.classList.add('feito');
      alvo._volta = setTimeout(function () { alvo.innerHTML = alvo._antes; alvo._antes = null; b.classList.remove('feito'); }, 1600);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, function () { window.prompt('Copie:', t); }); else window.prompt('Copie:', t);
  });
  /* índice: marca a seção visível */
  var links = $$('.m-toc a');
  if (links.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + x.target.id); }); });
    }, { rootMargin: '-20% 0px -70% 0px' });
    $$('.m-sec').forEach(function (s) { io.observe(s); });
  }
  /* catálogo: busca e filtros por grupo (chips). Cada item traz data-tipo, data-modo e data-q. */
  var cat = document.querySelector('[data-catalogo]'); if (!cat) return;
  var itens = $$('[data-q]', cat), busca = document.getElementById('m-busca'), vazio = document.querySelector('.m-vazio'), total = document.querySelector('.m-filtros .total');
  var ativo = {};
  function aplicar() {
    var q = (busca && busca.value || '').toLowerCase().trim(), n = 0;
    itens.forEach(function (i) {
      var ok = (!q || i.dataset.q.indexOf(q) > -1) && Object.keys(ativo).every(function (g) { return !ativo[g] || i.dataset[g] === ativo[g]; });
      i.hidden = !ok; if (ok) n++;
    });
    if (total) total.textContent = n + (n === 1 ? ' resultado' : ' resultados');
    if (vazio) vazio.classList.toggle('on', n === 0);
  }
  $$('[data-grupo]').forEach(function (bt) {
    bt.addEventListener('click', function () {
      var g = bt.dataset.grupo, v = bt.dataset.valor;
      ativo[g] = ativo[g] === v ? '' : v;
      $$('[data-grupo="' + g + '"]').forEach(function (x) { var on = ativo[g] === x.dataset.valor; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      aplicar();
    });
  });
  if (busca) busca.addEventListener('input', aplicar);
  var limpar = document.getElementById('m-limpar'); if (limpar) limpar.addEventListener('click', function () { ativo = {}; if (busca) busca.value = ''; $$('[data-grupo]').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); }); aplicar(); });
  aplicar();
})();

/* Índice da home: busca no manual (títulos e seções), atalho "/" e Escape. */
(function () {
  var q = document.getElementById('i-q'); if (!q) return;
  var dest = document.getElementById('i-destinos'), res = document.getElementById('i-res'), vazio = document.getElementById('i-vazio');
  var base = [], pronto = false;
  var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); };
  var carregar = function () {
    if (pronto) return Promise.resolve();
    return fetch('/site/busca.json').then(function (r) { return r.json(); }).then(function (j) { base = j; pronto = true; }).catch(function () { pronto = true; });
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var filtrar = function () {
    var t = norm(q.value);
    if (!t) { dest.hidden = false; res.hidden = true; res.innerHTML = ''; vazio.textContent = ''; return; }
    var termos = t.split(/\s+/);
    var achou = base.filter(function (x) { var alvo = norm(x.t + ' ' + (x.p || '')); return termos.every(function (w) { return alvo.indexOf(w) > -1; }); })
      .sort(function (a, b) { return (norm(a.t).indexOf(termos[0]) === 0 ? 0 : 1) - (norm(b.t).indexOf(termos[0]) === 0 ? 0 : 1) || (a.p ? 1 : 0) - (b.p ? 1 : 0); })
      .slice(0, 16);
    dest.hidden = true; res.hidden = !achou.length;
    res.innerHTML = achou.map(function (x) { return '<li><a href="' + esc(x.h) + '"><span>' + esc(x.t) + (x.p ? '<small>' + esc(x.p) + '</small>' : '') + '</span><span aria-hidden="true">→</span></a></li>'; }).join('');
    vazio.textContent = achou.length ? achou.length + (achou.length === 1 ? ' resultado' : ' resultados') : 'Nada encontrado. Tente outra palavra ou abra Downloads.';
  };
  q.addEventListener('focus', carregar);
  q.addEventListener('input', function () { carregar().then(filtrar); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { q.value = ''; filtrar(); }
    if (e.key === 'Enter') { var a = res.querySelector('a'); if (a && !res.hidden) { e.preventDefault(); location.href = a.getAttribute('href'); } }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var el = document.activeElement; if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
    e.preventDefault(); q.focus();
  });
})();
