/* NeuroDynamics Broadcast
   Uso no OBS (Fonte de navegador, 1920x1080):
     espera.html?modo=breve|voltamos|pausa|fim|tecnico &lang=pt|en|fr &min=5 &sub=texto &logo=simbolo
     tarja.html?nome=Maria+Silva &titulo=Engenheira+de+firmware &detalhe=NeuroDynamics &layout=regua|grade|faixa|cartao &estilo=vidro|solido|claro
                &pos=esq|dir|centro &tipo=pessoa|tema &dur=7   (sem dur, a tarja fica até receber sair)
     abertura.html?titulo=... &sub=... &data=... &bg=url-da-imagem
   Comandos para o sistema de transmissão, na própria página ou por postMessage:
     NDBroadcast.tarja.entrar({nome, titulo, detalhe, estilo, pos, tipo}) / .sair() / .trocar({...}, dur)
     window.postMessage({nd:'tarja', acao:'entrar'|'sair'|'trocar', dados:{...}, dur:7}, '*')
   Cada tarja tem 3 linhas no máximo e escapa tudo o que recebe. */
(function (raiz) {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var lang = (Q.get('lang') || 'pt').slice(0, 2);
  if (Q.get('transparente') === '1' || /tarja/.test(location.pathname)) document.body.classList.add('transparente');
  if (Q.get('deriva') === '0') document.body.classList.add('sem-deriva');

  function logo(tipo, brilho) {
    var L = raiz.NDLOGO;
    return '<span class="logo ' + (tipo === 'simbolo' ? 'simbolo' : '') + '">' + (tipo === 'simbolo' ? L.simbolo : L.completo) +
      (brilho === false ? '' : '<span class="brilho">' + (tipo === 'simbolo' ? L.simbolo : L.completo) + '</span>') + '</span>';
  }
  /* aleatório com semente: o céu é sempre o mesmo, e o laço renderizado fecha */
  function rnd(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

  /* ---------------- espera ---------------- */
  var TEXTOS = {
    breve:    { pt: ['Iniciaremos em breve', 'Já já a transmissão começa.'], en: ['Starting soon', 'The broadcast begins shortly.'], fr: ['Nous commençons bientôt', 'La diffusion commence dans un instant.'] },
    voltamos: { pt: ['Voltamos já', 'Fique por aqui.'], en: ['Be right back', 'Stay with us.'], fr: ['On revient tout de suite', 'Restez avec nous.'] },
    pausa:    { pt: ['Intervalo', 'Voltamos em instantes.'], en: ['Break', 'We return in a moment.'], fr: ['Pause', 'Nous revenons dans un instant.'] },
    fim:      { pt: ['Obrigado por assistir', 'Até a próxima.'], en: ['Thanks for watching', 'See you next time.'], fr: ['Merci d’avoir suivi', 'À la prochaine.'] },
    tecnico:  { pt: ['Estamos ajustando o sinal', 'Já voltamos.'], en: ['Technical difficulties', 'Please stand by.'], fr: ['Problème technique', 'Restez avec nous.'] }
  };
  function espera(el, o) {
    o = o || {};
    var modo = TEXTOS[o.modo] ? o.modo : 'breve', t = (TEXTOS[modo][o.lang] || TEXTOS[modo].pt);
    var r = rnd(7), pontos = '';
    for (var i = 0; i < 26; i++) {
      pontos += '<i class="ponto' + (i % 7 === 0 ? ' s' : '') + '" style="left:' + (r() * 100).toFixed(1) + '%;top:' + (r() * 100).toFixed(1) + '%;animation-delay:-' + (r() * 12).toFixed(2) + 's"></i>';
    }
    var malha = ''; for (var k = 0; k < 9; k++) malha += '<i style="--c:' + (k % 3) + ';--l:' + Math.floor(k / 3) + '"></i>';
    el.className = 'palco espera';
    el.innerHTML = '<div class="ceu" aria-hidden="true">' + pontos + '</div><div class="centro">' +
      logo(o.logo) + '<span class="filete"></span>' +
      '<div class="msg"><h1>' + esc(o.titulo || t[0]) + '</h1><p>' + esc(o.sub == null ? t[1] : o.sub) + '</p><div class="tempo" aria-live="off"></div></div>' +
      (modo === 'fim' ? '' : '<div class="malha" aria-hidden="true">' + malha + '</div>') + '</div>' +
      '<div class="rodape">neurodynamics.dev</div>';
    var alvo = null, min = parseFloat(o.min), ate = o.ate && Date.parse(o.ate);
    if (min > 0) alvo = Date.now() + min * 60000; else if (ate) alvo = ate;
    if (alvo) {
      var tm = $('.tempo', el), fmt = function (n) { return (n < 10 ? '0' : '') + n; };
      (function tic() {
        var s = Math.max(0, Math.round((alvo - Date.now()) / 1000));
        tm.textContent = Math.floor(s / 60) + ':' + fmt(s % 60);
        if (s > 0) setTimeout(tic, 1000);
      })();
    }
  }

  /* ---------------- tarja ---------------- */
  var tarja = (function () {
    var el, tempo;
    function montar(d) {
      var tipo = d.tipo === 'tema' ? 'tema' : 'pessoa', linhas = [d.nome, d.titulo, d.detalhe].filter(Boolean);
      var cls = ['nome', 'titulo', 'detalhe'];
      var lay = /^(regua|grade|faixa|cartao)$/.test(d.layout) ? ' l-' + d.layout : '';
      var ini = String(d.nome || '').trim().split(/\s+/).filter(Boolean).map(function (w) { return w[0]; });
      var mono = d.foto ? '<img alt="" src="' + esc(d.foto) + '">' : esc((ini[0] || '') + (ini.length > 1 ? ini[ini.length - 1] : '')).toUpperCase();
      var malha = ''; for (var k = 0; k < 9; k++) malha += '<i style="--c:' + (k % 3) + ';--l:' + Math.floor(k / 3) + '"></i>';
      el.className = 'tarja ' + tipo + lay + ' ' + (d.estilo === 'solido' ? 'solido' : d.estilo === 'claro' ? 'claro' : '') + ' ' + (d.pos === 'dir' ? 'dir' : d.pos === 'centro' ? 'centro' : '');
      el.innerHTML = '<div class="painel"><span class="tile" aria-hidden="true">' + logo('simbolo', false) + '</span><span class="malha" aria-hidden="true">' + malha + '</span><span class="mono" aria-hidden="true">' + mono + '</span><div class="texto">' +
        [d.nome, d.titulo, d.detalhe].map(function (v, i) { return v ? '<div class="linha-t"><span class="' + cls[i] + '">' + esc(v) + '</span></div>' : ''; }).join('') +
        '</div><span class="fio"></span><span class="luz"></span></div>';
      el.setAttribute('role', 'status'); el.setAttribute('aria-label', linhas.join(', '));
    }
    function entrar(d, dur) {
      el = el || $('.tarja'); clearTimeout(tempo);
      montar(d || {}); void el.offsetWidth; el.classList.add('on', 'entra');
      if (dur > 0) tempo = setTimeout(sair, dur * 1000);
    }
    function sair() {
      if (!el) return; clearTimeout(tempo);
      el.classList.remove('entra'); el.classList.add('sai');
      tempo = setTimeout(function () { el.classList.remove('on', 'sai'); }, 700);
    }
    function trocar(d, dur) { if (el && el.classList.contains('on')) { sair(); setTimeout(function () { entrar(d, dur); }, 760); } else entrar(d, dur); }
    return { entrar: entrar, sair: sair, trocar: trocar };
  })();
  window.addEventListener('message', function (e) {
    var m = e.data; if (!m || m.nd !== 'tarja') return;
    if (m.acao === 'entrar') tarja.entrar(m.dados, m.dur); else if (m.acao === 'sair') tarja.sair(); else if (m.acao === 'trocar') tarja.trocar(m.dados, m.dur);
  });

  /* ---------------- abertura ---------------- */
  function abertura(el, o) {
    el.className = 'palco abertura entra';
    var bg = /^(https?:|\.?\/?[\w\-\/.]+\.(jpe?g|png|webp))/i.test(o.bg || '') ? ' style="background-image:url(\'' + esc(o.bg) + '\')"' : '';
    el.innerHTML = '<div class="fundo"' + bg + '></div><div class="veu"></div>' + logo('completo') +
      '<div class="bloco"><span class="fio"></span><div class="l"><h1>' + esc(o.titulo || '') + '</h1></div>' +
      (o.sub ? '<div class="l"><p class="sub">' + esc(o.sub) + '</p></div>' : '') + (o.data ? '<div class="l"><p class="data">' + esc(o.data) + '</p></div>' : '') + '</div>';
  }

  /* ---------------- partida pelos parâmetros da URL ---------------- */
  function iniciar() {
    var p = {}; Q.forEach(function (v, k) { p[k] = v; }); p.lang = lang;
    var raizEl = $('#palco'), pg = document.body.dataset.pagina;
    if (pg === 'espera') espera(raizEl, p);
    else if (pg === 'abertura') abertura(raizEl, p);
    else if (pg === 'tarja' && (p.nome || p.titulo)) tarja.entrar(p, parseFloat(p.dur) || 0);
  }
  raiz.NDBroadcast = { espera: espera, tarja: tarja, abertura: abertura, iniciar: iniciar };
  if (document.readyState !== 'loading') iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})(window);
