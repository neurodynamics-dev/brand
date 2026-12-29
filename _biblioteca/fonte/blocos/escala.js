/* ============================================================
   ESCALA · quem está em cada horário, num mapa de calor que se seleciona

   Linhas são horários, colunas são dias, salas ou estandes. A casa
   mostra quem está e o que ainda falta. Clique ou arraste para
   escolher; a tela diz o que fazer com a escolha.

   Uso:

     const g = NRO.escala(el, {
       rotulo: 'Escala da feira',         // o que o leitor de tela anuncia
       colunas: [
         { chave:'a', nome:'Estande A', grupo:'seg, 4 mai' },   // grupo: a faixa de cima, quando há dois níveis
         { chave:'b', nome:'Estande B', grupo:'seg, 4 mai' },
       ],
       casas: [{
         chave:'a|540', coluna:'a',
         de:540, ate:600,                 // minutos desde 0 h; as colunas podem ter horários diferentes
         nivel:'parcial',                 // livre, vazia, parcial, completa ou alem
         nomes:['Você', 'Ana'],           // o que cabe aparece; o resto vira +2
         nota:'Falta 1',                  // embaixo dos nomes, só quando há o que dizer
         minha:true,                      // a pessoa está nesta casa: contorno
         texto:'Você e Ana Figueiredo. Falta 1 pessoa.',   // por inteiro, na dica e no leitor de tela
       }],
       aoEscolher: chaves => …,           // a cada mudança na escolha; sem ela, a escala só se lê
     });

     g.casas(novas, colunas)              troca os dados e guarda a escolha que ainda existe
     g.escolhidas()                       as chaves, na ordem da grade
     g.escolher(chaves)                   troca a escolha; g.limpar() esvazia
     g.legenda()                          o HTML da legenda, só com o que aparece
     UI.escalaLegenda(niveis, minha)      a mesma, avulsa

   Nível     vazia sai hachurada (falta), e o tom sobe com a presença:
             parcial, completa, alem. livre é o horário que não pede ninguém.
   Mouse     clique liga e desliga; arraste leva o retângulo; Shift estende.
   Toque     toque liga e desliga; segure e arraste para levar vários.
   Teclado   setas andam, Shift com seta estende, espaço liga e desliga,
             Esc limpa. A grade é uma parada só do Tab.
   ============================================================ */
