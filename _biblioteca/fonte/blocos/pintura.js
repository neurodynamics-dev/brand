/* ============================================================
   PINTURA · a luz da casa atrás de um aviso ou de um widget

     UI.pintura('veu',   { v:0.72 })      seda que enche até a frente: uma meta, uma proporção
     UI.pintura('horizonte', { v:0.8 })   o halo que sobe: quanto falta para uma data
     UI.pintura('fitas')                  fitas de luz no pé: aviso ou pendência comum
     UI.pintura('seda')                   seda larga com meio-tom: um destaque
     UI.pintura('ceu',   { hora:14.5 })   o céu daquela hora: a agenda; sem hora, nuvens na cor da família
     vivo:true    move sozinha; sem isso, só com o ponteiro ou o foco no bloco
     noite:true   a versão escura, também no tema claro

   A cor vem da família em volta (.tom-*): claro, médio, primário, escuro e
   a vizinha dela, que aparece na dispersão. A pintura ocupa quem a contém,
   atrás do texto, e nunca carrega informação sozinha: o número vai escrito.

   Onde há texto à esquerda, por cima da pintura, o CSS do lugar diz
   --pintura-texto:1 e a luz fica do meio para a direita, também em movimento;
   com 2, para um bloco cheio de texto, ela fica só no canto de cima.

   Um só contexto de vídeo desenha todas; cada elemento guarda a sua cópia.
   Fica parada para quem pede menos movimento, fora da tela, na aba
   escondida, sem placa de vídeo, com NRO.pinturas.parar(true) e para quem
   desligou o movimento na conta (NRO.pinturas.movimento = false, guardado em
   nd.movimento). Sem WebGL, sobra o degradê do CSS.
   ============================================================ */
