/* ============================================================
   MEDIDAS · gráficos em barrinhas e o número contra a meta

   Vieram do Studio. Tudo com o traço de UI.barrinhas: o aceso é o que há,
   o apagado é o que cabe. Uma pergunta por gráfico:

     UI.medidas.colunas(dados, o)   quanto em cada dia ou categoria, até 16
     UI.medidas.linha(dados, o)     uma medida ao longo do tempo, em faixas
     UI.medidas.barras(dados, o)    categorias com nome longo
     UI.medidas.relogio(dados, o)   as 24 horas, em volta do mostrador
     UI.medidas.mes(dias, o)        o calendário: um círculo por dia, o raio na medida do valor
     UI.medidas.regua(v, ate, o)    um valor, com a meta num traço alto

   dados   [{ rotulo, longo, valor, dica, nota, tom }]   tom: um token (ok, erro, me-forte)
   dias    [{ dia:'2026-12-04', valor, rotulo, dica, tom, marcas:['ok', 'erro'], futuro, hoje, escolhido }]
   o       { titulo, un, casas, escreve, altura, meta:{ valor, nome }, ate, destaque, unidades,
             eixo:'todos' | 'pontas' | 'alguns', legendaHtml, tabela:false, vazio, aoEscolher }

   E o número contra a meta: rosto verde, na meta; âmbar, perto; vermelho,
   longe; tracejado, sem meta. A seta diz para onde o número foi.

     const i = { id:'prazo', nome:'No prazo', valor:82, un:'%', sentido:'mais', antes:75,
                 metas:[{ chave:'equipe', nome:'Melhores 10% da equipe', valor:95 }, …],   a primeira é a meta
                 serie:[{ rotulo:'set', longo, valor }], ate:100, info }
     UI.meta.linha(i)     a linha inteira: rosto, nome, número, meta e série
     UI.meta.numero(i)    o número grande, com a régua
     UI.meta.rosto(i)     só o rosto; o segundo argumento true tira o botão, para dentro de um link
     UI.meta.placar([i])  quantos na meta, um traço por indicador
     UI.meta.situacao(i)  'bom', 'perto', 'ruim' ou 'sem'
     UI.meta.mudanca(i)   só o período anterior, com a seta: verde se melhorou, vermelho se piorou
     UI.meta.mudancas([i])  os nomes do que melhorou e do que piorou

   Tocar no rosto ou na linha abre a análise: a distância, a comparação com
   outra base e o histórico. O número vai sempre escrito, e a cor nunca fala
   sozinha. O melhor de cada gráfico leva o valor à vista; os outros, na dica
   (ponteiro, foco e setas do teclado) e em "Ver os números".
   ============================================================ */
