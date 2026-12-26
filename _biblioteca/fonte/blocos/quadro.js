/* ============================================================
   QUADRO · as etapas de um trabalho lado a lado (kanban)

   Um quadro só para o ecossistema: Atividades, Trabalhos, Pedidos,
   Seleção, Studio e o Projects. Os mesmos dados viram quadro ou lista,
   e se agrupam por pessoa, prazo, origem ou o que a tela disser.

   Uso:

     const q = NRO.quadro(el, {
       id: 'atividades',                 // lembra modo, densidade, grupo e colunas recolhidas
       rotulo: 'Quadro da Órtese',       // o que o leitor de tela anuncia
       colunas: [
         { chave:'a_fazer', nome:'A fazer',      estado:'aberto' },
         { chave:'fazendo', nome:'Em andamento', estado:'andamento', limite:4 },
         { chave:'feito',   nome:'Concluída',    estado:'aprovado', recolhe:true },
       ],
       cartoes,                          // na ordem em que aparecem
       chave: c => c.id,                 // (o normal)
       coluna: c => c.status,
       cartao: c => ({ href:'#/atividades/card/' + c.codigo, titulo:c.titulo, codigo:c.codigo,
                       prazo:{ texto:'vence amanhã', tom:'atencao' }, pessoas:[c.dono] }),
       podeMover: (c, coluna) => true,   // sem aoMover, o quadro só se lê
       aoMover: async (c, destino) => salvou,
     });

   Coluna: chave, nome, estado (a marca de NRO_ESTADOS), limite (trabalho em
   curso: passar dele avisa, não impede), recolhe:true (nasce fechada: mostra
   a contagem e recebe cartão mesmo assim), criar:false (sem o +; a que recolhe já nasce sem).

   cartao(c) devolve o que ajuda a escolher, e nada além:
     titulo, codigo          href ou aoAbrir(c) abre o cartão
     prazo { texto, tom }    só quando importa
     nivel { texto, tom }    a prioridade, só se foge do normal
     alerta 'texto'          o que está travando; pinta a margem
     pessoas [{ nome, foto }]  ou pessoasHtml
     etiquetas [{ nome, tom }]   tom é uma família: 'ion', 'retina'…
     sinais [{ icone, texto, dica }]   miúdos: 1/3, dois comentários
     de 'texto'              de onde veio (reporte, solicitação)
     apagado:true            já não pede atenção
     extraHtml               o que for só desta tela, no fim do cartão

   aoMover(c, { coluna, grupo, antesDe, depoisDe, indice, deColuna, deGrupo })
     O cartão já aparece no lugar novo. Devolva false (ou lance um erro) e ele
     volta. antesDe e depoisDe são os cartões vizinhos, ou null.

   Criar em uma linha:
     criar: { texto:'Nova atividade', exemplo:'O que precisa ser feito',
              coluna:'a_fazer',                    // a de quem não escolheu
              aoCriar: async (texto, { coluna, grupo }) => criou,
              previa: texto => html,               // o que foi entendido, enquanto se escreve
              ajuda:'@pessoa, #etiqueta',          // antes de escrever
              mais: (texto, { coluna, grupo }) => …  }   // abre o formulário inteiro

   Agrupar (faixas no quadro, blocos na lista):
     agrupar: [{ chave:'pessoa', nome:'Pessoa', de: c => ({ chave, nome, ordem, html,
                                                                  recolhe }),   // nasce fechado
                 move:true,                        // arrastar entre grupos também vale
                 // de(c, lista) também diz se é a lista
                 ordenar:(a, b) => … }]

   Barra: busca { exemplo, texto:c => … }, filtros (iguais aos de UI.tabela),
     atalhos [{ chave, nome, passa:c => …, tom }]   com a contagem; somem quando é zero
     aoFiltrar(estado)       depois de cada busca ou filtro
     barra:false             sem a barra

   Outras: inicial { modo:'lista', densidade:'compacta', agrupar:'pessoa', filtros },
     modos:['quadro']        tira a troca, acoes(c) (mais itens no menu do cartão),
     vazio { titulo, texto, acaoHtml }, porVez:60, carregando:true, solto:true
     (sem a superfície: o quadro já está dentro de uma)

   O controle:
     q.cartoes(novos)  q.modo('lista')  q.agrupar('pessoa')  q.densidade('compacta')
     q.filtrar(chave, valor)  q.limpar()  q.visiveis()  q.compor('a_fazer', 'texto')
     q.focar(id)  q.mudar({ ...opcoes })  q.erro({ texto, fazer })  q.fim()

   Mover: arraste com o mouse; no toque, segure um instante e arraste; no
   teclado, espaço pega, as setas movem, espaço solta e Esc desiste. Quem não
   arrasta tem "Mover para" no menu do cartão. Tudo é anunciado.
   No celular aparece uma coluna por vez: deslize, ou toque no nome da etapa.

   No React: crie no useEffect, chame q.cartoes() quando os dados mudarem e
   q.fim() ao desmontar.
   ============================================================ */
