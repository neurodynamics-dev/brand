/* preparar-sistema.mjs numa cópia do brand: a pasta vazia e os três feitios que já existem (React numa
   subpasta, páginas com servidor de mentira, Vite com banco falso no build) ganham biblioteca, skills e ficha. */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BRAND = join(dirname(fileURLToPath(import.meta.url)), '../../..'); let raiz, copia;
const rodar = (...a) => { const r = spawnSync(process.execPath, a, { cwd: copia, encoding: 'utf8' }); return { saiu: r.status, texto: r.stdout + r.stderr }; };
const escrever = (d, arquivos) => { for (const [f, t] of Object.entries(arquivos)) { mkdirSync(dirname(join(raiz, d, f)), { recursive: true }); writeFileSync(join(raiz, d, f), t); } };
const ler = f => readFileSync(join(raiz, f), 'utf8'), ficha = id => JSON.parse(ler(`brand/scripts/auditoria/apps/${id}/app.json`));
before(() => {
  raiz = mkdtempSync(join(tmpdir(), 'sistema-')); copia = join(raiz, 'brand');
  for (const d of ['_biblioteca', '.claude', 'scripts']) cpSync(join(BRAND, d), join(copia, d), { recursive: true, filter: f => !f.includes('node_modules') });
  for (const n of ['scripts/auditoria/node_modules', 'scripts/inventario/node_modules']) if (existsSync(join(BRAND, n))) symlinkSync(join(BRAND, n), join(copia, n));
});
after(() => rmSync(raiz, { recursive: true, force: true }));