(raiz => {
  const doc = raiz.document, { UI } = raiz, esc = UI.esc;
  const br = (n, c = 0) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits:c }).format(n);
  const num = (v, o) => o.escreve ? o.escreve(v) : v == null ? 'sem leitura' : br(v, o.casas) + (o.un === '%' ? '%' : o.un ? ' ' + o.un : '');
  const maior = l => Math.max(...l.map(d => d.valor ?? 0), 0);
  const melhor = l => { const mx = maior(l), m = l.flatMap((d, i) => d.valor === mx && mx > 0 ? [i] : []); return m.length === 1 ? m[0] : -1; };
  /* o que se aponta: o primeiro entra pelo Tab, os outros pelas setas */
  const alvo = (d, i, o, classe = '') => { const val = d.dica || num(d.valor, o);
    return `class="n-me-m${classe ? ' ' + classe : ''}" role="img" tabindex="${i ? -1 : 0}" aria-label="${esc(`${d.longo || d.rotulo}: ${val}`)}" data-i="${i}" data-rot="${esc(d.longo || d.rotulo)}" data-val="${esc(val)}"`; };
  const teto = (l, o) => Math.max(maior(l), o.meta?.valor || 0, o.ate || 0) || 1;
  const linhaMeta = (o, mx) => o.meta?.valor > 0 ? `<i class="n-me-meta" style="--v:${(o.meta.valor / mx).toFixed(4)}" aria-hidden="true"></i>` : '';
  const eixo = (l, o, padrao, classe = '') => { const n = l.length, t = o.eixo || padrao, k = t === 'todos' ? 1 : t === 'pontas' ? n - 1 : Math.ceil(n / 7);
    return `<div class="n-me-x${classe}" style="--n:${n}" aria-hidden="true">${l.map((d, i) => `<span>${(n - 1 - i) % (k || 1) ? '' : esc(d.rotulo)}</span>`).join('')}</div>`; };
  const vazio = o => `<div class="n-me vazio">${UI.barrinhas({ forma:'regua', v:0 })}<p>${esc(o.vazio || 'Sem números no período.')}</p></div>`;
  const moldura = (o, desenho, dados) => `<div class="n-me" role="group" aria-label="${esc(o.titulo)}">${desenho}${o.meta?.valor > 0 ? `<p class="n-me-leg"><span><i class="n-me-traco" aria-hidden="true"></i>${esc(o.meta.nome)}</span></p>` : ''}${o.legendaHtml || ''}${o.tabela === false ? '' : `<details class="n-gt"><summary>Ver os números</summary>
    <div class="n-gt-rola" tabindex="0"><table><thead><tr><th scope="col">${esc(o.titulo)}</th><th scope="col" class="num">Valor</th></tr></thead><tbody>${dados.map(d => `<tr><td>${esc(d.longo || d.rotulo)}</td><td class="num">${esc(d.dica || num(d.valor, o))}</td></tr>`).join('')}</tbody></table></div></details>`}</div>`;

  const larguraDa = n => n <= 7 ? 13 : n <= 14 ? 7 : n <= 31 ? 5 : n <= 60 ? 3 : 1;
  const linha = (l, o) => {
    if (!l.some(d => d.valor != null)) return vazio(o);
    const n = l.length, larg = larguraDa(n), mx = teto(l, o), m = o.destaque ?? melhor(l), h = o.altura || 128, casas = n * larg - (larg > 1 ? 1 : 0);
    const camada = (so, forte) => UI.barrinhas({ forma:'historico', dados:l.flatMap((d, i) => Array.from({ length:larg }, (_, k) => larg > 1 && k === larg - 1 || !so(i) ? null : d.valor)).slice(0, casas), casas, de:0, ate:mx, tom:forte ? 'me-forte' : 'me-fraco', altura:h });
    return moldura(o, `<div class="n-me-faixas" style="--n:${n};--gh:${h}px" data-larg="${larg}">${camada(i => i !== m, false)}${m >= 0 ? camada(i => i === m, true) : ''}
      ${l.map((d, i) => `<div ${alvo(d, i, o)}>${i === m ? `<b${i < n * .12 ? ' class="ini"' : i > n * .88 ? ' class="fim"' : ''}>${esc(num(d.valor, o))}</b>` : ''}</div>`).join('')}${linhaMeta(o, mx)}</div>${eixo(l, o, 'alguns', n > 16 ? ' solta' : ' junta')}`, l);
  };
  const colunas = (l, o) => {
    if (!l.some(d => d.valor != null)) return vazio(o); if (l.length > 16) return linha(l, o);
    const mx = teto(l, o), m = o.destaque ?? melhor(l), h = o.altura || 128, un = o.unidades && mx <= h / 6;
    return moldura(o, `<div class="n-me-cols" style="--n:${l.length};--gh:${h}px">${l.map((d, i) => `<div ${alvo(d, i, o)}>${i === m ? `<b style="--v:${((d.valor || 0) / mx).toFixed(4)}">${esc(num(d.valor, o))}</b>` : ''}
      ${UI.barrinhas({ forma:'regua', empe:true, v:d.valor || 0, ate:mx, ...(un ? { casas:mx } : { passo:6 }), tom:d.tom || (i === m || m < 0 ? 'me-forte' : 'me-fraco') })}</div>`).join('')}${linhaMeta(o, mx)}</div>${eixo(l, o, 'todos')}`, l);
  };
  const barras = (l, o) => {
    if (!l.some(d => d.valor != null)) return vazio(o);
    const m = melhor(l), mx = o.ate || (o.unidades && maior(l) <= 40 ? Math.max(12, maior(l)) : maior(l)) || 1, un = o.unidades && mx <= 40;
    return moldura(o, `<div class="n-me-barras">${l.map((d, i) => `<div ${alvo(d, i, o)}><span>${esc(d.rotulo)}${d.nota ? ` <small>${esc(d.nota)}</small>` : ''}</span><b>${esc(d.texto || num(d.valor, o))}</b>
      ${UI.barrinhas({ forma:'regua', v:d.valor || 0, ate:mx, ...(un ? { casas:mx } : {}), ...(d.meta != null ? { meta:d.meta } : {}), tom:d.tom || (i === m || m < 0 ? 'me-forte' : 'me-fraco'), altura:16 })}</div>`).join('')}</div>`, l);
  };
  /* as 24 horas, a meia-noite no alto: o traço cresce do centro para fora; no meio, a melhor hora */
  const relogio = (l, o) => {
    if (!l.some(d => d.valor)) return vazio(o);
    const mx = maior(l), m = melhor(l), C = 130, r0 = 58, R = 110, T = 4, p = (a, r) => `${(C + Math.sin(a) * r).toFixed(1)} ${(C - Math.cos(a) * r).toFixed(1)}`, volta = Math.PI * 2;
    return moldura(o, `<div class="n-me-relogio"><svg viewBox="0 0 260 260" role="group" aria-label="${esc(o.titulo)}">${l.map((d, i) => { const k = (d.valor || 0) / mx, a = j => (i + (j + .5) / T) / 24 * volta, a0 = i / 24 * volta, a1 = (i + 1) / 24 * volta, raios = r => Array.from({ length:T }, (_, j) => `M${p(a(j), r0)}L${p(a(j), r)}`).join('');
      return `<g ${alvo(d, i, o, i === m ? 'melhor' : '')}><path class="hit" d="M${p(a0, r0 - 4)}L${p(a0, R + 4)}A${R + 4} ${R + 4} 0 0 1 ${p(a1, R + 4)}L${p(a1, r0 - 4)}Z"/><path class="trilho" d="${raios(R)}"/>${k ? `<path class="aceso" d="${raios(r0 + Math.max(4, (R - r0) * k))}"/>` : ''}</g>`; }).join('')}
      ${[[0, C, 11], [6, 252, C + 4], [12, C, 257], [18, 8, C + 4]].map(([h, x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" aria-hidden="true">${h} h</text>`).join('')}</svg>
      <div class="n-me-meio" aria-hidden="true">${m >= 0 ? `<b>${esc(l[m].rotulo)}</b><span>${esc(o.meio || num(l[m].valor, o))}</span>` : '<span>sem destaque</span>'}</div></div>`, l);
  };
  const regua = (v, ate, o = {}) => UI.barrinhas({ forma:'regua', v:v || 0, ate:ate || 1, tom:o.tom || 'me-forte', altura:o.altura || 14, rotulo:o.rotulo, ...(o.meta != null ? { meta:o.meta } : {}), ...(o.casas ? { casas:o.casas } : {}) });
  /* o mês, da segunda ao domingo: o maior dia enche a casa. Escolher um dia chama a função da tela, pelo nome */
  const mes = (l, o) => {
    const mx = Math.max(o.ate || 0, maior(l)), foco = Math.max(0, l.findIndex(d => d.escolhido)), semana = ((new Date(l[0].dia + 'T12:00').getDay() + 6) % 7) + 1;
    return moldura(o, `<div class="n-me-mes"><div class="n-me-dias" aria-hidden="true">${['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="n-me-grade" data-passo="7">${l.map((d, i) => { const r = mx && d.valor ? Math.max(.06, d.valor / mx) : 0;
        return `<button type="button" class="n-me-m n-me-dia${d.hoje ? ' hoje' : ''}" ${d.futuro ? 'disabled' : `tabindex="${i === foco ? 0 : -1}" aria-pressed="${!!d.escolhido}" onclick="${esc(o.aoEscolher)}('${esc(d.dia)}')"`} data-i="${i}" data-rot="${esc(d.rotulo)}" data-val="${esc(d.dica)}" style="--r:${r.toFixed(4)}${d.tom ? `;--me-disco:var(--${esc(d.tom)})` : ''}${i ? '' : `;grid-column-start:${semana}`}">
          <span class="n" aria-hidden="true">${Number(d.dia.slice(8))}</span><span class="marcas" aria-hidden="true">${(d.marcas || []).slice(0, 5).map(c => `<i style="--c:var(--${esc(c)})"></i>`).join('')}</span>
          <span class="disco">${r ? '<i><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="37" pathLength="40"/></svg></i>' : ''}</span><span class="sr">${esc(`${d.rotulo}: ${d.dica}`)}</span></button>`; }).join('')}</div></div>`, l.filter(d => !d.futuro));
  };
  UI.medidas = { colunas, linha, barras, relogio, regua, mes };

  /* ---------------- o número contra a meta ---------------- */
  const abertos = new Map();
  const BOCA = { bom:'M7.8 13.8c.9 1.9 2.4 2.9 4.2 2.9s3.3-1 4.2-2.9', perto:'M8.2 15.4h7.6', ruim:'M7.8 17c.9-1.9 2.4-2.9 4.2-2.9s3.3 1 4.2 2.9', sem:'M8.4 15.2h7.2' };
  const SETA = { sobe:'M3 11 11 3M5 3h6v6', desce:'M3 3l8 8M11 5v6H5', igual:'M2 7h10M8.4 3.4 12 7l-3.6 3.6' }, PARA = { sobe:'subindo', desce:'caindo', igual:'estável' };
  const NOME = { bom:'na meta', perto:'perto da meta', ruim:'longe da meta', sem:'sem meta' }, TOM = { bom:'ok', perto:'atencao', ruim:'erro', sem:'me-forte' };
  const base = (i, k) => (i.metas || []).find(m => k ? m.chave === k : true) || null;
  const situacao = (i, k) => { const m = base(i, k); if (i.valor == null || !m || m.valor == null) return 'sem'; const v = i.valor, b = m.valor, f = i.folga ?? .2;
    return i.sentido === 'menos' ? v <= b ? 'bom' : v <= Math.max(b * (1 + f), b + f) ? 'perto' : 'ruim' : v >= b ? 'bom' : v >= b * (1 - f) ? 'perto' : 'ruim'; };
  const rumo = i => { if (i.valor == null || i.antes == null) return null; const p = (i.valor - i.antes) / Math.max(Math.abs(i.antes), 1e-9); return p > .03 ? 'sobe' : p < -.03 ? 'desce' : 'igual'; };
  const melhorou = i => { const r = rumo(i); return !r || r === 'igual' ? '' : (r === 'sobe') === (i.sentido !== 'menos') ? ' melhor' : ' pior'; };
  const cara = s => `<svg class="cara" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8.8 8.6v1.8M15.2 8.6v1.8"/><path d="${BOCA[s]}"/></svg>`;
  const seta = i => { const r = rumo(i); return r ? `<svg class="seta${melhorou(i)}" viewBox="0 0 14 14" aria-hidden="true"><path d="${SETA[r]}"/></svg>` : ''; };
  const dizer = i => `${i.nome}: ${num(i.valor, i)}${i.valor == null ? '' : `, ${NOME[situacao(i)]}${base(i) ? `, que é ${num(base(i).valor, i)}` : ''}${rumo(i) ? `, ${PARA[rumo(i)]}` : ''}`}`;
  const guarda = i => { abertos.set(i.id, i); return i; };
  const rosto = (i, solto) => { const s = situacao(i); if (solto) return `<span class="n-rosto ${s}" role="img" aria-label="${esc(NOME[s])}">${cara(s)}${seta(i)}</span>`; guarda(i); return `<button type="button" class="n-rosto ${s}" data-meta="${esc(i.id)}" aria-haspopup="dialog" aria-label="${esc(dizer(i))}. Ver análise" title="${esc(base(i) ? `Meta: ${num(base(i).valor, i)}` : 'Sem meta')}">${cara(s)}${seta(i)}</button>`; };
  /* a série curta: os períodos anteriores e, mais forte, o de agora. A meta atravessa as duas partes */
  const serie = i => { const l = (i.serie || []).map(j => j.valor).slice(-12); if (!l.length) return '<span class="serie"></span>';
    const larg = Math.max(2, Math.round(40 / (l.length + 1))), ate = Math.max(1e-9, ...l.map(v => v || 0), i.valor || 0, i.ate || 0, base(i)?.valor || 0), m = base(i);
    const parte = (v, tom) => { const d = v.flatMap(x => Array.from({ length:larg }, (_, k) => k === larg - 1 ? null : x)).slice(0, -1); return `<span style="flex:${v.length}">${UI.barrinhas({ forma:'historico', dados:d, casas:Math.max(2, d.length), de:0, ate, tom, altura:28 })}</span>`; };
    return `<span class="serie">${parte(l, 'me-fraco')}${i.valor != null ? parte([i.valor], TOM[situacao(i)]) : ''}${m?.valor > 0 ? `<i class="n-me-meta" style="--v:${Math.min(1, m.valor / ate).toFixed(4)}" aria-hidden="true"></i>` : ''}</span>`; };
  const linhaDeMeta = i => { guarda(i); const s = situacao(i), m = base(i);
    return `<li><button type="button" class="n-meta-linha" data-meta="${esc(i.id)}" aria-haspopup="dialog"><span class="n-rosto ${s}">${cara(s)}${seta(i)}</span><span class="nome">${esc(i.nome)}</span><b>${esc(i.valor == null ? '' : num(i.valor, i))}</b><small>${esc(i.valor == null ? 'sem leitura' : m ? `meta ${num(m.valor, i)}` : 'sem meta')}</small>${serie(i)}<span class="sr">${i.valor == null || !m ? '' : `, ${NOME[s]}`}${rumo(i) ? `, ${PARA[rumo(i)]}` : ''}. Ver análise</span></button></li>`; };
  /* o número grande, o rosto, a régua com a meta e o período anterior */
  const numero = (i, { sub = '', gauge = true, solto } = {}) => { const s = situacao(i), m = base(i), topo = i.ate || Math.max(i.valor || 0, m?.valor || 0, i.antes || 0) * 1.15 || 1;
    return `<div class="n-meta"><p><b>${esc(i.valor == null ? '0' : num(i.valor, { ...i, un:i.un === '%' ? '%' : '' }))}</b><span>${esc(sub || (i.un && i.un !== '%' ? i.un : i.nome))}</span>${rosto(i, solto)}</p>${gauge && i.valor != null ? regua(i.valor, topo, { ...(m ? { meta:m.valor } : {}), tom:TOM[s], rotulo:dizer(i) }) : ''}
      <small>${[m ? `Meta ${esc(num(m.valor, i))}` : '', i.antes != null ? mudanca(i) : ''].filter(Boolean).join(', ')}</small></div>`; };
  /* um traço por indicador, do que está na meta ao que está longe */
  const placar = l => { const c = { bom:0, perto:0, ruim:0 }; l.forEach(i => { const s = situacao(i); if (c[s] != null) c[s]++; }); const t = c.bom + c.perto + c.ruim; if (!t) return '';
    return `<div class="n-placar"><p><b>${c.bom} de ${t}</b><span>na meta</span></p><div class="tracos" aria-hidden="true">${['bom', 'perto', 'ruim'].map(s => `<i class="${s}"></i>`.repeat(c[s])).join('')}</div><ul>${[['bom', 'na meta'], ['perto', 'perto'], ['ruim', 'longe']].filter(x => c[x[0]]).map(([s, n]) => `<li class="${s}"><b>${c[s]}</b> ${n}</li>`).join('')}</ul></div>`; };
  const distancia = (v, b, i) => { const d = Math.abs(v - b); if (+d.toFixed(i.casas || 0) === 0) return 'igual'; const lado = v > b ? 'acima' : 'abaixo'; return i.un === '%' ? `${br(d, i.casas)} ${+d.toFixed(0) === 1 ? 'ponto' : 'pontos'} ${lado}` : !b ? `${num(d, i)} ${lado}` : `${br(d / Math.abs(b) * 100)}% ${lado}`; };

  /* a análise: a distância da meta, as outras bases e o histórico */
  const topoDe = (i, k) => { const s = situacao(i, k), m = base(i, k); if (i.valor == null) return `<div class="n-meta-topo"><span class="n-rosto grande sem">${cara('sem')}</span><p>Sem leitura no período.</p></div>`;
    const alvoNome = !k || base(i)?.chave === k ? 'meta' : 'base', d = m ? distancia(i.valor, m.valor, i) : '';
    return `<div class="n-meta-topo"><span class="n-rosto grande ${s}">${cara(s)}</span><p><b class="valor">${esc(num(i.valor, i))}</b><span>${m ? `<b>${d === 'igual' ? `igual à ${alvoNome}` : `${esc(d)} da ${alvoNome}`}</b>, ${esc(num(m.valor, i))}<br>${esc(m.nome)}` : 'Sem histórico para comparar.'}</span></p></div>
      ${m && (m.valor > 0 || i.valor > 0) ? regua(i.valor, i.ate || Math.max(i.valor, m.valor) * 1.1, { meta:m.valor, tom:TOM[s], altura:18, rotulo:`${num(i.valor, i)}, a ${alvoNome} é ${num(m.valor, i)}` }) : ''}`; };
  const historia = (i, k) => { const l = [...(i.serie || [])]; if (!l.length) return ''; if (i.valor != null) l.push({ rotulo:'agora', longo:i.periodo || 'Período atual', valor:i.valor, tom:TOM[situacao(i, k)] });
    const m = base(i, k); return colunas(l, { titulo:i.nome, altura:132, ate:i.ate, eixo:l.length > 8 ? 'alguns' : 'todos', escreve:v => num(v, i), ...(i.valor != null ? { destaque:l.length - 1 } : {}), meta:m ? { valor:m.valor, nome:`${m.nome}: ${num(m.valor, i)}` } : null }); };
  const bloco = (nome, corpo) => corpo ? `<section><h3>${nome}</h3>${corpo}</section>` : '';
  const abrir = (id, de) => { const i = abertos.get(id); if (!i || !raiz.NRO?.folha) return null;
    const l = (i.metas || []).filter(m => m.valor != null);
    const f = raiz.NRO.folha({ titulo:i.nome, subtitulo:i.periodo, aoFechar:() => (de?.isConnected ? de : doc.querySelector(`[data-meta="${raiz.CSS.escape(id)}"]`))?.focus({ preventScroll:true }),
      corpoHtml:`<div class="n-analise"><div class="topo" aria-live="polite">${topoDe(i)}</div>${i.info ? `<p class="n-ajuda">${esc(i.info)}</p>` : ''}
        ${i.valor != null && l.length > 1 ? `<fieldset><legend>Comparar com</legend>${l.map((m, k) => `<label><input type="radio" name="n-meta-base" value="${esc(m.chave)}"${k ? '' : ' checked'}><span>${esc(m.nome)}${k ? '' : ', a meta'}${m.nota ? `<small>${esc(m.nota)}</small>` : ''}</span><b>${esc(num(m.valor, i))}</b><em>${esc(distancia(i.valor, m.valor, i))}</em></label>`).join('')}</fieldset>` : ''}
        ${bloco('Histórico', `<div class="hist">${historia(i)}</div>`.replace('<div class="hist"></div>', ''))}${i.maisHtml || ''}</div>` });
    f.addEventListener('change', e => { if (e.target.name !== 'n-meta-base') return; const k = e.target.value; f.querySelector('.topo').innerHTML = topoDe(i, k); const h = f.querySelector('.hist'); if (h) h.innerHTML = historia(i, k); });
    return f; };
  const mudanca = i => i.antes == null ? '' : `<span class="n-muda${melhorou(i)}">${seta(i)}${esc(num(i.antes, i))} ${esc(i.quando || 'antes')}${melhorou(i) ? `<span class="sr">, ${melhorou(i).trim() === 'melhor' ? 'melhorou' : 'piorou'}</span>` : ''}</span>`;
  /* os nomes do que melhorou e do que piorou desde o período anterior */
  const mudancas = l => [['melhor', 'Melhorou'], ['pior', 'Piorou']].map(([q, t]) => { const x = l.filter(i => melhorou(i).trim() === q); return x.length ? `<div class="n-rumo ${q}"><b>${t}</b><ul>${x.map(i => `<li>${seta(i)}${esc(i.nome)}</li>`).join('')}</ul></div>` : ''; }).join('');
  UI.meta = { linha:linhaDeMeta, numero, rosto, placar, situacao, abrir, distancia, seta, rumo, mudanca, mudancas, melhorou:i => melhorou(i).trim() };
  if (!doc) return;
  doc.addEventListener('click', e => { const b = e.target.closest?.('button[data-meta]'); if (b) abrir(b.dataset.meta, b); });

  /* ---------------- a dica: uma só, junto do ponteiro ou do traço em foco ---------------- */
  let dicaEl = null, vivo = null;
  const acende = (m, sim) => { m.classList.toggle('on', sim); const f = m.parentElement;
    if (f?.classList.contains('n-me-faixas')) { if (f.dataset.larg === '1') f.querySelectorAll('n-barrinhas').forEach(b => b.pinta?.({ alvo:sim ? Number(m.dataset.i) : -1 })); return; }
    const b = m.querySelector('n-barrinhas'); if (b) { b.antes ??= JSON.parse(b.dataset.o || '{}').tom || 'me-forte'; b.pinta?.({ tom:sim ? 'tinta' : b.antes }); } };
  const mostrar = (m, cx, cy) => {
    if (!dicaEl?.isConnected) { dicaEl = doc.createElement('div'); dicaEl.className = 'n-me-dica'; dicaEl.setAttribute('role', 'tooltip'); dicaEl.append(doc.createElement('b'), doc.createElement('span')); }
    /* dentro de uma folha ou janela aberta, a dica fica no mesmo andar que ela */
    const casa = m.closest('dialog[open]') || doc.body; if (dicaEl.parentElement !== casa) casa.append(dicaEl);
    if (vivo !== m) { if (vivo) acende(vivo, false); vivo = m; acende(m, true); dicaEl.children[0].textContent = m.dataset.val || ''; dicaEl.children[1].textContent = m.dataset.rot || ''; }
    dicaEl.hidden = false; const w = dicaEl.offsetWidth, h = dicaEl.offsetHeight, alto = cy - h - 12;
    dicaEl.style.left = `${Math.max(8, Math.min(raiz.innerWidth - w - 8, cx - w / 2))}px`; dicaEl.style.top = `${alto < 8 ? cy + 18 : alto}px`;
  };
  const esconder = () => { if (dicaEl) dicaEl.hidden = true; if (vivo) { acende(vivo, false); vivo = null; } };
  const doAlvo = e => e.target.closest?.('.n-me-m');
  doc.addEventListener('pointermove', e => { const m = doAlvo(e); if (m && !m.disabled) mostrar(m, e.clientX, e.clientY); else if (vivo) esconder(); });
  /* o dia tocado já abre o detalhe: a dica dele só vem com o teclado */
  doc.addEventListener('focusin', e => { const m = doAlvo(e); if (m && (!m.classList.contains('n-me-dia') || m.matches(':focus-visible'))) { const r = m.getBoundingClientRect(); mostrar(m, r.left + r.width / 2, r.top); } });
  doc.addEventListener('focusout', e => { if (doAlvo(e)) esconder(); });
  doc.addEventListener('scroll', esconder, { passive:true });
  doc.addEventListener('keydown', e => {
    const m = doAlvo(e); if (!m) return; if (e.key === 'Escape') return esconder();
    const l = [...m.parentElement.children].filter(x => x.classList.contains('n-me-m') && !x.disabled), i = l.indexOf(m), passo = Number(m.parentElement.dataset.passo) || 1;
    const j = { ArrowRight:i + 1, ArrowDown:i + passo, ArrowLeft:i - 1, ArrowUp:i - passo, Home:0, End:l.length - 1 }[e.key]; if (j == null || !l[j]) return;
    e.preventDefault(); m.setAttribute('tabindex', '-1'); l[j].setAttribute('tabindex', '0'); l[j].focus();
  });
})(typeof window !== 'undefined' ? window : globalThis);
