#!/usr/bin/env node
/* ============================================================
   carga.mjs · quanto pesa e quanto demora abrir

   Abre cada tela principal do zero, como num celular intermediário no
   4G: rede limitada, processador 4 vezes mais lento, sem nada em cache.
   Mede bytes por tipo, pedidos, tempo de script, LCP e CLS, e compara
   com apps/<app>/orcamento.json. O servidor comprime como o GitHub
   Pages, então os bytes são os que a pessoa baixa.

   Uso, da raiz do brand:
     node scripts/auditoria/carga.mjs --app membro
     node scripts/auditoria/carga.mjs --app projects --rotas /,/minhas --repetir 1
     node scripts/auditoria/carga.mjs --app membro --base ultima
   Opções: --json, --raiz <pasta>, --todas (todas as rotas).
   Sai 1 quando algo passa do orçamento. Com --base, só quando também
   piorou: mais de 10% nos bytes, mais de 50% nos tempos, que variam de
   máquina para máquina.

   O que esta medida não é: o banco responde na hora, porque é o de
   mentira. O tempo real tem mais a espera do Supabase.
   ============================================================ */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, dirname, basename } from 'node:path';
import { argumentos, lista, sair, lerApp, lerBase, cabecalhoDoRelatorio, br, plural, terminar, ROTULO } from './comum/base.mjs';
import { abrirNavegador, subir, abrirRota, assentar } from './comum/navegador.mjs';
import { rotasDe } from './acesso.mjs';

const KB = 1024;
/* codigo: [grupo, medida, o que é, unidade, como corrigir] */
export const MEDIDAS = {
  C01: ['Peso', 'total_kb', 'peso da abertura', 'KB', 'comece pelo tipo que mais pesa, na lista abaixo'],
  C02: ['Peso', 'js_kb', 'JavaScript na abertura', 'KB', 'leve para módulo sob demanda o que a primeira tela não usa'],
  C03: ['Peso', 'css_kb', 'CSS na abertura', 'KB', 'apague o que a biblioteca já dá; CSS de módulo desce com o módulo'],
  C04: ['Peso', 'fontes_kb', 'fontes na abertura', 'KB', 'só as da biblioteca, num arquivo variável por família'],
  C05: ['Peso', 'imagens_kb', 'imagens na abertura', 'KB', 'webp ou avif, no tamanho em que aparece, e loading="lazy" abaixo da dobra'],
  C06: ['Pedidos', 'pedidos', 'pedidos na abertura', '', 'junte folhas e scripts pequenos; adie o que não aparece'],
  C07: ['Velocidade', 'script_ms', 'tempo de script', 'ms', 'menos código na abertura; desenhe só o que se vê'],
  C08: ['Velocidade', 'lcp_ms', 'LCP, quando o principal aparece', 'ms', 'o título e o esqueleto não esperam o banco nem a fonte'],
  C09: ['Estabilidade', 'cls', 'CLS, quanto a tela pula', '', 'reserve o espaço: esqueleto do mesmo tamanho, width e height na imagem'],
  C10: ['Velocidade', 'bloqueio_ms', 'tempo em que a tela não responde', 'ms', 'quebre a tarefa longa; o que passa de 50 ms trava o toque'],
  C11: ['Peso', 'modulo_kb', 'maior módulo sob demanda', 'KB', 'divida o módulo por tela'],
  C12: ['Estabilidade', 'sem_dimensao', 'imagem sem dimensão', '', 'width e height na tag, ou aspect-ratio no CSS'],
  C13: ['Velocidade', 'sem_display', 'fonte sem font-display', '', 'font-display: swap em cada @font-face'],
  C14: ['Pedidos', 'terceiros', 'domínios de fora na abertura', '', 'sirva do próprio domínio: a biblioteca já traz as fontes'],
};
const TEMPO = new Set(['script_ms', 'lcp_ms', 'bloqueio_ms']);
const mediana = l => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
const TIPOS = { Stylesheet: 'css', Script: 'js', Font: 'fontes', Image: 'imagens', Document: 'html', Media: 'imagens' };