(raiz => {
  const { UI, NRO } = raiz, doc = raiz.document, n3 = v => Math.round(v * 1000) / 1000;
  const horaDe = v => { const h = v * 24; return h < 5 || h >= 19 ? 'noite' : h < 7 ? 'aurora' : h < 16.5 ? 'dia' : 'poente'; };
  UI.pintura = (cena, { v, hora, vivo, noite, semente, classe = '' } = {}) => `<n-pintura cena="${cena}"${hora == null ? '' : ` v="${n3(hora / 24)}" hora="${horaDe(hora / 24)}"`}${v == null ? '' : ` v="${n3(Math.max(0, Math.min(1, +v || 0)))}"`}${vivo ? ' vivo' : ''}${noite ? ' noite' : ''}${semente ? ` semente="${+semente}"` : ''}${classe ? ` class="${classe}"` : ''} aria-hidden="true"></n-pintura>`;
  if (!doc || !raiz.customElements) return;

  const VERTICE = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `precision highp float;
uniform vec2 r;uniform float d,t,v,s,esc,tx;uniform vec3 p1,p2,p3,p4,p5,no,su;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,o=0.;for(int i=0;i<5;i++){o+=a*ru(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return o;}
float estrelas(vec2 p){vec2 g=floor(p/14.),f=fract(p/14.)*14.;float e=h1(g+s);vec2 o=vec2(h1(g+7.1),h1(g+3.7))*10.+2.;return step(.80,e)*smoothstep(.5+e*.75,.1,length(f-o))*(.45+.55*sin(t*1.1+e*90.)*.5+.27);}
vec3 luz(vec3 c,vec3 l){return 1.-(1.-c)*(1.-clamp(l,0.,1.));}

/* a seda que enche: dobras atrás da frente, a linha acesa, a dispersão e o escuro que falta */
vec3 veu(vec2 p){
  float H=r.y,W=r.x,k=clamp(H,34.,190.),y=p.y/H,q=t*.34;
  float ponta=smoothstep(0.,.05,v)*(1.-smoothstep(.985,1.,v));
  float fx=v*W+k*ponta*(.26*(.5-y)*2.+.10*sin(y*2.4+q+s)+.035*sin(y*5.2-q*.8+s*2.3));
  if(v>=.999)fx=W*1.1; 
  float z=fx-p.x,u=clamp(1.-z/max(min(fx,W*.92),1.),0.,1.);
  vec3 ini=mix(p1,su,.85),mei=p2,fim=p3;
  if(esc>.5){ini=mix(no,p4,.34);mei=mix(p4,p3,.42);fim=mix(p3,p2,.45);}
  vec3 c=mix(ini,mei,smoothstep(.18,.74,u));c=mix(c,fim,smoothstep(.62,1.,u)*.9);
  for(int i=0;i<11;i++){
    float f=float(i)+1.,of=k*(.09*f+.034*f*f);
    float ex=fx-of+k*ponta*(.055+.013*f)*sin(y*(1.3+.16*f)+q*(1.+.13*f)+f*1.9+s)+k*(.24-.012*f)*(.5-y);
    float dz=ex-p.x,b=smoothstep(-.7,.7,dz),w=k*(.13+.05*f),al=(1.-f/13.);
    vec3 cr=mod(f,3.)<1.?mix(p5,p2,.45):mod(f,2.)<1.?mix(p1,vec3(1.),.55):mix(p3,p2,.35);
    if(esc>.5)cr=mod(f,3.)<1.?mix(p5,p3,.5):mod(f,2.)<1.?mix(p2,p3,.35):mix(p4,p3,.35);
    c=mix(c,cr,b*exp(-max(dz,0.)/w)*.50*al);
    c*=1.-(1.-b)*exp(-max(-dz,0.)/(k*.05))*.10*al;
    c=luz(c,vec3(1.)*exp(-abs(dz)*1.1)*(esc>.5?.20:.55)*al);
  }
  float far=max(-z,0.);
  vec3 f=mix(no,p4,.18+.22*exp(-far/(k*1.3)));
  f=luz(f,p3*.75*exp(-far/(k*.46)));f=luz(f,p5*.95*exp(-far/(k*.17)));f=luz(f,mix(p2,vec3(1.),.4)*.9*exp(-far/(k*.05)));
  c=mix(f,c,smoothstep(-.6,.6,z));
  float ln=exp(-abs(z)*1.15);c=mix(c,mix(p2,vec3(1.),.82),ln*.96);
  float fe=exp(-pow((p.x-W*.62-(y-.5)*H*1.5)/(k*.5),2.));c=luz(c,vec3(1.)*fe*(esc>.5?.03:.07)*step(0.,z));
  return c;}

/* a curva de um planeta: a luz aparece antes da data */
vec3 horizonte(vec2 p){
  float H=r.y,W=r.x,R=max(W*.36,H*1.25),cx=W*(W>H*4.?.76:.62),topo=mix(H*.94,H*.20,v);
  vec2 c0=vec2(cx,topo+R);float D=length(p-c0)-R;float lado=clamp((p.x-cx)/R*.5+.5,0.,1.);
  vec3 ceu=esc>.5?no:mix(p1,su,.35);
  float k=H*.62;vec3 c;
  if(esc>.5){
    c=mix(no,p4,.35+.25*exp(-max(D,0.)/(k*1.6)));
    c+=vec3(1.)*estrelas(p)*smoothstep(k*.15,k*.9,D)*smoothstep(.36,.52,p.x/W);
    c=luz(c,p3*.9*exp(-max(D,0.)/(k*.62)));c=luz(c,mix(p5,p2,lado)*.95*exp(-max(D,0.)/(k*.22)));c=luz(c,mix(p2,vec3(1.),.7)*exp(-max(D,0.)/(k*.05)));
    float in_=max(-D,0.);vec3 b=mix(no*.55,p4,.10);b=luz(b,p3*.55*exp(-in_/(k*.05)));
    c=mix(c,b,smoothstep(.6,-.6,D));c=mix(c,vec3(1.),exp(-abs(D)*.9)*(.75+.25*sin(t*.5+lado*4.)));
  }else{
    c=mix(ceu,p2,.85*exp(-max(D,0.)/(k*.95)));c=mix(c,mix(p5,p3,lado),.62*exp(-max(D,0.)/(k*.30)));c=mix(c,vec3(1.),.9*exp(-max(D,0.)/(k*.06)));
    float in_=max(-D,0.);vec3 b=mix(p4,p3,.30*exp(-in_/(k*.5)));b=luz(b,p2*.75*exp(-in_/(k*.05)));
    c=mix(c,b,smoothstep(.6,-.6,D));c=mix(c,vec3(1.),exp(-abs(D)*.9));
  }
  return c;}

/* fitas de luz: lâminas translúcidas entre fios acesos */
vec3 fitas(vec2 p){
  float H=r.y,W=r.x,x=p.x/max(W,H*1.6),y=p.y/H,q=t*.26;
  vec3 c=esc>.5?mix(no,p4,.30*smoothstep(0.,1.,x)*smoothstep(.1,1.,y)):mix(p1,su,.30*(1.-x));
  float lg=tx;float env=smoothstep(mix(-.05,.38,lg),mix(.55,.92,lg),x);
  for(int i=0;i<6;i++){
    float f=float(i),yi=mix(.93,1.10,lg*(1.-env))-.115*f*env*(.55+.45*sin(q*.6+f+s))-.17*env*sin(x*(3.1+.5*f)+q*(1.+.17*f)+f*.75+s)-.10*env*sin(x*(6.3-.4*f)-q*.8+f*1.3+s);
    float dy=(y-yi)*H,b=smoothstep(-.8,.8,dy);
    vec3 cr=mod(f,3.)<1.?p2:mod(f,3.)<2.?mix(p3,p2,esc>.5?.1:.45):mix(p5,p2,esc>.5?.35:.62);
    if(esc>.5){c=mix(c,mix(p4,cr,.55),b*exp(-max(dy,0.)/(H*.26))*.46);c=luz(c,cr*(.55*exp(-abs(dy)/(H*.045))+.0));c=luz(c,mix(cr,vec3(1.),.72)*exp(-abs(dy)*1.0)*(.55+.45*sin(x*5.+q*2.+f*1.4)));}
    else{c=mix(c,cr,b*exp(-max(dy,0.)/(H*.30))*.55);c=mix(c,vec3(1.),exp(-abs(dy)*.9)*.92);c=mix(c,mix(p3,cr,.4),exp(-abs(dy-1.6)*1.1)*.34*env);}
  }
  return c;}

/* a seda larga: um facho que atravessa em diagonal, com o meio-tom por cima */
vec3 seda(vec2 p){
  float H=r.y,W=r.x,L=max(H,min(W,H*2.6));vec2 u=p/L;float q=t*.13;
  vec2 w=u+vec2(.16*sin(u.y*3.1+q+s),.13*sin(u.x*2.7-q*1.2+s));
  float al=tx>1.5?1.:smoothstep(.40,.85,H/W),tl=tx>.5&&tx<1.5?1.:0.;float m=dot(w-vec2(W/L*.74,mix(.42,.20,al)),normalize(vec2(-.42,1.)));
  float f1=exp(-pow(m/.17,2.)),f2=exp(-pow((m+.36+.05*sin(u.x*4.+q))/.20,2.)),f3=exp(-pow((m-.40)/.24,2.));
  float dir=smoothstep(mix(mix(.10,.42,al),.44,tl),mix(mix(.85,1.02,al),.86,tl),p.x/W)*mix(1.,1.-smoothstep(.14,.44,p.y/H),al);
  vec3 c;
  if(esc>.5){c=mix(mix(no,p4,.62),p4,dir);c=mix(c,mix(p4,p3,.62),f2*(mix(.35,.18,min(tx,1.))+.45*dir));c=mix(c,no,f3*.55);c=mix(c,mix(p3,p5,.45),f1*(.12+.72*dir));c=mix(c,mix(p5,p2,.62),f1*f1*f1*.62*dir);}
  else{c=mix(p1,su,.35*(1.-dir));c=mix(c,p2,f2*(.30+.55*dir));c=mix(c,mix(p5,p2,.50),f1*(.10+.72*dir));c=mix(c,vec3(1.),f1*f1*f1*f1*.55*dir);c=mix(c,mix(p3,p2,.55),f3*.45*dir);}
  float gd=8.;vec2 g=mod(p,gd)-gd*.5;float an=.6*sin(u.x*3.+q)+.35;mat2 ro=mat2(cos(an),-sin(an),sin(an),cos(an));g=ro*g;
  float am=clamp(f1*1.25+f2*.35,0.,1.)*dir,rd=.35+1.15*am,dt=length(vec2(max(abs(g.x)-1.5*am,0.),g.y))-rd*.62;
  c=mix(c,vec3(1.),smoothstep(.55,-.55,dt)*am*(esc>.5?.42:.80));
  return c;}

/* o céu da hora: v é a hora sobre 24 */
vec3 ceu(vec2 p){
  float H=r.y,W=r.x,y=p.y/H,q=t*.035;vec2 u=p/max(H,120.);
  float n=fbm(vec2(u.x*1.05+q+s,u.y*2.1-q*.4)),m=fbm(vec2(u.x*1.9-q*1.3+n*1.4,u.y*3.0+n*1.8+s));
  vec3 c=mix(p3,p2,smoothstep(0.,.55,y));c=mix(c,p1,smoothstep(.40,1.,y));
  float nu=smoothstep(.36,.78,m+.30*(y-.35));
  c=mix(c,esc>.5?mix(p2,p1,.25):vec3(1.),nu*(esc>.5?.42:.80)*smoothstep(0.,.25,y+.12));
  if(p5.x>=0.&&tx>.5){float cl=smoothstep(.62,.10,p.x/W);c=mix(c,mix(p1,su,.3),cl*.72);}
  if(esc>.5){c=mix(no,mix(p4,p3,.55),smoothstep(1.1,0.,y)*.50);c=mix(c,mix(p3,p2,.30),nu*.30*smoothstep(0.,.3,y+.15)*(tx>.5?smoothstep(.12,.6,p.x/W):1.));}
  c+=vec3(1.)*estrelas(p)*(1.-smoothstep(.15,.8,y))*step(.5,1.-step(.23,v)*step(v,.79));
  return c;}

void main(){vec2 p=vec2(gl_FragCoord.x,r.y*d-gl_FragCoord.y)/d;vec3 c;
  c=CENA(p);
  c+=(h1(gl_FragCoord.xy+fract(t))-.5)/170.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
  const CENAS = { veu:0, horizonte:1, fitas:2, seda:3, ceu:4 }, NOMES = ['p1', 'p2', 'p3', 'p4', 'p5', 'no', 'su'];

  /* ---------- um pintor para todos ---------- */
  let gl = null, tela = null, tentou = false, forte = false, lento = 0, quadros = 0, junto = null;
  const programas = new Map();
  function pintor() {
    if (tentou) return gl; tentou = true;
    try {
      tela = doc.createElement('canvas'); const op = { alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'low-power' };
      const abrir = o => { const c = doc.createElement('canvas'), g = c.getContext('webgl2', o) || c.getContext('webgl', o); if (g) tela = c; return g; };
      gl = abrir({ ...op, failIfMajorPerformanceCaveat:true }); forte = !!gl;
      if (!gl) gl = abrir(op);
      if (!gl) return null;
      const nome = gl.getExtension('WEBGL_debug_renderer_info'); if (nome && /swiftshader|llvmpipe|software/i.test(gl.getParameter(nome.UNMASKED_RENDERER_WEBGL))) forte = false;
      junto = gl.getExtension('KHR_parallel_shader_compile');
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      tela.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; programas.clear(); });
      tela.addEventListener('webglcontextrestored', () => { tentou = false; todas.forEach(x => x.sujar()); });
    } catch (e) { gl = null; console.warn('pintura', e.message); }
    return gl;
  }
  /* o CSS resolve a cor; aqui só vira número */
  /* ler a tela espera tudo o que está na fila da placa: por isso ninguém desenha enquanto falta
     preparar uma cena, e depois sai uma pintura por vez */
  const soltar = () => { if ([...programas.values()].some(x => !x.fim)) return; const x = [...todas].find(x => x.suja && programas.get(x.nomeDaCena())?.uni && x.clientWidth); if (x) { x.suja = false; x.pintar(); setTimeout(soltar, 0); } else girar(); };
  /* cada cena é um programa à parte, preparado sem segurar a página: compila, desenha um ponto
     e espera a placa responder. Até lá fica o degradê do CSS; depois a luz entra esmaecendo. */
  function programa(cena) {
    const ja = programas.get(cena); if (ja) return ja.uni ? ja : null;
    const g = gl, pr = g.createProgram(), eu = { pr, uni:null, fim:false }; programas.set(cena, eu);
    const pecas = [[g.VERTEX_SHADER, VERTICE], [g.FRAGMENT_SHADER, FRAG.replace('CENA(p)', cena + '(p)')]].map(([tipo, fonte]) => { const o = g.createShader(tipo); g.shaderSource(o, fonte); g.compileShader(o); g.attachShader(pr, o); return o; });
    g.bindAttribLocation(pr, 0, 'a'); g.linkProgram(pr); g.flush();
    const vivo = () => gl === g && programas.get(cena) === eu, espera = (pronto, fim) => { const ver = () => { if (!vivo()) return; if (pronto()) fim(); else setTimeout(ver, 16); }; setTimeout(ver, 0); };
    espera(() => !junto || g.getProgramParameter(pr, junto.COMPLETION_STATUS_KHR), () => {
      if (!g.getProgramParameter(pr, g.LINK_STATUS)) { eu.fim = true; soltar(); return console.warn('pintura', cena, pecas.map(o => g.getShaderInfoLog(o)).join(' ')); }
      const uni = Object.fromEntries(['r', 'd', 't', 'v', 's', 'esc', 'tx', ...NOMES].map(n => [n, g.getUniformLocation(pr, n)]));
      g.useProgram(pr); g.viewport(0, 0, 1, 1); g.drawArrays(g.TRIANGLES, 0, 3);
      const sinal = g.fenceSync && g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush();
      espera(() => !sinal || g.getSyncParameter(sinal, g.SYNC_STATUS) === g.SIGNALED, () => { if (sinal) g.deleteSync(sinal); eu.uni = uni; eu.fim = true; soltar(); });
    });
    return null;
  }

  const regua = doc.createElement('canvas').getContext('2d', { willReadFrequently:true }), lidas = new Map();
  const cor = txt => { if (lidas.has(txt)) return lidas.get(txt); regua.clearRect(0, 0, 1, 1); regua.fillStyle = '#000'; regua.fillStyle = txt; regua.fillRect(0, 0, 1, 1); const c = [...regua.getImageData(0, 0, 1, 1).data].slice(0, 3).map(x => x / 255); lidas.set(txt, c); return c; };

  const todas = new Set(), menos = matchMedia('(prefers-reduced-motion:reduce)');
  const prefere = () => { try { return localStorage.getItem('nd.movimento') !== '0'; } catch (e) { return true; } };
  let parado = false, gosta = prefere(), rodando = 0, ultimo = 0, relogio = 0, forcar = false;
  const move = () => (forte || forcar) && !parado && gosta && !menos.matches && !doc.hidden;
  function passo(agora) {
    rodando = 0; const dt = agora - ultimo; if (dt < 30) return girar(); ultimo = agora;
    relogio += Math.min(dt, 60) / 1000; let alguma = false; const i = performance.now();
    todas.forEach(x => { if (x.visivel && x.anda(agora)) { x.pintar(agora); alguma = true; } });
    if (alguma) { lento += performance.now() - i; if (++quadros === 40) { if (lento / 40 > 9 && !forcar) forte = false; lento = quadros = 0; } girar(); }
  }
  const girar = () => { if (!rodando && move()) rodando = requestAnimationFrame(passo); };

  class Pintura extends HTMLElement {
    static observedAttributes = ['v', 'cena', 'noite', 'vivo'];
    connectedCallback() {
      this.fase ??= +(this.getAttribute('semente') || (CENAS[this.getAttribute('cena')] || 0) * 1.7 + 1.3);
      if (!this.firstChild) { this.tela = doc.createElement('canvas'); this.append(this.tela); }
      todas.add(this); this.visivel = false;
      (this.ro ??= new ResizeObserver(() => this.sujar())).observe(this);
      (this.io ??= new IntersectionObserver(l => { this.visivel = l.at(-1).isIntersecting; if (this.visivel) { if (this.nova) { this.nova = false; this.ir(+this.getAttribute('v'), 0); } else if (this.suja) this.pintar(); girar(); } }, { rootMargin:'80px' })).observe(this);
      this.dono = this.closest('.n-widget,.slide,.luz,[data-pintura]') || this.parentElement;
      this.dentro = e => { this.sobre = e.type === 'pointerenter' || e.type === 'focusin'; if (this.sobre) girar(); };
      ['pointerenter', 'pointerleave', 'focusin', 'focusout'].forEach(n => this.dono.addEventListener(n, this.dentro));
      /* o véu enche na primeira vez que aparece */
      this.nova = this.getAttribute('cena') === 'veu';
    }
    disconnectedCallback() { todas.delete(this); this.ro?.disconnect(); this.io?.disconnect(); ['pointerenter', 'pointerleave', 'focusin', 'focusout'].forEach(n => this.dono?.removeEventListener(n, this.dentro)); }
    attributeChangedCallback(n, a, b) { if (!this.tela || !this.isConnected || a === b) return; if (n === 'v' && a != null) this.ir(+b, this.valor(performance.now())); else this.sujar(); }
    encher(de = 0) { this.nova = false; this.ir(+this.getAttribute('v'), de); }
    ir(ate, de) { pintor(); if (!move() || de === ate) { this.curso = null; return this.sujar(); } this.curso = { de, ate, t0:performance.now(), dur:1100 }; girar(); }
    valor(agora) { const c = this.curso, v = +(this.getAttribute('v') ?? .5); if (!c) return v; const k = Math.min(1, (agora - c.t0) / c.dur); if (k >= 1) this.curso = null; return c.de + (c.ate - c.de) * (1 - Math.pow(1 - k, 4)); }
    /* o React grava cada atributo como propriedade quando o elemento já tem uma com esse nome: nenhum método pode se chamar como um atributo */
    nomeDaCena() { const c = this.getAttribute('cena'); return c in CENAS ? c : 'fitas'; }
    anda() { return !!this.curso || this.sobre || (this.hasAttribute('vivo') && !this.closest('[inert]')); }
    sujar() { this.suja = true; this.cores = null; if (this.visivel || this.offsetWidth) this.pintar(); }
    pintar(agora = performance.now()) {
      const w = this.clientWidth, h = this.clientHeight; if (!w || !h || !pintor()) return;
      const prog = programa(this.nomeDaCena()); if (!prog || (!this.classList.contains('pronta') && [...programas.values()].some(x => !x.fim))) { this.suja = true; return; }
      const { pr, uni } = prog, d = Math.min(raiz.devicePixelRatio || 1, 2), W = Math.round(w * d), H = Math.round(h * d);
      if (!this.cores) { const e = getComputedStyle(this); this.cores = NOMES.map(n => cor(e.getPropertyValue('--' + n).trim() || '#888')); this.esc = e.getPropertyValue('--pintura-noite').trim() === '1' ? 1 : 0; this.texto = +e.getPropertyValue('--pintura-texto') || 0; }
      if (this.tela.width !== W || this.tela.height !== H) { this.tela.width = W; this.tela.height = H; }
      if (tela.width < W || tela.height < H) { tela.width = Math.max(tela.width, W); tela.height = Math.max(tela.height, H); }
      gl.useProgram(pr); gl.viewport(0, 0, W, H); gl.uniform2f(uni.r, w, h); gl.uniform1f(uni.d, d); gl.uniform1f(uni.t, relogio + this.fase * 9); gl.uniform1f(uni.v, this.valor(agora)); gl.uniform1f(uni.s, this.fase); gl.uniform1f(uni.esc, this.esc); gl.uniform1f(uni.tx, this.texto);
      NOMES.forEach((n, i) => gl.uniform3fv(uni[n], this.cores[i])); gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.tela.getContext('2d').drawImage(tela, 0, tela.height - H, W, H, 0, 0, W, H); this.suja = false; this.classList.add('pronta');
    }
  }
  customElements.define('n-pintura', Pintura);
  const refazer = () => { lidas.clear(); todas.forEach(x => x.sujar()); girar(); };
  new MutationObserver(refazer).observe(doc.documentElement, { attributes:true, attributeFilter:['data-tema'] });
  doc.addEventListener('visibilitychange', girar); menos.addEventListener?.('change', girar);
  NRO.pinturas = { parar:v => { parado = !!v; girar(); }, get movimento() { return gosta; }, set movimento(v) { gosta = !!v; try { v ? localStorage.removeItem('nd.movimento') : localStorage.setItem('nd.movimento', '0'); } catch (e) {} girar(); }, refazer, get parado() { return parado; }, get forte() { return forte; }, forcar:() => { pintor(); forcar = true; girar(); }, avancar:s => { relogio += s; todas.forEach(x => x.pintar()); } };
})(typeof window !== 'undefined' ? window : globalThis);
