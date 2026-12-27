/* ============================================================
   navegador.mjs · abre cada app sem banco, sem conta e sem produção

   Um servidor próprio entrega a pasta do app (comprimida, como o
   GitHub Pages). O Supabase é o de mentira de cada repositório: o stub
   do portal e o mock do e2e do Projects; num sistema novo, o que o
   app.json disser em `preparar` ou `stub`. O que vem de
   brand.neurodynamics.dev sai da pasta ao lado; as fontes do Google e
   as bibliotecas de CDN são baixadas uma vez e guardadas na memória;
   todo o resto da rede é recusado.
   ============================================================ */
import { createServer } from 'node:http';
import { createSecureServer } from 'node:http2';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
import { camadaAberta, lerPontos, pinturasProntas, retangulosDoBloco, textosSobreImagem } from './na-pagina.mjs';
import { BRAND, acharPacote, importarPacote, sair } from './base.mjs';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.webm': 'video/webm' };
const COMPRIME = /html|javascript|css|svg|json/;
/* o "hoje" dos auditores é o mesmo do e2e do Projects: a medida não muda com a data */
export const HOJE = '2026-12-04T12:00:00-03:00';
const FONTES = /^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)$/;
/* de CDN ou servida pelo próprio sistema (sso/supabase-js-2.120.0.js) */
const SUPABASE_JS = /supabase-js[@-]/, daCasa = u => /^(127\.0\.0\.1|localhost)$/.test(u.hostname);

export async function abrirNavegador() {
  const { chromium } = await importarPacote('playwright');
  return chromium.launch();
}
export const axe = () => readFileSync(acharPacote('axe-core/axe.min.js'), 'utf8');
export const axePt = () => readFileSync(acharPacote('axe-core/locales/pt_BR.json'), 'utf8');

/* ---------------- o que vem de fora ---------------- */
const guardado = new Map(); /* url → { status, tipo, corpo } | null */
function deFora(url) {
  const u = new URL(url);
  if (u.hostname === 'brand.neurodynamics.dev') {
    const f = join(BRAND, normalize(decodeURIComponent(u.pathname)));
    return f.startsWith(BRAND) && existsSync(f) && statSync(f).isFile() ? { status: 200, tipo: MIME[extname(f)] || 'application/octet-stream', corpo: readFileSync(f) } : null;
  }
  return guardado.get(url);
}
/** Recusa a rede, menos o que está guardado. Fonte e biblioteca que faltam são baixadas pelo próprio navegador, uma vez. */
async function cercar(ctx) {
  await ctx.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^http/.test(u.protocol), async rota => {
    const url = rota.request().url(), pronto = deFora(url);
    if (pronto) return rota.fulfill({ status: pronto.status, contentType: pronto.tipo, body: pronto.corpo, headers: { 'access-control-allow-origin': '*' } });
    if (!FONTES.test(new URL(url).hostname) || guardado.has(url)) return rota.abort();
    return rota.continue();
  });
  ctx.on('response', async r => {
    const url = r.url();
    if (!FONTES.test(new URL(url).hostname) || guardado.has(url) || r.request().method() !== 'GET') return;
    try { if (r.ok()) guardado.set(url, { status: 200, tipo: r.headers()['content-type'] || '', corpo: await r.body() }); } catch { /* a página fechou antes */ }
  });
}

/* ---------------- servidor ----------------
   O GitHub Pages fala HTTP/2, que baixa dezenas de arquivos ao mesmo
   tempo; o HTTP/1.1 baixa seis. Para medir carga isso muda tudo, então
   o carga.mjs pede HTTP/2, com um certificado descartável. */
