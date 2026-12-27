#!/usr/bin/env node
/* ============================================================
   medir.mjs · o inventário das interfaces, medido no navegador

   Abre cada tela do Portal do Membro e do Projects com os dados de
   demonstração dos próprios repositórios (sem rede de produção, sem
   conta), lê os estilos computados de cada família de elementos e roda
   o axe-core. Serve de linha de base da Fase 1 e de régua depois: rode
   de novo para ver se as variações caíram.

   Uso, com membro/ e projects/ ao lado de brand/:
     npm ci --prefix ../projects && npm --prefix ../projects run build
     npm i --prefix scripts/inventario
     node scripts/inventario/medir.mjs            os dois
     node scripts/inventario/medir.mjs projects   só um
   Saída: sistema-visual/fase-1/dados/<app>.json (resumo, sem capturas).
   Com CAPTURAS=<pasta>, grava também uma imagem por tela.
   ============================================================ */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { build } from 'esbuild';

const aqui = dirname(fileURLToPath(import.meta.url));
const brand = join(aqui, '..', '..'), raiz = join(brand, '..');
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const { rotas, familias } = JSON.parse(readFileSync(join(aqui, 'escopo.json'), 'utf8'));
const saida = join(brand, 'sistema-visual', 'fase-1', 'dados');
const capturas = process.env.CAPTURAS && resolve(process.env.CAPTURAS);
mkdirSync(saida, { recursive: true });
if (capturas) mkdirSync(capturas, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const servir = pasta => new Promise(ok => {
  const s = createServer((q, r) => {
    const alvo = join(pasta, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    const f = existsSync(alvo) && statSync(alvo).isDirectory() ? join(alvo, 'index.html') : alvo;
    if (!f.startsWith(pasta) || !existsSync(f)) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }).end(readFileSync(f));
  }).listen(0, '127.0.0.1', () => ok(s));
});

/* como cada app abre sem banco */
const APPS = {
  membro: {
    pasta: join(raiz, 'membro'),
    async preparar() {
      const stub = readFileSync(join(raiz, 'membro/testes/stub-supabase.js'), 'utf8');
      return async (p, tema) => {
        await p.route('**/*supabase*.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: stub }));
        await p.route('**/raw.githubusercontent.com/**', r => r.abort());
        await p.addInitScript(t => { try { localStorage.setItem('nd.tema', t); } catch { /* sem armazenamento */ } }, tema);
      };
    },
  },
  projects: {
    pasta: join(raiz, 'projects/dist'),
    async preparar() {
      /* o mock é TypeScript e lê o demo.json ao lado dele: compila lá e apaga da memória */
      const mock = join(raiz, 'projects/e2e/mock.ts');
      const { outputFiles } = await build({
        entryPoints: [mock], bundle: true, format: 'esm', platform: 'node', write: false,
        define: { 'import.meta.url': JSON.stringify(pathToFileURL(mock).href) },
        external: ['node:*'],
        plugins: [{ name: 'sem-expect', setup: b => {
          b.onResolve({ filter: /^@playwright\/test$/ }, () => ({ path: 'pw', namespace: 'pw' }));
          b.onLoad({ filter: /.*/, namespace: 'pw' }, () => ({ contents: 'export const expect = () => { throw new Error("só nos testes") }' }));
        } }],
      });
      const { preparar } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
      return (p, tema) => preparar(p, { tema });
    },
  },
};

/* roda na página: conta estilos e separa as formas de cada família */
function ler(familias) {
  const visivel = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 3 && r.height > 3 && c.visibility !== 'hidden' && +c.opacity > 0; };
  const soma = (m, k) => { m[k] = (m[k] || 0) + 1; };
  const q = { fonte: {}, familiaTipo: {}, peso: {}, raio: {}, sombra: {}, texto: {}, fundo: {}, formas: {}, alvosPequenos: 0, embutidos: 0 };
  for (const e of document.body.querySelectorAll('*')) {
    if (!visivel(e)) continue;
    const c = getComputedStyle(e), r = e.getBoundingClientRect();
    if (e.getAttribute('style')) q.embutidos++;
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) {
      soma(q.fonte, c.fontSize); soma(q.familiaTipo, c.fontFamily.split(',')[0].replaceAll('"', '')); soma(q.peso, c.fontWeight); soma(q.texto, c.color);
    }
    if (c.borderTopLeftRadius !== '0px') soma(q.raio, c.borderTopLeftRadius);
    if (c.boxShadow !== 'none') soma(q.sombra, c.boxShadow);
    if (c.backgroundColor !== 'rgba(0, 0, 0, 0)') soma(q.fundo, c.backgroundColor);
    if (e.matches('a,button,input,select,[role=button],[role=tab]') && (r.height < 24 || r.width < 24)) q.alvosPequenos++;
  }
  /* a forma é só o que se vê: a fonte herdada não conta num elemento sem texto
     próprio, nem a altura num que cresce com o conteúdo */
  for (const [nome, f] of Object.entries(familias)) {
    const m = q.formas[nome] = {};
    for (const e of document.querySelectorAll(f.seletor)) {
      if (!visivel(e)) continue;
      const c = getComputedStyle(e), h = Math.round(e.getBoundingClientRect().height);
      const partes = [];
      if (f.ve.includes('altura')) partes.push(`h${h}`);
      if (f.ve.includes('raio')) partes.push(`r${c.borderTopLeftRadius}`);
      if (f.ve.includes('tipo')) partes.push(`${c.fontFamily.split(',')[0].replaceAll('"', '')} ${c.fontSize}/${c.fontWeight}${c.textTransform === 'uppercase' ? ' CX' : ''}`);
      if (f.ve.includes('fundo')) partes.push(c.backgroundColor);
      soma(m, partes.join(' · '));
    }
  }
  return { ...q, h1: [...document.querySelectorAll('h1')].filter(visivel).map(e => e.textContent.trim()), excessoLateral: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
}

