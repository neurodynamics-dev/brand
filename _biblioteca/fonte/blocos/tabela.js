/* ============================================================
   TABELA · lista que se busca, filtra, ordena, marca e baixa

   No celular a mesma tabela vira lista: o nome em cima, o resto
   embaixo. Uma marcação só, sem versão separada.

   Uso (o HTML volta em texto; os cliques já vêm ligados):

     $('#main').innerHTML = UI.cab({ titulo:'Contas' }) + UI.tabela({
       id: 'contas',                      // obrigatório e único na página
       rotulo: 'Contas do SOMA',          // o que o leitor de tela anuncia
       linhas, chave: l => l.id,
       conta: ['conta', 'contas'],        // "12 contas" à direita dos filtros
       colunas: [
         { chave:'nome', nome:'Pessoa', html:l => UI.pessoa(l), valor:l => l.nome },
         { chave:'papel', nome:'Papel', valor:l => l.papel },
         { chave:'uso', nome:'Última entrada', valor:l => l.uso, html:l => esc(UI.quando(l.uso)) },
       ],
       busca: { exemplo:'Nome ou e-mail', texto:l => l.nome + ' ' + l.email },
       filtros: [{ chave:'papel', nome:'Papel', opcoes:[['admin', 'Administração']], valor:l => l.papel }],
       ordem: ['nome', 1],
       href: l => '#/acessos/contas/' + l.id,   // a linha inteira abre
       acoes: l => [{ texto:'Bloquear', perigo:true, fazer:() => bloquear(l) }],
       vazio: { titulo:'Nenhuma conta ainda', texto:'Convide a primeira pessoa.' }
     });

   Coluna: chave, nome, valor(l) (texto, número ou data ISO: ordena e vai
   para a planilha), html(l) (o que aparece; sem ele, o valor escapado),
   ordena:false, num:true (à direita), largura:'20%', escondida:true (só na
   planilha), cel: como fica no celular
     'nome'  a linha de cima (a primeira coluna, se nenhuma disser)
     'fim'   à direita do nome
     'sub'   embaixo (o normal)
     'rot'   embaixo, com o nome da coluna antes
     'nao'   some

   Outras opções:
     pai: l => chave do pai       vira árvore: recua, abre e fecha
     grupo: l => 'Hoje'           uma faixa a cada grupo, na ordem das linhas
     marcar: { acoes:[{ texto, classe, fazer:linhas => … }], pode:l => true }
     abrir: l => …                no lugar de href, quando abre uma folha
     apagada: l => true           linha de algo que saiu de uso
     atual: l => true             a linha em destaque
     extraHtml                    botões à direita da barra
     csv: 'contas.csv'            põe "Baixar planilha" (o que está filtrado)
     porVez: 50                   quantas linhas antes de "Mostrar mais"
     inicial: { busca, filtros }  com o que abre (vindo de um link)
     aoMudar: estado => …         depois de cada busca ou filtro

   A busca e os filtros ficam lembrados enquanto a página estiver aberta.

     NRO.tabela('contas')         o controle: { linhas(novas), desenhar(),
                                  visiveis(), marcadas(), filtrar(chave, valor), limpar() }
     UI.csv(colunas, linhas)      o texto da planilha
     NRO.baixar(nome, texto)      entrega um arquivo
     UI.cruzar({...})             pessoas por sistemas: ver embaixo
     UI.medida(2, 4, 'Escrever')  quanto, numa escala: barrinhas e a palavra
   ============================================================ */
