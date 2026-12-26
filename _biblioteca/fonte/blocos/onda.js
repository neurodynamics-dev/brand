/* ============================================================
   ONDA E ANEL · dois medidores que são a própria superfície

     UI.onda(0.42)                       a superfície de quem a contém enche até 42%
     UI.onda(0.42, { faixa:true, texto:'5 resolvidas em 7 dias', fim:'5 de 12' })   uma faixa, com a conta em cima
     viva:true                           a frente ondula devagar: uma por tela
     UI.anel({ riscos:60, arcos:[[0.1, 0.25, 'on']], ponta:0.3, centroHtml, rotulo })
     UI.relogio({ eventos:[{ inicio, fim, titulo }], agora })   o dia num mostrador de 12 horas

   A onda é o desenho do número, não o lugar dele: a conta vai escrita no
   mesmo bloco. Só onde há proporção de verdade; contagem sem total não
   leva onda. A superfície inteira é para quando o texto cabe de um lado
   só da frente; com título e lista por cima, use a faixa.
   Posições do anel em voltas: 0 é o alto, 0,25 é a direita.
   ============================================================ */
(raiz => {
  const { UI } = raiz, esc = UI.esc, n2 = v => Math.round(v * 100) / 100;
  /* uma borda que se repete a cada 400: descer meia altura volta ao começo */
  const borda = (x, a, b, fase) => Array.from({ length:41 }, (_, i) => { const y = i * 20, t = y / 400 * Math.PI * 2; return `${n2(x + a * Math.sin(t + fase) + b * Math.sin(2 * t + fase * 1.7))} ${y}`; });
  const frente = borda(96, 13, 6, 0), linha = p => 'M' + p.join('L');
  const ecos = [[78, 12, 6, .5, .55], [59, 11, 5, 1.05, .4], [39, 9, 5, 1.6, .28], [18, 8, 4, 2.2, .18]];
  const svg = (classe, corpo) => `<svg class="${classe}" viewBox="0 0 120 800" preserveAspectRatio="none">${corpo}</svg>`;
  const DESENHO = `<i class="n-onda-c"></i>${svg('n-onda-f', `<path class="c" d="M0 0L${frente.join('L')}L0 800Z"/><path class="g2" d="${linha(frente)}"/><path class="g1" d="${linha(frente)}"/><path class="r" d="${linha(frente)}"/>`)}${svg('n-onda-e', ecos.map(([x, a, b, f, o]) => `<path d="${linha(borda(x, a, b, f))}" style="opacity:${o}"/>`).join(''))}`;
  const onda = (v, { viva, faixa, texto = '', fim = '' } = {}) => { const p = Math.max(0, Math.min(1, +v || 0));
    const o = `<div class="n-onda${viva ? ' viva' : ''}${faixa ? ' faixa' : ''}" aria-hidden="true" data-v="${n2(p)}" style="--v:${n2(p * 100)}%"><div class="n-onda-m">${DESENHO}</div></div>`;
    return faixa ? `<div class="n-onda-f0">${texto || fim ? `<p><span>${esc(texto)}</span><b>${esc(fim)}</b></p>` : ''}${o}</div>` : o; };

  /* o anel: 100 × 100, raio 42 */
  const ponto = (t, r) => { const a = t * Math.PI * 2 - Math.PI / 2; return [n2(50 + r * Math.cos(a)), n2(50 + r * Math.sin(a))]; };
  const arco = (de, ate, r) => { const d = Math.max(.004, Math.min(.9995, ate - de)), [x0, y0] = ponto(de, r), [x1, y1] = ponto(de + d, r); return `M${x0} ${y0}A${r} ${r} 0 ${d > .5 ? 1 : 0} 1 ${x1} ${y1}`; };
  const anel = ({ riscos = 60, arcos = [], ponta, centroHtml = '', rotulo = '', cheio = 5 } = {}) => {
    const rs = Array.from({ length:riscos }, (_, i) => { const t = i / riscos, f = i % cheio === 0, [a, b] = ponto(t, 48), [c, d] = ponto(t, f ? 45 : 46.4); return `<path class="${f ? 'f' : ''}" d="M${a} ${b}L${c} ${d}"/>`; }).join('');
    const h = ponta == null ? '' : (([x, y]) => `<circle class="h2" cx="${x}" cy="${y}" r="6"/><circle class="h" cx="${x}" cy="${y}" r="2.7"/>`)(ponto(ponta, 38));
    return `<div class="n-anel"${rotulo ? ` role="img" aria-label="${esc(rotulo)}"` : ' aria-hidden="true"'}><svg viewBox="0 0 100 100"><g class="rs">${rs}</g><circle class="t" cx="50" cy="50" r="38"/>${arcos.map(([a, b, c]) => `<path class="a ${c || ''}" d="${arco(a, b, 38)}"/>`).join('')}${h}</svg>${centroHtml ? `<div>${centroHtml}</div>` : ''}</div>`;
  };
  /* o dia como relógio de ponteiro: cada compromisso ocupa o lugar que ele tem no mostrador */
  const relogio = ({ eventos = [], agora = new Date(), centroHtml = '', rotulo } = {}) => {
    const volta = d => ((d.getHours() % 12) * 60 + d.getMinutes()) / 720, dt = v => v instanceof Date ? v : new Date(v), ag = dt(agora);
    const arcos = eventos.map(e => { const i = dt(e.inicio), f = dt(e.fim), a = volta(i); return [a, a + Math.max(.012, (f - i) / 432e5), f <= ag ? 'ido' : i <= ag ? 'vivo' : 'on']; });
    return anel({ riscos:60, arcos, ponta:volta(ag), centroHtml, rotulo:rotulo ?? (eventos.length ? `Compromissos de hoje: ${eventos.map(e => `${UI.hora(e.inicio)} ${e.titulo || ''}`.trim()).join(', ')}` : 'Nenhum compromisso hoje') });
  };
  Object.assign(UI, { onda, anel, relogio });
})(typeof window !== 'undefined' ? window : globalThis);