test('pasta vazia: antes falta tudo, depois nada, e o que nasce passa nos auditores', () => {
  mkdirSync(join(raiz, 'novo'));
  assert.equal(rodar('scripts/preparar-sistema.mjs', '../novo', '--check').saiu, 1);
  assert.equal(existsSync(join(raiz, 'novo/ui')), false, '--check não grava');
  const r = rodar('scripts/preparar-sistema.mjs', '../novo', '--nome', 'Novo'); assert.equal(r.saiu, 0, r.texto);
  assert.equal(rodar('scripts/preparar-sistema.mjs', '../novo', '--check').saiu, 0);
  assert.doesNotMatch(['index.html', 'app.js', '.github/workflows/interface.yml'].map(f => ler(`novo/${f}`)).join(), /\{(?:id|nome|ui|assinatura|pasta|repositorio|servir)\}/);
  const m = rodar('scripts/auditoria/marca.mjs', '--app', 'novo', '--base', 'ultima'); assert.equal(m.saiu, 0, m.texto); assert.match(m.texto, /ainda não tem linha de base/);
  const a = rodar('scripts/auditoria/acesso.mjs', '--app', 'novo', '--rotas', '/,/arquivo'); assert.equal(a.saiu, 0, a.texto);
});
test('repositório com Vite: vai para public/ui, e nada do que existe é trocado', () => {
  const d = join(raiz, 'com-vite'); mkdirSync(join(d, '.github/workflows'), { recursive: true });
  writeFileSync(join(d, 'package.json'), '{}'); writeFileSync(join(d, 'vite.config.ts'), ''); writeFileSync(join(d, 'index.html'), 'meu'); writeFileSync(join(d, '.github/workflows/testes.yml'), 'meu');
  const r = rodar('scripts/preparar-sistema.mjs', '../com-vite', '--id', 'cv'); assert.equal(r.saiu, 0, r.texto);
  assert.equal(ficha('cv').servir, 'dist'); assert.equal(ficha('cv').biblioteca[0], 'public/ui/nro-ui.css'); assert.ok(existsSync(join(d, 'public/ui/nro-ui.js')));
  assert.equal(readFileSync(join(d, 'index.html'), 'utf8'), 'meu'); assert.ok(!existsSync(join(d, '.github/workflows/interface.yml')));
  assert.equal(rodar('scripts/distribuir-biblioteca.mjs', '../com-vite', '--check').saiu, 0);
  assert.equal(rodar('scripts/distribuir-biblioteca.mjs', '..').saiu, 2, 'pasta sem ficha não passa em falso');
});
test('React numa subpasta (docs/web): tema, camadas e React na pasta do app; .claude e .github na raiz do repositório', () => {
  mkdirSync(join(raiz, 'org/documentos/.git'), { recursive: true });
  escrever('org/documentos/web', { 'package.json': '{"dependencies":{"react":"19"}}', 'vite.config.ts': 'export default {}', 'index.html': '<link rel="stylesheet" href="/ds/tokens.css"><link rel="stylesheet" href="/ds/neuro.css">', 'public/ds/tokens.css': '', 'public/ds/neuro.css': '', 'public/ds/casca.css': '',
    'src/app.css': '.a{}', 'src/rotas.tsx': "createRouter({}); r({ path: '/acervo' }); r({ path: '/acervo/$codigo' });" });
  const r = rodar('scripts/preparar-sistema.mjs', '../org/documentos', '--id', 'dc'); assert.equal(r.saiu, 0, r.texto);
  const f = ficha('dc'), rotas = JSON.parse(ler('brand/scripts/auditoria/apps/dc/rotas.json'));
  assert.equal(f.repositorio, '../documentos/web'); assert.equal(f.enderecos, 'caminho'); assert.equal(f.react, 'src/nro'); assert.ok(f.estatico.ignorar.includes('public/ds')); assert.equal(f.preparar, undefined);
  assert.deepEqual(rotas.rotas.map(x => x.rota), ['/', '/acervo']); assert.match(rotas['//comValor'], /\/acervo\/\$codigo/);
  for (const x of ['web/public/ui/nro-ui.css', 'web/public/tema.js', '.claude/skills/nro-interface/SKILL.md', '.github/workflows/interface.yml']) assert.ok(existsSync(join(raiz, 'org/documentos', x)), x);
  assert.match(ler('org/documentos/.github/workflows/interface.yml'), /path: documentos\n[\s\S]*distribuir-biblioteca\.mjs \.\.\/documentos\/web --check[\s\S]*levar-skills\.mjs \.\.\/documentos --check/);
  assert.deepEqual(ler('org/documentos/web/public/antigo.css').match(/ds\/\w+/g), ['ds/tokens', 'ds/neuro'], 'só as folhas que a página chama, na ordem');
  assert.match(r.texto, /@layer telas \{ \} o CSS do sistema[^\n]*src\/app\.css/);
  assert.equal(rodar('scripts/preparar-sistema.mjs', '../org/documentos', '--check').saiu, 0, 'achado um nível abaixo');
  /* a camada React é cópia: vai, volta ao que era e não conta como código do sistema */
  const camada = join(raiz, 'org/documentos/web/src/nro'); assert.ok(existsSync(join(camada, 'icones.tsx')));
  writeFileSync(join(camada, 'icones.tsx'), 'const x = { color: "#123456" };'); writeFileSync(join(camada, 'sobra.ts'), '');
  const antes = rodar('scripts/distribuir-biblioteca.mjs', '../org/documentos/web', '--check'); assert.equal(antes.saiu, 1); assert.match(antes.texto, /src\/nro: 2 arquivo\(s\) fora da fonte/);
  assert.equal(rodar('scripts/auditoria/marca.mjs', '--app', 'dc').saiu, 0);
  rodar('scripts/distribuir-biblioteca.mjs', '../org/documentos/web'); assert.ok(!existsSync(join(camada, 'sobra.ts'))); assert.equal(rodar('scripts/distribuir-biblioteca.mjs', '../org/documentos/web', '--check').saiu, 0);
});
test('páginas soltas, só escuro e com servidor de mentira: a tela fala com ele, por HTTP e por WebSocket', async () => {
  const { abrirNavegador, abrirRota, subir } = await import('../comum/navegador.mjs');
  mkdirSync(join(raiz, 'controle/.git'), { recursive: true });
  escrever('controle/web', { 'package.json': '{"scripts":{"mock":"node mock/servidor.mjs"}}', 'vite.config.ts': 'build: { assetsDir: "app", input: { controle: "controle.html" } }, proxy: { "/api": x, "/ws": { ws: true } }',
    'controle.html': '<meta name="color-scheme" content="dark">', 'computador.html': '', 'src/a.ts': '',
    'mock/servidor.mjs': "import { createServer } from 'node:http'; createServer((q, r) => { r.end('de mentira'); }).listen(+process.env.PORT);",
    'dist/controle.html': '<h1></h1><script>fetch("/api/x").then(r => r.text()).then(t => { document.querySelector("h1").textContent = t + " " + new WebSocket("ws://" + location.host + "/ws?a=1").url.replace(/:\\d+/, "") + " " + localStorage.getItem("s"); });</script>' });
  const r = rodar('scripts/preparar-sistema.mjs', '../controle', '--id', 'ct'); assert.equal(r.saiu, 0, r.texto);
  const f = ficha('ct'), rotas = JSON.parse(ler('brand/scripts/auditoria/apps/ct/rotas.json')), p = join(raiz, 'controle/web/testes/preparar.mjs');
  assert.deepEqual(rotas.rotas.map(x => x.rota), ['/controle.html']); assert.deepEqual(rotas.temas, { noite: 'escuro' }); assert.match(ler('controle/web/public/tema.js'), /setItem\('nd\.tema', 'escuro'\)/); assert.match(ler('brand/scripts/auditoria/apps/ct/orcamento.json'), /app\/\*\.js/);
  writeFileSync(p, readFileSync(p, 'utf8').replace(/const LOCAL = .*/, "const LOCAL = { s: 'sessão' };"));
  const app = { ...f, id: 'ct', repo: join(raiz, 'controle/web'), rotas }, vivo = await subir(app), nav = await abrirNavegador();
  try { const { p } = await abrirRota(nav, app, vivo, { rota: '/controle.html' }); await p.waitForFunction(() => document.querySelector('h1').textContent); assert.equal(await p.textContent('h1'), 'de mentira ws://127.0.0.1/ws?a=1 sessão'); } finally { await nav.close(); vivo.fechar(); }
});
test('biblioteca dentro do pacote do Vite (--ui src/nro-ui): entra por import, nada vai para public/', () => {
  mkdirSync(join(raiz, 'celular/.git'), { recursive: true });
  escrever('celular/web', { 'package.json': '{"dependencies":{"react":"19"}}', 'vite.config.ts': 'input: { controle: "controle.html" }', 'controle.html': '<script type="module" src="/src/controle/main.tsx"></script>', 'src/controle/main.tsx': '' });
  const r = rodar('scripts/preparar-sistema.mjs', '../celular', '--id', 'cl', '--ui', 'src/nro-ui'); assert.equal(r.saiu, 0, r.texto); const f = ficha('cl');
  assert.deepEqual([f.biblioteca, f.react], [['src/nro-ui/nro-ui.css'], 'src/nro']); assert.ok(f.estatico.ignorar.includes('src/nro-ui')); assert.ok(existsSync(join(raiz, 'celular/web/src/nro-ui/nro-ui.js'))); assert.ok(!existsSync(join(raiz, 'celular/web/public')));
  assert.match(r.texto, /import '\.\.\/nro-ui\/nro-ui\.css';\n\s+import '\.\.\/nro-ui\/nro-ui\.js';/); assert.match(r.texto, /dataset\.tema = /);
  /* a mesma ficha escrita a partir da raiz do repositório também vale */
  writeFileSync(join(copia, 'scripts/auditoria/apps/cl/app.json'), JSON.stringify({ ...f, repositorio: '../celular', servir: 'web/dist', biblioteca: ['web/src/nro-ui/nro-ui.css'], react: 'web/src/nro' }));
  const c = rodar('scripts/preparar-sistema.mjs', '../celular', '--check'); assert.equal(c.saiu, 0, c.texto); assert.match(c.texto, /celular\/web\/src\/nro-ui: em dia/); assert.match(c.texto, /celular\/web\/src\/nro: em dia/);
});
test('Vite sem React com o banco falso no build: serve essa pasta, e as rotas saem do menu', () => {
  escrever('oficina', { 'package.json': '{}', 'vite.config.ts': "build: { outDir: mode === 'teste' ? 'dist-teste' : 'dist' }", 'index.html': '', 'src/base.css': '*{box-sizing:border-box;margin:0;padding:0}',
    'src/casca.ts': "supabase; location.hash; [{ r: '', rot: 'Início' }, { r: 'quadro', rot: 'Quadro' }]; a('#/quadro/novo'); b('#/de-outro-sistema');" });
  const r = rodar('scripts/preparar-sistema.mjs', '../oficina'); assert.equal(r.saiu, 0, r.texto); const f = ficha('oficina');
  assert.equal(f.servir, 'dist-teste'); assert.equal(f.montar, 'npx vite build --mode teste'); assert.equal(f.preparar, undefined); assert.equal(f.react, undefined); assert.ok(!existsSync(join(raiz, 'oficina/testes/preparar.mjs')));
  assert.deepEqual(JSON.parse(ler('brand/scripts/auditoria/apps/oficina/rotas.json')).rotas.map(x => x.rota), ['/', '/quadro', '/quadro/novo']); assert.match(r.texto, /Apague o \* \{ margin:0; padding:0 \} de src\/base\.css/);
});
test('página estática dentro do brand: ganha biblioteca e ficha, sem skills nem fluxo próprios', () => {
  escrever('brand/painel', { 'index.html': 'meu', 'outra.html': '' }); mkdirSync(join(copia, '.git'), { recursive: true });
  const r = rodar('scripts/preparar-sistema.mjs', 'painel'); assert.equal(r.saiu, 0, r.texto); const f = ficha('painel');
  assert.equal(f.repositorio, 'painel'); assert.equal(f.enderecos, 'caminho'); assert.ok(existsSync(join(copia, 'painel/ui/nro-ui.css'))); assert.ok(!existsSync(join(copia, 'painel/.claude'))); assert.ok(!existsSync(join(copia, '.github')));
});
test('endereço por caminho: a tela abre em /arquivo, e o banco é o de mentira', async () => {
  const { abrirNavegador, abrirRota, subir } = await import('../comum/navegador.mjs');
  const repo = join(raiz, 'caminho'); mkdirSync(join(repo, 'testes'), { recursive: true });
  writeFileSync(join(repo, 'index.html'), '<h1></h1><script>fetch("https://x.supabase.co/rest/v1/itens").then(r => r.json()).then(l => { document.querySelector("h1").textContent = location.pathname + l.length; });</script>');
  writeFileSync(join(repo, 'testes/preparar.mjs'), readFileSync(join(BRAND, 'scripts/auditoria/apps/_exemplo/preparar.mjs'), 'utf8').replace('const TABELAS = {', 'const TABELAS = { itens: [1, 2],'));
  const app = { id: 'x', nome: 'X', repo, servir: '.', abertura: 'sistema', enderecos: 'caminho', preparar: 'testes/preparar.mjs', rotas: { rotas: [] } };
  const vivo = await subir(app), nav = await abrirNavegador();
  try { const { p } = await abrirRota(nav, app, vivo, { rota: '/arquivo/3' }); await p.waitForFunction(() => document.querySelector('h1').textContent); assert.equal(await p.textContent('h1'), '/arquivo/32'); } finally { await nav.close(); vivo.fechar(); }
});