(function (raiz) {
  'use strict';
  const UI = raiz.UI, NRO = raiz.NRO, doc = raiz.document, esc = UI.esc, T = new Map(), LEMBRA = new Map();
  const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cmp = new Intl.Collator('pt-BR', { numeric:true, sensitivity:'base' });
  const vazio = v => v == null || v === '';
  const lista = v => v == null ? [] : Array.isArray(v) ? v : [v];
  const chaveDe = (c, l) => String(c.chave ? c.chave(l) : l.id);

  /* ---------- quanto, numa escala curta ---------- */
  const medida = (n, de, texto, { so, cls } = {}) => { const t = Math.max(1, Math.min(6, de || 4)); n = Math.max(0, Math.min(t, n || 0));
    const marca = `<svg class="n-medida-m" viewBox="0 0 ${t * 4 - 1} 12" style="width:${(t * 4 - 1) * 1.25}px" aria-hidden="true">${Array.from({ length:t }, (_, i) => { const h = 12 * (.34 + .66 * (i + 1) / t); return `<rect x="${i * 4}" y="${(12 - h).toFixed(1)}" width="3" height="${h.toFixed(1)}" class="${i < n ? 'on' : ''}"/>`; }).join('')}</svg>`;
    return `<span class="n-medida${cls ? ' ' + cls : ''}"${so ? ` data-dica="${esc(texto)}"` : ''}>${marca}${so ? `<span class="sr">${esc(texto)}</span>` : esc(texto)}</span>`; };

  /* ---------- planilha ----------
     Ponto e vírgula e a marca de UTF-8: abre certo no Excel em português.
     Célula que começa com = + - @ vira texto, para não rodar como fórmula. */
  const celula = v => { let s = v == null ? '' : Array.isArray(v) ? v.join(', ') : String(v); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = (colunas, linhas) => '\ufeff' + [colunas.map(c => celula(c.nome)).join(';'), ...linhas.map(l => colunas.map(c => celula(c.valor ? c.valor(l) : l[c.chave])).join(';'))].join('\r\n') + '\r\n';
  function baixar(nome, texto, tipo = 'text/csv;charset=utf-8') { const a = doc.createElement('a'), u = URL.createObjectURL(texto instanceof Blob ? texto : new Blob([texto], { type:tipo })); a.href = u; a.download = nome; doc.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }

  /* ---------- filtro: um rótulo e uma escolha ---------- */
  const filtro = ({ id, nome, opcoes, valor, dados = '' }) => `<label class="n-filtro${valor ? ' on' : ''}"><span>${esc(nome)}</span><select${id ? ` id="${esc(id)}"` : ''} ${dados}>${opcoes.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(valor ?? '') ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select></label>`;

  /* ---------- a conta: o que passa pela busca e pelos filtros, em ordem ---------- */
  function passar(t) {
    const { c, e } = t, q = norm(e.busca).split(/\s+/).filter(Boolean), txt = l => t.texto.get(l) ?? (t.texto.set(l, norm(c.busca?.texto ? c.busca.texto(l) : c.colunas.map(k => k.valor?.(l)).join(' '))), t.texto.get(l));
    let r = c.linhas.filter(l => q.every(p => txt(l).includes(p)) && (c.filtros || []).every(f => !e.filtros[f.chave] || (f.passa ? f.passa(l, e.filtros[f.chave]) : lista(f.valor(l)).map(String).includes(String(e.filtros[f.chave])))));
    const col = e.ordem && c.colunas.find(k => k.chave === e.ordem[0]), d = e.ordem?.[1] || 1;
    if (col) { const v = col.ordem || col.valor; r = r.map((l, i) => [l, i, v(l)]).sort((a, b) => vazio(a[2]) || vazio(b[2]) ? (vazio(a[2]) - vazio(b[2])) || a[1] - b[1] : ((typeof a[2] === 'number' && typeof b[2] === 'number' ? a[2] - b[2] : cmp.compare(a[2], b[2])) * d) || a[1] - b[1]).map(x => x[0]); }
    return r;
  }
  /* a árvore: cada um depois do pai; quem passou no filtro traz os de cima */
  function arvore(t, passou) {
    const { c, e } = t, k = l => chaveDe(c, l), por = new Map(c.linhas.map(l => [k(l), l])), entra = new Set(passou.map(k)), filtrando = !!(e.busca || Object.values(e.filtros).some(Boolean)), trazido = new Set();
    for (const l of passou) for (let p = c.pai(l), n = 0; p != null && por.has(String(p)) && n++ < 8; p = c.pai(por.get(String(p)))) if (!entra.has(String(p))) { entra.add(String(p)); trazido.add(String(p)); }
    const todos = [...passou, ...c.linhas.filter(l => trazido.has(k(l)))], filhos = new Map();
    for (const l of todos) { const p = c.pai(l), ch = p != null && entra.has(String(p)) ? String(p) : ''; (filhos.get(ch) || filhos.set(ch, []).get(ch)).push(l); }
    const sai = [], vai = (ch, nivel) => { for (const l of filhos.get(ch) || []) { const id = k(l), n = (filhos.get(id) || []).length, ab = filtrando || !e.fechados.has(id); sai.push({ l, nivel, filhos:n, aberto:ab, trazido:trazido.has(id) }); if (n && ab && nivel < 8) vai(id, nivel + 1); } };
    vai('', 0); return sai;
  }

  /* ---------- o desenho ---------- */
  const papelCel = (c, col, i) => col.cel || (i === (c.colunas.findIndex(x => x.cel === 'nome') + 1 || 1) - 1 ? 'nome' : 'sub');
  function linhasHtml(t) {
    const { c, e } = t, vis = c.colunas.filter(k => !k.escondida), passou = passar(t), itens = c.pai ? arvore(t, passou) : passou.map(l => ({ l, nivel:0 })), nCol = vis.length + (c.marcar ? 1 : 0) + (c.acoes ? 1 : 0);
    t.vis = passou; t.mostra = itens.slice(0, e.ate); let grupoAntes = null;
    if (!itens.length) return { corpo:'', n:0 };
    const corpo = t.mostra.map(({ l, nivel, filhos, aberto, trazido }) => {
      const id = chaveDe(c, l), href = c.href?.(l), pode = c.marcar && (!c.marcar.pode || c.marcar.pode(l)), g = c.grupo?.(l), acoes = c.acoes?.(l)?.filter(Boolean);
      const faixa = g != null && g !== grupoAntes ? `<tr class="n-tab-grupo" role="row"><th colspan="${nCol}" scope="colgroup" role="rowheader">${esc(g)}</th></tr>` : ''; grupoAntes = g ?? grupoAntes;
      return faixa + `<tr role="row" data-l="${esc(id)}" class="${[(href || c.abrir) && 'clica', c.apagada?.(l) && 'apagada', trazido && 'trazida', nivel && 'filha'].filter(Boolean).join(' ')}"${c.atual?.(l) ? ' aria-current="true"' : ''}${nivel ? ` style="--nivel:${nivel}"` : ''}>${c.marcar ? `<td role="cell" class="n-tab-marca">${pode ? `<input type="checkbox" data-n-marca aria-label="Marcar ${esc(c.nomeDe?.(l) || 'esta linha')}"${e.marcadas.has(id) ? ' checked' : ''}>` : ''}</td>` : ''}${vis.map((k, i) => {
        const cru = k.html ? k.html(l) : esc(k.valor?.(l) ?? ''), papel = papelCel(c, k, i), nome = papel === 'nome';
        const dentro = nome && href ? `<a class="n-cobre" href="${esc(href)}">${cru}</a>` : nome && c.abrir ? `<button type="button" class="n-cobre" data-n-abre>${cru}</button>` : cru;
        const galho = i === 0 && c.pai ? (filhos ? `<button type="button" class="n-tab-abre" data-n-galho aria-expanded="${aberto}" aria-label="${aberto ? 'Fechar' : 'Abrir'} o que há dentro">${UI.ic('direita', 'p')}</button>` : '<span class="n-tab-folha"></span>') : '';
        return `<td role="cell" class="c-${papel}${k.num ? ' num' : ''}${galho ? ' galho' : ''}"${papel === 'rot' ? ` data-r="${esc(k.nome)}"` : ''}>${galho}${dentro}</td>`; }).join('')}${c.acoes ? `<td role="cell" class="n-tab-acao">${acoes?.length ? `<button type="button" class="n-bic" data-n-acoes aria-label="Ações: ${esc(c.nomeDe?.(l) || 'esta linha')}">${UI.ic('opcoes')}</button>` : ''}</td>` : ''}</tr>`; }).join('');
    return { corpo, n:itens.length };
  }
  const cabeca = t => { const { c, e } = t; return `<tr role="row">${c.marcar ? `<th role="columnheader" class="n-tab-marca"><input type="checkbox" data-n-todas aria-label="Marcar todas"></th>` : ''}${c.colunas.filter(k => !k.escondida).map(k => { const pode = k.ordena !== false && (k.valor || k.ordem), eu = e.ordem?.[0] === k.chave;
    return `<th role="columnheader" scope="col" class="${k.num ? 'num' : ''}"${k.largura ? ` style="width:${esc(k.largura)}"` : ''}${pode ? ` aria-sort="${eu ? (e.ordem[1] > 0 ? 'ascending' : 'descending') : 'none'}"` : ''}>${pode ? `<button type="button" data-n-ordem="${esc(k.chave)}">${esc(k.nome)}${UI.ic(eu && e.ordem[1] < 0 ? 'seta-baixo' : 'seta-cima', 'p')}</button>` : esc(k.nome)}</th>`; }).join('')}${c.acoes ? '<th role="columnheader" class="n-tab-acao"><span class="sr">Ações</span></th>' : ''}</tr>`; };
  const contagem = (c, n) => c.conta ? `${n.toLocaleString('pt-BR')} ${n === 1 ? c.conta[0] : c.conta[1]}` : '';
  function meio(t) {
    const { c, e } = t, { corpo, n } = linhasHtml(t), filtrando = e.busca || Object.values(e.filtros).some(Boolean);
    if (!n) return { n, html: filtrando ? `<div class="n-vazio"><p>Nada com esta busca${Object.values(e.filtros).some(Boolean) ? ' e estes filtros' : ''}.</p><div class="n-acoes"><button type="button" class="btn ghost" data-n-limpa>Limpar</button></div></div>` : c.vazioHtml || UI.vazio(c.vazio || { texto:'Nada aqui ainda.' }) };
    return { n, html: `<table class="n-tabela" role="table" aria-label="${esc(c.rotulo || '')}"><thead role="rowgroup">${cabeca(t)}</thead><tbody role="rowgroup">${corpo}</tbody></table>${n > e.ate ? `<button type="button" class="btn ghost n-tab-mais" data-n-mais>Mostrar mais ${Math.min(n - e.ate, c.porVez || 50)}</button>` : ''}` };
  }
  const barraMarcadas = t => { const n = t.e.marcadas.size; return n ? `<div class="n-decisao"><b>${n === 1 ? 'Uma marcada' : n + ' marcadas'}</b><button type="button" class="btn" data-n-desmarca>Desmarcar</button><span class="dir n-acoes">${t.c.marcar.acoes.map((a, i) => `<button type="button" class="btn ${esc(a.classe || 'ghost')}" data-n-lote="${i}">${esc(a.texto)}</button>`).join('')}</span></div>` : ''; };

  function tabela(c) {
    const lembrado = c.lembrar === false ? null : LEMBRA.get(c.id);
    const e = { busca:'', filtros:{}, ordem:c.ordem || null, fechados:new Set(c.fechados || []), ...(c.inicial ? { ordem:c.ordem || null, ...c.inicial, filtros:{ ...c.inicial.filtros } } : lembrado || {}), ate:c.porVez || 50, marcadas:new Set() };
    const t = { c:{ ...c, linhas:c.linhas || [] }, e, texto:new Map() }; T.set(c.id, t); LEMBRA.set(c.id, e);
    const m = meio(t), ordenaveis = c.colunas.filter(k => !k.escondida && k.ordena !== false && k.valor), barra = c.busca || c.filtros?.length || c.extraHtml || c.csv || c.conta;
    const sempre = c.linhas?.length || c.sempreBarra;
    return `<div class="n-tab" id="n-tab-${esc(c.id)}" data-n-tab="${esc(c.id)}">${barra && sempre ? `<div class="n-barra n-tab-barra">${c.busca ? `<div class="n-busca">${UI.ic('buscar')}<input type="search" data-n-busca value="${esc(e.busca)}" placeholder="${esc(c.busca.exemplo || 'Buscar')}" aria-label="${esc(c.busca.rotulo || c.busca.exemplo || 'Buscar')}" autocomplete="off"></div>` : ''}${(c.filtros || []).map(f => filtro({ nome:f.nome, valor:e.filtros[f.chave], opcoes:[['', f.todos || 'Todos'], ...f.opcoes], dados:`data-n-filtro="${esc(f.chave)}"` })).join('')}${ordenaveis.length > 1 ? filtro({ nome:'Ordem', valor:e.ordem?.[0], opcoes:[...(c.ordem ? [] : [['', 'Normal']]), ...ordenaveis.map(k => [k.chave, k.nome])], dados:'data-n-ordem-cel' }).replace('n-filtro', 'n-filtro so-cel') : ''}<span class="total" aria-live="polite" data-n-total>${esc(contagem(c, t.vis?.length ?? 0))}</span>${c.csv ? `<button type="button" class="btn ghost" data-n-csv>${UI.ic('baixar')}<span>Baixar planilha</span></button>` : ''}${c.extraHtml || ''}</div>` : ''}<div class="n-tab-meio">${m.html}</div><div class="n-tab-lote">${''}</div></div>`;
  }
  function redesenhar(t) {
    const el = doc.getElementById('n-tab-' + t.c.id); if (!el) return; const m = meio(t), foco = doc.activeElement?.closest?.('[data-l]')?.dataset.l, qual = doc.activeElement?.closest?.('[data-n-galho],[data-n-marca],[data-n-ordem]');
    const chave = qual?.dataset.nOrdem; el.querySelector('.n-tab-meio').innerHTML = m.html; const tot = el.querySelector('[data-n-total]'); if (tot) tot.textContent = contagem(t.c, t.vis?.length ?? 0);
    el.querySelectorAll('[data-n-filtro]').forEach(s => { s.value = t.e.filtros[s.dataset.nFiltro] || ''; s.closest('.n-filtro').classList.toggle('on', !!s.value); }); const b = el.querySelector('[data-n-busca]'); if (b && b.value !== t.e.busca) b.value = t.e.busca;
    if (qual) (chave ? el.querySelector(`[data-n-ordem="${CSS.escape(chave)}"]`) : foco && el.querySelector(`[data-l="${CSS.escape(foco)}"] ${qual.hasAttribute('data-n-galho') ? '[data-n-galho]' : '[data-n-marca]'}`))?.focus({ preventScroll:true });
    lote(t, el);
  }
  function lote(t, el = doc.getElementById('n-tab-' + t.c.id)) { if (!t.c.marcar || !el) return; el.querySelector('.n-tab-lote').innerHTML = barraMarcadas(t); const todas = el.querySelector('[data-n-todas]'), podem = [...el.querySelectorAll('[data-n-marca]')]; if (todas) { const n = podem.filter(x => x.checked).length; todas.checked = n > 0 && n === podem.length; todas.indeterminate = n > 0 && n < podem.length; } }
  const mudou = t => { t.e.ate = t.c.porVez || 50; redesenhar(t); t.c.aoMudar?.(t.e); };

  if (doc) {
    const dono = ev => { const el = ev.target.closest?.('[data-n-tab]'); return el && T.get(el.dataset.nTab); };
    const linhaDe = (t, el) => { const id = el.closest('[data-l]')?.dataset.l; return t.c.linhas.find(l => chaveDe(t.c, l) === id); };
    let espera;
    doc.addEventListener('input', ev => { if (!ev.target.matches?.('[data-n-busca]')) return; const t = dono(ev); if (!t) return; t.e.busca = ev.target.value; clearTimeout(espera); espera = setTimeout(() => mudou(t), t.c.linhas.length > 400 ? 120 : 0); });
    doc.addEventListener('change', ev => { const t = dono(ev), a = ev.target; if (!t) return;
      if (a.matches('[data-n-filtro]')) { t.e.filtros[a.dataset.nFiltro] = a.value; mudou(t); }
      else if (a.matches('[data-n-ordem-cel]')) { t.e.ordem = a.value ? [a.value, 1] : null; mudou(t); }
      else if (a.matches('[data-n-marca]')) { const id = a.closest('[data-l]').dataset.l; a.checked ? t.e.marcadas.add(id) : t.e.marcadas.delete(id); lote(t); }
      else if (a.matches('[data-n-todas]')) { a.closest('table').querySelectorAll('[data-n-marca]').forEach(x => { x.checked = a.checked; const id = x.closest('[data-l]').dataset.l; a.checked ? t.e.marcadas.add(id) : t.e.marcadas.delete(id); }); lote(t); } });
    doc.addEventListener('click', ev => { const t = dono(ev), a = ev.target.closest?.('button'); if (!t || !a) return; const d = a.dataset;
      if (d.nOrdem != null) { const o = t.e.ordem; t.e.ordem = o?.[0] === d.nOrdem ? [d.nOrdem, -o[1]] : [d.nOrdem, 1]; redesenhar(t); }
      else if (d.nMais != null) { t.e.ate += t.c.porVez || 50; redesenhar(t); }
      else if (d.nLimpa != null) { t.e.busca = ''; t.e.filtros = {}; mudou(t); doc.querySelector(`#n-tab-${CSS.escape(t.c.id)} [data-n-busca]`)?.focus(); }
      else if (d.nGalho != null) { const id = a.closest('[data-l]').dataset.l; t.e.fechados.has(id) ? t.e.fechados.delete(id) : t.e.fechados.add(id); redesenhar(t); }
      else if (d.nAbre != null) t.c.abrir(linhaDe(t, a));
      else if (d.nAcoes != null) NRO.menu(a, t.c.acoes(linhaDe(t, a)).filter(Boolean), { rotulo:a.getAttribute('aria-label') });
      else if (d.nDesmarca != null) { t.e.marcadas.clear(); redesenhar(t); }
      else if (d.nLote != null) t.c.marcar.acoes[+d.nLote].fazer(t.c.linhas.filter(l => t.e.marcadas.has(chaveDe(t.c, l))), a);
      else if (d.nCsv != null) baixar(typeof t.c.csv === 'function' ? t.c.csv() : t.c.csv, csv(t.c.colunas.filter(k => k.valor), passar(t))); });
  }
  const controle = id => { const t = T.get(id); return t && { linhas:n => { t.c.linhas = n || []; t.texto.clear(); const ids = new Set(t.c.linhas.map(l => chaveDe(t.c, l))); t.e.marcadas = new Set([...t.e.marcadas].filter(x => ids.has(x))); redesenhar(t); }, desenhar:() => redesenhar(t), visiveis:() => passar(t), marcadas:() => t.c.linhas.filter(l => t.e.marcadas.has(chaveDe(t.c, l))), filtrar:(k, v) => { t.e.filtros[k] = v; mudou(t); }, limpar:() => { t.e.busca = ''; t.e.filtros = {}; mudou(t); }, estado:t.e }; };

  /* ---------- pessoas por sistemas ----------
     O cabeçalho e a primeira coluna ficam presos; o meio rola. Só para tela
     larga: no celular, mostre a mesma coisa por linha ou por coluna.
       UI.cruzar({ rotulo, linhas, colunas, chaveL, chaveC,
         linhaHtml:l => UI.pessoa(l), colunaHtml:c => esc(c.nome),
         faixa:c => 'GitHub',            // uma linha acima, juntando colunas vizinhas
         celulaHtml:(l, c) => '',        // vazio: um ponto apagado
         aoClicar:'minhaFuncao',         // recebe (chaveL, chaveC); só nas cheias
         dicaDe:(l, c) => 'Bruno, GitHub: Escrever',
         totalL:l => 3, totalC:c => 5 }) */
  const cruzar = ({ rotulo, linhas, colunas, chaveL = l => l.id, chaveC = c => c.id, linhaHtml, colunaHtml, faixa, celulaHtml, aoClicar, dicaDe, canto = '', totalL, totalC }) => {
    const faixas = faixa ? colunas.reduce((a, c) => { const f = faixa(c) || '', u = a[a.length - 1]; u && u.f === f && f ? u.n++ : a.push({ f, n:1 }); return a; }, []) : null, temFaixa = faixas?.some(x => x.f), abre = new Set(); if (temFaixa) { let i = 0; for (const x of faixas) { abre.add(i); i += x.n; } }
    return `<div class="n-cruza" tabindex="0" role="region" aria-label="${esc(rotulo)}"><table><thead>${temFaixa ? `<tr class="n-cruza-faixa"><th></th>${faixas.map(x => `<th colspan="${x.n}" scope="colgroup"><span>${esc(x.f)}</span></th>`).join('')}${totalL ? '<th></th>' : ''}</tr>` : ''}<tr><th class="canto">${esc(canto)}</th>${colunas.map((c, i) => `<th scope="col"${abre.has(i) ? ' class="abre"' : ''}>${colunaHtml(c)}</th>`).join('')}${totalL ? '<th class="num" scope="col">Total</th>' : ''}</tr></thead>
      <tbody>${linhas.map(l => `<tr><th scope="row">${linhaHtml(l)}</th>${colunas.map((c, i) => { const h = celulaHtml(l, c), d = h && dicaDe ? dicaDe(l, c) : '', k = abre.has(i) ? ' class="abre"' : ''; return h ? `<td${k}>${aoClicar ? `<button type="button" onclick="${esc(`${aoClicar}('${String(chaveL(l)).replace(/'/g, "\\'")}','${String(chaveC(c)).replace(/'/g, "\\'")}')`)}" data-dica="${esc(d)}" aria-label="${esc(d)}">${h}</button>` : h}</td>` : `<td${k}><i aria-hidden="true"></i><span class="sr">sem acesso</span></td>`; }).join('')}${totalL ? `<td class="num">${esc(totalL(l))}</td>` : ''}</tr>`).join('')}</tbody>${totalC ? `<tfoot><tr><th scope="row">Total</th>${colunas.map((c, i) => `<td${abre.has(i) ? ' class="abre"' : ''}>${esc(totalC(c))}</td>`).join('')}${totalL ? '<td></td>' : ''}</tr></tfoot>` : ''}</table></div>`; };

  Object.assign(UI, { tabela, csv, filtro, medida, cruzar }); NRO.tabela = controle; NRO.baixar = baixar;
})(typeof window !== 'undefined' ? window : globalThis);
