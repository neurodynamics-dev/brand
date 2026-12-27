/* ============================================================
   SINÓPTICO · o que entra, por onde passa e por onde sai

   Colunas de blocos ligadas por fios. O fio fica no vão entre duas
   colunas, é feito das mesmas barrinhas e leva o sinal: se nada passa,
   está apagado; se foi cortado, aparece aberto.

     <div class="n-sinoptico" data-sinoptico>
       <div> <section data-no="lark1">… <section data-no="camera">… </div>
       ${UI.fios({ fios:[
         { de:'camera', para:'programa', estado:'vivo' },
         { de:'lark1', para:'saida', sinal:'lark1' },
         { de:'lark2', para:'saida', estado:'cortado' }] })}
       <div> <section data-no="programa">… </div>
     </div>

   estado    vivo (corre), parado (apagado) ou cortado (aberto no meio)
   tom       um token: ion-medio, impulso. Sem tom, a cor da casa
   sinal     o nome de uma medida de 0 a 1: el.pinta({ sinais:{ lark1:[…] }, salto:42 })
             salto é quantas medidas o bloco de onde o fio sai já mostrou

   O desenho não fala com leitor de tela: o estado vai escrito no bloco.
   ============================================================ */
(raiz => {
  const doc = raiz.document, { UI } = raiz, esc = UI.esc;
  UI.fios = ({ classe = '', ...o }) => `<n-fios${classe ? ` class="${esc(classe)}"` : ''} aria-hidden="true" data-o="${esc(JSON.stringify(o))}"></n-fios>`;
  if (!doc || !raiz.customElements) return;
  const menos = raiz.matchMedia('(prefers-reduced-motion:reduce)'), PASSO = 6, VAO = 9;

  class Fios extends HTMLElement {
    static observedAttributes = ['data-o'];
    o = { fios:[], sinais:{}, salto:0 }; rotas = null; t = 0;
    connectedCallback() {
      if (!this.tela) { this.tela = doc.createElement('canvas'); this.append(this.tela); }
      this.palco = this.closest('[data-sinoptico]') || this.parentElement;
      this.ro ??= new ResizeObserver(() => this.refaz()); this.ro.observe(this);
      this.tema ??= () => { this.cores = null; this.refaz(); }; doc.addEventListener('nro:tema', this.tema);
      this.le(); this.relogio = raiz.setInterval(() => { this.t++; if (this.vivo && !doc.hidden && !menos.matches) this.pede(); if (this.t % 12 === 0) this.refaz(); }, 90);
    }
    disconnectedCallback() { this.ro.disconnect(); this.obs = null; raiz.clearInterval(this.relogio); doc.removeEventListener('nro:tema', this.tema); }
    attributeChangedCallback() { if (this.isConnected) this.le(); }
    le() { try { Object.assign(this.o, JSON.parse(this.dataset.o || '{}')); } catch (e) { /* espera o próximo */ } this.vivo = this.o.fios.some(f => f.estado === 'vivo' && !f.sinal); this.refaz(); }
    pinta(o) { Object.assign(this.o, o); if (o.fios) this.vivo = o.fios.some(f => f.estado === 'vivo' && !f.sinal); this.pede(); }
    refaz() { this.rotas = null; this.pede(); }
    pede() { this.quadro ||= raiz.requestAnimationFrame(() => { this.quadro = 0; if (this.isConnected) this.desenha(); }); }
    cor(nome) { this.cores ??= new Map(); if (!this.cores.has(nome)) this.cores.set(nome, getComputedStyle(this).getPropertyValue(`--${nome}`).trim() || 'currentColor'); return this.cores.get(nome); }
    /* por onde cada fio passa: sai do bloco, desce ou sobe numa via só dele e entra no outro, sem cruzar os vizinhos */
    traca() {
      const eu = this.getBoundingClientRect(), W = eu.width, H = eu.height, meio = n => { const e = this.palco.querySelector(`[data-no~="${CSS.escape(n)}"]`); if (!e) return null; if (!(this.obs ??= new Set()).has(e)) { this.obs.add(e); this.ro.observe(e); } const r = e.getBoundingClientRect(); return r.height ? { y:r.top + r.height * (+e.dataset.noY || .5) - eu.top, h:r.height } : null; };
      const l = this.o.fios.map(f => ({ f, a:meio(f.de), b:meio(f.para) })).filter(x => x.a && x.b);
      const espalha = (chave, por, quem, ponto) => { const g = new Map(); for (const x of l) (g.get(x.f[chave]) ?? g.set(x.f[chave], []).get(x.f[chave])).push(x); for (const v of g.values()) { v.sort((p, q) => p[por].y - q[por].y); const vao = Math.min(VAO + 3, v[0][quem].h / (v.length + 1)); v.forEach((x, i) => { x[ponto] = x[quem].y + (i - (v.length - 1) / 2) * vao; }); } };
      espalha('de', 'b', 'a', 'ya'); espalha('para', 'a', 'b', 'yb');
      const reto = x => Math.abs(x.ya - x.yb) < VAO; l.forEach(x => { if (reto(x)) x.ya = x.yb = (x.ya + x.yb) / 2; });
      const desce = l.filter(x => !reto(x) && x.yb > x.ya).sort((p, q) => q.ya - p.ya), sobe = l.filter(x => !reto(x) && x.yb < x.ya).sort((p, q) => p.ya - q.ya);
      for (const v of [desce, sobe]) { const vao = Math.min(VAO, (W - 10) / (v.length + 1)); v.forEach((x, i) => { x.xv = W / 2 + (i - (v.length - 1) / 2) * vao; }); }
      return { W, H, l:l.map(x => ({ f:x.f, p:x.xv == null ? [[0, x.ya], [W, x.yb]] : [[0, x.ya], [x.xv, x.ya], [x.xv, x.yb], [W, x.yb]] })) };
    }
    desenha() {
      const { W, H, l } = this.rotas ??= this.traca(); if (!W || !H) return;
      const d = Math.min(3, raiz.devicePixelRatio || 1), c = this.tela, x = c.getContext('2d'); if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); const g = Math.round(1.5 * d) / d;
      for (const { f, p } of l) {
        let total = 0; const tr = p.slice(1).map((b, i) => { const a = p[i], n = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), t = { a, b, n, de:total }; total += n; return t; });
        const casas = Math.floor(total / PASSO), vivo = f.estado === 'vivo', cor = this.cor(f.tom || 'barra'), meio = Math.round(casas / 2), dados = f.sinal && this.o.sinais[f.sinal];
        for (let i = 0; i <= casas; i++) {
          const s = i * PASSO + 2, t = tr.find(z => s <= z.de + z.n) || tr[tr.length - 1], k = Math.min(1, (s - t.de) / t.n), px = t.a[0] + (t.b[0] - t.a[0]) * k, py = t.a[1] + (t.b[1] - t.a[1]) * k, empe = t.a[0] === t.b[0];
          let h = 2.5, tinta = this.cor('barra-vazia');
          if (f.estado === 'cortado') { const m = Math.abs(i - meio); if (m < 2) continue; if (m === 2) { h = 11; tinta = this.cor('atencao'); } }
          else if (dados) { const v = dados[dados.length - 1 - (this.o.salto || 0) - i] || 0; if (v > .02) { h = 2.5 + v * 10; tinta = f.zonas?.reduce((a, [de, tom]) => v >= de ? this.cor(tom) : a, cor) ?? cor; } }
          else if (vivo) { const q = menos.matches ? 1 : ((i - this.t) % 7 + 7) % 7; h = q === 0 ? 11 : q === 6 ? 8 : 5; tinta = cor; }
          x.fillStyle = tinta; if (empe) x.fillRect(px - h / 2, Math.round((py - g / 2) * d) / d, h, g); else x.fillRect(Math.round((px - g / 2) * d) / d, py - h / 2, g, h);
        }
      }
    }
  }
  raiz.customElements.define('n-fios', Fios);
})(typeof window !== 'undefined' ? window : globalThis);
