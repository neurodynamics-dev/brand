/* ============================================================
   BARRINHAS · os instrumentos da casa

   Um gesto só: traço reto de largura x, vão de 3x, ponta quadrada. O
   traço aceso é o que há, o apagado é o que cabe. Quatro formas:

     UI.barrinhas({ forma:'regua', v:64, ate:100, rotulo:'Bateria, 64%' })
     UI.barrinhas({ forma:'historico', dados:[31, 32, 34], de:20, ate:50, previsto:2 })
     UI.barrinhas({ forma:'arco', v:37, de:20, ate:50, zonas:[[40, 'atencao'], [45, 'erro']] })
     UI.barrinhas({ forma:'onda', dados:[…] })      espelhada: o som

   v, de, ate      o valor e a escala
   zonas           [[a partir de quanto, tom]]; com inverso:true, até quanto (bateria)
   porRisco        cada traço na cor da sua zona (medidor de som); sem isto, todos na cor de agora
   meta            um traço alto numa posição da escala
   marcas          no arco, [[posição, texto, token]]: nomes em lugares da escala
   tom             a cor do traço aceso: um token (ion-medio) ou nada, para a cor da casa
   passo           a distância entre traços, em px (6)
   casas           quantos traços, quando cada um é uma unidade (de:0, ate:8, casas:8, v:3 acende três)
   empe            a régua de pé, de baixo para cima
   agulha          só o traço do valor aceso: para posição (giro, inclinação), que não se acumula
   faixa           no arco com agulha, [de, até]: o trecho que a câmera vê
   previsto        histórico: do índice em diante, o que ainda não aconteceu
   cheio           histórico: uma medida por traço, a última na ponta direita

   Ao vivo: el.pinta({ v:65 }) troca o que mudou. O desenho anda até o
   valor novo, menos para quem pediu menos movimento. O número vai sempre
   escrito ao lado: o gráfico repete, não substitui.

   UI.instrumento junta os dois: o nome, o número grande e o gráfico.

     UI.instrumento({ rotulo:'Bateria', valor:'64', un:'%', nota:'1 h 36 min', grafico:UI.barrinhas({…}) })
     UI.instrumento({ …, arco:true })     o número dentro do mostrador
   ============================================================ */