(function (raiz) {
  'use strict';
  const UI = raiz.UI, NRO = raiz.NRO, doc = raiz.document, esc = UI.esc, ic = UI.ic, VIVOS = new WeakMap(), PRE = 'nro.quadro.';
  const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const junta = (...c) => c.filter(Boolean).join(' '), lista = v => v == null ? [] : Array.isArray(v) ? v : [v];
  const estreita = () => !!raiz.matchMedia?.('(max-width:760px)').matches, calmo = () => !!raiz.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
  const TOM = { andamento:'info', andamento1:'info', andamento2:'info', andamento3:'info', espera:'atencao', aprovado:'ok', recusado:'erro', vencido:'erro' };
  const marca = c => { const m = raiz.NRO_ESTADOS?.[c?.estado]; return m ? `<svg class="${junta('n-kan-marca', TOM[c.estado])}" viewBox="0 0 16 16" aria-hidden="true">${m}</svg>` : ''; };
  const ler = id => { try { return JSON.parse(raiz.localStorage.getItem(PRE + id)) || {}; } catch (_) { return {}; } };
  const guardar = t => { if (!t.c.id) return; const { modo, densidade, agrupar, abertas, fechadas } = t.e; try { raiz.localStorage.setItem(PRE + t.c.id, JSON.stringify({ modo, densidade, agrupar, abertas:[...abertas], fechadas:[...fechadas] })); } catch (_) {} };

  /* ---------- os dados ---------- */
  const idDe = (t, x) => String(t.c.chave ? t.c.chave(x) : x.id), itemDe = (t, id) => t.itens.find(x => idDe(t, x) === id);
  const colDe = (t, x) => t.sobre.get(idDe(t, x))?.coluna ?? (t.c.coluna ? t.c.coluna(x) : x.coluna);
  const coluna = (t, k) => t.c.colunas.find(c => c.chave === k);
  const agrupador = t => (t.c.agrupar || []).find(a => a.chave === t.e.agrupar) || null;
  const SEM = { chave:'', nome:'Sem grupo', ordem:1e9 };
  function grupoDe(t, x, a = agrupador(t)) { if (!a) return null; const s = t.sobre.get(idDe(t, x))?.grupo; return s !== undefined ? t.grupos.get(s) || SEM : a.de(x, emLista(t)) || SEM; }
  const emLista = t => t.e.modo === 'lista' || (estreita() && !!agrupador(t));
  const move = (t, x, k) => !!t.c.aoMover && (!t.c.podeMover || !!t.c.podeMover(x, k));
  const recolhida = (t, c) => estreita() && !emLista(t) ? false : c.recolhe ? !t.e.abertas.has(c.chave) : t.e.fechadas.has(c.chave);
  const filtrando = t => !!(t.e.busca || t.e.atalho || Object.values(t.e.filtros).some(Boolean));
  function passar(t, semAtalho) {
    const { c, e } = t, q = norm(e.busca).split(/\s+/).filter(Boolean), at = !semAtalho && (c.atalhos || []).find(a => a.chave === e.atalho);
    return t.itens.filter(x => { if (q.length) { const id = idDe(t, x), d = t.texto.get(id) ?? (t.texto.set(id, norm(c.busca?.texto ? c.busca.texto(x) : c.cartao(x).titulo)), t.texto.get(id)); if (!q.every(p => d.includes(p))) return false; }
      return (c.filtros || []).every(f => !e.filtros[f.chave] || (f.passa ? f.passa(x, e.filtros[f.chave]) : lista(f.valor(x)).map(String).includes(String(e.filtros[f.chave])))) && (!at || at.passa(x)); });
  }
  function agrupados(t, itens, a) {
    const g = new Map(); for (const x of itens) { const o = grupoDe(t, x, a), k = String(o.chave); if (!g.has(k)) g.set(k, { ...o, chave:k, itens:[] }); g.get(k).itens.push(x); }
    const r = [...g.values()].sort((p, q) => (p.ordem ?? 0) - (q.ordem ?? 0) || String(p.nome).localeCompare(String(q.nome), 'pt-BR'));
    if (a.ordenar) r.forEach(o => o.itens.sort(a.ordenar)); t.grupos = new Map(r.map(o => [o.chave, o])); return r;
  }

  /* ---------- o cartão ---------- */
  const etiquetas = (l, max) => l?.length ? `<span class="n-kan-ets">${l.slice(0, max).map(x => `<span class="${junta('n-kan-et', x.tom && 'tom-' + x.tom)}">${esc(x.nome)}</span>`).join('')}${l.length > max ? `<span class="n-kan-et" data-dica="${esc(l.slice(max).map(x => x.nome).join(', '))}">mais ${l.length - max}</span>` : ''}</span>` : '';
  const sinais = l => (l || []).filter(Boolean).map(s => `<span class="n-kan-sinal"${s.dica ? ` data-dica="${esc(s.dica)}"` : ''}>${s.icone ? ic(s.icone, 'p') : ''}${esc(s.texto ?? '')}${s.dica ? `<span class="sr">${esc(s.dica)}</span>` : ''}</span>`).join('');
  const gente = d => d.pessoasHtml || (d.pessoas?.length ? UI.pessoas(d.pessoas, 3) : '');
  const prazo = d => d.prazo ? `<span class="${junta('n-kan-prazo', d.prazo.tom)}">${esc(d.prazo.texto)}</span>` : '';
  const nivel = d => d.nivel ? `<span class="${junta('n-kan-nivel', d.nivel.tom)}">${ic(d.nivel.icone || 'bandeira', 'p')}${esc(d.nivel.texto)}</span>` : '';
  const nome = (t, d) => { const cls = 'n-cobre n-kan-tit', aj = t.c.aoMover ? ` aria-describedby="${t.uid}-aj"` : ''; return d.href ? `<a class="${cls}" href="${esc(d.href)}" draggable="false"${aj}>${d.tituloHtml || esc(d.titulo)}</a>` : `<button type="button" class="${cls}"${aj}>${d.tituloHtml || esc(d.titulo)}</button>`; };
  const oNome = (t, x) => { const d = t.c.cartao(x); return [d.codigo, d.titulo].filter(Boolean).join(', '); };
  function cartao(t, x) {
    const id = idDe(t, x), d = t.c.cartao(x), pode = move(t, x, colDe(t, x)), menu = pode || t.c.acoes, ps = gente(d), pz = prazo(d), sn = sinais(d.sinais), topo = d.codigo || d.de || d.nivel;
    return `<li class="${junta('n-kan-cartao', d.alerta && 'trava', d.apagado && 'apagado', pode && 'move', t.novos.has(id) && 'novo')}" data-id="${esc(id)}">${topo ? `<div class="n-kan-topo"><span class="n-cod">${esc(d.codigo || '')}</span>${d.de ? `<span class="n-kan-de">${esc(d.de)}</span>` : ''}${nivel(d)}</div>` : ''}
      ${nome(t, d)}${d.alerta ? `<p class="n-kan-alerta">${ic('alerta', 'p')}${esc(d.alerta)}</p>` : ''}${etiquetas(d.etiquetas, 2)}${d.extraHtml || ''}${ps || pz || sn ? `<div class="n-kan-pe">${ps}<span class="n-kan-meta">${sn}${pz}</span></div>` : ''}
      ${menu ? `<button type="button" class="n-bic p n-kan-menu" data-n-menu aria-label="Ações de ${esc(oNome(t, x))}">${ic('opcoes')}</button>` : ''}</li>`;
  }
  function linha(t, x) {
    const id = idDe(t, x), d = t.c.cartao(x), c = coluna(t, colDe(t, x)), pode = move(t, x, colDe(t, x));
    return `<li class="${junta('n-kan-linha', d.alerta && 'trava', d.apagado && 'apagado', t.novos.has(id) && 'novo')}" data-id="${esc(id)}">${pode ? `<button type="button" class="n-bic p" data-n-menu data-dica="${esc(c?.nome || '')}" aria-label="Etapa: ${esc(c?.nome || '')}. Mudar a etapa de ${esc(oNome(t, x))}">${marca(c) || ic('opcoes')}</button>` : `<span class="n-kan-est" data-dica="${esc(c?.nome || '')}">${marca(c)}<span class="sr">${esc(c?.nome || '')}</span></span>`}
      <span class="n-kan-tx">${nome(t, d)}<span class="n-kan-sub">${d.codigo ? `<span class="n-cod">${esc(d.codigo)}</span>` : ''}${c && agrupador(t) ? `<span>${esc(c.nome)}</span>` : ''}${d.de ? `<span>${esc(d.de)}</span>` : ''}${d.alerta ? `<span class="atencao">${esc(d.alerta)}</span>` : ''}</span></span>
      <span class="n-kan-fim">${etiquetas(d.etiquetas, 2)}${sinais(d.sinais)}${nivel(d)}${prazo(d)}</span><span class="n-kan-quem">${gente(d)}</span></li>`;
  }

  /* ---------- a coluna, as faixas, a lista ---------- */
  const compositor = (t, k, g) => { const o = t.compor; if (!o || o.coluna !== k || (o.grupo ?? '') !== (g ?? '')) return ''; const c = t.c.criar;
    return `<form class="n-kan-compor" data-n-compor><textarea rows="1" aria-label="${esc(c.texto || 'Novo cartão')}" placeholder="${esc(c.exemplo || 'O que precisa ser feito')}">${esc(o.texto || '')}</textarea><div class="n-kan-previa" aria-live="polite">${o.texto && c.previa ? c.previa(o.texto) : esc(c.ajuda || '')}</div><div class="n-acoes"><button class="btn mini solid">Criar</button>${c.mais ? '<button type="button" class="btn mini" data-n-mais-campos>Mais campos</button>' : ''}<button type="button" class="n-bic p" data-n-descompor aria-label="Fechar">${ic('fechar')}</button></div></form>`; };
  const conta = (c, n) => !n && !c.limite ? '' : `<span class="${junta('n-kan-n', c.limite && n > c.limite && 'passou')}">${c.limite ? `${n} de ${c.limite}` : n}</span>`;
  const cria = (t, c) => t.c.criar && (c.criar ?? !c.recolhe) && (!t.c.criar.pode || t.c.criar.pode(c.chave));
  const cabeca = (t, c, n, { sozinha } = {}) => { const fecha = recolhida(t, c), podeFechar = n > 0 && (c.recolhe || fecha);
    return `<header class="n-kan-cab"><h3>${marca(c)}<span>${esc(c.nome)}</span>${conta(c, n)}</h3>${podeFechar ? `<button type="button" class="n-bic p" data-n-dobra="${esc(c.chave)}" aria-expanded="${!fecha}" aria-label="${fecha ? 'Mostrar' : 'Recolher'} ${esc(c.nome)}" data-dica="${fecha ? 'Mostrar' : 'Recolher'}">${ic(fecha ? 'expandir' : 'recolher')}</button>` : ''}${cria(t, c) && !sozinha ? `<button type="button" class="n-bic p" data-n-cria="${esc(c.chave)}" aria-label="${esc(t.c.criar.texto || 'Novo cartão')} em ${esc(c.nome)}" data-dica="${esc(t.c.criar.texto || 'Novo cartão')}">${ic('mais')}</button>` : ''}</header>${c.limite && n > c.limite ? `<p class="n-kan-limite">Acima do limite de ${c.limite}</p>` : ''}`; };
  function celula(t, c, itens, g, semCabeca) {
    const fecha = recolhida(t, c), n = itens.length, ate = t.e.ate[c.chave] || t.c.porVez || 60, comp = compositor(t, c.chave, g);
    return `<section class="${junta('n-kan-col', !n && !comp && 'vazia', fecha && n && 'fechada')}" data-col="${esc(c.chave)}"${g != null ? ` data-grupo="${esc(g)}"` : ''} aria-label="${esc(`${c.nome}, ${n === 1 ? 'um cartão' : n + ' cartões'}`)}">${semCabeca ? (fecha && n ? `<button type="button" class="n-kan-guardados" data-n-dobra="${esc(c.chave)}">${n}<span class="sr"> em ${esc(c.nome)}. Mostrar</span></button>` : '') : cabeca(t, c, n)}${comp}<ul class="n-kan-cartoes" role="list">${itens.slice(0, ate).map(x => cartao(t, x)).join('')}</ul>${n > ate ? `<button type="button" class="btn mini ghost" data-n-mais="${esc(c.chave)}">Mostrar mais ${Math.min(n - ate, t.c.porVez || 60)}</button>` : ''}${g == null && !comp && cria(t, c) ? `<button type="button" class="btn ghost n-kan-cria" data-n-cria="${esc(c.chave)}">${ic('mais')}${esc(t.c.criar.texto || 'Novo cartão')}</button>` : ''}</section>`;
  }
  const trilhos = (t, por) => t.c.colunas.map(c => (por.get(c.chave) || []).length && !recolhida(t, c) || t.compor?.coluna === c.chave ? 'minmax(var(--n-kan-larga),1fr)' : 'minmax(var(--n-kan-fina),.36fr)').join(' ');
  const porColuna = (t, itens) => { const m = new Map(t.c.colunas.map(c => [c.chave, []])); for (const x of itens) { const k = colDe(t, x); (m.get(k) || m.values().next().value).push(x); } return m; };
  function grade(t, itens) { const por = porColuna(t, itens);
    return `<div class="n-kan-etapas" role="group" aria-label="Etapas">${t.c.colunas.map(c => `<button type="button" data-n-etapa="${esc(c.chave)}" aria-pressed="false">${esc(c.nome)}${conta(c, por.get(c.chave).length)}</button>`).join('')}</div>
      <div class="n-kan-grade" style="--n-kan-cols:${trilhos(t, por)}">${t.c.colunas.map(c => celula(t, c, por.get(c.chave), null)).join('')}</div>`; }
  function faixas(t, itens, a) { const por = porColuna(t, itens), cols = trilhos(t, por);
    return `<div class="n-kan-faixas" style="--n-kan-cols:${cols}"><div class="n-kan-grade n-kan-cabs">${t.c.colunas.map(c => `<div class="n-kan-col" data-cab="${esc(c.chave)}">${cabeca(t, c, por.get(c.chave).length, { sozinha:true })}</div>`).join('')}</div>
      ${agrupados(t, itens, a).map(g => { const p = porColuna(t, g.itens); return `<section class="n-kan-faixa" aria-label="${esc(`${g.nome}, ${g.itens.length}`)}"><header>${g.html || `<b>${esc(g.nome)}</b>`}<span class="n-kan-n">${g.itens.length}</span></header><div class="n-kan-grade">${t.c.colunas.map(c => celula(t, c, p.get(c.chave), g.chave, true)).join('')}</div></section>`; }).join('')}</div>`; }
  function comoLista(t, itens, a) {
    const gs = a ? agrupados(t, itens, a) : (() => { const p = porColuna(t, itens); return t.c.colunas.map(c => ({ chave:c.chave, nome:c.nome, col:c, itens:p.get(c.chave) })).filter(g => g.itens.length); })(), cc = t.compor;
    return `${cc ? `<div class="n-kan-compor-solto">${compositor(t, cc.coluna, cc.grupo)}</div>` : ''}<div class="n-kan-lista">${gs.map(g => { const fecha = g.col ? recolhida(t, g.col) : g.recolhe && !t.e.abertas.has('g:' + g.chave), ate = t.e.ate[g.chave] || t.c.porVez || 60;
      return `<section class="n-kan-grupo" aria-label="${esc(`${g.nome}, ${g.itens.length}`)}"><header>${g.html || `<b>${g.col ? marca(g.col) : ''}${esc(g.nome)}</b>`}${g.col ? conta(g.col, g.itens.length) : `<span class="n-kan-n">${g.itens.length}</span>`}${g.col?.recolhe || g.recolhe || fecha ? `<button type="button" class="n-bic p" data-n-dobra="${esc((g.col ? '' : 'g:') + g.chave)}" aria-expanded="${!fecha}" aria-label="${fecha ? 'Mostrar' : 'Recolher'} ${esc(g.nome)}">${ic(fecha ? 'expandir' : 'recolher')}</button>` : ''}</header>${fecha ? '' : `<ul role="list">${g.itens.slice(0, ate).map(x => linha(t, x)).join('')}</ul>${g.itens.length > ate ? `<button type="button" class="btn mini ghost" data-n-mais="${esc(g.chave)}">Mostrar mais ${Math.min(g.itens.length - ate, t.c.porVez || 60)}</button>` : ''}`}</section>`; }).join('')}</div>`; }
  const esqueleto = t => `<div class="n-kan-grade" aria-hidden="true" style="--n-kan-cols:repeat(${Math.min(4, t.c.colunas?.length || 4)},minmax(var(--n-kan-larga),1fr))">${[2, 3, 1, 2].slice(0, Math.min(4, t.c.colunas?.length || 4)).map(n => `<div class="n-kan-col"><span class="n-esq n-kan-esq-t"></span>${'<span class="n-esq n-kan-esq"></span>'.repeat(n)}</div>`).join('')}</div>`;

  /* ---------- a barra ---------- */
  function barra(t) {
    const { c, e } = t; if (c.barra === false) return ''; const modos = c.modos || ['quadro', 'lista'], ativos = Object.values(e.filtros).filter(Boolean).length + (e.atalho ? 1 : 0);
    const base = passar(t, true), ats = (c.atalhos || []).map(a => ({ ...a, n:base.filter(a.passa).length })).filter(a => a.n || a.chave === e.atalho), temFiltro = c.filtros?.length || ats.length;
    return `<div class="n-kan-barra">${c.busca ? `<div class="n-busca">${ic('buscar')}<input type="search" data-n-busca value="${esc(e.busca)}" placeholder="${esc(c.busca.exemplo || 'Buscar')}" aria-label="${esc(c.busca.rotulo || c.busca.exemplo || 'Buscar')}" autocomplete="off"></div>` : ''}
      ${temFiltro ? `<button type="button" class="btn ghost n-kan-filtra" data-n-filtra aria-label="Filtrar" aria-expanded="${!!t.aberta}">${ic('filtrar')}<span>Filtrar</span>${ativos ? `<span class="n-kan-n">${ativos}</span>` : ''}</button><div class="${junta('n-kan-filtros', t.aberta && 'aberta')}">${(c.filtros || []).map(f => UI.filtro({ nome:f.nome, valor:e.filtros[f.chave], opcoes:[['', f.todos || 'Todos'], ...f.opcoes], dados:`data-n-filtro="${esc(f.chave)}"` })).join('')}${ats.map(a => `<button type="button" class="${junta('n-escolha n-kan-atalho', a.tom)}" data-n-atalho="${esc(a.chave)}" aria-pressed="${a.chave === e.atalho}">${esc(a.nome)}<span>${a.n}</span></button>`).join('')}</div>` : ''}
      <div class="n-kan-modos">${c.barraHtml || ''}${modos.length > 1 ? `<div class="n-recorte" role="group" aria-label="Ver como">${[['quadro', 'Quadro'], ['lista', 'Lista']].map(([k, n]) => `<button type="button" data-n-modo="${k}" aria-pressed="${e.modo === k}" aria-label="${n}" data-dica="${n}">${ic(k)}</button>`).join('')}</div>` : ''}<button type="button" class="btn ghost" data-n-exibir aria-haspopup="menu" aria-label="Exibir" data-dica="Agrupar e exibir">${ic('ajustes')}${agrupador(t) ? `<span>${esc('Por ' + agrupador(t).nome.toLowerCase())}</span>` : ''}</button></div></div>`;
  }

  /* ---------- desenhar: guarda foco e rolagem, e mostra de onde cada um veio ---------- */
  function flip(t, fn) {
    if (calmo() || t.itens.length > 160 || !t.el.isConnected) return fn();
    const de = new Map([...t.el.querySelectorAll('[data-id]')].map(n => [n.dataset.id, n.getBoundingClientRect()])); fn();
    t.el.querySelectorAll('[data-id]').forEach(n => { const a = de.get(n.dataset.id); if (!a || n.classList.contains('vaga')) return; const b = n.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top; if (Math.abs(x) + Math.abs(y) > 2 && Math.abs(y) < 1400) n.animate([{ transform:`translate(${x}px,${y}px)` }, { transform:'none' }], { duration:180, easing:'cubic-bezier(.2,.7,.2,1)' }); });
  }
  function desenhar(t, soCorpo) {
    if (t.mao) { t.adiado = true; return; }
    const at = doc.activeElement, dentro = t.el.contains(at), foco = dentro && { id:at.closest('[data-id]')?.dataset.id, menu:at.matches('[data-n-menu]'), busca:at.matches('[data-n-busca]') && [at.selectionStart, at.selectionEnd], compor:!!at.closest('[data-n-compor]'), dado:['nDobra', 'nCria', 'nEtapa', 'nModo', 'nAtalho', 'nFiltro', 'nExibir'].map(k => at.dataset[k] != null && [k, at.dataset[k]]).find(Boolean) };
    const g = t.el.querySelector('.n-kan-grade'), rx = g?.scrollLeft || 0, ry = [...t.el.querySelectorAll('.n-kan-col')].map(c => [c.dataset.col, c.dataset.grupo, c.querySelector('.n-kan-cartoes')?.scrollTop]);
    flip(t, () => {
      const a = agrupador(t), itens = passar(t), lst = emLista(t); let miolo;
      if (t.falha) miolo = UI.nota('erro', `${esc(t.falha.texto)}${t.falha.fazer ? '<div class="n-acoes"><button type="button" class="btn ghost mini" data-n-refaz>Tentar de novo</button></div>' : ''}`);
      else if (t.c.carregando) miolo = esqueleto(t);
      else if (!itens.length && filtrando(t)) miolo = `<div class="n-vazio"><p>Nada com esta busca ou este filtro.</p><div class="n-acoes"><button type="button" class="btn ghost" data-n-limpa>Limpar</button></div></div>`;
      else if (!itens.length && !t.itens.length && t.c.vazio && !t.compor) miolo = UI.vazio(t.c.vazio);
      else miolo = lst ? comoLista(t, itens, a) : a ? faixas(t, itens, a) : grade(t, itens);
      t.el.className = junta('n-kan', t.c.solto && 'solto', t.e.densidade === 'compacta' && 'compacta', lst && 'e-lista', t.c.classe);
      if (!soCorpo || !t.pe) { t.el.innerHTML = `<div data-n-barra>${t.c.carregando ? '' : barra(t)}</div><div data-n-corpo></div><p class="sr" id="${t.uid}-aj">Espaço pega o cartão, as setas movem, espaço solta e Esc desiste.</p><p class="sr" aria-live="assertive" data-n-voz></p>`; t.pe = true; }
      else if (soCorpo === 'barra') t.el.querySelector('[data-n-barra]').innerHTML = barra(t);
      const corpo = t.el.querySelector('[data-n-corpo]'); corpo.innerHTML = miolo; if (t.c.rotulo) { corpo.setAttribute('role', 'region'); corpo.setAttribute('aria-label', t.c.rotulo); }
    });
    t.novos.clear(); ry.forEach(([c, gr, y]) => { if (y) { const n = achar(t, c, gr)?.querySelector('.n-kan-cartoes'); if (n) n.scrollTop = y; } });
    const g2 = t.el.querySelector('.n-kan-grade'); if (g2 && estreita() && !emLista(t)) { if (g) g2.scrollLeft = rx; else etapaInicial(t); marcarEtapa(t); g2.addEventListener('scroll', () => marcarEtapa(t), { passive:true }); }
    roving(t);
    if (foco) { const n = foco.compor ? t.el.querySelector('[data-n-compor] textarea') : foco.busca ? t.el.querySelector('[data-n-busca]') : foco.id ? t.el.querySelector(`[data-id="${CSS.escape(foco.id)}"] ${foco.menu ? '[data-n-menu]' : '.n-cobre'}`) : foco.dado ? t.el.querySelector(`[data-${foco.dado[0].replace(/[A-Z]/g, m => '-' + m.toLowerCase())}="${CSS.escape(foco.dado[1])}"]`) : null;
      n?.focus({ preventScroll:true }); if (foco.busca && n) n.setSelectionRange(...foco.busca); }
    crescer(t.el.querySelector('[data-n-compor] textarea'));
  }
  const achar = (t, c, g) => [...t.el.querySelectorAll('.n-kan-col[data-col]')].find(n => n.dataset.col === c && (n.dataset.grupo ?? null) === (g ?? null));
  const crescer = a => { if (a) { a.style.height = 'auto'; a.style.height = a.scrollHeight + 2 + 'px'; } };
  const dizer = (t, s) => { const v = t.el.querySelector('[data-n-voz]'); if (v) { v.textContent = ''; raiz.setTimeout(() => { v.textContent = s; }, 20); } };
  /* um ponto de parada do Tab por coluna; dentro dela, as setas */
  function roving(t) { t.el.querySelectorAll('.n-kan-cartoes, .n-kan-grupo ul').forEach(u => { const l = [...u.querySelectorAll('.n-cobre')], eu = l.find(n => n.closest('[data-id]').dataset.id === t.ultimo) || l[0]; l.forEach(n => { n.tabIndex = n === eu ? 0 : -1; }); }); }

  /* ---------- uma coluna por vez (celular) ---------- */
  const naVista = t => { const g = t.el.querySelector('.n-kan-grade'), cs = g ? [...g.children] : []; if (!cs.length) return null; const m = g.scrollLeft + g.clientWidth / 2; return cs.reduce((a, b) => Math.abs(b.offsetLeft + b.offsetWidth / 2 - m) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - m) ? b : a); };
  function marcarEtapa(t) { const v = naVista(t), b = t.el.querySelector('.n-kan-etapas'); if (!v || !b) return; [...b.children].forEach(x => { const eu = x.dataset.nEtapa === v.dataset.col; if ((x.getAttribute('aria-pressed') === 'true') !== eu) { x.setAttribute('aria-pressed', eu); if (eu) b.scrollTo({ left:x.offsetLeft - (b.clientWidth - x.offsetWidth) / 2, behavior:calmo() ? 'auto' : 'smooth' }); } }); }
  function irPara(t, k, ja) { const g = t.el.querySelector('.n-kan-grade'), c = achar(t, k); if (g && c) g.scrollTo({ left:c.offsetLeft - g.offsetLeft - (g.clientWidth - c.offsetWidth) / 2, behavior:ja || calmo() ? 'auto' : 'smooth' }); }
  function etapaInicial(t) { const n = k => t.itens.filter(x => colDe(t, x) === k).length, c = t.c.colunas.find(c => /^andamento/.test(c.estado || '') && n(c.chave)) || t.c.colunas.find(c => !c.recolhe && n(c.chave)) || t.c.colunas[0]; if (c) irPara(t, c.chave, true); }

  /* ---------- soltar: o cartão já fica no lugar; se não salvar, volta ---------- */
  async function assentar(t, id, d) {
    const x = itemDe(t, id), foto = { itens:t.itens, sobre:new Map(t.sobre) }, v = t.versao, g = grupoDe(t, x), de = { deColuna:colDe(t, x), deGrupo:g ? String(g.chave) : null };
    const resto = t.itens.filter(y => y !== x), onde = d.antesDe ? resto.indexOf(d.antesDe) : d.depoisDe ? resto.indexOf(d.depoisDe) + 1 : resto.length; t.itens = [...resto.slice(0, onde), x, ...resto.slice(onde)];
    t.sobre.set(id, { coluna:d.coluna, ...(d.grupo != null ? { grupo:d.grupo } : {}) }); t.ultimo = id; desenhar(t);
    let ok; try { ok = await t.c.aoMover(x, { ...d, grupo:d.grupo ?? null, ...de }); } catch (e) { ok = false; raiz.console?.error(e); }
    if (ok === false && t.versao === v && VIVOS.get(t.el) === t) { t.itens = foto.itens; t.sobre = foto.sobre; desenhar(t); dizer(t, `${oNome(t, x)} voltou para ${coluna(t, de.deColuna)?.nome}.`); }
  }
  function destinoDe(t, li) { const col = li.closest('.n-kan-col'), l = [...li.parentNode.children], i = l.indexOf(li), viz = n => n ? itemDe(t, n.dataset.id) : null; return { coluna:col.dataset.col, grupo:col.dataset.grupo ?? null, indice:i, antesDe:viz(l[i + 1]), depoisDe:viz(l[i - 1]) }; }
  const pode = (t, x, col) => { const k = col.dataset.col, g = col.dataset.grupo, eu = grupoDe(t, x); return (k === colDe(t, x) || move(t, x, k)) && (g == null || agrupador(t)?.move || String(eu?.chave ?? '') === g); };

  /* ---------- arrastar ---------- */
  function armar(t, li, ev) {
    const ac = new AbortController(), op = { signal:ac.signal }, toque = ev.pointerType === 'touch', x0 = ev.clientX, y0 = ev.clientY; let relogio, m = null;
    const largar = () => { clearTimeout(relogio); ac.abort(); };
    const pegar = () => { const r = li.getBoundingClientRect(), f = li.cloneNode(true); f.className = junta(li.className, 'n-kan-voa', t.e.densidade === 'compacta' && 'compacta'); f.removeAttribute('data-id'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = `width:${r.width}px;left:${r.left}px;top:${r.top}px`;
      (t.el.closest('dialog') || doc.body).append(f); m = t.mao = { id:li.dataset.id, li, f, pai:li.parentNode, irmao:li.nextElementSibling, x:x0, y:y0, alt:r.height, item:itemDe(t, li.dataset.id) }; li.classList.add('vaga'); t.el.classList.add('arrastando'); if (toque) raiz.navigator?.vibrate?.(8); doc.getSelection?.()?.removeAllRanges?.(); quadroVivo(); };
    const fim = (ok, e) => { largar(); if (!m) return; const { li, f } = m, alvo = ok && m.valido !== false; if (!alvo) m.pai.insertBefore(li, m.irmao); cancelAnimationFrame(m.raf); clearTimeout(m.passa); const d = alvo ? destinoDe(t, li) : null, mudou = d && (li.parentNode !== m.pai || li.nextElementSibling !== m.irmao), id = m.id, r = li.getBoundingClientRect();
      li.classList.remove('vaga'); t.el.classList.remove('arrastando'); t.el.querySelectorAll('.alvo,.nega').forEach(n => n.classList.remove('alvo', 'nega')); t.mao = null;
      if (calmo()) f.remove(); else { li.style.visibility = 'hidden'; f.animate([{ transform:f.style.transform }, { transform:`translate(${r.left - parseFloat(f.style.left)}px,${r.top - parseFloat(f.style.top)}px)` }], { duration:140, easing:'cubic-bezier(.2,.7,.2,1)' }).finished.catch(() => {}).then(() => { f.remove(); li.style.visibility = ''; t.el.querySelector(`[data-id="${CSS.escape(id)}"]`)?.style.removeProperty('visibility'); }); }
      /* o clique que vem depois de soltar não abre o cartão */
      if (e?.type === 'pointerup') { const cala = c => { c.preventDefault(); c.stopPropagation(); }; raiz.addEventListener('click', cala, { capture:true, once:true }); setTimeout(() => raiz.removeEventListener('click', cala, true), 60); }
      if (mudou) { assentar(t, id, d); const n = t.el.querySelector(`[data-id="${CSS.escape(id)}"]`); if (n && !calmo()) { n.style.visibility = 'hidden'; } dizer(t, `${oNome(t, itemDe(t, id))} em ${coluna(t, d.coluna).nome}, posição ${d.indice + 1}.`); } else if (t.adiado) desenhar(t); t.adiado = false; };
    const mirar = () => { const { x, y, li, item } = m, cs = [...t.el.querySelectorAll('.n-kan-col[data-col]')], g = t.el.querySelector('.n-kan-grade:not(.n-kan-cabs)'); let c;
      if (estreita()) c = naVista(t); else { const noX = cs.filter(n => { const r = n.getBoundingClientRect(); return x >= r.left - 4 && x <= r.right + 4; }); c = noX.length < 2 ? noX[0] : noX.reduce((a, b) => dist(b, y) < dist(a, y) ? b : a); }
      if (!c || !g) return; const ok = pode(t, item, c); cs.forEach(n => { n.classList.toggle('alvo', ok && n === c); n.classList.toggle('nega', !ok && n === c); }); m.valido = ok; if (!ok) return;
      const u = c.querySelector('.n-kan-cartoes'), yy = y - u.getBoundingClientRect().top + u.scrollTop, irmaos = [...u.children].filter(n => n !== li), ref = c.classList.contains('fechada') ? null : irmaos.find(n => yy < n.offsetTop + n.offsetHeight / 2) || null;
      if (li.parentNode !== u || li.nextElementSibling !== ref) flip(t, () => u.insertBefore(li, ref)); };
    const dist = (n, y) => { const r = n.closest('.n-kan-faixa')?.getBoundingClientRect() || n.getBoundingClientRect(); return y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0; };
    /* perto da borda, a coluna, o quadro ou a página andam */
    const quadroVivo = () => { if (!m || t.mao !== m) return; const g = t.el.querySelector('.n-kan-grade:not(.n-kan-cabs)'), r = g?.getBoundingClientRect(), vel = (v, a, b, z) => v < a + z ? -Math.ceil((a + z - v) / 5) : v > b - z ? Math.ceil((v - b + z) / 5) : 0;
      const u = m.li.closest('.n-kan-cartoes'), ur = u?.getBoundingClientRect(); if (u && u.scrollHeight > u.clientHeight + 2 && m.y > ur.top - 20 && m.y < ur.bottom + 20) u.scrollTop += vel(m.y, ur.top, ur.bottom, 44); else raiz.scrollBy(0, vel(m.y, 64, raiz.innerHeight - 40, 40));
      if (r && estreita()) { const lado = m.x < r.left + 34 ? -1 : m.x > r.right - 34 ? 1 : 0; if (!lado) { clearTimeout(m.passa); m.passa = null; } else if (!m.passa) m.passa = setTimeout(() => { const v = naVista(t), n = lado < 0 ? v?.previousElementSibling : v?.nextElementSibling; if (n) irPara(t, n.dataset.col); setTimeout(() => { if (m) { m.passa = null; mirar(); } }, 420); }, 380); }
      else if (g && g.scrollWidth > g.clientWidth + 2) g.scrollLeft += vel(m.x, Math.max(0, r.left), Math.min(raiz.innerWidth, r.right), 60);
      m.raf = requestAnimationFrame(quadroVivo); };
    if (toque) relogio = setTimeout(pegar, 260);
    raiz.addEventListener('pointermove', e => { if (e.pointerId !== ev.pointerId) return; const d = Math.hypot(e.clientX - x0, e.clientY - y0); if (!m) { if (toque) { if (d > 9) largar(); return; } if (d < 5) return; pegar(); } m.x = e.clientX; m.y = e.clientY; m.f.style.transform = `translate(${m.x - x0}px,${m.y - y0}px) rotate(1.2deg)`; mirar(); }, op);
    raiz.addEventListener('pointerup', e => { if (e.pointerId === ev.pointerId) fim(true, e); }, op); raiz.addEventListener('pointercancel', e => { if (e.pointerId === ev.pointerId) fim(false, e); }, op);
    raiz.addEventListener('keydown', e => { if (e.key === 'Escape' && m) { e.preventDefault(); e.stopPropagation(); fim(false, e); } }, { ...op, capture:true }); raiz.addEventListener('blur', () => fim(false), op);
  }

  /* ---------- mover pelo teclado ---------- */
  function tecla(t, ev) {
    const li = ev.target.closest('[data-id]'); if (!li || !ev.target.matches('.n-cobre')) return; const k = ev.key, x = itemDe(t, li.dataset.id), m = t.mao, vai = n => { if (n) { n.focus(); n.scrollIntoView({ block:'nearest', inline:'nearest' }); } };
    if (m?.tecla) {
      if (k === 'Tab') return pousar(t, false); ev.preventDefault(); ev.stopPropagation();
      if (k === ' ' || k === 'Enter') return pousar(t, true); if (k === 'Escape') return pousar(t, false);
      const u = li.parentNode, col = li.closest('.n-kan-col'), l = [...u.children], i = l.indexOf(li); let feito = false;
      const por = (c, ref) => { flip(t, () => c.querySelector('.n-kan-cartoes').insertBefore(li, ref || null)); feito = true; };
      if (k === 'ArrowUp' && i > 0) por(col, l[i - 1]); else if (k === 'ArrowDown' && i < l.length - 1) por(col, l[i + 2]); else if (k === 'Home') por(col, l.find(n => n !== li)); else if (k === 'End') por(col, null);
      else if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') { const lado = k === 'ArrowLeft' || k === 'ArrowRight', cs = [...t.el.querySelectorAll('.n-kan-col[data-col]')].filter(c => lado ? (c.dataset.grupo ?? '') === (col.dataset.grupo ?? '') : c.dataset.col === col.dataset.col); let j = cs.indexOf(col); const p = k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1; do { j += p; } while (cs[j] && !pode(t, x, cs[j])); if (cs[j]) { por(cs[j], cs[j].querySelector('.n-kan-cartoes').children[lado ? i : p < 0 ? 1e6 : 0]); if (estreita()) irPara(t, cs[j].dataset.col); } }
      t.el.querySelectorAll('.alvo').forEach(n => n.classList.remove('alvo')); li.closest('.n-kan-col').classList.add('alvo'); vai(ev.target);
      const d = destinoDe(t, li), g = d.grupo != null ? t.grupos.get(d.grupo)?.nome + ', ' : ''; dizer(t, feito ? `${g || ''}${coluna(t, d.coluna).nome}, posição ${d.indice + 1} de ${li.parentNode.children.length}.` : 'Não há para onde ir.'); return;
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (k === ' ') { ev.preventDefault(); if (emLista(t)) return menuDe(t, li.querySelector('[data-n-menu]')); if (!li.classList.contains('move')) return dizer(t, 'Este cartão não se move por aqui.');
      t.mao = { tecla:true, id:li.dataset.id, li, pai:li.parentNode, irmao:li.nextElementSibling, item:x }; li.classList.add('na-mao'); t.el.classList.add('pegou'); li.closest('.n-kan-col').classList.add('alvo'); const d = destinoDe(t, li); return dizer(t, `${oNome(t, x)} na mão. ${coluna(t, d.coluna).nome}, posição ${d.indice + 1}. As setas movem, espaço solta, Esc desiste.`); }
    const l = [...li.parentNode.querySelectorAll('.n-cobre')], i = l.indexOf(ev.target);
    if (k === 'ArrowDown' || k === 'ArrowUp') { ev.preventDefault(); const p = k === 'ArrowDown' ? 1 : -1; if (l[i + p]) return vai(l[i + p]); const us = [...t.el.querySelectorAll('.n-kan-grupo ul, .n-kan-cartoes')].filter(u => emLista(t) || u.closest('.n-kan-col').dataset.col === li.closest('.n-kan-col').dataset.col), n = us[us.indexOf(li.parentNode) + p]?.querySelectorAll('.n-cobre'); return vai(n?.[p > 0 ? 0 : n.length - 1]); }
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && !emLista(t)) { ev.preventDefault(); const col = li.closest('.n-kan-col'), cs = [...col.parentNode.children], p = k === 'ArrowLeft' ? -1 : 1; for (let j = cs.indexOf(col) + p; cs[j]; j += p) { const n = cs[j].classList.contains('fechada') ? [] : cs[j].querySelectorAll('.n-cobre'); if (n.length) { if (estreita()) irPara(t, cs[j].dataset.col); return vai(n[Math.min(i, n.length - 1)]); } } }
    if (k === 'Home' || k === 'End') { ev.preventDefault(); vai(l[k === 'Home' ? 0 : l.length - 1]); }
  }
  function pousar(t, ok) {
    const m = t.mao; if (!m?.tecla) return; const li = m.li, d = ok ? destinoDe(t, li) : null, mudou = d && (li.parentNode !== m.pai || li.nextElementSibling !== m.irmao); if (!ok) flip(t, () => m.pai.insertBefore(li, m.irmao));
    li.classList.remove('na-mao'); t.el.classList.remove('pegou'); t.el.querySelectorAll('.alvo').forEach(n => n.classList.remove('alvo')); t.mao = null; t.ultimo = m.id;
    if (mudou) { li.querySelector('.n-cobre').focus({ preventScroll:true }); assentar(t, m.id, d); dizer(t, `Solto em ${coluna(t, d.coluna).nome}, posição ${d.indice + 1}.`); } else { li.querySelector('.n-cobre').focus({ preventScroll:true }); dizer(t, ok ? 'Ficou onde estava.' : `Voltou para ${coluna(t, colDe(t, m.item))?.nome}.`); if (t.adiado) desenhar(t); } t.adiado = false;
  }

  /* ---------- menus ---------- */
  function menuDe(t, bt) {
    if (!bt) return; const id = bt.closest('[data-id]').dataset.id, x = itemDe(t, id), k = colDe(t, x), itens = [];
    if (t.c.aoMover) { const cs = t.c.colunas.filter(c => c.chave === k || move(t, x, c.chave)); if (cs.length > 1) itens.push({ titulo:'Mover para' }, ...cs.map(c => ({ texto:c.nome, marcado:c.chave === k, fazer:() => { if (c.chave === k) return; const l = passar(t).filter(y => y !== x && colDe(t, y) === c.chave), g = grupoDe(t, x); assentar(t, id, { coluna:c.chave, grupo:g ? String(g.chave) : null, indice:l.length, antesDe:null, depoisDe:l[l.length - 1] || null }); dizer(t, `${oNome(t, x)} em ${c.nome}.`); } }))); }
    const mais = (t.c.acoes?.(x) || []).filter(Boolean); if (mais.length) itens.push(...(itens.length ? ['-'] : []), ...mais); if (itens.length) NRO.menu(bt, itens, { rotulo:bt.getAttribute('aria-label') });
  }
  const exibir = (t, bt) => NRO.menu(bt, [...(estreita() && (t.c.modos || [1, 2]).length > 1 && !agrupador(t) ? [{ linha:'Ver como', opcoes:[['quadro', 'Quadro'], ['lista', 'Lista']], valor:t.e.modo, aoMudar:v => mudar(t, { modo:v }) }, '-'] : []), ...(t.c.agrupar?.length ? [{ titulo:'Agrupar' }, { texto:emLista(t) && t.e.modo === 'lista' ? 'Por etapa' : 'Sem grupo', marcado:!agrupador(t), fazer:() => mudar(t, { agrupar:null }) }, ...t.c.agrupar.map(a => ({ texto:'Por ' + a.nome.toLowerCase(), marcado:t.e.agrupar === a.chave, fazer:() => mudar(t, { agrupar:a.chave }) })), '-'] : []),
    { linha:'Cartões', opcoes:[['confortavel', 'Confortáveis'], ['compacta', 'Compactos']], valor:t.e.densidade, aoMudar:v => mudar(t, { densidade:v }) }], { rotulo:'Exibir' });
  function mudar(t, novo) { Object.assign(t.e, novo); if ('agrupar' in novo) { t.e.ate = {}; t.sobre.forEach(v => delete v.grupo); } guardar(t); desenhar(t); }
  function filtrou(t) { t.e.ate = {}; desenhar(t, 'barra'); t.c.aoFiltrar?.(t.e); }

  /* ---------- criar em uma linha ---------- */
  function compor(t, k, texto = '', grupo) { if (!t.c.criar) return; k = k || t.c.criar.coluna || t.c.colunas[0].chave; t.compor = { coluna:k, grupo, texto }; desenhar(t); if (estreita() && !emLista(t)) irPara(t, k); const a = t.el.querySelector('[data-n-compor] textarea'); a?.focus({ preventScroll:!estreita() }); a?.setSelectionRange(a.value.length, a.value.length); a?.scrollIntoView({ block:'nearest' }); }
  async function criarAgora(t, form) {
    const a = form.querySelector('textarea'), linhas = a.value.split('\n').map(s => s.replace(/^\s*(?:[-*]\s+(?:\[.?\]\s*)?|\d+[.)]\s+)/, '').trim()).filter(Boolean); if (!linhas.length) return a.focus(); const { coluna:k, grupo } = t.compor, bt = form.querySelector('.solid'); let ok = true;
    a.readOnly = true; await NRO.ocupado(bt, async () => { for (const s of linhas) { try { if (await t.c.criar.aoCriar(s, { coluna:k, grupo:grupo ?? null }) === false) { ok = false; break; } } catch (e) { ok = false; raiz.console?.error(e); break; } } });
    if (t.compor) { if (ok) t.compor.texto = ''; desenhar(t); const n = t.el.querySelector('[data-n-compor] textarea'); if (n) { n.readOnly = false; n.focus({ preventScroll:true }); } }
  }

  /* ---------- ligar ---------- */
  let serie = 0;
  function quadro(el, c) {
    VIVOS.get(el)?.ctl.fim();
    const l = c.id ? ler(c.id) : {}, i = c.inicial || {}, ac = new AbortController(), op = { signal:ac.signal };
    const t = { el, c:{ ...c }, itens:c.cartoes || [], uid:'n-kan-' + (++serie), sobre:new Map(), texto:new Map(), grupos:new Map(), novos:new Set(), versao:0, mao:null, compor:null,
      e:{ modo:l.modo || i.modo || 'quadro', densidade:l.densidade || i.densidade || 'confortavel', agrupar:'agrupar' in l ? l.agrupar : i.agrupar || null, abertas:new Set(l.abertas || []), fechadas:new Set(l.fechadas || []), busca:i.busca || '', filtros:{ ...i.filtros }, atalho:i.atalho || '', ate:{} } };
    if (c.modos && !c.modos.includes(t.e.modo)) t.e.modo = c.modos[0];
    VIVOS.set(el, t);
    el.addEventListener('pointerdown', ev => { if (ev.button || t.mao) return; const li = ev.target.closest('.n-kan-cartao.move'); if (li && el.contains(li) && !ev.target.closest('[data-n-menu],input,select,textarea,a:not(.n-cobre)')) armar(t, li, ev); }, op);
    el.addEventListener('touchmove', ev => { if (t.mao && !t.mao.tecla) ev.preventDefault(); }, { ...op, passive:false });
    el.addEventListener('contextmenu', ev => { if (t.mao && !t.mao.tecla) ev.preventDefault(); }, op);
    el.addEventListener('dragstart', ev => { if (ev.target.closest?.('.n-kan-cartao')) ev.preventDefault(); }, op);
    el.addEventListener('keydown', ev => { const cp = ev.target.closest('[data-n-compor]'); if (cp) { if (ev.key === 'Enter' && !ev.shiftKey && ev.target.matches('textarea') && !ev.isComposing) { ev.preventDefault(); criarAgora(t, cp); } if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); const k = t.compor.coluna; t.compor = null; desenhar(t); el.querySelector(`[data-n-cria="${CSS.escape(k)}"]`)?.focus(); } return; } tecla(t, ev); }, op);
    /* no botão, o espaço também clica ao subir: aqui ele só pega */
    el.addEventListener('keyup', ev => { if (ev.key === ' ' && ev.target.matches('button.n-cobre')) ev.preventDefault(); }, op);
    el.addEventListener('focusin', ev => { const id = ev.target.matches('.n-cobre') && ev.target.closest('[data-id]')?.dataset.id; if (id && !t.mao) { t.ultimo = id; roving(t); } }, op);
    el.addEventListener('focusout', ev => { if (t.mao?.tecla && !el.contains(ev.relatedTarget) && ev.relatedTarget) pousar(t, false); }, op);
    el.addEventListener('submit', ev => { const f = ev.target.closest('[data-n-compor]'); if (f) { ev.preventDefault(); criarAgora(t, f); } }, op);
    let espera; el.addEventListener('input', ev => { const a = ev.target; if (a.matches('[data-n-busca]')) { t.e.busca = a.value; clearTimeout(espera); espera = setTimeout(() => { t.e.ate = {}; desenhar(t, true); t.c.aoFiltrar?.(t.e); }, t.itens.length > 300 ? 120 : 0); }
      else if (a.closest('[data-n-compor]')) { t.compor.texto = a.value; crescer(a); if (t.c.criar.previa) a.closest('[data-n-compor]').querySelector('.n-kan-previa').innerHTML = a.value.trim() ? t.c.criar.previa(a.value) : esc(t.c.criar.ajuda || ''); } }, op);
    el.addEventListener('change', ev => { const f = ev.target.dataset?.nFiltro; if (f) { t.e.filtros[f] = ev.target.value; filtrou(t); } }, op);
    el.addEventListener('click', ev => { const a = ev.target.closest('a,button'); if (!a || !el.contains(a)) return; const d = a.dataset;
      if (a.matches('.n-cobre')) { const x = itemDe(t, a.closest('[data-id]').dataset.id); if (t.c.aoAbrir && !(ev.metaKey || ev.ctrlKey || ev.shiftKey)) { ev.preventDefault(); t.c.aoAbrir(x, a); } return; }
      if (d.nMenu != null) return menuDe(t, a); if (d.nExibir != null) return exibir(t, a); if (d.nModo) return mudar(t, { modo:d.nModo });
      if (d.nDobra != null) { const k = d.nDobra, c = coluna(t, k), s = !c || c.recolhe ? t.e.abertas : t.e.fechadas; s.has(k) ? s.delete(k) : s.add(k); guardar(t); return desenhar(t); }
      if (d.nCria != null) return t.compor?.coluna === d.nCria ? (t.compor = null, desenhar(t)) : compor(t, d.nCria); if (d.nDescompor != null) { t.compor = null; return desenhar(t); } if (d.nMaisCampos != null) { const o = t.compor; t.compor = null; desenhar(t); return t.c.criar.mais(o.texto, { coluna:o.coluna, grupo:o.grupo ?? null }); }
      if (d.nEtapa != null) return irPara(t, d.nEtapa); if (d.nMais != null) { t.e.ate[d.nMais] = (t.e.ate[d.nMais] || t.c.porVez || 60) + (t.c.porVez || 60); return desenhar(t, true); }
      if (d.nAtalho != null) { t.e.atalho = t.e.atalho === d.nAtalho ? '' : d.nAtalho; return filtrou(t); } if (d.nLimpa != null) { t.e.busca = ''; t.e.filtros = {}; t.e.atalho = ''; filtrou(t); return el.querySelector('[data-n-busca]')?.focus(); }
      if (d.nFiltra != null) { t.aberta = !t.aberta; a.setAttribute('aria-expanded', t.aberta); return el.querySelector('.n-kan-filtros')?.classList.toggle('aberta', t.aberta); } if (d.nRefaz != null) { const f = t.falha.fazer; t.falha = null; return f(); } }, op);
    raiz.matchMedia?.('(max-width:760px)').addEventListener?.('change', () => { if (el.isConnected) desenhar(t); }, op);
    const ctl = t.ctl = {
      cartoes(novos) { const antes = new Set(t.itens.map(x => idDe(t, x))), n = novos || []; t.novos = new Set(antes.size ? n.map(x => idDe(t, x)).filter(k => !antes.has(k)) : []); t.itens = n; t.sobre.clear(); t.texto.clear(); t.versao++; t.falha = null; t.c.carregando = false; desenhar(t); return ctl; },
      modo:v => (mudar(t, { modo:v }), ctl), agrupar:v => (mudar(t, { agrupar:v || null }), ctl), densidade:v => (mudar(t, { densidade:v }), ctl),
      filtrar:(k, v) => { if ((t.c.atalhos || []).some(a => a.chave === k) && v === undefined) t.e.atalho = k; else t.e.filtros[k] = v; filtrou(t); return ctl; }, limpar:() => { t.e.busca = ''; t.e.filtros = {}; t.e.atalho = ''; filtrou(t); return ctl; },
      visiveis:() => passar(t), compor:(k, texto) => compor(t, k, texto), focar:id => { t.ultimo = String(id); roving(t); const n = el.querySelector(`[data-id="${CSS.escape(String(id))}"] .n-cobre`); n?.focus(); return !!n; },
      mudar(novo) { Object.assign(t.c, novo); if (novo.cartoes) return ctl.cartoes(novo.cartoes); t.texto.clear(); desenhar(t); return ctl; }, erro(f) { t.falha = f; t.c.carregando = false; desenhar(t); return ctl; }, estado:t.e,
      fim() { ac.abort(); clearTimeout(espera); t.mao?.f?.remove(); t.mao = null; if (VIVOS.get(el) === t) VIVOS.delete(el); } };
    desenhar(t); return ctl;
  }
  NRO.quadro = quadro;
})(typeof window !== 'undefined' ? window : globalThis);