function certificado() {
  const d = mkdtempSync(join(tmpdir(), 'auditoria-'));
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=127.0.0.1', '-keyout', join(d, 'k'), '-out', join(d, 'c')], { stdio: 'ignore' });
    return { key: readFileSync(join(d, 'k')), cert: readFileSync(join(d, 'c')) };
  } catch { return null; } finally { rmSync(d, { recursive: true, force: true }); }
}
function servir(pasta, { reescrever, stub, caminhos } = {}) {
  const cache = new Map(), par = reescrever ? certificado() : null, sessoes = new Set();
  let raiz;
  const trocar = t => t.replace(/https:\/\/(brand\.neurodynamics\.dev|fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//g, `${raiz}/__fora/$1/`);
  const s = (par ? h => createSecureServer({ ...par, allowHTTP1: true }, h) : createServer)((q, r) => {
    const u = new URL(q.url, 'http://x');
    let corpo, tipo;
    if (u.pathname.startsWith('/__fora/')) {
      const [, host, resto] = u.pathname.match(/^\/__fora\/([^/]+)(\/.*)$/) || [];
      const x = host && (stub && SUPABASE_JS.test(resto) ? { tipo: MIME['.js'], corpo: Buffer.from(stub) } : deFora(`https://${host}${resto}${u.search}`));
      if (!x) { r.writeHead(404).end(); return; }
      corpo = x.corpo; tipo = x.tipo;
    } else if (stub && SUPABASE_JS.test(u.pathname)) { corpo = Buffer.from(stub); tipo = MIME['.js'];
    } else {
      const alvo = join(pasta, normalize(decodeURIComponent(u.pathname)));
      const f = existsSync(alvo) && statSync(alvo).isDirectory() ? join(alvo, 'index.html') : existsSync(alvo) ? alvo : `${alvo}.html`;
      /* endereço por caminho: o que não é arquivo é tela do index.html, como no servidor de verdade */
      const g = !existsSync(f) && caminhos && !extname(u.pathname) ? join(pasta, 'index.html') : f;
      if (!g.startsWith(pasta) || !existsSync(g)) { r.writeHead(404).end(); return; }
      corpo = readFileSync(g); tipo = MIME[extname(g)] || 'application/octet-stream';
    }
    if (reescrever && /html|javascript|css/.test(tipo)) corpo = Buffer.from(trocar(corpo.toString('utf8')));
    const cab = { 'content-type': tipo, 'cache-control': 'max-age=600', 'access-control-allow-origin': '*' };
    if (COMPRIME.test(tipo) && /gzip/.test(q.headers['accept-encoding'] || '')) {
      let z = reescrever ? cache.get(q.url) : null;
      if (!z) { z = gzipSync(corpo); if (reescrever) cache.set(q.url, z); }
      corpo = z; cab['content-encoding'] = 'gzip'; cab.vary = 'accept-encoding';
    }
    cab['content-length'] = corpo.length;
    r.writeHead(200, cab).end(q.method === 'HEAD' ? undefined : corpo);
  });
  s.on('session', x => { sessoes.add(x); x.on('close', () => sessoes.delete(x)); });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => {
    raiz = `http${par ? 's' : ''}://127.0.0.1:${s.address().port}`;
    ok({ url: raiz, http2: !!par, fechar: () => { s.closeAllConnections?.(); for (const x of sessoes) x.destroy(); s.close(); } });
  }));
}

/* ---------------- como cada app abre sem banco ---------------- */
/* o módulo que finge o banco, em .mjs ou .ts: compila na memória, sem tocar no repositório */
async function lerPreparar(arquivo) {
  if (!existsSync(arquivo)) sair(`falta ${arquivo}, o módulo que finge o banco`);
  const { build } = await importarPacote('esbuild');
  const { outputFiles } = await build({
    entryPoints: [arquivo], bundle: true, format: 'esm', platform: 'node', write: false,
    define: { 'import.meta.url': JSON.stringify(pathToFileURL(arquivo).href) }, external: ['node:*'],
    plugins: [{ name: 'sem-expect', setup: b => {
      b.onResolve({ filter: /^@playwright\/test$/ }, () => ({ path: 'pw', namespace: 'pw' }));
      b.onLoad({ filter: /.*/, namespace: 'pw' }, () => ({ contents: 'export const expect = () => { throw new Error("só nos testes") }' }));
    } }],
  });
  const { preparar } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
  if (typeof preparar !== 'function') sair(`${arquivo} precisa exportar preparar(page, { tema })`);
  return (p, tema) => preparar(p, { tema });
}
const ABERTURAS = {
  /* página solta, sem banco: as dos testes dos auditores */
  livre: () => ({ preparar: (p, tema) => p.addInitScript(t => { try { localStorage.setItem('nd.tema', t); } catch { /* sem armazenamento */ } }, tema) }),
  membro: (app, { proprio }) => {
    const stub = readFileSync(join(app.repo, 'testes/stub-supabase.js'), 'utf8');
    /* os complementos que a 3.0 acrescentar entram na mesma ordem dos testes */
    const mais = (app.rotas.complementosDoStub || []).map(f => join(app.repo, f)).filter(existsSync).map(f => readFileSync(f, 'utf8'));
    const corpo = [stub, ...mais].join('\n;\n');
    return {
      stub: corpo,
      preparar: async (p, tema) => {
        await p.clock.setFixedTime(new Date(HOJE));
        await p.route(u => SUPABASE_JS.test(u.href) && !(proprio && daCasa(u)), r => r.fulfill({ status: 200, contentType: 'application/javascript', body: corpo }));
        await p.addInitScript(t => { try { localStorage.setItem('nd.tema', t); } catch { /* sem armazenamento */ } }, tema);
      },
    };
  },
  projects: async app => ({ preparar: await lerPreparar(join(app.repo, 'e2e/mock.ts')) }),
  /* qualquer outro. O app.json diz, se houver: `preparar`, o módulo que exporta preparar(page, { tema }) e
     responde pelo banco; `stub`, os arquivos que entram no lugar do supabase-js de CDN */
  sistema: async (app, { proprio }) => {
    const corpo = (app.stub || []).map(f => readFileSync(join(app.repo, f), 'utf8')).join('\n;\n'), dele = app.preparar && await lerPreparar(join(app.repo, app.preparar));
    return {
      stub: corpo || undefined,
      preparar: async (p, tema) => {
        if (corpo) await p.route(u => SUPABASE_JS.test(u.href) && !(proprio && daCasa(u)), r => r.fulfill({ status: 200, contentType: 'application/javascript', body: corpo }));
        await p.addInitScript(t => { try { localStorage.setItem('nd.tema', t); } catch { /* sem armazenamento */ } }, tema);
        await dele?.(p, tema);
      },
    };
  },
};

