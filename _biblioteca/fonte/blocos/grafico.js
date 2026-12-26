/* ============================================================
   GRÁFICO · colunas, linhas, barras, partes e mapa de calor

   HTML em texto, sem medir a tela: as colunas são grade, a linha é um
   SVG esticado com traço que não engorda. O que é previsto sai
   hachurado (coluna) ou tracejado (linha). Toda forma tem a mesma dica
   ao passar, as setas do teclado e a tabela dos números.

     UI.colunas({ rotulo:'Pedidos por mês', pontos:['ago', 'set', 'out'],
       series:[{ nome:'Concedidos', valores:[12, 18, 9], previsto:2 }],   // previsto: do índice 2 em diante
       un:'pedidos', meta:{ nome:'Meta', v:15 } })
     UI.linhas({ …o mesmo, area:true })
     UI.barras([{ nome:'GitHub', v:31, href:'#/acessos/sistemas/github' }], { un:'acessos', rotulo:'…' })
     UI.fatias([{ nome:'No prazo', v:9 }, { nome:'Atrasado', v:3, tom:'erro' }], { rotulo:'…' })
     UI.calor({ rotulo:'Uso da bancada', linhas:['seg', 'ter'], colunas:['8 h', '9 h'], valores:[[0, 3], [2, 5]], un:'horas' })

   Cor: a ordem das séries é fixa (--serie-1 a --serie-6) e a série não
   troca de cor quando um filtro tira outra: passe cor:3 para prender.
   Sete séries ou mais: junte em "Outros" ou faça dois gráficos.
   Duas medidas de unidade diferente: dois gráficos, nunca dois eixos.
   ============================================================ */
