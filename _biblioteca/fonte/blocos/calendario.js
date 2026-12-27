/* ============================================================
   CALENDÁRIO · o que acontece quando: dia, semana, mês e lista

   Um calendário só para o ecossistema: a Agenda, o Studio, a Presença, a
   Seleção e o que mais tiver data. As quatro visões mostram os mesmos
   compromissos com o mesmo desenho, o da semana do Início.

   Uso:

     const cal = NRO.calendario(el, {
       id: 'agenda',                       // lembra o que ficou aberto
       rotulo: 'Agenda da equipe',         // o que o leitor de tela anuncia
       visao: 'semana', ref: '2026-12-25',
       itens: [{ id:'e1', titulo:'Reunião geral', cor:'#2DD4BF',
                 de:'2026-12-25', ate:'2026-12-25', hi:840, hf:900,      // minutos
                 dia:false,                // o dia inteiro: vai para a faixa de cima
                 pend:true, nao:false,     // espera resposta; não vou
                 sub:'LABBIO', href:'#/agenda/evento/e1' }],
       aoIr: (visao, ref) => {},           // Hoje, as setas, a visão e o clique num dia
       aoAbrir: (item, botao) => {},       // sem isto, o href abre sozinho
       aoCriar: ({ dia, ate, hi, hf, diaTodo, x, y }) => {},
       podeMover: item => item.meu,
       aoMover: async (item, { dia, hi, hf }) => salvou,
     });

   Opções: visoes (['dia','semana','mes','lista']), max (compromissos por dia
   no mês), hora (altura de uma hora em px, o normal é 48), inicio (minuto em
   que a grade abre), barraHtml (o que mais vai à direita, na barra), barra:false
   (sem barra), solto:true (sem superfície própria), vazio (texto da lista sem
   nada), dias (quantos a lista mostra, o normal é 14).

   Devolve { itens(l), ir(visao, ref), passo(n), hoje(), periodo(), titulo(),
   sombra(dia, hi, hf, titulo), semSombra(), foco(), mudar(op), erro(f), fim() }.
   periodo() diz de quando a quando carregar.

   No computador: clicar num espaço vazio marca uma hora ali; arrastar escolhe
   o intervalo (no mês, os dias); arrastar um compromisso muda o dia e a hora;
   puxar a borda de baixo muda o fim. No toque, tocar no vazio marca.
   No teclado: na grade, as setas escolhem a hora, Shift com as setas estica e
   Enter marca. Num compromisso, Espaço pega, as setas levam, Shift com as
   setas muda o fim, Espaço solta, Esc devolve. No mês, as setas andam pelos dias.

   NRO.calendarioMini(el, { ref, de, ate, marcas, aoEscolher }) é o mês
   pequeno: marcas é um Set de dias com alguma coisa; devolve { ir(ref, de,
   ate), marcar(set) }.
   ============================================================ */