function observar() {
  window.__carga = { lcp: 0, alvo: '', cls: 0, longas: 0, pulos: [] };
  const nome = e => (e ? `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${[...(e.classList || [])].slice(0, 2).map(c => '.' + c).join('')}` : '');
  new PerformanceObserver(l => { for (const e of l.getEntries()) { __carga.lcp = e.startTime; __carga.alvo = nome(e.element); } }).observe({ type: 'largest-contentful-paint', buffered: true });
  /* o CLS oficial é a pior janela de até 5 s, com menos de 1 s entre pulos */
  let soma = 0, ini = 0, ult = 0;
  new PerformanceObserver(l => { for (const e of l.getEntries()) { if (e.hadRecentInput) continue; if (e.startTime - ult < 1000 && e.startTime - ini < 5000) soma += e.value; else { soma = e.value; ini = e.startTime; } ult = e.startTime; __carga.cls = Math.max(__carga.cls, soma); __carga.pulos.push([e.value, nome([...e.sources].map(s => s.node).find(n => n?.nodeType === 1))]); } }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) __carga.longas += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true });
}
/* a imagem muda de tamanho quando chega? Troca por uma de 1 x 1 e compara a caixa. */
async function imagensEFontes() {
  const vazia = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', r = [];
  for (const i of document.images) {
    if (i.hasAttribute('width') && i.hasAttribute('height') || !i.complete || !i.naturalWidth || i.src.startsWith('data:')) continue;
    const a = i.getBoundingClientRect(); if (a.width < 2) continue;
    const src = i.src; i.removeAttribute('srcset'); i.src = vazia; await i.decode().catch(() => {});
    const b = i.getBoundingClientRect(); i.src = src;
    if (Math.abs(a.width - b.width) > 2 || Math.abs(a.height - b.height) > 2) r.push(src.split('/').pop().slice(0, 60));
  }
  return { semDimensao: r, semDisplay: [...new Set([...document.fonts].filter(f => /^(auto|block)$/.test(f.display)).map(f => f.family.replace(/"/g, '')))] };
}

function modulosDe(app, orc) {
  const pasta = join(app.repo, app.servir), l = [];
  for (const padrao of orc.modulos || []) {
    const d = join(pasta, dirname(padrao)), r = new RegExp('^' + basename(padrao).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
    for (const n of readdirSync(d)) if (r.test(n)) l.push({ nome: n.replace(/-(?=[\w-]*[A-Z0-9_])[\w-]{8}\.js$/, '.js'), arquivo: n, kb: Math.round(gzipSync(readFileSync(join(d, n))).length / KB * 10) / 10 });
  }
  return l.sort((a, b) => b.kb - a.kb);
}

export async function auditarCarga(app, op = {}) {
  const orc = app.orcamento; if (!orc) sair(`${app.id} não tem orcamento.json`);
  const rotas = rotasDe(app, op), vezes = +(op.repetir || orc.repeticoes || 3);
  const nav = await abrirNavegador();
  /* aquece: baixa uma vez as fontes e a biblioteca de verdade que o stub substitui */
  const morno = await subir(app, {}), extra = orc.simulado || [];
  { const { p, ctx } = await abrirRota(nav, app, morno, { rota: rotas[0]?.rota || '/' }); await assentar(p); await p.evaluate(l => Promise.all(l.map(u => fetch(u).then(r => r.arrayBuffer()).catch(() => 0))), extra); await p.waitForTimeout(400); await ctx.close(); }
  const real = Object.fromEntries(extra.map(u => [new URL(u).pathname, morno.guardado.get(u) ? gzipSync(morno.guardado.get(u).corpo).length : null]));
  morno.fechar();
  /* a supabase-js servida pelo próprio sistema também é a de mentira: vale o peso da de verdade */
  const daCasa = new Map(), pesoReal = c => { if (!daCasa.has(c)) { const f = join(app.repo, app.servir, c); daCasa.set(c, existsSync(f) ? gzipSync(readFileSync(f)).length : null); } return daCasa.get(c); };

  const vivo = await subir(app, { reescrever: true }), telas = [], js = [];
  /* o peso não muda de uma vez para outra: basta uma, sem frear. O tempo muda: rede e processador freados, e a mediana. */
  const comTempo = new Set(op.rotas?.length || op.todas ? rotas.map(r => r.rota) : orc.tempo || [rotas[0]?.rota]);
  for (const { rota } of rotas) {
    const voltas = [], freada = comTempo.has(rota);
    for (let v = 0; v < (freada ? vezes : 1); v++) {
      const pedidos = new Map(); let cdp;
      const { p, ctx, erros } = await abrirRota(nav, app, vivo, { rota, tema: Object.values(app.rotas.temas)[0], largura: 390, altura: 844, toque: true, semMovimento: false, aoAbrir: async (p, ctx) => {
        await p.addInitScript(observar);
        cdp = await ctx.newCDPSession(p);
        await cdp.send('Network.enable'); await cdp.send('Performance.enable');
        cdp.on('Network.requestWillBeSent', e => { if (/^http/.test(e.request.url)) pedidos.set(e.requestId, { url: e.request.url, tipo: e.type, bytes: 0 }); });
        cdp.on('Network.loadingFinished', e => { const x = pedidos.get(e.requestId); if (x) { x.bytes = e.encodedDataLength; x.fim = true; } });
        if (!freada) return;
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: orc.rede.latencia_ms, downloadThroughput: orc.rede.baixa_kbps * 1000 / 8, uploadThroughput: orc.rede.sobe_kbps * 1000 / 8 });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: orc.cpu });
      } });
      try {
        await assentar(p, 15_000, freada ? 900 : 500); if (freada) await p.waitForTimeout(600);
        const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
        const c = await p.evaluate(() => __carga); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        const chegaram = [...pedidos.values()], soma = {}, fora = new Set(), arquivos = [];
        for (const x of chegaram) {
          const u = new URL(x.url), f = u.pathname.match(/^\/__fora\/([^/]+)(\/.*)$/);
          if (f) fora.add(f[1]); else if (u.origin !== vivo.base) { if (!/supabase\.co$/.test(u.hostname)) fora.add(u.hostname); continue; }
          const sim = f && real[f[2]] !== undefined;
          const tipo = TIPOS[x.tipo] || 'outros', bytes = sim ? real[f[2]] ?? x.bytes : !f && vivo.stub && /supabase-js[@-]/.test(u.pathname) ? pesoReal(u.pathname) ?? x.bytes : x.bytes;
          soma[tipo] = (soma[tipo] || 0) + bytes; arquivos.push({ nome: f ? `${f[1]}${decodeURIComponent(f[2])}` : decodeURIComponent(u.pathname).replace(/^\//, '') || 'index.html', tipo, kb: Math.round(bytes / KB * 10) / 10 });
        }
        const kb = k => Math.round((soma[k] || 0) / KB);
        /* a foto de fora, que aqui não chega, é tentada de novo com outra extensão: conta uma vez */
        const tentou = new Set(), meus = chegaram.filter(x => { const u = new URL(x.url), k = u.origin + u.pathname.replace(/\.\w+$/, ''); if (/supabase\.co/.test(u.hostname)) return false; if (x.fim) return true; if (tentou.has(k)) return false; tentou.add(k); return true; });
        voltas.push({
          total_kb: Math.round(Object.values(soma).reduce((a, b) => a + b, 0) / KB), js_kb: kb('js'), css_kb: kb('css'), fontes_kb: kb('fontes'), imagens_kb: kb('imagens'), pedidos: meus.length,
          ...(freada ? { script_ms: Math.round(m.ScriptDuration * 1000), lcp_ms: Math.round(c.lcp), bloqueio_ms: Math.round(c.longas), cls: Math.round(c.cls * 1000) / 1000 } : {}),
          terceiros: fora.size, _fora: [...fora], _lcp: c.alvo, _pulo: c.pulos.sort((a, b) => b[0] - a[0])[0]?.[1] || '', _maiores: [...arquivos].sort((a, b) => b.kb - a.kb).slice(0, 5).map(x => `${x.nome.split('/').pop()} ${br(x.kb)} KB`), _arquivos: arquivos.sort((a, b) => b.kb - a.kb), _js: meus.filter(x => x.tipo === 'Script').map(x => new URL(x.url).pathname.split('/').pop()), ...(v === 0 ? await p.evaluate(imagensEFontes) : {}),
        });
      } finally { await ctx.close(); }
    }
    const t = { rota }; js.push(new Set(voltas[0]._js));
    for (const k of Object.keys(voltas[0]).filter(k => typeof voltas[0][k] === 'number')) t[k] = mediana(voltas.map(x => x[k]));
    t.sem_dimensao = voltas[0].semDimensao.length; t.sem_display = voltas[0].semDisplay.length;
    t.notas = { lcp: voltas[0]._lcp, pulo: voltas[0]._pulo, maiores: voltas[0]._maiores, terceiros: voltas[0]._fora, imagens: [...new Set(voltas[0].semDimensao)], fontes: voltas[0].semDisplay };
    /* a primeira tela traz a lista inteira; as outras, só o que baixam a mais */
    const ja = new Set(telas[0]?.arquivos.map(a => a.nome)); t.arquivos = voltas[0]._arquivos.filter(a => !ja.has(a.nome));
    telas.push(t); op.aoMedir?.(t);
  }
  await nav.close(); vivo.fechar();
  /* o que mais da metade das telas baixa é a abertura, não um módulo sob demanda */
  const modulos = modulosDe(app, orc).filter(m => rotas.length < 2 || js.filter(j => j.has(m.arquivo)).length <= js.length / 2);
  return { telas, modulos, http2: vivo.http2 };
}

const limiteDe = (orc, rota, medida) => orc.rotas?.[rota]?.[medida] ?? orc.abertura[medida];
/** Cada medida fora do orçamento vira um achado. */
export function acharDeCarga(app, r) {
  const orc = app.orcamento, l = [];
  for (const t of r.telas) for (const [codigo, [, medida, , , ]] of Object.entries(MEDIDAS)) {
    const lim = limiteDe(orc, t.rota, medida);
    if (medida === 'modulo_kb' || lim === undefined || t[medida] === undefined || t[medida] <= lim) continue;
    const ruim = codigo === 'C08' ? t[medida] > 4000 : codigo === 'C09' ? t[medida] > .25 : lim > 0 && t[medida] > lim * 2;
    const detalhe = { C01: t.notas.maiores.slice(0, 3).join(', '), C08: t.notas.lcp && `o maior elemento é ${t.notas.lcp}`, C09: t.notas.pulo && `quem mais pula é ${t.notas.pulo}`, C12: t.notas.imagens.slice(0, 3).join(', '), C13: t.notas.fontes.join(', '), C14: t.notas.terceiros.join(', ') }[codigo];
    l.push({ codigo, gravidade: codigo === 'C14' ? 'sugestao' : ruim ? 'impede' : 'corrigir', rota: t.rota, medida, valor: t[medida], limite: lim, detalhe: detalhe || null });
  }
  for (const m of r.modulos) if (m.kb > orc.abertura.modulo_kb) l.push({ codigo: 'C11', gravidade: m.kb > orc.abertura.modulo_kb * 2 ? 'impede' : 'corrigir', rota: m.nome, medida: 'modulo_kb', valor: m.kb, limite: orc.abertura.modulo_kb, detalhe: null });
  return l;
}
export function novosDeCarga(app, achados, base) {
  if (!base) return achados;
  const f = app.orcamento.folga;
  return achados.filter(a => { const antes = a.codigo === 'C11' ? base.modulos?.[a.rota] : base.telas.find(t => t.rota === a.rota)?.[a.medida]; return antes === undefined || a.valor > antes * (1 + (TEMPO.has(a.medida) ? f.tempo : f.peso)) + (a.medida === 'cls' ? .02 : 0); });
}
export function resumirCarga(app, r) {
  const achados = acharDeCarga(app, r), notas = {};
  for (const g of new Set(Object.values(MEDIDAS).map(m => m[0]))) {
    const cs = Object.entries(MEDIDAS).filter(([k, m]) => m[0] === g && k !== 'C14' && k !== 'C11'), usos = r.telas.reduce((s, t) => s + cs.filter(([, m]) => t[m[1]] !== undefined).length, 0);
    const fora = achados.filter(a => cs.some(([k]) => k === a.codigo)).length;
    notas[g] = { nota: usos ? Math.round(100 * (1 - fora / usos)) / 10 : 10, fora, usos };
  }
  return { ...cabecalhoDoRelatorio('carga', app), condicoes: { rede: app.orcamento.rede, cpu: app.orcamento.cpu, http2: r.http2 }, orcamento: app.orcamento.abertura, notas, telas: r.telas, modulos: Object.fromEntries(r.modulos.map(m => [m.nome, m.kb])), achados };
}
const mostrar = (v, u) => `${br(v, u === '' && v % 1 ? 3 : v % 1 ? 1 : 0)}${u ? ' ' + u : ''}`;

if (process.argv[1]?.endsWith('carga.mjs')) {
  const op = argumentos(process.argv.slice(2), ['app', 'base', 'raiz', 'rotas', 'repetir']);
  if (op.medidas) { for (const [k, [g, m, o, , como]] of Object.entries(MEDIDAS)) console.log(`${k}  ${g.padEnd(13)} ${m.padEnd(13)} ${o}\n     ${como}`); process.exit(0); }
  const app = lerApp(op.app, op.raiz), base = lerBase(op.base, app.id, 'carga');
  const r = await auditarCarga(app, { ...op, rotas: lista(op.rotas), aoMedir: t => { if (!op.json) console.error(`  ${t.rota}`); } });
  const rel = resumirCarga(app, r), novos = novosDeCarga(app, rel.achados, base), falhas = novos.filter(a => a.gravidade !== 'sugestao');
  if (op.json) console.log(JSON.stringify({ ...rel, achados: novos }, null, 1));
  else {
    const cols = [['total_kb', 'total'], ['js_kb', 'js'], ['css_kb', 'css'], ['fontes_kb', 'fontes'], ['imagens_kb', 'imagens'], ['pedidos', 'pedidos'], ['script_ms', 'script'], ['bloqueio_ms', 'trava'], ['lcp_ms', 'LCP'], ['cls', 'CLS']];
    console.log(`\n${app.nome}, celular, ${app.orcamento.rede.nome}, processador ${app.orcamento.cpu} vezes mais lento\n`);
    console.log('rota'.padEnd(26) + cols.map(c => c[1].padStart(9)).join(''));
    console.log('orçamento'.padEnd(26) + cols.map(([k]) => br(app.orcamento.abertura[k], k === 'cls' ? 1 : 0).padStart(9)).join(''));
    for (const t of r.telas) console.log(t.rota.padEnd(26) + cols.map(([k]) => (t[k] === undefined ? '' : br(t[k], k === 'cls' ? 3 : 0) + (t[k] > limiteDe(app.orcamento, t.rota, k) ? '*' : '')).padStart(9)).join(''));
    const pri = r.telas[0], max = op.arquivos ? Infinity : 15;
    if (pri) {
      console.log(`\nO que ${pri.rota} baixa na primeira carga, por arquivo (KB, comprimido):`);
      for (const a of pri.arquivos.slice(0, max)) console.log(`  ${br(a.kb, 1).padStart(7)}  ${a.tipo.padEnd(8)} ${a.nome}`);
      const resto = pri.arquivos.slice(max); if (resto.length) console.log(`  ${br(resto.reduce((s, a) => s + a.kb, 0), 1).padStart(7)}  em mais ${resto.length} arquivos (--arquivos lista todos)`);
      for (const t of r.telas.slice(1)) if (t.arquivos.length) console.log(`  ${t.rota}: mais ${br(t.arquivos.reduce((s, a) => s + a.kb, 0), 1)} KB em ${t.arquivos.length}: ${t.arquivos.slice(0, 4).map(a => `${a.nome.split('/').pop()} ${br(a.kb, 1)}`).join(', ')}`);
    }
    console.log('\nMaiores módulos sob demanda (KB): ' + r.modulos.slice(0, 5).map(m => `${m.nome} ${br(m.kb)}`).join(', '));
    for (const k of Object.keys(MEDIDAS)) {
      const l = novos.filter(a => a.codigo === k); if (!l.length) continue;
      const [, , o, u, como] = MEDIDAS[k], pior = [...l].sort((a, b) => b.valor / (b.limite || 1) - a.valor / (a.limite || 1))[0];
      console.log(`\n${k}  acima do orçamento: ${o} (${ROTULO[pior.gravidade]}), em ${plural(l.length, k === 'C11' ? 'módulo' : 'tela', k === 'C11' ? 'módulos' : 'telas')}\n    pior: ${pior.rota}, ${mostrar(pior.valor, u)} para ${mostrar(pior.limite, u)}${pior.detalhe ? `. ${pior.detalhe}` : ''}\n    ${como}`);
    }
    console.log('\n  ' + Object.entries(rel.notas).map(([n, x]) => `${n} ${br(x.nota, 1)}`).join('   '));
    console.log(falhas.length ? `  ${plural(falhas.length, 'medida', 'medidas')} fora do orçamento${base ? ' e pior que a linha de base' : ''}` : `  tudo ${base ? 'dentro do orçamento ou igual à linha de base' : 'dentro do orçamento'}`);
  }
  terminar(falhas.length);
}