(raiz => {
  const { UI, NRO } = raiz, esc = UI.esc, nf = new Intl.NumberFormat('pt-BR', { maximumFractionDigits:1 }), num = v => v == null ? 'sem dado' : nf.format(v);
  const doc = raiz.document;
  let seq = 0;
  /* o topo do eixo: 1, 2, 2,5 ou 5 vezes uma potência de dez, em até quatro passos */
  const eixo = mx => { if (!(mx > 0)) return { topo:1, marcas:[0, 1] }; const b = mx / 3, p = 10 ** Math.floor(Math.log10(b)), k = [1, 2, 2.5, 5, 10].find(m => m * p >= b) * p, n = Math.ceil(mx / k - 1e-9), topo = k * n; return { topo, marcas:Array.from({ length:n + 1 }, (_, i) => +(k * i).toFixed(6)) }; };
  const cor = (s, i) => s.tom ? `--c:var(--${s.tom})` : `--c:var(--serie-${s.cor || i + 1})`;
  const legenda = (series, forma) => series.length < 2 ? '' : `<ul class="n-gl ${forma || ''}">${series.map((s, i) => `<li style="${cor(s, i)}">${esc(s.nome)}</li>`).join('')}</ul>`;
  const dica = (titulo, linhas) => esc(JSON.stringify([titulo, linhas]));
  /* a tabela que acompanha: a mesma informação sem depender de ver o desenho */
  const tabelaDe = (cab, linhas) => `<details class="n-gt"><summary>Ver os números</summary><div class="n-gt-rola" tabindex="0"><table><thead><tr>${cab.map((c, i) => `<th scope="col"${i ? ' class="num"' : ''}>${esc(c)}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map((c, i) => i ? `<td class="num">${esc(typeof c === 'number' || c == null ? num(c) : c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  const moldura = (tipo, rotulo, dentro, pe, { altura, estilo = '' } = {}) => `<figure class="n-g n-g-${tipo}" style="${altura ? `--ga:${altura}px;` : ''}${estilo}"${rotulo ? ` aria-label="${esc(rotulo)}"` : ''}>${dentro}${pe}</figure>`;
  const tabDados = (pontos, series, un) => tabelaDe(['', ...series.map(s => s.nome + (un ? `, em ${un}` : ''))], pontos.map((p, i) => [p, ...series.map(s => s.previsto != null && i >= s.previsto ? `${num(s.valores[i])} (previsto)` : s.valores[i])]));
  const lerDica = (pontos, series, un, meta) => i => dica(pontos[i], [...series.map((s, k) => [num(s.valores[i]) + (un && s.valores[i] != null ? ` ${un}` : ''), series.length > 1 ? s.nome : s.previsto != null && i >= s.previsto ? 'previsto' : '', cor(s, k)]), ...(meta ? [[num(meta.v), meta.nome, '']] : [])]);
  /* com muitos pontos, só alguns nomes aparecem embaixo; o último sempre */
  const passoX = n => n <= 12 ? 1 : Math.ceil(n / 8);
  /* e, quando o gráfico é estreito para os nomes que tem, some um sim, um não (m1) e depois mais metade (m2): a classe
     x-N diz quantos pixels os nomes pedem (mais, na linha: o primeiro e o último encostam nas pontas), e a consulta de contêiner em grafico.css faz o resto */
  const pedeX = (pontos, nasPontas) => { const n = Math.ceil(pontos.length / passoX(pontos.length)), maior = Math.max(...pontos.map(p => String(p).length)); return `x-${Math.min(1000, Math.max(100, Math.ceil((nasPontas ? (n - 1) * (maior * 9.6 + 8) : n * (maior * 6.4 + 10)) / 100) * 100))}`; };
  const metadeX = (pontos, i) => { const j = (pontos.length - 1 - i) / passoX(pontos.length); return j % 2 === 1 ? 'm1' : j % 4 === 2 ? 'm2' : ''; };
  const nomesX = pontos => { const k = passoX(pontos.length), u = pontos.length - 1; return pontos.map((p, i) => (u - i) % k ? '' : p); };
  const plano = (marcas, topo, meta, un) => `<div class="n-g-eixo" aria-hidden="true">${marcas.map(m => `<span style="bottom:${m / topo * 100}%">${esc(num(m))}</span>`).join('')}</div>${meta ? `<div class="n-g-meta" aria-hidden="true" style="bottom:${meta.v / topo * 100}%"><span>${esc(`${meta.nome}: ${num(meta.v)}`)}</span></div>` : ''}`;

  function colunas({ rotulo, pontos, series, un, meta, empilha, altura, tabela = true }) {
    const val = (s, i) => Math.max(0, s.valores[i] || 0), somas = pontos.map((_, i) => series.reduce((a, s) => a + val(s, i), 0));
    const mx = Math.max(empilha ? Math.max(...somas) : Math.max(0, ...series.flatMap(s => s.valores.map(v => v || 0))), meta ? meta.v : 0), { topo, marcas } = eixo(mx), d = lerDica(pontos, series, un, meta), nx = nomesX(pontos);
    /* um número só: o último que já aconteceu */
    const fim = series.length === 1 ? (series[0].previsto != null ? series[0].previsto : pontos.length) - 1 : empilha ? pontos.length - 1 : -1;
    return moldura('colunas', rotulo, `${legenda(series)}<div class="n-g-area" role="group" aria-label="${esc(rotulo)}">${plano(marcas, topo, meta, un)}
      <div class="n-g-cols${empilha ? ' pilha' : ''}" style="--n:${pontos.length}">${pontos.map((p, i) => `<div class="n-g-col" tabindex="${i ? -1 : 0}" role="img" data-gd="${d(i)}" aria-label="${esc(`${p}: ${series.map(s => `${series.length > 1 ? s.nome + ' ' : ''}${num(s.valores[i])}`).join(', ')}`)}">
        ${series.map((s, k) => `<i class="${s.previsto != null && i >= s.previsto ? 'prev' : ''}" style="${cor(s, k)};height:${(val(s, i) / topo * 100).toFixed(2)}%">${i === fim && (!empilha || k === series.length - 1) ? `<b>${esc(num(empilha ? somas[i] : s.valores[i]))}</b>` : ''}</i>`).join('')}</div>`).join('')}</div></div>
      <div class="n-g-x ${pedeX(pontos)}" aria-hidden="true" style="--n:${pontos.length}">${nx.map((p, i) => `<span class="${metadeX(pontos, i)}">${esc(p)}</span>`).join('')}</div>`, tabela ? tabDados(pontos, series, un) : '', { altura });
  }

  function linhas({ rotulo, pontos, series, un, meta, area, altura, tabela = true }) {
    const mx = Math.max(0, meta ? meta.v : 0, ...series.flatMap(s => s.valores.map(v => v || 0))), { topo, marcas } = eixo(mx), n = Math.max(1, pontos.length - 1), d = lerDica(pontos, series, un, meta), k = passoX(pontos.length);
    const px = i => i / n * 100, py = v => 100 - v / topo * 100;
    /* um vazio no meio quebra o traço; não se inventa ponto */
    const traco = (s, de, ate) => { let c = '', solta = true; for (let i = de; i <= ate; i++) { const v = s.valores[i]; if (v == null) { solta = true; continue; } c += `${solta ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`; solta = false; } return c; };
    const ult = s => { let i = s.valores.length - 1; while (i > 0 && s.valores[i] == null) i--; return i; };
    /* o nome vai na ponta quando as pontas se afastam; senão, legenda */
    const pontas = series.map(s => py(s.valores[ult(s)] || 0)).sort((a, b) => a - b), afastadas = series.length > 1 && series.length <= 4 && pontas.every((v, i) => !i || v - pontas[i - 1] > 11);
    return moldura('lin', rotulo, `${afastadas ? '' : legenda(series, 'traco')}<div class="n-g-area${afastadas ? ' pontas' : ''}" role="group" aria-label="${esc(rotulo)}">${plano(marcas, topo, meta, un)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${series.map((s, q) => { const f = s.previsto != null ? Math.max(0, s.previsto - 1) : ult(s), u = ult(s), ch = traco(s, 0, f);
        return `<g style="${cor(s, q)}">${area && series.length === 1 && ch ? `<path class="a" d="${ch}L${px(f)} 100L0 100Z"/>` : ''}<path class="l" d="${ch}"/>${s.previsto != null ? `<path class="l prev" d="${traco(s, f, u)}"/>` : ''}</g>`; }).join('')}</svg>
      ${series.map((s, q) => { const u = ult(s), h = s.previsto != null ? Math.max(0, s.previsto - 1) : u; return s.valores[h] == null ? '' : `<span class="n-g-ponto" style="${cor(s, q)};left:${px(h)}%;top:${py(s.valores[h])}%" aria-hidden="true">${series.length === 1 ? `<b class="${px(h) > 90 ? 'fim' : ''}">${esc(num(s.valores[h]))}</b>` : ''}</span>${afastadas ? `<span class="n-g-nome" style="top:${py(s.valores[u])}%" aria-hidden="true">${esc(s.nome)}</span>` : ''}`; }).join('')}
      <div class="n-g-faixas">${pontos.map((p, i) => `<div tabindex="${i ? -1 : 0}" role="img" data-gd="${d(i)}" aria-label="${esc(`${p}: ${series.map(s => `${series.length > 1 ? s.nome + ' ' : ''}${num(s.valores[i])}`).join(', ')}`)}" style="left:${px(i)}%;--l:${100 / n}%">${series.map((s, q) => s.valores[i] == null ? '' : `<i style="${cor(s, q)};top:${py(s.valores[i])}%"></i>`).join('')}</div>`).join('')}</div></div>
      <div class="n-g-xl ${pedeX(pontos, true)}" aria-hidden="true">${pontos.map((p, i) => (pontos.length - 1 - i) % k ? '' : `<span class="${!i ? 'ini' : i === pontos.length - 1 ? 'fim' : ''} ${metadeX(pontos, i)}" style="left:${px(i)}%">${esc(p)}</span>`).join('')}</div>`, tabela ? tabDados(pontos, series, un) : '', { altura });
  }

  /* ranking: o nome em cima da barra, o número no fim. Já é legível sem tabela */
  const barras = (l, { un, rotulo, max } = {}) => { const mx = max || Math.max(1, ...l.map(x => x.v)); return `<ul class="n-gb"${rotulo ? ` aria-label="${esc(rotulo)}"` : ''}>${l.map(x => { const t = x.href ? 'a' : 'div'; return `<li><${t}${x.href ? ` href="${esc(x.href)}"` : ''}><span class="n-gb-n">${x.icone ? UI.quadro(x.icone, { classe:'p' }) : ''}${esc(x.nome)}${x.sub ? ` <small>${esc(x.sub)}</small>` : ''}</span><b>${esc(x.texto || num(x.v))}${un ? ` <small>${esc(un)}</small>` : ''}</b><i style="${x.tom ? `--c:var(--${x.tom});` : ''}--v:${(x.v / mx * 100).toFixed(1)}%"></i></${t}></li>`; }).join('')}</ul>`; };

  /* partes de um todo, com nome e número. Até seis; mais que isso, UI.barras */
  const fatias = (l, { rotulo, un } = {}) => { const t = l.reduce((a, x) => a + x.v, 0) || 1; return `<figure class="n-g n-g-fat"${rotulo ? ` aria-label="${esc(rotulo)}"` : ''}><div class="n-gf" aria-hidden="true">${l.map((x, i) => x.v > 0 ? `<i class="${x.previsto ? 'prev' : ''}" style="${cor(x, i)};flex:${x.v} 1 0" data-gd="${dica(x.nome, [[`${num(x.v)}${un ? ` ${un}` : ''}`, `${Math.round(x.v / t * 100)}%`, cor(x, i)]])}"></i>` : '').join('')}</div><dl>${l.map((x, i) => `<div style="${cor(x, i)}"><dt class="${x.previsto ? 'prev' : ''}">${esc(x.nome)}</dt><dd>${esc(num(x.v))}<small>${Math.round(x.v / t * 100)}%</small></dd></div>`).join('')}</dl></figure>`; };

  /* intensidade num tom só, em cinco degraus */
  function calor({ rotulo, linhas:ls, colunas:cs, valores, un, tabela = true }) {
    const mx = Math.max(1, ...valores.flat().map(v => v || 0)), g = v => v ? Math.max(1, Math.ceil(v / mx * 5)) : 0, k = cs.length > 14 ? Math.ceil(cs.length / 7) : 1;
    return moldura('cal', rotulo, `<div class="n-gc" role="group" aria-label="${esc(rotulo)}" style="--n:${cs.length}"><span></span>${cs.map((c, i) => `<span class="x" aria-hidden="true">${i % k ? '' : esc(c)}</span>`).join('')}${ls.map((l, a) => `<span class="y" aria-hidden="true">${esc(l)}</span>${cs.map((c, b) => `<i class="g${g(valores[a][b])}" tabindex="${a || b ? -1 : 0}" role="img" aria-label="${esc(`${l}, ${c}: ${num(valores[a][b] || 0)}${un ? ` ${un}` : ''}`)}" data-gd="${dica(`${l}, ${c}`, [[`${num(valores[a][b] || 0)}${un ? ` ${un}` : ''}`, '', '']])}"></i>`).join('')}`).join('')}</div>
      <div class="n-gc-leg" aria-hidden="true"><span>0</span>${[0, 1, 2, 3, 4, 5].map(i => `<i class="g${i}"></i>`).join('')}<span>${esc(num(mx))}${un ? ` ${esc(un)}` : ''}</span></div>`, tabela ? tabelaDe(['', ...cs], ls.map((l, a) => [l, ...valores[a].map(v => v || 0)])) : '');
  }

  /* ---------- a dica e as setas, ligadas uma vez para a página inteira ---------- */
  if (doc) {
    let cx, dono;
    const fecha = () => { cx?.remove(); cx = null; dono?.classList.remove('viva'); dono = null; };
    const abre = el => {
      if (dono === el) return; fecha(); let t; try { t = JSON.parse(el.dataset.gd); } catch (e) { return; }
      dono = el; el.classList.add('viva'); cx = doc.createElement('div'); cx.className = 'n-dica n-gd'; cx.setAttribute('role', 'tooltip');
      const no = (tag, texto, pai) => { const e = doc.createElement(tag); e.textContent = texto; pai.append(e); return e; };
      no('span', t[0], cx);
      t[1].forEach(([v, nome, c]) => { const l = doc.createElement('p'); if (c && t[1].length > 1) { const m = doc.createElement('i'); m.style.cssText = c; l.append(m); } no('b', v, l); if (nome) no('span', nome, l); cx.append(l); });
      cx.popover = 'manual'; (el.closest('dialog') || doc.body).append(cx); cx.showPopover?.();
      const r = el.getBoundingClientRect(), w = cx.offsetWidth, h = cx.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)), y = r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8;
      cx.style.left = x + 'px'; cx.style.top = y + 'px';
    };
    doc.addEventListener('pointerover', e => { const el = e.target.closest?.('[data-gd]'); el ? abre(el) : dono && doc.activeElement !== dono && fecha(); });
    doc.addEventListener('focusin', e => { const el = e.target.closest?.('[data-gd]'); el ? el.matches(':focus-visible') && abre(el) : fecha(); });
    raiz.addEventListener('scroll', fecha, { passive:true, capture:true }); raiz.addEventListener('hashchange', fecha);
    doc.addEventListener('keydown', e => {
      const el = e.target.closest?.('[data-gd]'); if (!el) return; if (e.key === 'Escape') return fecha();
      const todos = [...el.parentElement.querySelectorAll('[data-gd]')], n = +getComputedStyle(el.parentElement).getPropertyValue('--n') || 0, i = todos.indexOf(el), grade = el.parentElement.classList.contains('n-gc');
      const j = { ArrowRight:i + 1, ArrowLeft:i - 1, Home:0, End:todos.length - 1, ...(grade ? { ArrowDown:i + n, ArrowUp:i - n } : {}) }[e.key];
      if (j == null) return; e.preventDefault(); const p = todos[j]; if (!p) return; el.tabIndex = -1; p.tabIndex = 0; p.focus();
    });
  }
  Object.assign(UI, { colunas, linhas, barras, fatias, calor });
})(typeof window !== 'undefined' ? window : globalThis);