(raiz => {
  const { UI, NRO } = raiz, doc = raiz.document, esc = UI.esc;
  const NIVEIS = [['vazia', 'Sem ninguém'], ['parcial', 'Incompleto'], ['completa', 'Completo'], ['alem', 'Além do necessário'], ['livre', 'Não precisa']];
  const hora = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  UI.escalaLegenda = (niveis, minha) => `<ul class="n-esc-leg">${NIVEIS.filter(([n]) => niveis.includes(n)).map(([n, t]) => `<li><i class="${n}"></i>${t}</li>`).join('')}${minha ? '<li><i class="minha"></i>Você</li>' : ''}</ul>`;

  /* linhas: cada fronteira de horário é uma; o vão em que nenhuma coluna tem casa encolhe */
  function linhas(casas) {
    const f = [...new Set(casas.flatMap(c => [c.de, c.ate]))].sort((a, b) => a - b), passo = Math.min(...casas.map(c => c.ate - c.de));
    return f.slice(0, -1).map((de, i) => { const ate = f[i + 1], cheia = casas.some(c => c.de < ate && c.ate > de); return { de, ate, cheia, inicio:casas.some(c => c.de === de), peso:Math.min(3, (ate - de) / Math.max(passo, 1)) }; });
  }
  function desenhar(t) {
    const { rotulo, aoEscolher } = t.c, { colunas, casas } = t; if (!casas.length) { t.el.innerHTML = ''; return; }
    const ls = linhas(casas), li = new Map(ls.map((l, i) => [l.de, i])), fim = new Map(ls.map((l, i) => [l.ate, i + 1])), temGrupo = colunas.some(c => c.grupo), topo = temGrupo ? 2 : 1;
    /* um respiro entre um grupo e outro */
    let n = 1; const trilhas = ['auto'], lugar = new Map(), grupos = [];
    colunas.forEach((c, i) => { if (temGrupo && i && c.grupo !== colunas[i - 1].grupo) { trilhas.push('var(--n-esc-respiro)'); n++; } trilhas.push('minmax(var(--n-esc-col),1fr)'); n++; lugar.set(c.chave, n); const g = grupos.at(-1); if (g && g.nome === c.grupo) g.ate = n; else grupos.push({ nome:c.grupo, de:n, ate:n }); });
    const botao = aoEscolher ? 'button type="button"' : 'div role="img"', fecha = aoEscolher ? 'button' : 'div';
    t.el.innerHTML = `<div class="n-esc${aoEscolher ? ' escolhe' : ''}" role="group" aria-label="${esc(rotulo || 'Escala')}" style="grid-template-columns:${trilhas.join(' ')};grid-template-rows:${temGrupo ? 'auto ' : ''}auto ${ls.map(l => l.cheia ? `minmax(calc(var(--n-esc-alta) * ${+l.peso.toFixed(3)}),auto)` : 'var(--n-esc-vao)').join(' ')}">
      ${temGrupo ? grupos.map(g => `<span class="n-esc-g" aria-hidden="true" style="grid-area:1/${g.de}/2/${g.ate + 1}">${esc(g.nome || '')}</span>`).join('') : ''}
      ${colunas.map(c => `<span class="n-esc-c" aria-hidden="true" style="grid-area:${topo}/${lugar.get(c.chave)}">${esc(c.nome)}</span>`).join('')}
      ${ls.map((l, i) => l.inicio ? `<span class="n-esc-h" aria-hidden="true" style="grid-area:${topo + 1 + i}/1">${hora(l.de)}</span>` : '').join('')}
      ${casas.map(k => { const c = colunas.find(x => x.chave === k.coluna), nomes = k.nomes || [], on = t.sel.has(k.chave);
        return `<${botao} class="n-esc-casa ${esc(k.nivel || 'livre')}${k.minha ? ' minha' : ''}" data-k="${esc(k.chave)}"${aoEscolher ? ` aria-pressed="${on}" tabindex="${k.chave === t.foco ? 0 : -1}"` : ''} style="grid-area:${topo + 1 + li.get(k.de)}/${lugar.get(k.coluna)}/${topo + 1 + fim.get(k.ate)}/auto"${k.texto ? ` data-dica="${esc(k.texto)}"` : ''}><span class="sr">${esc(`${c?.grupo ? c.grupo + ', ' : ''}${c?.nome || ''}, ${hora(k.de)} às ${hora(k.ate)}. ${k.texto || nomes.join(', ')}`)}</span><span class="n-esc-n" aria-hidden="true">${nomes.map(x => `<b>${esc(x)}</b>`).join('')}</span>${k.nota ? `<small aria-hidden="true">${esc(k.nota)}</small>` : ''}</${fecha}>`; }).join('')}</div>`;
    caber(t);
  }
  /* os nomes que não cabem viram +2 */
  function caber(t) {
    const medidas = [...t.el.querySelectorAll('.n-esc-n')].filter(n => n.children.length > 1).map(n => { n.querySelector('i')?.remove(); [...n.children].forEach(b => { b.hidden = false; }); return n; });
    const cortes = medidas.map(n => { const teto = n.getBoundingClientRect().top + n.clientHeight + 1, fs = [...n.children], cabem = fs.filter(b => b.getBoundingClientRect().bottom <= teto).length; return cabem < fs.length ? Math.max(1, cabem - 1) : 0; });
    medidas.forEach((n, i) => { if (!cortes[i]) return; const fs = [...n.children]; fs.slice(cortes[i]).forEach(b => { b.hidden = true; }); const m = doc.createElement('i'); m.textContent = `+${fs.length - cortes[i]}`; n.append(m); });
  }

  NRO.escala = (el, c) => {
    const t = { el, c, colunas:c.colunas || [], casas:[], sel:new Set(), foco:null, ancora:null };
    const ordenar = l => { const ix = new Map(t.colunas.map((x, i) => [x.chave, i])); return l.filter(k => ix.has(k.coluna)).sort((a, b) => ix.get(a.coluna) - ix.get(b.coluna) || a.de - b.de); };
    const achar = k => t.casas.find(x => x.chave === k), no = k => el.querySelector(`[data-k="${CSS.escape(k)}"]`), escolhidas = () => t.casas.filter(k => t.sel.has(k.chave)).map(k => k.chave);
    const pintar = () => el.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', t.sel.has(b.dataset.k)));
    let ultima = ''; const contar = () => { const s = escolhidas(), j = s.join('\n'); if (j !== ultima) { ultima = j; c.aoEscolher?.(s); } };
    /* o retângulo entre duas casas: as colunas entre elas e os horários que se cruzam */
    const entre = (a, b) => { const ix = k => t.colunas.findIndex(x => x.chave === k.coluna), i = Math.min(ix(a), ix(b)), f = Math.max(ix(a), ix(b)), de = Math.min(a.de, b.de), ate = Math.max(a.ate, b.ate); return t.casas.filter(k => { const n = ix(k); return n >= i && n <= f && k.de < ate && k.ate > de; }); };
    const focar = (k, move = true) => { if (!k) return; t.foco = k.chave; el.querySelectorAll('[data-k][tabindex="0"]').forEach(b => { b.tabIndex = -1; }); const b = no(k.chave); if (b) { b.tabIndex = 0; if (move) b.focus({ preventScroll:false }); } };
    const alternar = k => { t.sel.has(k.chave) ? t.sel.delete(k.chave) : t.sel.add(k.chave); t.ancora = k.chave; pintar(); contar(); };
    const g = {
      casas(novas, colunas) {
        const tinha = el.contains(doc.activeElement), rola = el.querySelector('.n-esc')?.scrollLeft || 0; if (colunas) t.colunas = colunas; t.casas = ordenar(novas || []); const ha = new Set(t.casas.map(k => k.chave));
        t.sel = new Set([...t.sel].filter(k => ha.has(k))); if (!ha.has(t.foco)) t.foco = t.casas[0]?.chave; if (!ha.has(t.ancora)) t.ancora = null;
        desenhar(t); const n = el.querySelector('.n-esc'); if (n && rola) n.scrollLeft = rola; if (tinha) no(t.foco)?.focus({ preventScroll:true }); contar();
      },
      escolhidas, escolher(l) { t.sel = new Set(l); pintar(); contar(); }, limpar() { t.sel.clear(); t.ancora = null; pintar(); contar(); },
      legenda:() => UI.escalaLegenda([...new Set(t.casas.map(k => k.nivel || 'livre'))], t.casas.some(k => k.minha)),
    };
    g.casas(c.casas);
    if (raiz.ResizeObserver) { let l = 0; new ResizeObserver(e => { const w = Math.round(e[0].contentRect.width); if (w && w !== l) { l = w; caber(t); } }).observe(el); }
    if (!c.aoEscolher) return g;

    /* ---------- mouse, caneta e toque ---------- */
    let p = null, engole = false;   /* p: o gesto em curso */
    const sobre = e => { const b = doc.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-k]'); return b && el.contains(b) ? achar(b.dataset.k) : null; };
    const levar = k => { if (!k || k.chave === p.ate) return; p.ate = k.chave; p.andou = true; const r = entre(p.de, k).map(x => x.chave); t.sel = new Set(p.antes); r.forEach(x => p.tira ? t.sel.delete(x) : t.sel.add(x)); pintar(); };
    const ouvir = liga => { const f = liga ? 'addEventListener' : 'removeEventListener'; raiz[f]('pointermove', mover); raiz[f]('pointerup', soltar); raiz[f]('pointercancel', soltar); };
    const mover = e => { if (!p) return; if (p.levando) levar(sobre(e)); else if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) { clearTimeout(p.espera); p = null; ouvir(false); } };
    const soltar = () => { ouvir(false); if (!p) return; clearTimeout(p.espera); const q = p; p = null; el.querySelector('.n-esc')?.classList.remove('levando'); if (q.levando && (q.andou || q.toque)) { engole = true; setTimeout(() => { engole = false; }, 60); t.ancora = q.de.chave; contar(); } };
    el.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-k]'); if (!b || e.button || e.shiftKey) return; const k = achar(b.dataset.k), toque = e.pointerType === 'touch';
      p = { de:k, ate:toque ? null : k.chave, antes:new Set(t.sel), tira:t.sel.has(k.chave), toque, x:e.clientX, y:e.clientY, levando:!toque }; ouvir(true);
      if (toque) p.espera = setTimeout(() => { if (!p) return; p.levando = true; el.querySelector('.n-esc')?.classList.add('levando'); raiz.navigator?.vibrate?.(12); levar(p.de); }, 380);
    });
    el.addEventListener('touchmove', e => { if (p?.levando) e.preventDefault(); }, { passive:false });   /* depois de segurar, arrastar escolhe em vez de rolar */
    el.addEventListener('contextmenu', e => { if (p?.toque) e.preventDefault(); });
    el.addEventListener('click', e => {
      if (engole) { engole = false; return; } const b = e.target.closest('[data-k]'); if (!b) return; const k = achar(b.dataset.k); focar(k, false);
      if (e.shiftKey && t.ancora) { entre(achar(t.ancora), k).forEach(x => t.sel.add(x.chave)); pintar(); contar(); } else alternar(k);
    });
    /* ---------- teclado ---------- */
    el.addEventListener('keydown', e => {
      const b = e.target.closest('[data-k]'); if (!b) return; const k = achar(b.dataset.k), i = t.casas.indexOf(k), col = t.colunas.findIndex(x => x.chave === k.coluna);
      const lado = d => { for (let n = col + d; n >= 0 && n < t.colunas.length; n += d) { const l = t.casas.filter(x => x.coluna === t.colunas[n].chave); if (l.length) return l.find(x => x.de <= k.de && x.ate > k.de) || l.reduce((a, x) => Math.abs(x.de - k.de) < Math.abs(a.de - k.de) ? x : a); } };
      const vizinha = d => { const v = t.casas[i + d]; return v && v.coluna === k.coluna ? v : null; };
      if (e.key === 'Escape') { if (t.sel.size) { e.preventDefault(); e.stopPropagation(); g.limpar(); } return; }
      const v = { ArrowUp:() => vizinha(-1), ArrowDown:() => vizinha(1), ArrowLeft:() => lado(-1), ArrowRight:() => lado(1), Home:() => t.casas[0], End:() => t.casas.at(-1) }[e.key]; if (!v) return;
      e.preventDefault(); const para = v(); if (!para) return;
      if (e.shiftKey) { t.ancora ||= k.chave; if (!t.rasto) t.rasto = new Set(t.sel); t.sel = new Set(t.rasto); entre(achar(t.ancora), para).forEach(x => t.sel.add(x.chave)); pintar(); contar(); } else t.ancora = null;
      focar(para);
    });
    el.addEventListener('keyup', e => { if (e.key === 'Shift') t.rasto = null; });
    return g;
  };
})(typeof window !== 'undefined' ? window : globalThis);