(raiz => {
  const doc = raiz.document, { UI } = raiz, esc = UI.esc;
  UI.barrinhas = ({ rotulo, classe = '', altura:h, ...o }) => `<n-barrinhas class="${esc(`${o.forma || 'regua'}${o.empe ? ' empe' : ''} ${classe}`.trim())}"${h ? ` style="--ba:${+h}px"` : ''} data-o="${esc(JSON.stringify(o))}"${rotulo ? ` role="img" aria-label="${esc(rotulo)}"` : ' aria-hidden="true"'}></n-barrinhas>`;
  UI.instrumento = ({ rotulo, valor, un, nota, tom, arco, grafico = '', classe = '' }) => `<div class="n-inst${arco ? ' arco' : ''}${classe ? ` ${esc(classe)}` : ''}"${tom ? ` data-tom="${esc(tom)}"` : ''}><div class="n-inst-tx">${rotulo ? `<span>${esc(rotulo)}</span>` : ''}<b>${esc(valor)}${un ? `<small>${esc(un)}</small>` : ''}</b>${nota ? `<em>${esc(nota)}</em>` : ''}</div>${grafico}</div>`;
  if (!doc || !raiz.customElements) return;

  const menos = raiz.matchMedia('(prefers-reduced-motion:reduce)'), entre = (v, a, b) => Math.max(a, Math.min(b, v));
  const fila = new Set(); let quadro = 0;
  const gira = t => { quadro = 0; for (const el of [...fila]) { fila.delete(el); el.quadro(t); } if (fila.size) quadro = raiz.requestAnimationFrame(gira); };
  const pede = el => { fila.add(el); quadro ||= raiz.requestAnimationFrame(gira); };

  class Barrinhas extends HTMLElement {
    o = { forma:'regua', de:0, ate:1, v:0, passo:6 }; de0 = null; t0 = 0; visto = null;
    connectedCallback() {
      if (!this.tela) { this.tela = doc.createElement('canvas'); this.tela.setAttribute('aria-hidden', 'true'); this.append(this.tela); }
      if (this.dataset.o) try { Object.assign(this.o, JSON.parse(this.dataset.o)); } catch (e) { /* fica no zero */ }
      (this.ro ??= new ResizeObserver(() => pede(this))).observe(this);
      this.tema ??= () => { this.cores = null; pede(this); }; doc.addEventListener('nro:tema', this.tema); pede(this);
    }
    disconnectedCallback() { this.ro?.disconnect(); doc.removeEventListener('nro:tema', this.tema); fila.delete(this); }
    static get observedAttributes() { return ['data-o']; }
    attributeChangedCallback(_, a, b) { if (a != null && b) try { this.pinta(JSON.parse(b)); } catch (e) { /* espera o próximo */ } }
    /* troca o que mudou; o valor anda até o novo */
    pinta(o) {
      const antes = this.visto ?? this.o.v; Object.assign(this.o, o);
      if (o.v != null && o.v !== antes && this.visto != null && !menos.matches && !this.o.jato) { this.de0 = antes; this.t0 = raiz.performance.now(); }
      if (o.tom !== undefined) this.cores = null;
      if (this.isConnected) pede(this);
    }
    cor(nome) {
      this.cores ??= new Map(); if (this.cores.has(nome)) return this.cores.get(nome);
      const c = getComputedStyle(this).getPropertyValue(`--${nome}`).trim() || 'currentColor'; this.cores.set(nome, c); return c;
    }
    zona(v) { const z = this.o.zonas; if (!z) return null; let t = null; if (this.o.inverso) { for (const [k, n] of z) if (v <= k) t = n; } else for (const [k, n] of z) if (v >= k) t = n; return t; }
    quadro(t) {
      const W = this.clientWidth, H = this.clientHeight; if (!W || !H) return;
      const o = this.o, d = Math.min(3, raiz.devicePixelRatio || 1), c = this.tela, x = c.getContext('2d');
      if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
      let v = +o.v || 0;
      if (this.de0 != null) { const k = entre((t - this.t0) / 420, 0, 1), e = 1 - (1 - k) ** 3; v = this.de0 + (v - this.de0) * e; if (k < 1) pede(this); else this.de0 = null; }
      this.visto = v; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
      this[o.forma === 'arco' ? 'arco' : o.forma === 'historico' ? 'historico' : o.forma === 'onda' ? 'onda' : 'regua'](x, W, H, v, d);
    }
    /* a largura do traço, em pontos inteiros da tela, e o passo */
    grao(d, L) { const c = this.o.casas, p = c > 1 && L ? (L - 2) / (c - 1) : this.o.passo || 6; return [Math.max(1, Math.round(Math.min(p / 4, 2) * d)) / d, p]; }
    regua(x, W, H, v, d) {
      const o = this.o, pe = o.empe, L = pe ? H : W, A = pe ? W : H, [g, p] = this.grao(d, L), n = o.casas > 1 ? o.casas : Math.max(2, Math.floor((L - g) / p) + 1), folga = o.meta != null ? 3 : 0;
      const faz = (i, a, alto) => { const q = Math.round(i * p * d) / d; pe ? x.fillRect(alto ? 0 : a, H - q - g, A - (alto ? 0 : a * 2), g) : x.fillRect(q, alto ? 0 : a, g, A - (alto ? 0 : a * 2)); };
      const k = entre((v - o.de) / (o.ate - o.de || 1), 0, 1), on = o.vazia || k <= 0 && !o.agulha ? -1 : o.casas > 1 && !o.agulha ? Math.max(0, Math.round(k * n) - 1) : Math.round(k * (n - 1)), agora = this.zona(v);
      for (let i = 0; i < n; i++) {
        const vi = o.de + (o.ate - o.de) * i / (n - 1), z = this.zona(vi), aceso = o.agulha ? i === on : i <= on;
        x.globalAlpha = aceso ? 1 : z && !o.inverso ? .42 : 1;
        x.fillStyle = aceso ? this.cor(o.porRisco ? z || o.tom || 'barra' : agora || o.tom || 'barra') : z && !o.inverso ? this.cor(z) : this.cor('barra-vazia');
        faz(i, o.agulha && aceso ? 0 : folga || (o.agulha ? 4 : 0));
      }
      x.globalAlpha = 1;
      const alto = (m, cor) => { x.fillStyle = this.cor(cor); faz(Math.round(entre((m - o.de) / (o.ate - o.de || 1), 0, 1) * (n - 1)), 0, true); };
      if (o.meta != null) alto(o.meta, 'tinta');
      if (o.pico != null && o.pico > o.de) alto(o.pico, 'tinta');
    }
    historico(x, W, H, _v, d) {
      const o = this.o, [g, p] = this.grao(d, W), n = this.n = o.casas > 1 ? o.casas : Math.max(2, Math.floor((W - g) / p) + 1), l = o.dados || [], ate = o.previsto ?? l.length;
      /* um traço por medida quando cabe; senão, a média das que caem no mesmo traço */
      const junta = !o.cheio && l.length > n, casas = junta ? n : Math.min(n, l.length), ini = o.cheio && l.length > n ? l.length - n : 0;
      for (let i = 0; i < n; i++) {
        const q = Math.round(i * p * d) / d, a = o.cheio ? ini + i - (n - casas) : Math.floor(i * l.length / (junta ? n : casas || 1)), b = junta ? Math.max(a + 1, Math.floor((i + 1) * l.length / n)) : a + 1;
        x.globalAlpha = 1; x.fillStyle = this.cor('barra-vazia');
        const part = l.slice(Math.max(0, a), Math.max(0, b)).filter(z => z != null);
        if (a < 0 || !part.length) { x.fillRect(q, H - Math.max(g, 2), g, Math.max(g, 2)); continue; }
        const v = part.reduce((s, z) => s + z, 0) / part.length, h = Math.max(2, entre((v - o.de) / (o.ate - o.de || 1), 0, 1) * H);
        x.fillRect(q, 0, g, H - h - 2);
        x.fillStyle = this.cor(o.alvo === i ? 'tinta' : this.zona(v) || o.tom || 'barra'); x.globalAlpha = a >= ate && o.alvo !== i ? .38 : 1; x.fillRect(q, H - h, g, h);
      }
      x.globalAlpha = 1;
      for (const [k, tom] of o.limites || []) { const y = H - entre((k - o.de) / (o.ate - o.de || 1), 0, 1) * H; x.fillStyle = this.cor(tom || 'tinta-3'); for (let i = 0; i < n; i += 2) x.fillRect(Math.round(i * p * d) / d, Math.round(y * d) / d, p, 1 / d); }
    }
    /* do meio para cima e para baixo; o mais novo entra do lado de nasce ('inicio' ou 'fim') */
    onda(x, W, H, _v, d) {
      const o = this.o, [g, p] = this.grao(d), n = this.n = Math.floor((W - g) / p) + 1, l = o.dados || [], m = H / 2, min = Math.max(g, 1.5);
      for (let i = 0; i < n; i++) {
        const j = o.nasce === 'inicio' ? l.length - 1 - i : l.length - n + i, v = l[j] ?? 0, h = Math.max(min, entre((v - o.de) / (o.ate - o.de || 1), 0, 1) * H), z = this.zona(v);
        x.fillStyle = v > o.de && !o.vazia ? this.cor(z || o.tom || 'barra') : this.cor('barra-vazia'); x.fillRect(Math.round(i * p * d) / d, m - h / 2, g, h);
      }
    }
    /* o mostrador: 270 graus por padrão, aberto embaixo. volta: [começo, fim] em voltas a partir do alto */
    arco(x, W, H, v, d) {
      const o = this.o, [a0, a1] = o.volta || [-.375, .375], R = o.raio || Math.min(W / 2, H / (1 + Math.max(0, -Math.cos(a1 * Math.PI * 2)))) - (o.marcas ? 13 : 1), cx = W / 2, cy = R + (o.marcas ? 13 : 1), t = o.traco || Math.max(7, R * .24), g = Math.max(1.5, R / 34), n = o.riscos || Math.max(24, Math.round(Math.abs(a1 - a0) * Math.PI * 2 * (R - t / 2) / (g * 3.4)));
      const k = entre((v - o.de) / (o.ate - o.de || 1), 0, 1), on = o.agulha ? Math.round(k * (n - 1)) : k <= 0 ? -1 : Math.round(k * (n - 1)), agora = this.zona(v);
      const faz = (f, r1, r2, w) => { const a = (a0 + (a1 - a0) * f) * Math.PI * 2 - Math.PI / 2; x.lineWidth = w; x.beginPath(); x.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); x.stroke(); };
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1), vi = o.de + (o.ate - o.de) * f, z = this.zona(vi), aceso = o.faixa ? vi >= o.faixa[0] && vi <= o.faixa[1] : o.agulha ? i === on : i <= on;
        x.globalAlpha = aceso || !z || o.inverso ? 1 : .42; x.strokeStyle = aceso ? this.cor(agora || o.tom || 'barra') : z && !o.inverso ? this.cor(z) : this.cor('barra-vazia');
        faz(f, R - (o.agulha && !aceso ? t * .6 : t), R, g);
      }
      x.globalAlpha = 1;
      if (on >= 0 && (!o.agulha || o.faixa)) { x.strokeStyle = this.cor('tinta'); faz(o.agulha ? k : on / (n - 1), R - t - 3, R, g * 1.25); }
      x.font = `500 11px ${this.cor('f-texto')}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const [m, texto, vivo] of o.marcas || []) { const f = entre((m - o.de) / (o.ate - o.de || 1), 0, 1), a = (a0 + (a1 - a0) * f) * Math.PI * 2 - Math.PI / 2; x.fillStyle = this.cor(vivo ? (vivo === true ? 'tinta' : vivo) : 'tinta-3'); x.fillText(texto, cx + Math.cos(a) * (R + 8), cy + Math.sin(a) * (R + 8)); }
    }
  }
  raiz.customElements.define('n-barrinhas', Barrinhas);
})(typeof window !== 'undefined' ? window : globalThis);
