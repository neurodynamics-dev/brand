/* ============================================================
   ONDA E ANEL · dois medidores que são a própria superfície

     UI.onda(0.42)                       a superfície de quem a contém enche até 42%
     UI.onda(0.42, { faixa:true, texto:'5 resolvidas em 7 dias', fim:'5 de 12' })   uma faixa, com a conta em cima
     viva:true                           o véu se move devagar: uma por tela
     UI.anel({ riscos:60, arcos:[[0.1, 0.25, 'on']], ponta:0.3, centroHtml, rotulo })
     UI.relogio({ eventos:[{ inicio, fim, titulo }], agora })   o dia num mostrador de 12 horas
     UI.pontos([[4, 'com você', 'cortex'], [3, 'para liberar', 'nexo', true]])   uma fila, um ponto por pedido
     UI.proximosDias([data, data], { dias:14 })   em quais dos próximos dias algo vence

   A onda é o desenho do número, não o lugar dele: a conta vai escrita no
   mesmo bloco. Só onde há proporção de verdade; contagem sem total não
   leva onda. Quem desenha é a pintura "veu" (pintura.js).
   Posições do anel em voltas: 0 é o alto, 0,25 é a direita.
   ============================================================ */
(raiz => {
  const { UI } = raiz, esc = UI.esc, n2 = v => Math.round(v * 100) / 100;
  const onda = (v, { viva, faixa, texto = '', fim = '' } = {}) => { const p = Math.max(0, Math.min(1, +v || 0));
    const o = `<div class="n-onda${viva ? ' viva' : ''}${faixa ? ' faixa' : ''}" aria-hidden="true" data-v="${n2(p)}" style="--v:${n2(p * 100)}%">${UI.pintura('veu', { v:p, vivo:viva })}</div>`;
    return faixa ? `<div class="n-onda-f0">${texto || fim ? `<p><span>${esc(texto)}</span><b>${esc(fim)}</b></p>` : ''}${o}</div>` : o; };

  /* o anel: 100 × 100, raio 38; cada arco nasce apagado e chega aceso */
  const ponto = (t, r) => { const a = t * Math.PI * 2 - Math.PI / 2; return [n2(50 + r * Math.cos(a)), n2(50 + r * Math.sin(a))]; };
  const arco = (de, ate, r) => { const d = Math.max(.004, Math.min(.9995, ate - de)), [x0, y0] = ponto(de, r), [x1, y1] = ponto(de + d, r); return `M${x0} ${y0}A${r} ${r} 0 ${d > .5 ? 1 : 0} 1 ${x1} ${y1}`; };
  const rastro = (a, b, c) => { const n = Math.max(1, Math.min(22, Math.round((b - a) * 44))), k = (b - a) / n; return Array.from({ length:n }, (_, i) => `<path class="a ${c || ''}${i ? '' : ' ini'}" style="--k:${n2(n === 1 ? 1 : .22 + .78 * (i / (n - 1)))}" d="${arco(a + k * i, a + k * (i + 1) + (i < n - 1 ? .002 : 0), 38)}"/>`).join(''); };
  const anel = ({ riscos = 60, arcos = [], ponta, centroHtml = '', rotulo = '', cheio = 5 } = {}) => {
    const rs = Array.from({ length:riscos }, (_, i) => { const t = i / riscos, f = i % cheio === 0, [a, b] = ponto(t, 48), [c, d] = ponto(t, f ? 45 : 46.4); return `<path class="${f ? 'f' : ''}" d="M${a} ${b}L${c} ${d}"/>`; }).join('');
    const h = ponta == null ? '' : (([x, y]) => `<circle class="h3" cx="${x}" cy="${y}" r="9"/><circle class="h2" cx="${x}" cy="${y}" r="5.4"/><circle class="h" cx="${x}" cy="${y}" r="2.7"/>`)(ponto(ponta, 38));
    return `<div class="n-anel"${rotulo ? ` role="img" aria-label="${esc(rotulo)}"` : ' aria-hidden="true"'}><svg viewBox="0 0 100 100"><g class="rs">${rs}</g><circle class="t" cx="50" cy="50" r="38"/>${arcos.map(([a, b, c]) => rastro(a, b, c)).join('')}${h}</svg>${centroHtml ? `<div>${centroHtml}</div>` : ''}</div>`;
  };
  /* o dia como relógio de ponteiro: cada compromisso ocupa o lugar que ele tem no mostrador */
  const relogio = ({ eventos = [], agora = new Date(), centroHtml = '', rotulo } = {}) => {
    const volta = d => ((d.getHours() % 12) * 60 + d.getMinutes()) / 720, dt = v => v instanceof Date ? v : new Date(v), ag = dt(agora);
    const arcos = eventos.map(e => { const i = dt(e.inicio), f = dt(e.fim), a = volta(i); return [a, a + Math.max(.012, (f - i) / 432e5), f <= ag ? 'ido' : i <= ag ? 'vivo' : 'on']; });
    return anel({ riscos:60, arcos, ponta:volta(ag), centroHtml, rotulo:rotulo ?? (eventos.length ? `Compromissos de hoje: ${eventos.map(e => `${UI.hora(e.inicio)} ${e.titulo || ''}`.trim()).join(', ')}` : 'Nenhum compromisso hoje') });
  };

  /* cada ponto é uma coisa: [[quantas, nome, tom, vazado]]; acima de 60, um ponto vale mais e o texto diz quanto */
  const pontos = (l, { rotulo } = {}) => { const g = l.filter(x => x[0] > 0), tot = g.reduce((n, x) => n + x[0], 0), vale = Math.max(1, Math.ceil(tot / 60));
    return `<div class="n-pontos" role="img" aria-label="${esc(rotulo || g.map(([n, nome]) => `${n} ${nome}`).join(', '))}">${g.map(([n, , tom, vazado]) => `<span class="${tom ? 'tom-' + tom : ''}${vazado ? ' vazado' : ''}">${'<i></i>'.repeat(Math.ceil(n / vale))}</span>`).join('')}</div>${vale > 1 ? `<small class="n-pontos-vale">Cada ponto vale ${vale}</small>` : ''}`; };
  /* os próximos dias em riscos: aceso onde vence alguma coisa; o que passou fica à esquerda, em vermelho */
  const proximosDias = (datas, { dias = 14, hoje = new Date(), rotulo = '' } = {}) => { const z = new Date(hoje); z.setHours(0, 0, 0, 0); const q = datas.filter(Boolean).map(d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return Math.round((x - z) / 864e5); }), tarde = q.filter(x => x < 0).length;
    return `<div class="n-dias" role="img" aria-label="${esc(rotulo || `${q.filter(x => x >= 0 && x < dias).length} com prazo nos próximos ${dias} dias${tarde ? `, ${tarde} atrasados` : ''}`)}">${tarde ? '<i class="tarde"></i>' : ''}${Array.from({ length:dias }, (_, i) => { const n = q.filter(x => x === i).length; return `<i class="${n ? 'on' : ''}${n > 1 ? ' mais' : ''}${i ? '' : ' hoje'}"></i>`; }).join('')}</div>`; };
  Object.assign(UI, { onda, anel, relogio, pontos, proximosDias });
})(typeof window !== 'undefined' ? window : globalThis);