const VISTAS = [['desktop', 1440, 900, 'escuro'], ['desktop', 1440, 900, 'claro'], ['celular', 390, 844, 'escuro']];
const juntar = (a, b) => { for (const [k, n] of Object.entries(b)) a[k] = (a[k] || 0) + n; return a; };
const ordenar = o => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]));

const quais = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(APPS);
const nav = await chromium.launch();
let falhou = false;
await Promise.all(quais.map(async app => {
  const { pasta, preparar } = APPS[app];
  if (!existsSync(join(pasta, 'index.html'))) throw new Error(`${app}: falta ${pasta}/index.html (no projects, rode o build)`);
  const servidor = await servir(pasta), porta = servidor.address().port, pronto = await preparar();
  const fila = VISTAS.flatMap(v => rotas[app].map(r => [v, r])), telas = [];
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let item; (item = fila.shift());) {
      const [[vista, width, height, tema], rota] = item;
      const ctx = await nav.newContext({ viewport: { width, height }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', isMobile: vista === 'celular', hasTouch: vista === 'celular' });
      const p = await ctx.newPage();
      try {
        await pronto(p, tema);
        await p.goto(`http://127.0.0.1:${porta}/index.html#${rota}`, { waitUntil: 'domcontentloaded' });
        await p.waitForTimeout(1400);
        await p.evaluate(() => document.fonts.ready);
        if (capturas) await p.screenshot({ path: join(capturas, `${app}-${vista}-${tema}-${rota.replace(/\W+/g, '_')}.jpg`), type: 'jpeg', quality: 70 });
        const medida = await p.evaluate(ler, familias);
        await p.evaluate(axe);
        const a11y = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(v => ({
          regra: v.id, impacto: v.impact, elementos: v.nodes.length,
          cores: v.id === 'color-contrast' ? v.nodes.map(n => n.any[0]?.data?.fgColor).filter(Boolean) : undefined })));
        telas.push({ rota, vista, tema, ...medida, a11y });
      } catch (e) { falhou = true; console.error(`${app} ${vista} ${tema} ${rota}: ${String(e).slice(0, 200)}`); }
      await ctx.close();
    }
  }));
  servidor.close();

  const total = {};
  for (const k of ['fonte', 'familiaTipo', 'peso', 'raio', 'sombra']) total[k] = ordenar(telas.reduce((m, t) => juntar(m, t[k]), {}));
  const formas = {};
  for (const f of Object.keys(familias)) formas[f] = ordenar(telas.filter(t => t.vista === 'desktop' && t.tema === 'escuro').reduce((m, t) => juntar(m, t.formas[f]), {}));
  const a11y = {};
  for (const t of telas) for (const v of t.a11y) {
    const r = ((a11y[t.tema] ??= {})[v.regra] ??= { impacto: v.impacto, telas: 0, elementos: 0 });
    r.telas++; r.elementos += v.elementos;
    if (v.cores) { r.cores ??= {}; v.cores.forEach(c => { r.cores[c] = (r.cores[c] || 0) + 1; }); }
  }
  for (const t of Object.values(a11y)) for (const r of Object.values(t)) if (r.cores) r.cores = ordenar(r.cores);
  const ordem = (a, b) => a.rota.localeCompare(b.rota) || a.vista.localeCompare(b.vista) || a.tema.localeCompare(b.tema);
  writeFileSync(join(saida, `${app}.json`), JSON.stringify({
    app, capturas: telas.length, total, formas, a11y,
    telas: telas.sort(ordem).map(t => ({ rota: t.rota, vista: t.vista, tema: t.tema, h1: t.h1[0] || null, tamanhosDeFonte: Object.keys(t.fonte).length, raios: Object.keys(t.raio).length, estilosEmbutidos: t.embutidos, alvosPequenos: t.alvosPequenos, excessoLateral: t.excessoLateral, a11y: Object.fromEntries(t.a11y.map(v => [v.regra, v.elementos])) })),
  }, null, 1) + '\n');
  console.log(`${app}: ${telas.length} telas medidas, ${Object.keys(total.fonte).length} tamanhos de fonte, ${Object.keys(total.raio).length} raios`);
}));
await nav.close();
process.exit(falhou ? 1 : 0);
