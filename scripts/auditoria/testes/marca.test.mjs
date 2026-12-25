/* Cada regra do marca.mjs pega o errado e deixa passar o certo.
   node --test scripts/auditoria/testes/*.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { auditarMarca, resumirMarca, novosDeMarca, REGRAS } from '../marca.mjs';

const BIBLIOTECA = `:root{--tinta:#0B1210;--synapse:#CEDC00;--t-nota:12px;--t-micro:10px;--raio:4px;--r:18px;--sombra:0 18px 48px rgba(0,0,0,.2);--f-humano:'NRO Serif',serif}
.botao{color:var(--tinta)} .botao.principal{background:var(--tinta)} .linha .nome{color:var(--tinta)}`;
function rodar(arquivos) {
  const repo = mkdtempSync(join(tmpdir(), 'auditoria-'));
  try {
    for (const [n, t] of Object.entries({ 'ui/nro-ui.css': BIBLIOTECA, ...arquivos })) { mkdirSync(dirname(join(repo, n)), { recursive: true }); writeFileSync(join(repo, n), t); }
    const app = { id: 'teste', nome: 'Teste', repo, estatico: { incluir: ['css', 'src', '*.js', '*.html'], ignorar: ['ui'], pecas: [], icones: ['icones.js'] }, biblioteca: ['ui/nro-ui.css'], bibliotecaAntiga: [], tokens: ['ui/nro-ui.css'] };
    const r = auditarMarca(app);
    return { ...r, app, regras: [...new Set(r.achados.map(a => a.regra))].sort() };
  } finally { rmSync(repo, { recursive: true }); }
}
const css = t => rodar({ 'css/x.css': t }).regras;
const js = t => rodar({ 'x.js': t }).regras;
const tsx = t => rodar({ 'src/x.tsx': t }).regras;

const CASOS = [
  ['M01', () => css('.a{color:#123456}'), () => css('.a{color:var(--tinta);background:transparent}')],
  ['M01', () => css('.a{border:1px solid rgba(0,0,0,.2)}'), () => css('.a{border:1px solid rgba(var(--tom),.2)}')],
  ['M01', () => css('.a{color:white}'), () => css('.a{color:var(--white);background:url(red.png)}')],
  ['M01', () => js("el.style.color = '#FF2A1F'"), () => js("location.hash = '#/acessos'; $('#abc').focus()")],
  ['M02', () => css('.a{font-size:11.5px}'), () => css('.a{font-size:12px}')],
  ['M02', () => css('.a{font-size:var(--t-micro)}'), () => css('.a{font-size:var(--t-nota)}')],
  ['M02', () => css('.a{font:600 10px/1.2 var(--f-titulo)}'), () => css('.a{font:600 13px/1.2 var(--f-titulo)}')],
  ['M03', () => css('.a{font-size:14.5px}'), () => css('.a{font-size:15px}')],
  ['M04', () => css('.a{border-radius:999px}'), () => css('.a{border-radius:var(--raio)} .b{border-radius:50%} .c{border-radius:0 4px 4px 0}')],
  ['M04', () => css('.a{border-radius:var(--r)}'), () => css('.a{border-radius:6px}')],
  ['M05', () => css('.a{background:linear-gradient(red,blue)}'), () => css('.a{background:var(--folha)}')],
  ['M06', () => css('.a{backdrop-filter:blur(8px)}'), () => css('.a{backdrop-filter:none}')],
  ['M07', () => css('.cartao{box-shadow:0 8px 20px rgba(var(--t),.2)}'), () => css('.faixa{box-shadow:-12px 0 0 var(--linha)} .janela{box-shadow:var(--sombra)} .cartao{box-shadow:0 0 0 1px var(--linha)} .cartao:hover{box-shadow:var(--sombra)}')],
  ['M08', () => css('.rotulo{text-transform:uppercase}'), () => css('.campo-codigo{text-transform:uppercase}')],
  ['M09', () => css('.item.on{background:var(--synapse)}'), () => css('.botao-confirma{background:var(--synapse)}')],
  ['M10', () => css('.tabela th{font-family:var(--f-humano)}'), () => css('.saudacao{font-family:var(--f-humano)}')],
  ['M11', () => js('const a = `<svg viewBox="0 0 24 24"><path d="M1 1"/></svg>`'), () => js('const a = `<svg viewBox="0 0 ${w} ${h}"><path d="${d}"/></svg>`')],
  ['M11', () => tsx('export const A = () => <svg viewBox="0 0 24 24"><path d="M1 1"/></svg>;'), () => tsx('export const A = () => <Ic n="lixo" />;')],
  ['M12', () => css('.minha-tela .botao{padding:20px}'), () => css('.minha-tela .botao{margin-left:auto} .minha-tela .nome{color:var(--tinta)}')],
  ['M13', () => js('const a = `<p style="margin-top:12px">x</p>`'), () => js('const a = `<i style="--v:40%"></i><i style="width:${p}%"></i>`')],
  ['M13', () => tsx("export const A = () => <p style={{ marginTop: 12 }}>x</p>;"), () => tsx("export const A = () => <p style={{ ['--v' as string]: v, left: pos.left }}>x</p>;")],
  ['M14', () => js("toast('Pronto 🎉')"), () => js("toast('Pronto ✓ →')")],
  ['M15', () => js("const a = nome + ' · ' + grupo"), () => js('// nome · grupo\nconst a = 1')],
  ['M15', () => tsx('export const A = () => <p>{a} · {b}</p>;'), () => tsx('export const A = () => <p>{a}, {b}</p>;')],
  ['M16', () => js('const a = `<p>Conta criada — entre agora</p>`'), () => js("const a = v || '—'; const b = '<td>—</td>'; const c = '10h – 12h'")],
  ['M16', () => js('const a = `<b>${x}</b> — ${y}`'), () => js('const a = `<b>${x}</b>, ${y}`')],
  ['M17', () => js("toast('Submeter nova revisão')"), () => js("toast('Enviar nova revisão'); from('tickets')")],
  ['M18', () => css(".a{font-family:'Archivo',sans-serif}"), () => css('.a{font-family:var(--f-titulo)}')],
  ['M19', () => css('.a{text-align:center}'), () => css('.a{text-align:left}')],
  ['M20', () => css('.a{transition:opacity .5s}'), () => css('.a{transition:opacity 200ms ease 1s}')],
  ['M21', () => css(".data{font-family:var(--fm,'IBM Plex Mono')}"), () => css(".protocolo{font-family:var(--fm,'IBM Plex Mono')}")],
];
for (const [i, [regra, errado, certo]] of CASOS.entries()) test(`${regra} (${i + 1}): ${REGRAS[regra][2]}`, () => {
  assert.ok(errado().includes(regra), `devia apontar ${regra}: ${errado()}`);
  assert.ok(!certo().includes(regra), `não devia apontar ${regra}`);
});

test('toda regra tem caso', () => assert.deepEqual(Object.keys(REGRAS).filter(k => k !== 'M00' && !CASOS.some(c => c[0] === k)), []));
test('a exceção com motivo cala; sem motivo, vira M00', () => {
  assert.deepEqual(css('.a{color:#123456} /* auditar: ok, cor do mapa oficial */'), []);
  assert.deepEqual(css('.a{color:#123456} /* auditar: ok */'), ['M00', 'M01']);
});
test('a posição é a do arquivo, mesmo dentro de template', () => {
  const r = rodar({ 'x.js': "const a = 1;\nconst b = `<div>\n  ${c ? `<p style=\"color:#123456\">x</p>` : ''}\n</div>`;" });
  assert.deepEqual(r.achados.map(a => [a.regra, a.linha]), [['M01', 3], ['M13', 3]]);
});
test('a linha de base cala o antigo, aponta o novo e aceita mudança de arquivo', () => {
  const antes = rodar({ 'css/x.css': '.a{color:#123456}' }), base = resumirMarca({ ...antes.app, repo: '/' }, antes);
  const mudou = rodar({ 'css/y.css': '\n\n.a{color:#123456}' });
  assert.equal(novosDeMarca(mudou.achados, base).length, 0);
  const mais = rodar({ 'css/x.css': '.a{color:#123456}', 'css/z.css': '.a{color:#123456}\n.b{color:#654321}' });
  assert.deepEqual(novosDeMarca(mais.achados, base).map(a => `${a.arquivo}:${a.linha}`), ['css/z.css:1', 'css/z.css:2']);
});