/** Sobe o app. `url` usa um servidor que já está no ar em vez do próprio. */
export async function subir(app, { url, reescrever = false } = {}) {
  if (!ABERTURAS[app.abertura]) sair(`${app.id} não tem tela para abrir: só o marca.mjs vale para ele`);
  const pasta = join(app.repo, app.servir);
  /* sem index.html, vale a página da primeira tela: controle.html, estudio.html */
  const primeira = app.enderecos === 'caminho' && /\.html$/.test(app.rotas?.rotas?.[0]?.rota || '') ? app.rotas.rotas[0].rota.slice(1) : 'index.html';
  if (!url && !existsSync(join(pasta, primeira))) sair(`${app.nome}: falta ${join(pasta, primeira)}${app.servir === '.' ? '' : `. Rode ${app.montar || 'npm run build'} em ${app.repo}`}`);
  const { preparar, stub } = await ABERTURAS[app.abertura](app, { proprio: !url });
  const srv = url ? { url: url.replace(/\/$/, ''), fechar() {} } : await servir(pasta, { reescrever, stub, caminhos: app.enderecos === 'caminho' });
  return { base: srv.url, http2: !!srv.http2, preparar, stub: !!stub, fechar: srv.fechar, guardado };
}

/** Uma página pronta numa rota: { p, ctx, erros }. Quem chama fecha o ctx. */
export async function abrirRota(nav, app, vivo, { rota, tema = 'claro', largura = 1440, altura = 900, toque = false, semMovimento = true, cercada = true, aoAbrir } = {}) {
  const ctx = await nav.newContext({ viewport: { width: largura, height: altura }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', isMobile: toque, hasTouch: toque, reducedMotion: semMovimento ? 'reduce' : 'no-preference', serviceWorkers: 'block', ignoreHTTPSErrors: true });
  if (cercada) await cercar(ctx);
  const p = await ctx.newPage(), erros = [];
  /* o aviso do srcdoc é o próprio auditor tentando entrar numa moldura que não deixa rodar script (a prévia de e-mail) */
  p.on('console', m => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource|Blocked script execution in 'about:srcdoc'/.test(m.text())) erros.push(m.text().slice(0, 200)); });
  p.on('pageerror', e => erros.push(String(e).slice(0, 200)));
  p.on('dialog', d => d.dismiss().catch(() => {}));
  await vivo.preparar(p, tema);
  if (aoAbrir) await aoAbrir(p, ctx);
  await p.goto(app.enderecos === 'caminho' ? `${vivo.base}${rota}` : `${vivo.base}/index.html#${rota}`, { waitUntil: 'load', timeout: 60_000 });
  return { p, ctx, erros };
}

/** Espera a tela parar de mudar (e as letras chegarem), no máximo `limite` ms. */
export async function assentar(p, limite = 6000, calma = 450) {
  await p.evaluate(({ limite, calma }) => new Promise(ok => {
    const fim = setTimeout(sai, limite); let t = setTimeout(sai, calma);
    const o = new MutationObserver(l => { if (l.every(m => m.type === 'attributes' && !['class', 'hidden', 'open'].includes(m.attributeName))) return; clearTimeout(t); t = setTimeout(sai, calma); });
    o.observe(document.documentElement, { subtree: true, childList: true, attributes: true });
    function sai() { if (document.querySelector('.carregando,.skel,.n-esq') && performance.now() < limite + 2000 && !sai.vez) { sai.vez = 1; t = setTimeout(sai, calma * 2); return; } clearTimeout(fim); clearTimeout(t); o.disconnect(); ok(); }
  }), { limite, calma });
  await p.evaluate(() => Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3000))]));
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}

