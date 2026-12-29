/* A linha de círculos: a onda da logo como uma minhoca que anda por uma grade parada.

   Os círculos não saem do lugar. A linha passa por eles, e cada um cresce conforme ela chega perto
   (o "sinal em pontos" da marca: raio = (k^1,6 × 0,42 + 0,045) × passo).
   Unidades: as do SVG da logo. O símbolo ocupa 0 a 264; a logo inteira, 0 a 1552,77.

     const f = Linha.entra({ w, h, fundo, troca })   chega pela esquerda e forma a logo
     const f = Linha.sai({ w, h, fundo, troca })     a logo se desfaz e sai pela direita
     const f = Linha.fica({ w, h, fundo, logo, titulo, apoio })   a linha parada, com a luz passando (laço)
     f.dur, f.desenha(ctx, t)

   caminho: direta (uma curva só, padrão) ou volta (uma onda grande antes da logo).
   troca: como a linha branca vira o vão da caixa. irradia, abre, fecha, varre ou escoa.

   Serve no navegador e no Node (com qualquer canvas 2D). */
(raiz => {
  const LADO = 264, LARG = 1552.77, N = 18, P = LADO/N, HW = 11.9, CRUZA = 618, VOLTA = 648;
  const FUNDOS = { preto:'#050807', verde:'#00352F', branco:'#FFFFFF' };
  const ONDA = raiz.LINHA_DADOS.onda, SIMB = raiz.LINHA_DADOS.simbolo, NEURO = raiz.LINHA_DADOS.neuro, DYN = raiz.LINHA_DADOS.dynamics;
  const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, suave = x => (x = lim(x), x*x*(3 - 2*x)), mais = x => (x = lim(x), x*x*x*(x*(x*6 - 15) + 10));
  const freia = (x, n = 3) => 1 - Math.pow(1 - lim(x), n), rampa = (t, a, b) => lim((t - a)/(b - a));

  /* polilinha com comprimento */
  const medir = p => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i-1] + Math.hypot(p[i][0]-p[i-1][0], p[i][1]-p[i-1][1])); return s; };
  const reamostrar = (p, passo) => { const s = medir(p), L = s[s.length-1], n = Math.round(L/passo), o = []; let k = 0; for (let i = 0; i <= n; i++) { const x = L*i/n; while (k < s.length - 2 && s[k+1] < x) k++; const f = (x - s[k])/((s[k+1] - s[k]) || 1); o.push([p[k][0] + (p[k+1][0]-p[k][0])*f, p[k][1] + (p[k+1][1]-p[k][1])*f]); } return { p:o, L, d:L/n }; };
  /* curva que passa pelos pontos (Catmull-Rom centrípeta) */
  const curva = q => { const o = [], pt = i => q[lim(i, 0, q.length-1)]; for (let i = 0; i < q.length - 1; i++) { const a = i ? pt(i-1) : [2*q[0][0]-q[1][0], 2*q[0][1]-q[1][1]], b = q[i], c = q[i+1], d = i + 2 < q.length ? q[i+2] : [2*c[0]-b[0], 2*c[1]-b[1]];
      const k = (u, v) => Math.sqrt(Math.hypot(u[0]-v[0], u[1]-v[1])) || 1e-6, t0 = 0, t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d);
      for (let j = 0; j < 40; j++) { const t = t1 + (t2-t1)*j/40, m = (u, v, x, y) => [0, 1].map(e => u[e]*(y-t)/(y-x) + v[e]*(t-x)/(y-x)), A1 = m(a, b, t0, t1), A2 = m(b, c, t1, t2), A3 = m(c, d, t2, t3), B1 = m(A1, A2, t0, t2), B2 = m(A2, A3, t1, t3); o.push(m(B1, B2, t1, t2)); } }
    o.push(q[q.length-1]); return o; };
  /* alisa a curvatura, sem mexer do ponto "ate" em diante (ou antes de "de") */
  const alisar = (p, livre, n) => { for (let k = 0; k < n; k++) for (let i = 1; i < p.length - 1; i++) if (livre(i)) p[i] = [(p[i-1][0] + 2*p[i][0] + p[i+1][0])/4, (p[i-1][1] + 2*p[i][1] + p[i+1][1])/4]; return p; };

  const O = reamostrar(ONDA, 2.5);   // a onda da logo
  /* os círculos da caixa: um por casa da grade, com tudo o que as trocas precisam saber dele */
  const CAIXA = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i+.5)*P, y = (j+.5)*P; let d = 1e9, s = 0;
    O.p.forEach((q, k) => { const a = k*O.d; if (a > CRUZA && a < VOLTA) return; const e = Math.hypot(q[0]-x, q[1]-y); if (e < d) { d = e; s = a; } });
    CAIXA.push({ x, y, d:Math.max(0, d - HW), s:s/O.L, borda:Math.min(x, y, LADO-x, LADO-y)/(LADO/2) }); }
  const DMAX = Math.max(...CAIXA.map(c => c.d));

  /* as trocas: quanto cada círculo da caixa já acendeu (n) e quanto a linha já apagou nele (p), de 0 a 1 */
  const passa = (T, q, w) => suave((T*(1 + w) - q)/w);
  const TROCAS = {
    irradia:c => { const q = Math.hypot(c.x - 137, c.y - 162)/215; return T => [passa(T, q*.8, .8), passa(T, q*.8, .7)]; },
    abre:   c => { const q = Math.pow(c.d/DMAX, .82); return T => [passa(T, .12 + q*.88, .30), passa(T, 0, .42)]; },
    fecha:  c => { const q = Math.pow(c.borda, .8); return T => [passa(T, q*.86, .30), passa(T, .55 + .25*q, .30)]; },
    varre:  c => { const q = c.x/LADO; return T => [passa(T, q, .36), passa(T, Math.max(0, q - .02), .30)]; },
    escoa:  c => { const q = c.s; return T => [suave(T/.42), passa(rampa(T, .3, 1), q, .22)]; },
  };

  const quadro = (w, h) => { const r = w/h, frac = r > 1.5 ? .50 : r > .95 ? .66 : r > .7 ? .72 : .80, u = w*frac/LARG; return { u, x:(w - LARG*u)/2, y:(h - LADO*u)/2, X0:-(w/u - LARG)/2, X1:LARG + (w/u - LARG)/2, Y0:-(h/u - LADO)/2, Y1:LADO + (h/u - LADO)/2 }; };

  /* os caminhos diretos: uma curva só. Na chegada, do canto de baixo à esquerda para dentro da onda; na partida, da ponta da onda para a direita */
  const bezier = (a, b, c, d, n = 24) => Array.from({ length:n }, (_, i) => { const t = i/n, m = 1 - t; return [0, 1].map(e => m*m*m*a[e] + 3*m*m*t*b[e] + 3*m*t*t*c[e] + t*t*t*d[e]); });
  const direta = Q => { const X = -Q.X0, Y = Q.Y1 - LADO, E = O.p[0], g = O.p[4], m = Math.hypot(g[0]-E[0], g[1]-E[1]), dx = (g[0]-E[0])/m, dy = (g[1]-E[1])/m;
    if (Y > X*1.6) { /* formatos em pé: a linha surge da lateral, pouco abaixo da logo, para não cruzar a tela inteira */
      const S = [Q.X0 - 90, E[1] + X*1.05 + 90], w = E[0] - S[0], h = S[1] - E[1]; return caminho(bezier(S, [S[0] + w*.62, S[1] - h*.04], [E[0] - dx*h*.52, E[1] - dy*h*.52], E), true); }
    const S = [Q.X0 - 60, Q.Y1 + 50], L = Math.hypot(S[0]-E[0], S[1]-E[1]), k = Math.min(L*.42, X*.72/dx); return caminho(bezier(S, [S[0] + L*.34, S[1] - L*.05], [E[0] - dx*k, E[1] - dy*k], E), true); };
  /* a partida é uma espiral que se desenrola: segue na direção em que a onda termina, dobra devagar, vai abrindo, sobe e se deita antes de sair.
     Na dobra, a curvatura é u^A × (1-u)^B; na subida, o rumo volta ao horizontal aos poucos: nada de quina nem de trecho reto.
     A dobra é a maior que cabe no quadro, e a subida é a que leva a ponta à altura "alvo". */
  const arco = Q => { const X = Q.X1, Y = Q.Y1 - LADO, n = O.p.length, E = O.p[n-1], g = O.p[n-9], h0 = Math.atan2(E[1]-g[1], E[0]-g[0]), alto = Y > -Q.X0*1.6, A = alto ? .8 : 1.2, B = alto ? 3.8 : 2.9, D = 10, alvo = 132 - Math.min(Y*.12, 130), F = -.035;
    const M = 400, cdf = [0]; for (let i = 0; i < M; i++) cdf.push(cdf[i] + Math.pow((i+.5)/M, A)*Math.pow(1 - (i+.5)/M, B)); const S = u => u >= 1 ? 1 : (u *= M, cdf[u | 0] + (cdf[(u | 0) + 1] - cdf[u | 0])*(u % 1))/cdf[M];
    const rumo = (s, x, L, h1) => h0 + (h1 - h0)*S(s/L) + (F - h1)*mais((x - X*.12)/(X*1.02))*S(s/L);
    const anda = (L, h1) => { const p = []; let x = E[0], y = E[1], s = 0; while (x < X + 130 && s < 3e4) { const a = rumo(s + D/2, x, L, h1); x += D*Math.cos(a); y += D*Math.sin(a); s += D; p.push([x, y]); } return p; };
    const mira = L => { let a = -1.3, b = .4; for (let i = 0; i < 40; i++) { const m = (a + b)/2, p = anda(L, m); p[p.length-1][1] > alvo ? b = m : a = m; } return anda(L, (a + b)/2); };
    let a = 500, b = 6000; for (let i = 0; i < 26; i++) { const m = (a + b)/2, p = mira(m); Math.min(...p.map(q => q[0])) < Q.X0*(alto ? .70 : .60) || Math.max(...p.map(q => q[1])) > LADO + Y*.60 ? b = m : a = m; }
    return caminho(mira((a + b)/2).filter((_, i) => i % 5 === 4), false); };
  /* o caminho de chegada com volta: sai do canto de baixo à esquerda, faz uma onda grande e entra na onda da logo */
  const chegada = Q => { const X = -Q.X0, Y = Q.Y1 - LADO, alto = Y > X*1.6;
    const pts = alto ? Array.from({ length:9 }, (_, i) => { const v = i/8, W = LARG + 2*X; return [Q.X0 - 40 + W*.56*Math.pow(Math.sin(Math.PI*Math.pow(v, .92)*.94), 1.2), Q.Y1 + 60 - (Y*.84 + 60)*v]; })
      : [[Q.X0 - 70, Q.Y1 + 40], [-X*.80, 132 - Y*.14], [-X*.60, 132 - Y*.44], [-X*.40, 132 - Y*.04], [-X*.24, LADO + Y*.22], [-X*.12, LADO + Y*.10]];
    if (alto) pts.liso = 1400; return caminho(pts, true); };
  const partida = Q => { const Y = Q.Y1 - LADO, W = Q.X1, alto = Y > -Q.X0*1.6;
    const pts = alto ? [[-78, 322], [-50, 440], [80, 540], [W*.28, LADO + Y*.27], [W*.48, LADO + Y*.13], [W*.68, LADO + Y*.10], [W*.88, LADO + Y*.24], [W + 110, LADO + Y*.40]] : [[-74, 318], [-52, 420], [70, 450], [W*.28, 250], [W*.46, 132 - Y*.34], [W*.66, 132 + Y*.02], [W*.82, 132 + Y*.36], [W + 90, 132 - Y*.05]];
    if (alto) pts.liso = 500; return caminho(pts, false); };
  const caminho = (pts, antes) => { const j = 6, a = O.p.filter((_, i) => i % j === 0 || i === O.p.length-1), q = antes ? pts.concat(a) : a.concat(pts), n = antes ? pts.length : a.length;
    const bruto = reamostrar(curva(q), 5), corte = antes ? null : O.L; let L0 = 0;
    if (antes) L0 = bruto.L - O.L; const p = alisar(bruto.p, i => { const s = i*bruto.d; return antes ? s < L0 + 12 : s > corte - 12; }, pts.liso || 160), r = reamostrar(p, 2.75);
    return { ...r, ini:antes ? r.L - O.L : 0 }; };

  /* a linha: um corpo de comprimento fixo que vai de "cab" para trás */
  const corpo = (C, cab, opt, casas) => { const { L, cauda, larga, estreita } = opt, i1 = Math.floor(lim(cab, 0, C.L)/C.d), i0 = Math.max(0, Math.ceil((cab - L)/C.d));
    for (let i = i0; i <= i1; i++) { const s = i*C.d, u = (cab - s)/L, so = s - C.ini, naLogo = so >= 0 && so <= O.L; if (so > CRUZA && so < VOLTA) continue;
      const a = Math.min(1, suave((1 - u)/cauda))*(cab > C.L ? 1 : 1); if (a <= .004) continue;
      const fora = naLogo ? 0 : suave((so < 0 ? -so : so - O.L)/420), D = estreita + (larga - estreita)*fora, x = C.p[i][0], y = C.p[i][1];
      const D2 = D*(.55 + .45*a), a0 = Math.ceil((x - D2)/P - .5), a1 = Math.floor((x + D2)/P - .5), b0 = Math.ceil((y - D2)/P - .5), b1 = Math.floor((y + D2)/P - .5);
      for (let b = b0; b <= b1; b++) for (let c = a0; c <= a1; c++) { const e = Math.hypot((c+.5)*P - x, (b+.5)*P - y); if (e >= D2) continue; const k = (1 - e/D2), ch = c*4096 + b, v = casas.get(ch); if (v === undefined || k*a > v[0]*v[1]) casas.set(ch, [k, a]); } } };

  const F = 14; /* faixas de opacidade */
  const pintar = (x, casas, cor, apaga) => { const g = Array.from({ length:F + 1 }, () => []);
    for (const [ch, [k, a]] of casas) { const b = ((ch + 2048) % 4096 + 4096) % 4096 - 2048, c = (ch - b)/4096, m = apaga ? 1 - apaga(c, b) : 1; if (m <= .01) continue;
      const r = (Math.pow(k, 1.45)*.43 + .045*suave(k/.12))*P*Math.sqrt(m)*(.35 + .65*a), o = lim((.20 + .95*k)*a)*Math.min(1, m*1.5); if (r > .25 && o > .02) g[Math.round(o*F)].push((c+.5)*P, (b+.5)*P, r); }
    x.fillStyle = cor; g.forEach((l, i) => { if (!l.length || !i) return; x.globalAlpha = i/F; x.beginPath(); for (let j = 0; j < l.length; j += 3) { x.moveTo(l[j] + l[j+2], l[j+1]); x.arc(l[j], l[j+1], l[j+2], 0, 7); } x.fill(); }); x.globalAlpha = 1; };

  const C2 = {}; const Pth = d => C2[d] || (C2[d] = new raiz.Path2D(d));
  const caixa = (x, T, modo, cor) => { if (T <= 0) return; if (T >= 1) { x.fillStyle = cor; x.fill(Pth(SIMB)); return; }
    x.save(); x.clip(Pth(SIMB)); x.fillStyle = cor; x.beginPath(); for (const c of CAIXA) { const n = (c.f || (c.f = {}))[modo] || (c.f[modo] = TROCAS[modo](c)), r = n(T)[0]*.75*P; if (r > .2) { x.moveTo(c.x + r, c.y); x.arc(c.x, c.y, r, 0, 7); } } x.fill(); x.restore(); };
  /* um pedaço do nome: desliza pouco e acende da esquerda para a direita */
  const bloco = (x, d, x0, x1, v, cor, sai) => { if (v <= 0) return; if (v >= 1) { x.fillStyle = cor; x.fill(Pth(d)); return; }
    const w = x1 - x0, m = w*1.1, e = freia(v, 2.6), dx = sai ? (1 - suave(v))*34 : (e - 1)*34, f = suave(v), g = x.createLinearGradient(x0, 0, x1, 0), rgb = cor === '#fff' ? '255,255,255' : '0,0,0';
    for (let i = 0; i <= 6; i++) { const q = i/6, z = sai ? 1 - q : q; g.addColorStop(q, `rgba(${rgb},${lim(suave(v*1.22 - z*.22))})`); }
    x.save(); x.translate(dx, 0); x.fillStyle = g; x.fill(Pth(d)); x.restore(); };

  const palco = (x, w, h, fundo, transparente) => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; if (transparente) x.clearRect(0, 0, w, h); else { x.fillStyle = FUNDOS[fundo] || fundo; x.fillRect(0, 0, w, h); } };
  const apagador = (T, modo) => T <= 0 ? null : (c, b) => { if (c < 0 || b < 0 || c >= N || b >= N) return suave(T/.35); const q = CAIXA[b*N + c], n = (q.f || (q.f = {}))[modo] || (q.f[modo] = TROCAS[modo](q)); return n(T)[1]; };
  /* tempos de cada caminho: a chegada, a troca (t0 a t1), Neuro (n), Dynamics (d) */
  const ENTRA = { direta:{ sai:.12, chega:1.66, t0:1.56, t1:2.46, n:2.29, d:2.42, nome:.50, dur:5 }, volta:{ sai:.12, chega:2.15, t0:2.05, t1:2.95, n:2.78, d:2.91, nome:.50, dur:5.5 } };
  const JA = { irradia:{ t0:1.40, t1:2.30, n:2.16, d:2.29 } };  // a irradia demora a aparecer: começa antes, para a linha não esperar parada
  const SAI = { direta:{ d:.50, n:.62, nome:.40, t0:.80, t1:1.62, anda:1.12, foi:3.72, dur:4 }, volta:{ d:.50, n:.62, nome:.40, t0:.80, t1:1.62, anda:1.42, foi:3.6, dur:3.8 } };
  const parte = z => { const c = .62, f = u => u*u*u - u*u*u*u/2; return (z < c ? c*f(z/c) : c*.5 + z - c)/(1 - c/2); };  // sai do repouso e chega a uma velocidade constante
  const LINHA = { L:O.L*1.62, cauda:.38, larga:74, estreita:31 };

  const entra = ({ w, h, fundo = 'preto', troca = 'irradia', transparente, K = {}, caminho:via = 'direta', vista }) => { const Q0 = vista ? quadro(vista.w0 || 1920, vista.h0 || 1080) : quadro(w, h), Q = vista ? { ...Q0, u:w/vista.l, x:-vista.x*w/vista.l, y:-vista.y*w/vista.l } : Q0, C = (via === 'volta' ? chegada : direta)(Q0), k = { ...ENTRA[via], ...(via === 'direta' && JA[troca]), ...K }, cor = fundo === 'branco' ? '#000' : '#fff';
    return { dur:k.dur, k, C, Q, desenha(x, t) { palco(x, w, h, fundo, transparente); x.setTransform(Q.u, 0, 0, Q.u, Q.x, Q.y); const T = rampa(t, k.t0, k.t1);
      if (T < 1) { const casas = new Map(), z = rampa(t, k.sai, k.chega), cab = C.L*(1 - Math.pow(1 - z, 1.75)); corpo(C, cab, LINHA, casas); pintar(x, casas, cor, apagador(T, troca)); }
      caixa(x, T, troca, cor); bloco(x, NEURO, 344, 773, rampa(t, k.n, k.n + k.nome), cor); bloco(x, DYN, 789, LARG, rampa(t, k.d, k.d + k.nome), cor); x.setTransform(1, 0, 0, 1, 0, 0); } }; };
  const sai = ({ w, h, fundo = 'preto', troca = 'irradia', transparente, K = {}, caminho:via = 'direta', vista }) => { const Q0 = vista ? quadro(vista.w0 || 1920, vista.h0 || 1080) : quadro(w, h), Q = vista ? { ...Q0, u:w/vista.l, x:-vista.x*w/vista.l, y:-vista.y*w/vista.l } : Q0, C = (via === 'volta' ? partida : arco)(Q0), k = { ...SAI[via], ...K }, cor = fundo === 'branco' ? '#000' : '#fff';
    return { dur:k.dur, k, C, Q, desenha(x, t) { palco(x, w, h, fundo, transparente); x.setTransform(Q.u, 0, 0, Q.u, Q.x, Q.y); const T = 1 - rampa(t, k.t0, k.t1);
      if (T < 1) { const casas = new Map(), z = rampa(t, k.anda, k.foi), cab = O.L + (C.L - O.L + LINHA.L)*(via === 'volta' ? Math.pow(z, 1.7) : parte(z)); corpo(C, cab, LINHA, casas); pintar(x, casas, cor, apagador(T, troca)); }
      caixa(x, T, troca, cor); bloco(x, NEURO, 344, 773, 1 - rampa(t, k.n, k.n + k.nome), cor, true); bloco(x, DYN, 789, LARG, 1 - rampa(t, k.d, k.d + k.nome), cor, true); x.setTransform(1, 0, 0, 1, 0, 0); } }; };

  /* o campo de cor da marca: a base, a luz no canto de cima e a sombra embaixo */
  const CAMPOS = { cortex:['#00594F', '#2C9384', '#00352F'], void:['#050807', '#00594F', '#00352F'] };
  const passeia = (q, s, l) => { const c = (n, f) => Math.cos(Math.PI*2*(n*q + f)), a = 1 + .12*c(1, .30), b = 1 + .14*c(1, .75);
    return [[.16 + .26*c(1, .50), .90 + .16*c(1, .25) + .05*c(2, .1), .65*a, .50*a, s, 1], [.74 + .24*c(1, .05), .10 + .20*c(1, .80) + .05*c(2, .6), .66*b, .49*b, l, .8]]; };
  /* q vai de 0 a 1 no laço. No fundo preto as manchas verdes passeiam devagar; no verde o fundo fica parado */
  const campo = (x, w, h, nome, q = 0) => { const [b, l, s] = CAMPOS[nome]; x.fillStyle = b; x.fillRect(0, 0, w, h);
    for (const [cx, cy, rx, ry, c, f] of (nome === 'void' ? passeia(q, s, l) : [[0, 1, .9*.72, .7*.72, s, 1], [.92, 0, .95*.7, .7*.7, l, .62]])) { x.save(); x.translate(cx*w, cy*h); x.scale(rx*w, ry*h); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1), v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(); g.addColorStop(0, `rgba(${v},${f})`); g.addColorStop(1, `rgba(${v},0)`); x.fillStyle = g; x.fillRect(-cx/rx, -cy/ry, 1/rx, 1/ry); x.restore(); } };
  /* a linha fixa: os círculos não saem do lugar. Em toda a tela eles crescem e diminuem, como um mar calmo que anda para a direita,
     e a luz passa pela linha. Perto da logo ou do texto a respiração se aquieta, para a leitura vir primeiro. O laço fecha sem emenda:
     a luz passa duas vezes e cada onda da respiração dá um número inteiro de voltas. */
  const fica = ({ w, h, fundo = 'cortex', logo = true, titulo = '', apoio = '', transparente, volta = 5, centro, semente = 1 }) => {
    const S = Math.sqrt(w*h), passo = .0245*S, s = semente*7.3, casas = [], alto = h > w*1.1, m = Math.min(w, h)*.07, claro = fundo === 'branco', cor = claro ? '#00594F' : '#FFFFFF', c0 = centro ?? (alto ? .62 : .66);
    for (let y = passo/2; y < h; y += passo) for (let X = passo/2; X < w; X += passo) { const u = X/w, v = y/h, c = c0 + (alto ? .10 : .16)*Math.sin(u*5.2 + s) + .05*Math.sin(u*11 + s*2.1), k = Math.max(0, 1 - Math.abs(v - c)/((alto ? .13 : .2) + (alto ? .07 : .12)*Math.sin(u*3 + s))); casas.push([X, y, Math.pow(k, 1.6)*.42, u, k, X/S, y/S, 1]); }
    /* a luz: frente redonda, cauda longa atrás, como a minhoca; uma passagem a cada "volta" segundos */
    const E = .85, luz = d => d > 0 ? Math.exp(-Math.pow(d/.045, 2)) : Math.exp(-Math.pow(d/.26, 2));
    const TAU = Math.PI*2, ONDAS = [[1.15, .55, 2, .46], [.70, -1.05, 1, .30], [2.10, .80, 3, .24]];   // voltas por tela na horizontal e na vertical, voltas por laço, peso
    const respira = (a, b, q) => { let v = 0; ONDAS.forEach(([i, j, n, p], e) => v += p*Math.sin(TAU*(a*i + b*j - n*q) + s + e*2.1)); return suave(.5 + v*.62); };
    const uLogo = Math.min(w, h)*.30/LARG*1.35;
    /* escreve o título e o apoio (ou só mede) e devolve a largura e a altura do bloco */
    const texto = (x, pinta) => { const tam = Math.min(w, h*1.3)*(alto ? .098 : .062), ta = tam*.42, larg = w - 2*m, esp = v => { if ('letterSpacing' in x) x.letterSpacing = v + 'px'; }; let y = m + tam*.78, mx = 0;
      const linha = (p, dy) => { mx = Math.max(mx, x.measureText(p).width); if (pinta) x.fillText(p, m, y); y += dy; }; x.textBaseline = 'alphabetic'; x.fillStyle = claro ? '#0B1210' : '#FFFFFF';
      esp(-.03*tam); x.font = `500 ${tam}px Archivo, sans-serif`; for (const p of quebra(x, titulo, larg)) linha(p, tam*1.04); esp(0); x.font = `400 ${ta}px "Instrument Sans", sans-serif`; y += ta*.55 - tam*.2; for (const p of quebra(x, apoio, larg)) linha(p, ta*1.4);
      return [mx, y - m - ta*1.1]; };
    let zona; const aquieta = (l, a) => { zona = 1; const f = passo*4.5; for (const c of casas) { const d = Math.hypot(Math.max(0, m - c[0], c[0] - m - l), Math.max(0, m - c[1], c[1] - m - a)); c[7] = .12 + .88*suave(d/f); } };
    return { dur:volta*2, desenha(x, t) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; if (transparente) x.clearRect(0, 0, w, h); else if (CAMPOS[fundo]) campo(x, w, h, fundo, t/(volta*2) % 1); else { x.fillStyle = FUNDOS[fundo] || fundo; x.fillRect(0, 0, w, h); }
      if (!zona) aquieta(...(logo ? [LARG*uLogo, LADO*uLogo] : texto(x, false)));
      const f = (t/volta % 1)*E, B = 64, g = Array.from({ length:B + 1 }, () => []), q = t/(volta*2) % 1;
      for (const [X, y, r, u, k, a, b, z] of casas) { let l = 0; for (let j = -1; j < 4; j++) l += luz(u - (f + j*E - .35)); l = Math.min(1, l); const n = respira(a, b, q), fora = (1 - Math.min(1, k*1.6))*z;
        const raio = (r*(.70 + .34*n) + .045 + .185*Math.pow(n, 1.5)*fora)*passo, o = .10 + .24*k + .66*Math.pow(k, .8)*l + .17*n*fora; g[Math.round(Math.min(1, o)*B)].push(X, y, raio); }
      x.fillStyle = cor; g.forEach((q, i) => { if (!q.length) return; x.globalAlpha = i/B; x.beginPath(); for (let j = 0; j < q.length; j += 3) { x.moveTo(q[j] + q[j+2], q[j+1]); x.arc(q[j], q[j+1], q[j+2], 0, 7); } x.fill(); }); x.globalAlpha = 1;
      if (logo) { x.setTransform(uLogo, 0, 0, uLogo, m, m); x.fillStyle = cor; for (const d of [SIMB, NEURO, DYN]) x.fill(Pth(d)); x.setTransform(1, 0, 0, 1, 0, 0); } else texto(x, true); } }; };
  const quebra = (x, t, l) => { const o = ['']; for (const p of String(t).split(/\s+/).filter(Boolean)) { const n = o[o.length-1] ? o[o.length-1] + ' ' + p : p; if (x.measureText(n).width <= l || !o[o.length-1]) o[o.length-1] = n; else o.push(p); } return o; };

  raiz.Linha = { entra, sai, fica, TROCAS:Object.keys(TROCAS), FUNDOS, quadro };
})(globalThis);