(function (raiz) {
  'use strict';
  const doc = raiz.document, NRO = raiz.NRO = raiz.NRO || {}, UI = raiz.UI = raiz.UI || {};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const ic = n => UI.ic ? UI.ic(n) : '';
  const estreita = () => !!raiz.matchMedia?.('(max-width:760px)').matches;
  const DIAS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'], CURTO = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const VISOES = { dia:['Dia', 'Dia anterior', 'Dia seguinte'], semana:['Semana', 'Semana anterior', 'Semana seguinte'], mes:['Mês', 'Mês anterior', 'Mês seguinte'], lista:['Lista', 'Antes', 'Depois'] };
  const VIVOS = new WeakMap();
  let serie = 0;

  /* ---------- datas: tudo em 'AAAA-MM-DD' e minutos ---------- */
  const z = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  const data = s => s instanceof Date ? new Date(s.getFullYear(), s.getMonth(), s.getDate(), 12) : new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +(s.slice(8, 10) || 1), 12);
  const soma = (s, n) => { const d = data(s); d.setDate(d.getDate() + n); return iso(d); }, hoje = () => iso(new Date());
  const dow = s => (data(s).getDay() + 6) % 7, segunda = s => soma(s, -dow(s)), hm = m => `${z(Math.floor(m / 60) % 24)}:${z(m % 60)}`;
  const nMes = s => +s.slice(5, 7) - 1, nDia = s => +s.slice(8, 10), maiuscula = s => s.charAt(0).toUpperCase() + s.slice(1);
  const fila = (de, n) => Array.from({ length:n }, (_, k) => soma(de, k)), entre = (a, b) => Math.round((data(b) - data(a)) / 864e5);
  const longa = s => `${DIAS[dow(s)]}, ${nDia(s)} de ${MESES[nMes(s)]}`;
  const agoraMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const conta = n => n === 0 ? 'nada marcado' : n === 1 ? 'um compromisso' : `${n} compromissos`;

  function periodo(t) {
    const { visao, ref } = t;
    if (visao === 'dia') return { de:ref, ate:ref, dias:[ref] };
    if (visao === 'semana') { const d = fila(segunda(ref), 7); return { de:d[0], ate:d[6], dias:d }; }
    if (visao === 'lista') { const n = t.c.dias || 14, d = fila(ref, n); return { de:ref, ate:d[n - 1], dias:d }; }
    const p = segunda(ref.slice(0, 8) + '01'), fimMes = iso(new Date(+ref.slice(0, 4), nMes(ref) + 1, 0, 12)), n = Math.ceil((entre(p, fimMes) + 1) / 7) * 7, d = fila(p, n);
    return { de:p, ate:d[n - 1], dias:d };
  }
  /* o que o título diz, inteiro e curto */
  function titulo(t, curto) {
    const { visao, ref } = t, p = periodo(t), m = s => curto ? MESES[nMes(s)].slice(0, 3) : MESES[nMes(s)], ano = s => curto ? '' : ' de ' + s.slice(0, 4);
    if (visao === 'dia') return curto ? `${maiuscula(CURTO[dow(ref)])}, ${nDia(ref)} de ${m(ref)}` : maiuscula(longa(ref)) + ano(ref);
    if (visao === 'mes') return maiuscula(MESES[nMes(ref)]) + ' de ' + ref.slice(0, 4);
    const { de, ate } = p, lig = curto ? ' ' : ' de ';
    if (de.slice(0, 7) === ate.slice(0, 7)) return `${nDia(de)} a ${nDia(ate)}${lig}${m(ate)}${ano(ate)}`;
    return `${nDia(de)}${lig}${m(de)}${de.slice(0, 4) !== ate.slice(0, 4) ? ano(de) : ''} a ${nDia(ate)}${lig}${m(ate)}${ano(ate)}`;
  }

  /* ---------- os compromissos ---------- */
  const visto = (t, i) => t.sobre.has(i.id) ? { ...i, ...t.sobre.get(i.id) } : i;
  const itensDe = t => t.itens.map(i => visto(t, i)), noDia = (l, d) => l.filter(i => i.de <= d && (i.ate || i.de) >= d);
  const comHora = i => !i.dia && i.hi != null && (i.ate || i.de) === i.de, largo = i => !comHora(i);
  const ordem = (a, b) => (comHora(a) ? 1 : 0) - (comHora(b) ? 1 : 0) || a.de.localeCompare(b.de) || (a.hi || 0) - (b.hi || 0) || (b.hf || 0) - (a.hf || 0) || String(a.titulo).localeCompare(String(b.titulo), 'pt');
  const foi = i => { const h = hoje(), a = i.ate || i.de; return a < h || (a === h && comHora(i) && (i.hf ?? i.hi) <= agoraMin()); };
  const mexe = (t, i) => !!t.c.aoMover && (!t.c.podeMover || t.c.podeMover(i));
  /* o nome para quem ouve começa pelo que está escrito, na mesma ordem, e completa com o que não coube */
  const porExtenso = (i, html) => { const dito = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return [dito, ...[(i.ate || i.de) !== i.de ? `${longa(i.de)} a ${longa(i.ate)}` : longa(i.de), comHora(i) ? `${hm(i.hi)} a ${hm(i.hf ?? i.hi)}` : (i.ate || i.de) === i.de ? 'o dia inteiro' : '', i.sub, i.pend && 'espera a sua resposta', i.nao && 'você não vai'].filter(Boolean).map(esc).filter(x => !dito.includes(x))].join(', '); };
  const curta = d => `${CURTO[dow(d)]} ${longa(d).split(', ')[1]}`;
  const classes = (t, i) => ['n-cal-ev', i.pend && 'pend', i.nao && 'nao', foi(i) && 'foi', mexe(t, i) && 'move', i.classe].filter(Boolean).join(' ');
  /* o href deixa abrir em outra aba; sem ele, é botão */
  function ev(t, i, { cls = '', css = '', dentro, titulo:tt = true } = {}) {
    const tag = i.href ? 'a' : 'button', miolo = (dentro ?? `<span class="t">${esc(i.titulo)}</span>`).replace(/<\/span><span/g, '</span> <span');
    return `<${tag} ${i.href ? `href="${esc(i.href)}" draggable="false"` : 'type="button"'} class="${classes(t, i)}${cls ? ' ' + cls : ''}" data-id="${esc(i.id)}" style="${i.cor ? `--cc:${esc(i.cor)};` : ''}${css}" aria-label="${porExtenso(i, miolo)}"${tt ? ` title="${esc(i.titulo)}${comHora(i) ? ', ' + hm(i.hi) + ' a ' + hm(i.hf ?? i.hi) : ''}${i.dica ? ', ' + esc(i.dica) : ''}"` : ''}>${miolo}</${tag}>`;
  }
  /* faixas: o que dura mais de um dia fica na mesma linha do começo ao fim */
  function faixas(l, dias) {
    const a = dias[0], b = dias[dias.length - 1], usadas = [];
    return l.filter(i => i.de <= b && (i.ate || i.de) >= a).sort((x, y) => x.de.localeCompare(y.de) || (y.ate || y.de).localeCompare(x.ate || x.de) || ordem(x, y)).map(i => {
      const c0 = i.de < a ? 0 : entre(a, i.de), c1 = (i.ate || i.de) > b ? dias.length - 1 : entre(a, i.ate || i.de);
      let f = usadas.findIndex(o => !o.some(([p, q]) => c0 <= q && c1 >= p)); if (f < 0) f = usadas.push([]) - 1;
      usadas[f].push([c0, c1]); return { i, c0, c1, f, antes:i.de < a, depois:(i.ate || i.de) > b };
    });
  }
  /* lado a lado quando se sobrepõem; quem tem espaço à direita ocupa */
  function colunas(l) {
    const postos = []; let g = [], fimG = -1;
    const fecha = () => { const n = Math.max(...g.map(x => x.c)) + 1; g.forEach(x => { x.n = n; x.s = 1; while (x.c + x.s < n && !g.some(y => y.c === x.c + x.s && y.a < x.b && y.b > x.a)) x.s++; }); g = []; };
    [...l].sort((a, b) => a.hi - b.hi || (b.hf ?? b.hi) - (a.hf ?? a.hi)).forEach(i => {
      const a = i.hi, b = Math.max(i.hf ?? i.hi, i.hi + 25); if (g.length && a >= fimG) fecha();
      const usadas = g.filter(x => x.b > a).map(x => x.c); let c = 0; while (usadas.includes(c)) c++;
      const x = { i, a, b, c }; g.push(x); postos.push(x); fimG = Math.max(fimG, b);
    });
    if (g.length) fecha(); return postos;
  }

  /* ---------- o desenho ---------- */
  function barra(t) {
    const { c, visao } = t, v = VISOES[visao], l = c.visoes || ['dia', 'semana', 'mes', 'lista'];
    return `<div class="n-cal-barra">
      <button type="button" class="btn ghost" data-n-hoje>Hoje</button>
      <span class="n-cal-passos"><button type="button" class="n-bic" data-n-passo="-1" aria-label="${v[1]}">${ic('seta-esquerda')}</button><button type="button" class="n-bic" data-n-passo="1" aria-label="${v[2]}">${ic('seta-direita')}</button></span>
      <h2 class="n-cal-tit" aria-live="polite">${esc(titulo(t, estreita()))}</h2>
      <div class="n-cal-dir">${l.length > 1 ? `<div class="n-recorte" role="group" aria-label="Ver por">${l.map(k => `<button type="button" data-n-visao="${k}" aria-pressed="${k === visao}">${VISOES[k][0]}</button>`).join('')}</div>` : ''}${c.barraHtml || ''}</div></div>`;
  }
  /* no celular, a semana em cima do dia: trocar de dia sem voltar */
  function tira(t, l) {
    return `<div class="n-cal-tira" role="group" aria-label="Dias da semana">${fila(segunda(t.ref), 7).map(d => { const q = noDia(l, d);
      return `<button type="button" data-n-dia="${d}" aria-pressed="${d === t.ref}"${d === hoje() ? ' class="hoje"' : ''} aria-label="${curta(d)}, ${conta(q.length)}"><span>${CURTO[dow(d)]}</span> <b>${nDia(d)}</b>${pontos(q)}</button>`; }).join('')}</div>`;
  }
  const pontos = q => `<span class="n-cal-pts" aria-hidden="true">${q.slice(0, 3).map(i => `<i style="${i.cor ? `--cc:${esc(i.cor)}` : ''}"></i>`).join('')}</span>`;

  function grade(t, l) {
    const { dias } = periodo(t), h = t.c.hora || 48, hj = hoje(), fx = faixas(l.filter(largo), dias), nf = Math.max(0, ...fx.map(x => x.f + 1)), teto = t.todoAberto ? nf : Math.min(nf, nf === 4 ? 4 : 3), some = fx.filter(x => x.f >= teto).length;
    const cab = dias.map(d => `<${t.visao === 'dia' ? 'span' : 'button type="button"'} class="n-cal-dcab${d === hj ? ' hoje' : ''}" data-n-dia="${d}"${d === hj ? ' aria-current="date"' : ''} aria-label="${curta(d)}, ${conta(noDia(l, d).length)}"><span>${CURTO[dow(d)]}</span> <b>${nDia(d)}</b></${t.visao === 'dia' ? 'span' : 'button'}>`).join('');
    const horas = Array.from({ length:24 }, (_, k) => `<span style="--i:${k}">${k ? z(k) + ':00' : ''}</span>`).join('');
    const col = d => `<div class="n-cal-col${d === hj ? ' hoje' : ''}${dow(d) > 4 ? ' fds' : ''}" data-dia="${d}">${colunas(l.filter(i => comHora(i) && i.de === d)).map(({ i, a, c, n, s }) => {
      const dur = Math.max((i.hf ?? i.hi) - i.hi, 25), curto = dur * h / 60 < 40, hora = `<span class="h">${hm(i.hi)}${curto || dur * h / 60 < 56 && n > 1 ? '' : ' a ' + hm(i.hf ?? i.hi)}</span>`;
      return ev(t, i, { cls:curto ? 'curto' : dur * h / 60 < 62 ? 'medio' : '', css:`--a:${a / 60};--d:${dur / 60};--c:${c};--n:${n};--s:${s}`, dentro:`${hora}<span class="t">${esc(i.titulo)}</span>${!curto && dur * h / 60 >= 72 && i.sub ? `<span class="l">${esc(i.sub)}</span>` : ''}${mexe(t, i) ? '<span class="n-cal-puxa" aria-hidden="true"></span>' : ''}` }); }).join('')}${d === hj ? `<div class="n-cal-agora" style="--i:${agoraMin() / 60}"></div>` : ''}</div>`;
    return `${t.visao === 'dia' ? tira(t, l) : ''}<div class="n-cal-grade ${t.visao}" style="--n-cal-n:${dias.length};--n-cal-h:${h}px" tabindex="-1">
      <div class="n-cal-topo"><div class="n-cal-cab"><span class="n-cal-canto"></span>${cab}</div>
        ${nf || t.c.aoCriar ? `<div class="n-cal-todo"><span class="n-cal-canto">${some || t.todoAberto && nf > 3 ? `<button type="button" data-n-todo aria-expanded="${!!t.todoAberto}">${t.todoAberto ? 'menos' : `mais ${some}`}</button>` : nf ? 'dia todo' : ''}</span>
          <div class="n-cal-todo-g" style="--n-cal-f:${Math.max(teto, 0)}">${dias.map((d, k) => `<span class="n-cal-todo-d${d === hj ? ' hoje' : ''}" data-dia="${d}" style="--c0:${k + 1}"></span>`).join('')}${fx.filter(x => x.f < teto).map(x => ev(t, x.i, { cls:`faixa${x.antes ? ' antes' : ''}${x.depois ? ' depois' : ''}`, css:`--c0:${x.c0 + 1};--c1:${x.c1 + 2};--f:${x.f + 1}` })).join('')}</div></div>` : ''}</div>
      <div class="n-cal-corpo"><div class="n-cal-horas" aria-hidden="true">${horas}</div>
        <div class="n-cal-cols"${t.c.aoCriar ? ` tabindex="0" role="application" aria-label="Escolher a hora: setas andam, Shift com as setas estica, Enter marca"` : ''}>${dias.map(col).join('')}</div></div></div>`;
  }

  function mes(t, l) {
    const { dias } = periodo(t), m = t.ref.slice(0, 7), sem = dias.length / 7, max = t.c.max || (sem > 5 ? 3 : 4), hj = hoje(), mini = estreita();
    let cels = '';
    for (let s = 0; s < sem; s++) {
      const w = dias.slice(s * 7, s * 7 + 7), fx = faixas(l.filter(largo), w);
      w.forEach((d, k) => {
        const q = noDia(l, d).sort(ordem), vagas = [];
        if (!mini) { fx.filter(x => x.c0 <= k && x.c1 >= k).forEach(x => { vagas[x.f] = x; });
          l.filter(i => comHora(i) && i.de === d).sort(ordem).forEach(i => { let f = 0; while (vagas[f]) f++; vagas[f] = { i }; }); }
        const cheio = vagas.filter(Boolean).length, corte = vagas.length > max || cheio > max ? max - 1 : max, vis = Array.from({ length:Math.min(vagas.length, corte) }, (_, f) => vagas[f]), some = cheio - vis.filter(Boolean).length;
        cels += `<div class="n-cal-cel${d.slice(0, 7) !== m ? ' fora' : ''}${d === hj ? ' hoje' : ''}${k > 4 ? ' fds' : ''}${d < hj ? ' foi' : ''}" data-dia="${d}">
          <button type="button" class="n-cal-num" data-n-dia="${d}" tabindex="${d === t.ref ? 0 : -1}"${mini ? ` aria-pressed="${d === t.ref}"` : ''}${d === hj ? ' aria-current="date"' : ''} aria-label="${longa(d)}, ${conta(q.length)}">${nDia(d)}</button>${mini ? pontos(q) : ''}
          ${vis.map(x => !x ? '<span class="n-cal-vago"></span>' : largo(x.i) ? (k === x.c0 ? ev(t, x.i, { cls:`faixa${x.antes ? ' antes' : ''}${x.depois ? ' depois' : ''}`, css:`--v:${x.c1 - x.c0 + 1};--g:${x.c1 - x.c0}` }) : '<span class="n-cal-vago"></span>')
            : ev(t, x.i, { cls:'chip', dentro:`<span class="h">${hm(x.i.hi)}</span><span class="t">${esc(x.i.titulo)}</span>` })).join('')}
          ${some > 0 ? `<button type="button" class="n-cal-mais" data-n-mais="${d}" aria-haspopup="menu">mais ${some}</button>` : ''}</div>`;
      });
    }
    return `<div class="n-cal-mes" style="--n-cal-s:${sem}"><div class="n-cal-mes-cab" aria-hidden="true">${CURTO.map(d => `<span>${mini ? d[0].toUpperCase() : d}</span>`).join('')}</div><div class="n-cal-mes-g">${cels}</div></div>${mini ? `<section class="n-cal-ld solta"><h3>${maiuscula(longa(t.ref))}</h3>${linhas(t, noDia(l, t.ref), t.ref) || `<p class="n-cal-nada">Nada marcado.</p>`}</section>` : ''}`;
  }

  /* as linhas de um dia: a hora, a cor, o nome e onde */
  const linhas = (t, q, d) => q.length ? `<ul class="n-cal-li">${[...q].sort(ordem).map(i => `<li>${ev(t, i, { titulo:false, dentro:`<span class="h">${comHora(i) ? hm(i.hi) + (i.hf ? ` a ${hm(i.hf)}` : '') : (i.ate || i.de) === i.de ? 'dia todo' : `dia ${entre(i.de, d) + 1} de ${entre(i.de, i.ate) + 1}`}</span><span class="tx"><span class="t">${esc(i.titulo)}</span>${i.sub || i.pend || i.nao ? `<span class="l">${[esc(i.sub), i.pend && 'espera a sua resposta', i.nao && 'você não vai'].filter(Boolean).join(', ')}</span>` : ''}</span>` })}</li>`).join('')}</ul>` : '';
  function lista(t, l) {
    const { dias } = periodo(t), hj = hoje(), com = dias.map(d => [d, noDia(l, d)]).filter(([d, q]) => q.length || d === hj);
    if (!com.some(([, q]) => q.length)) return `<div class="n-cal-vazio">${UI.vazio ? UI.vazio(typeof t.c.vazio === 'object' ? t.c.vazio : { titulo:'Nada marcado nestes dias', texto:t.c.vazio || 'As setas mostram os dias antes e depois.' }) : 'Nada marcado nestes dias'}</div>`;
    return `<div class="n-cal-lista">${com.map(([d, q]) => `<section class="n-cal-ld${d === hj ? ' hoje' : ''}${d < hj ? ' foi' : ''}"><h3><button type="button" data-n-dia="${d}"><b>${nDia(d)}</b> <span>${d === hj ? 'hoje' : DIAS[dow(d)]} <small>${MESES[nMes(d)]}</small></span></button></h3>${linhas(t, q, d) || '<p class="n-cal-nada">Nada marcado para hoje.</p>'}</section>`).join('')}</div>`;
  }

  function desenhar(t) {
    const { el, c } = t, rola = el.querySelector('.n-cal-grade'), f = el.contains(doc.activeElement) ? doc.activeElement : null, chave = f && (f.dataset.id ? `[data-id="${CSS.escape(f.dataset.id)}"]` : f.matches('.n-cal-cols') ? '.n-cal-cols' : ['nHoje', 'nPasso', 'nVisao', 'nDia'].filter(k => k in f.dataset).map(k => `[data-n-${k.slice(1).toLowerCase()}="${f.dataset[k]}"]`)[0]);
    if (rola) { t.rolagem = rola.scrollTop; t.lado = rola.scrollLeft; }
    const l = itensDe(t).sort(ordem);
    el.classList.add('n-cal'); el.classList.toggle('solto', !!c.solto); el.dataset.visao = t.visao; el.setAttribute('role', 'region'); el.setAttribute('aria-label', c.rotulo || 'Calendário'); el.setAttribute('aria-busy', String(!!c.carregando));
    el.innerHTML = `${c.barra === false ? '' : barra(t)}${t.falha ? `<div class="n-cal-vazio">${UI.vazio({ titulo:'A agenda não carregou', texto:t.falha.texto || 'Confira a conexão e tente de novo.', acaoHtml:'<button type="button" class="btn ghost" data-n-refaz>Tentar de novo</button>' })}</div>`
      : c.carregando && !t.itens.length && t.visao === 'lista' ? (UI.esqueleto ? UI.esqueleto(5) : '') : t.visao === 'mes' ? mes(t, l) : t.visao === 'lista' ? lista(t, l) : grade(t, l)}<span class="sr n-cal-voz" aria-live="assertive"></span>`;
    const g = el.querySelector('.n-cal-grade');
    if (g) { if (t.rolagem == null) { const hj = periodo(t).dias.includes(hoje()), p = Math.min(...l.filter(i => comHora(i) && periodo(t).dias.includes(i.de)).map(i => i.hi), 480); t.rolagem = ((c.inicio ?? Math.max(0, (hj && t.visao === 'dia' ? Math.min(Math.max(p, agoraMin() - 90), 17 * 60) : p) - 30)) / 60) * (c.hora || 48); }
      g.scrollTop = t.rolagem;
      if (t.visao === 'semana' && g.scrollWidth > g.clientWidth + 4) { const k = periodo(t).dias.indexOf(t.ref), cl = g.querySelectorAll('.n-cal-col')[k]; g.scrollLeft = t.lado ?? (cl ? cl.offsetLeft : 0); } }
    if (t.fixa) desenharSombra(t, t.fixa);
    if (chave) el.querySelector(chave)?.focus({ preventScroll:true });
  }
  const dizer = (t, s) => { const v = t.el.querySelector('.n-cal-voz'); if (v) v.textContent = s; };

  /* ---------- a sombra: onde vai ficar ---------- */
  function limparSombra(t) { t.el.querySelectorAll('.n-cal-sombra').forEach(x => x.remove()); t.el.querySelectorAll('.alvo').forEach(x => x.classList.remove('alvo')); }
  function desenharSombra(t, s) {
    limparSombra(t);
    if (t.visao === 'mes' || s.diaTodo) { const a = s.dia, b = s.ate || s.dia; t.el.querySelectorAll('.n-cal-cel,.n-cal-todo-d').forEach(c => c.classList.toggle('alvo', c.dataset.dia >= (a < b ? a : b) && c.dataset.dia <= (a < b ? b : a))); return; }
    const col = t.el.querySelector(`.n-cal-col[data-dia="${s.dia}"]`); if (!col) return;
    const n = doc.createElement('div'); n.className = 'n-cal-sombra' + (s.hf - s.hi < 45 ? ' curto' : ''); n.style.cssText = `--a:${s.hi / 60};--d:${(s.hf - s.hi) / 60};${s.cor ? `--cc:${s.cor}` : ''}`;
    n.innerHTML = `<span class="h">${hm(s.hi)} a ${hm(Math.min(s.hf, 1439))}</span>${s.titulo ? `<span class="t">${esc(s.titulo)}</span>` : ''}`; col.appendChild(n); return n;
  }
  const naVista = (t, n) => { const g = t.el.querySelector('.n-cal-grade'); if (!g || !n) return; const r = n.getBoundingClientRect(), q = g.getBoundingClientRect(), topo = q.top + (g.querySelector('.n-cal-topo')?.offsetHeight || 0); if (r.top < topo + 4) g.scrollTop -= topo + 12 - r.top; else if (r.bottom > q.bottom - 4) g.scrollTop += r.bottom - q.bottom + 12; if (r.left < q.left + 48) g.scrollLeft -= q.left + 56 - r.left; else if (r.right > q.right) g.scrollLeft += r.right - q.right + 8; };

  /* ---------- mover: some daqui, aparece lá, e volta se não salvou ---------- */
  async function mover(t, i, novo) {
    const dur = entre(i.de, i.ate || i.de), igual = novo.dia === i.de && (novo.hi == null || novo.hi === i.hi && novo.hf === (i.hf ?? i.hi)); if (igual) return desenhar(t);
    t.sobre.set(i.id, { de:novo.dia, ate:soma(novo.dia, dur), ...(novo.hi == null ? {} : { hi:novo.hi, hf:novo.hf }) }); desenhar(t);
    let bom = false; try { bom = await t.c.aoMover(i, novo); } catch (_) { bom = false; }
    if (bom === false) { t.sobre.delete(i.id); if (t.el.isConnected) desenhar(t); dizer(t, `${i.titulo} voltou para onde estava.`); }
    else dizer(t, `${i.titulo}: ${longa(novo.dia)}${novo.hi == null ? '' : ', ' + hm(novo.hi)}.`);
  }
  const criar = (t, o) => { limparSombra(t); t.c.aoCriar?.(o); };

  /* ---------- o arrastar, com o mouse ---------- */
  const passo = m => Math.max(0, Math.min(1440, Math.round(m / 15) * 15));
  const colEm = (t, x) => [...t.el.querySelectorAll('.n-cal-col')].find((c, k, l) => { const r = c.getBoundingClientRect(); return x < r.right || k === l.length - 1; });
  const minEm = (col, y) => { const r = col.getBoundingClientRect(); return (y - r.top) / r.height * 1440; };
  const celEm = (t, x, y) => doc.elementsFromPoint(x, y).find(n => n.classList?.contains('n-cal-cel') && t.el.contains(n));
  function pegar(t, e) {
    const no = e.target.closest('.n-cal-ev'), col = e.target.closest('.n-cal-col'), cel = e.target.closest('.n-cal-cel'); if (!col && !cel) return;
    if (!no && e.target.closest('button,a')) return;
    const i = no && itensDe(t).find(x => String(x.id) === no.dataset.id), m = { x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, no, i, andou:false };
    if (no) { if (!i || !mexe(t, i) || largo(i) && col) return; m.tipo = cel ? 'dia' : e.target.closest('.n-cal-puxa') ? 'fim' : 'mover'; if (col) m.m0 = minEm(col, e.clientY); }
    else { if (!t.c.aoCriar) return; m.tipo = cel ? 'dias' : 'novo'; m.col = col; m.dia = (cel || col).dataset.dia; if (col) m.a = Math.floor(minEm(col, e.clientY) / 15) * 15; e.preventDefault(); doc.activeElement?.blur?.(); }
    t.mao = m;
  }
  function levar(t) {
    const m = t.mao; if (!m.andou) { if (Math.hypot(m.x - m.x0, m.y - m.y0) < 5) return; m.andou = true; t.el.classList.add('pegou'); m.no?.classList.add('na-mao'); rolar(t); }
    if (m.tipo === 'novo') { const b = passo(minEm(m.col, m.y)); m.novo = b >= m.a ? { dia:m.dia, hi:m.a, hf:Math.max(b, m.a + 15) } : { dia:m.dia, hi:b, hf:m.a + 15 }; desenharSombra(t, m.novo); }
    else if (m.tipo === 'mover') { const c = colEm(t, m.x), d = (m.i.hf ?? m.i.hi) - m.i.hi, a = Math.min(passo(m.i.hi + minEm(c, m.y) - m.m0), 1440 - d); m.novo = { dia:c.dataset.dia, hi:a, hf:a + d }; desenharSombra(t, { ...m.novo, titulo:m.i.titulo, cor:m.i.cor }); }
    else if (m.tipo === 'fim') { const b = Math.max(m.i.hi + 15, passo(minEm(m.no.closest('.n-cal-col'), m.y))); m.novo = { dia:m.i.de, hi:m.i.hi, hf:b }; desenharSombra(t, { ...m.novo, titulo:m.i.titulo, cor:m.i.cor }); }
    else { const c = celEm(t, m.x, m.y); if (!c) return; m.novo = m.tipo === 'dia' ? { dia:c.dataset.dia } : c.dataset.dia >= m.dia ? { dia:m.dia, ate:c.dataset.dia } : { dia:c.dataset.dia, ate:m.dia };
      desenharSombra(t, m.novo); if (m.tipo === 'dia') { m.f ||= (() => { const f = m.no.cloneNode(true); f.className += ' n-cal-fantasma'; f.removeAttribute('data-id'); f.style.width = Math.min(m.no.offsetWidth, 200) + 'px'; doc.body.appendChild(f); return f; })(); m.f.style.left = m.x + 10 + 'px'; m.f.style.top = m.y + 8 + 'px'; } }
  }
  /* perto da borda, a grade anda sozinha */
  function rolar(t) { const m = t.mao, g = t.el.querySelector('.n-cal-grade'); if (!m || !g || m.tecla) return; const r = g.getBoundingClientRect(), topo = r.top + (g.querySelector('.n-cal-topo')?.offsetHeight || 0), v = m.y < topo + 28 ? -(topo + 28 - m.y) / 4 : m.y > r.bottom - 28 ? (m.y - r.bottom + 28) / 4 : 0; if (v) { const y = g.scrollTop; g.scrollTop += Math.max(-14, Math.min(14, v)); if (g.scrollTop !== y) levar(t); } raiz.requestAnimationFrame(() => t.mao === m && rolar(t)); }
  function soltar(t, vale) {
    const m = t.mao; if (!m || m.tecla) return; t.mao = null; m.f?.remove(); m.no?.classList.remove('na-mao'); t.el.classList.remove('pegou'); limparSombra(t);
    if (!m.andou) { if (vale && m.tipo === 'novo') { const a = Math.min(Math.floor(m.a / 30) * 30, 1380); criar(t, { dia:m.dia, hi:a, hf:a + 60, x:m.x, y:m.y }); } else if (vale && m.tipo === 'dias') criar(t, { dia:m.dia, diaTodo:false, x:m.x, y:m.y }); return; }
    t.engole = true; setTimeout(() => { t.engole = false; }, 0);   /* o clique que vem depois de soltar não abre nada */
    if (!vale || !m.novo) return; if (m.i) mover(t, m.i, m.novo); else criar(t, { ...m.novo, diaTodo:m.tipo === 'dias', x:m.x, y:m.y });
  }

  /* ---------- o teclado ---------- */
  const SETA = { ArrowUp:[0, -1], ArrowDown:[0, 1], ArrowLeft:[-1, 0], ArrowRight:[1, 0] };
  function tecla(t, e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const alvo = e.target, s = SETA[e.key], para = () => { e.preventDefault(); e.stopPropagation(); };
    if (t.mao && !t.mao.tecla) { if (e.key === 'Escape') { para(); soltar(t, false); } return; }
    if (t.mao) {
      const m = t.mao, n = m.novo;
      if (s) { para(); if (t.visao === 'mes' || n.hi == null) n.dia = soma(n.dia, s[0] + s[1] * 7); else if (e.shiftKey) n.hf = Math.max(n.hi + 15, Math.min(1440, n.hf + 15 * s[1])); else { const d = n.hf - n.hi; n.dia = soma(n.dia, s[0]); n.hi = Math.max(0, Math.min(1440 - d, n.hi + 15 * s[1])); n.hf = n.hi + d; }
        const p = periodo(t); if (n.dia < p.de) n.dia = p.de; if (n.dia > p.ate) n.dia = p.ate;
        naVista(t, desenharSombra(t, { ...n, titulo:m.i.titulo, cor:m.i.cor })); dizer(t, `${longa(n.dia)}${n.hi == null || t.visao === 'mes' ? '' : `, ${hm(n.hi)} a ${hm(n.hf)}`}`); return; }
      if (e.key === ' ' || e.key === 'Enter') { para(); t.mao = null; limparSombra(t); m.no.classList.remove('na-mao'); mover(t, m.i, t.visao === 'mes' ? { dia:n.dia } : n); return; }
      if (e.key === 'Escape') { para(); t.mao = null; limparSombra(t); m.no.classList.remove('na-mao'); dizer(t, `${m.i.titulo} voltou para onde estava.`); }
      return;
    }
    if (alvo.matches('.n-cal-ev') && e.key === ' ') { para(); const i = itensDe(t).find(x => String(x.id) === alvo.dataset.id); if (!i || !mexe(t, i) || t.visao === 'lista') { if (i) abrir(t, i, alvo); return; }
      t.mao = { tecla:true, i, no:alvo, novo:{ dia:i.de, ...(comHora(i) ? { hi:i.hi, hf:i.hf ?? i.hi + 30 } : {}) } }; alvo.classList.add('na-mao'); dizer(t, `${i.titulo} na mão. As setas levam, Shift com as setas muda o fim, espaço solta, Esc devolve.`); return; }
    if (alvo.matches('.n-cal-cols')) {
      const k = t.cursor, p = periodo(t);
      if (s) { para(); if (e.shiftKey && s[1]) k.hf = Math.max(k.hi + 15, Math.min(1440, k.hf + 30 * s[1])); else { const d = k.hf - k.hi; k.dia = soma(k.dia, s[0]); if (k.dia < p.de) k.dia = p.de; if (k.dia > p.ate) k.dia = p.ate; k.hi = Math.max(0, Math.min(1440 - d, k.hi + 30 * s[1])); k.hf = k.hi + d; } naVista(t, desenharSombra(t, k)); dizer(t, `${longa(k.dia)}, ${hm(k.hi)} a ${hm(k.hf)}`); }
      else if (e.key === 'Enter' || e.key === ' ') { para(); const r = t.el.querySelector('.n-cal-sombra')?.getBoundingClientRect(); criar(t, { ...k, x:r ? r.left + r.width / 2 : 0, y:r ? r.top : 0 }); }
      return;
    }
    if (alvo.matches('.n-cal-num') && s) { para(); const d = soma(alvo.dataset.nDia, s[0] + s[1] * 7), b = t.el.querySelector(`.n-cal-num[data-n-dia="${d}"]`); if (b) { t.el.querySelectorAll('.n-cal-num').forEach(x => { x.tabIndex = x === b ? 0 : -1; }); b.focus(); } else { t.focar = d; ir(t, 'mes', d); } }
  }

  /* ---------- os cliques ---------- */
  function ir(t, visao, ref) { if (t.c.aoIr) return t.c.aoIr(visao, ref); mudarPara(t, visao, ref); }
  function mudarPara(t, visao, ref) { const outra = visao !== t.visao; t.visao = visao; t.ref = typeof ref === 'string' && ref.length === 7 ? ref + '-01' : iso(data(ref)); if (outra) { t.lado = null; t.rolagem = t.el.querySelector('.n-cal-grade') ? t.el.querySelector('.n-cal-grade').scrollTop : t.rolagem; } else if (visao === 'semana') t.lado = null; t.cursor = { dia:t.ref, hi:540, hf:600 }; t.falha = null; desenhar(t); if (t.focar) { t.el.querySelector(`.n-cal-num[data-n-dia="${t.focar}"]`)?.focus(); t.focar = null; } }
  function andar(t, n) { const r = t.ref; if (t.visao === 'mes') { const d = data(r.slice(0, 8) + '01'); d.setMonth(d.getMonth() + n); const u = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(estreita() ? 1 : Math.min(nDia(r), u)); return ir(t, 'mes', iso(d)); } ir(t, t.visao, soma(r, n * (t.visao === 'dia' ? 1 : t.visao === 'semana' ? 7 : t.c.dias || 14))); }
  function abrir(t, i, no, e) { if (t.c.aoAbrir) { e?.preventDefault(); t.c.aoAbrir(i, no); } else if (i.href && !e) raiz.location.href = i.href; }
  function doDia(t, d, bt) { const q = noDia(itensDe(t), d).sort(ordem); NRO.menu(bt, [{ titulo:maiuscula(longa(d)) }, ...q.map(i => ({ texto:i.titulo, detalhe:comHora(i) ? `${hm(i.hi)} a ${hm(i.hf ?? i.hi)}` : 'dia todo', ...(t.c.aoAbrir ? { fazer:() => t.c.aoAbrir(i, bt) } : { href:i.href }) })), '-', { texto:'Ver o dia', icone:'agenda', fazer:() => ir(t, 'dia', d) }]); }

  function calendario(el, c) {
    VIVOS.get(el)?.ctl.fim();
    const ac = new AbortController(), op = { signal:ac.signal };
    const t = { el, c:{ ...c }, itens:c.itens || [], visao:c.visao || 'semana', ref:c.ref ? iso(data(c.ref)) : hoje(), sobre:new Map(), mao:null, uid:'n-cal-' + (++serie), rolagem:null, lado:null }; t.cursor = { dia:t.ref, hi:540, hf:600 };
    VIVOS.set(el, t);
    let toque = false;
    el.addEventListener('pointerdown', e => { toque = e.pointerType === 'touch'; if (e.button || t.mao || toque) return; pegar(t, e); }, op);
    doc.addEventListener('pointermove', e => { if (t.mao && !t.mao.tecla) { t.mao.x = e.clientX; t.mao.y = e.clientY; levar(t); } }, op);
    doc.addEventListener('pointerup', () => soltar(t, true), op); doc.addEventListener('pointercancel', () => soltar(t, false), op);
    doc.addEventListener('keydown', e => { if (e.key === 'Escape' && t.mao && !t.mao.tecla) { e.preventDefault(); soltar(t, false); } }, { ...op, capture:true });
    el.addEventListener('dragstart', e => { if (e.target.closest?.('.n-cal-ev')) e.preventDefault(); }, op);
    el.addEventListener('keydown', e => tecla(t, e), op);
    el.addEventListener('keyup', e => { if (e.key === ' ' && e.target.matches?.('button.n-cal-ev')) e.preventDefault(); }, op);
    el.addEventListener('focusin', e => { if (e.target.matches('.n-cal-cols:focus-visible') && !t.mao) { naVista(t, desenharSombra(t, t.cursor)); } }, op);
    el.addEventListener('focusout', e => { if (e.target.matches('.n-cal-cols') && !t.fixa) limparSombra(t); if (t.mao?.tecla && e.target === t.mao.no && e.relatedTarget) { t.mao.no.classList.remove('na-mao'); t.mao = null; limparSombra(t); } }, op);
    el.addEventListener('click', e => {
      if (t.engole) { t.engole = false; e.preventDefault(); e.stopPropagation(); return; }
      const no = e.target.closest('.n-cal-ev'); if (no) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; const i = itensDe(t).find(x => String(x.id) === no.dataset.id); return i && abrir(t, i, no, e); }
      const a = e.target.closest('button'), d = a?.dataset;
      if (d) { if (d.nHoje != null) { t.rolagem = null; return ir(t, t.visao, hoje()); } if (d.nPasso) return andar(t, +d.nPasso); if (d.nVisao) return ir(t, d.nVisao, t.ref); if (d.nTodo != null) { t.todoAberto = !t.todoAberto; return desenhar(t); }
        if (d.nMais) return doDia(t, d.nMais, a); if (d.nRefaz != null) return t.c.aoRefazer?.(); if (d.nDia) { if (t.visao === 'mes' && estreita()) { t.focar = d.nDia; return ir(t, 'mes', d.nDia); } return ir(t, 'dia', d.nDia); } return; }
      if (!t.c.aoCriar) return;
      const todo = e.target.closest('.n-cal-todo-g'); if (todo) { const k = [...todo.querySelectorAll('.n-cal-todo-d')].find(x => e.clientX < x.getBoundingClientRect().right); if (k) criar(t, { dia:k.dataset.dia, diaTodo:true, x:e.clientX, y:e.clientY }); return; }
      const col = e.target.closest('.n-cal-col'); if (toque && col) { const m = Math.min(Math.floor(minEm(col, e.clientY) / 30) * 30, 1380); criar(t, { dia:col.dataset.dia, hi:m, hf:m + 60, x:e.clientX, y:e.clientY }); }
      const cel = e.target.closest('.n-cal-cel'); if (toque && cel) { t.focar = cel.dataset.dia; ir(t, 'mes', cel.dataset.dia); }
    }, op);
    raiz.matchMedia?.('(max-width:760px)').addEventListener?.('change', () => { if (el.isConnected) desenhar(t); }, op);
    const relogio = setInterval(() => { if (!el.isConnected) return clearInterval(relogio); const n = el.querySelector('.n-cal-agora'); if (n) n.style.setProperty('--i', agoraMin() / 60); }, 6e4);
    const ctl = t.ctl = {
      itens(l) { t.itens = l || []; t.sobre.clear(); t.c.carregando = false; t.falha = null; if (!t.mao) desenhar(t); return ctl; },
      ir(v, r) { mudarPara(t, v || t.visao, r || t.ref); return ctl; }, passo:n => andar(t, n), hoje:() => { t.rolagem = null; ir(t, t.visao, hoje()); },
      periodo() { const p = periodo(t); return t.visao === 'dia' ? { de:segunda(t.ref), ate:soma(segunda(t.ref), 6), dias:p.dias } : p; }, titulo:() => titulo(t), visao:() => t.visao, ref:() => t.ref,
      sombra(dia, hi, hf, op2 = {}) { t.fixa = { dia, hi, hf, ...op2 }; desenharSombra(t, t.fixa); return ctl; }, semSombra() { t.fixa = null; limparSombra(t); return ctl; },
      foco() { const f = el.contains(doc.activeElement) ? doc.activeElement : null; return f?.matches('.n-cal-num') ? f.dataset.nDia : f?.matches('.n-cal-cols') ? t.cursor.dia : t.ref; },
      mudar(novo) { Object.assign(t.c, novo); if (novo.itens) return ctl.itens(novo.itens); desenhar(t); return ctl; }, erro(f) { t.falha = f || { texto:'' }; t.c.carregando = false; desenhar(t); return ctl; },
      ocupado:() => !!t.mao, fim() { ac.abort(); clearInterval(relogio); t.mao?.f?.remove(); t.mao = null; if (VIVOS.get(el) === t) VIVOS.delete(el); } };
    desenhar(t); return ctl;
  }

  /* ---------- o mês pequeno ---------- */
  function calendarioMini(el, c) {
    const t = { ref:iso(data(c.ref || hoje())), de:c.de, ate:c.ate, marcas:c.marcas || new Set() }, hj = hoje(); let mes0 = t.ref.slice(0, 7);
    const pintar = () => {
      const p = segunda(mes0 + '-01'), dias = fila(p, 42);
      el.classList.add('n-calm');
      el.innerHTML = `<div class="n-calm-topo"><b aria-live="polite">${maiuscula(MESES[+mes0.slice(5) - 1])} de ${mes0.slice(0, 4)}</b><span><button type="button" class="n-bic p" data-m="-1" aria-label="Mês anterior">${ic('seta-esquerda')}</button><button type="button" class="n-bic p" data-m="1" aria-label="Mês seguinte">${ic('seta-direita')}</button></span></div>
        <div class="n-calm-g">${CURTO.map(d => `<span aria-hidden="true">${d[0].toUpperCase()}</span>`).join('')}${dias.map((d, k) => { const s = t.de && d >= t.de && d <= t.ate; return `<button type="button" data-d="${d}" class="${[d.slice(0, 7) !== mes0 && 'fora', d === hj && 'hoje', s && 'sel', s && (d === t.de || !(k % 7)) && 'a', s && (d === t.ate || k % 7 === 6) && 'b', t.marcas.has(d) && 'tem'].filter(Boolean).join(' ')}" aria-label="${longa(d)}"${d === hj ? ' aria-current="date"' : ''}${s ? ' aria-pressed="true"' : ''}>${nDia(d)}</button>`; }).join('')}</div>`;
    };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { const d = data(mes0 + '-01'); d.setMonth(d.getMonth() + +b.dataset.m); mes0 = iso(d).slice(0, 7); pintar(); el.querySelector(`[data-m="${b.dataset.m}"]`).focus(); c.aoMes?.(mes0); } else c.aoEscolher?.(b.dataset.d); };
    el.onkeydown = e => { const s = SETA[e.key], b = e.target.closest('[data-d]'); if (!s || !b) return; e.preventDefault(); e.stopPropagation(); const d = soma(b.dataset.d, s[0] + 7 * s[1]); if (!el.querySelector(`[data-d="${d}"]`) || d.slice(0, 7) !== mes0) { mes0 = d.slice(0, 7); pintar(); } el.querySelector(`[data-d="${d}"]`).focus(); };
    pintar();
    const ctl = { ir(ref, de, ate) { t.ref = iso(data(ref)); t.de = de; t.ate = ate; mes0 = t.ref.slice(0, 7); pintar(); return ctl; }, marcar(s) { t.marcas = s; pintar(); return ctl; } };
    return ctl;
  }
  NRO.calendario = calendario; NRO.calendarioMini = calendarioMini;
})(typeof window !== 'undefined' ? window : globalThis);