/** Contraste do texto contra os pontos que estão de fato atrás dele, em vários instantes da pintura.
    `passos`: o que mostrar antes de medir (cada aviso do carrossel), como expressões da página. */
export async function contrasteNosPontos(p, { instantes = 3, passos = [], dentro } = {}) {
  const leitora = await p.context().newPage(), piores = new Map(); let textos = 0, semDesenho = 0;
  await p.bringToFront();
  const capa = await p.addStyleTag({ content: '[data-aud-sobre].aud-sem-texto *,[data-aud-sobre].aud-sem-texto{-webkit-text-fill-color:transparent!important;text-shadow:none!important}[data-aud-sobre].aud-sem-texto :is(text,tspan){fill:transparent!important}' });
  const contar = async () => p.evaluate(textosSobreImagem, dentro), vistos = new Set();
  for (const passo of passos.length ? passos : [null]) {
    if (passo) { await p.evaluate(passo); await p.waitForTimeout(250); }
    for (const b of await contar()) {
      const jaVisto = passo !== passos[0] && passo && await p.evaluate(i => { const e = document.querySelector(`[data-aud-sobre="${i}"]`), s = e.dataset.audMedido === '1'; return s; }, b.i);
      if (jaVisto) continue;
      const temPintura = await p.evaluate(i => { const e = document.querySelector(`[data-aud-sobre="${i}"]`); e.dataset.audMedido = '1'; return !!e.querySelector('n-pintura') && !!window.NRO?.pinturas?.avancar; }, b.i);
      if (temPintura) semDesenho += await p.evaluate(pinturasProntas, { i: b.i, limite: 8000 });
      for (let v = 0; v < (temPintura ? instantes : 1); v++) {
        if (v) await p.evaluate(() => NRO.pinturas.avancar(6.3));
        const m = await p.evaluate(retangulosDoBloco, b.i); if (!m?.textos.length || m.caixa.width < 4 || m.caixa.height < 4) break;
        if (!v) textos += m.textos.length;
        await p.evaluate(i => { document.querySelector(`[data-aud-sobre="${i}"]`).classList.add('aud-sem-texto'); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, b.i);
        const png = (await p.screenshot({ clip: m.caixa })).toString('base64');
        await p.evaluate(i => document.querySelector(`[data-aud-sobre="${i}"]`).classList.remove('aud-sem-texto'), b.i);
        const r = await leitora.evaluate(lerPontos, { png, ...m });
        r.forEach((x, i) => { const t = m.textos[i], min = t.grande ? 3 : 4.5; if (!x || x.razao >= min) return; const k = `${b.nome}|${t.alvo}|${t.t}`, a = piores.get(k); if (!a || x.razao < a.razao) piores.set(k, { bloco: b.nome, alvo: t.alvo, texto: t.t, ...x, minimo: min }); });
      }
    }
  }
  await leitora.close(); await capa.evaluate(e => e.remove()); await p.evaluate(() => { document.querySelectorAll('[data-aud-sobre]').forEach(e => { delete e.dataset.audSobre; delete e.dataset.audMedido; }); scrollTo(0, 0); });
  return { textos, semDesenho, piores: [...piores.values()].sort((a, b) => a.razao - b.razao) };
}

/** Abre a busca, um menu ou uma janela pelo teclado, a partir do botão. `abrir` é um seletor ou os seletores em sequência. */
export async function abrirCamada(p, { abrir }) {
  await p.evaluate(() => document.querySelectorAll('dialog,[role=dialog],[role=alertdialog],[role=menu]').forEach(e => { if (__aud.visivel(e)) e.dataset.audAntes = '1'; }));
  let dono;
  for (const s of [].concat(abrir)) {
    const bt = p.locator(s).locator('visible=true').first();
    if (!await bt.count()) return { abriu: false, motivo: `${s} não está à vista` };
    await bt.focus(); dono ||= await bt.elementHandle();
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  }
  const d = await p.evaluate(camadaAberta);
  return d ? { abriu: true, dono, ...d } : { abriu: false, motivo: 'nada abriu' };
}

/** Roda a fila com `n` páginas ao mesmo tempo no mesmo navegador. */
export async function emParalelo(fila, n, fazer) {
  const itens = [...fila];
  await Promise.all(Array.from({ length: Math.min(n, itens.length) }, async () => { for (let x; (x = itens.shift()) !== undefined;) await fazer(x); }));
}
