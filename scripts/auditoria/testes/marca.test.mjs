/* Cada regra do marca.mjs pega o errado e deixa passar o certo.
   node --test scripts/auditoria/testes/*.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { paresNaLuz, auditarMarca, resumirMarca, novosDeMarca, REGRAS } from '../marca.mjs';

/* o valor vem da biblioteca, como no auditor: o teste não quebra quando ele mudar */
const RAIO_P = readFileSync(new URL('../../../_biblioteca/fonte/10-tokens.css', import.meta.url), 'utf8').match(/--raio-p:\s*(\w+)/)[1];
const BIBLIOTECA = `:root{--tinta:#0B1210;--synapse:#CEDC00;--destaque:var(--synapse);--superficie:#FCFDFC;--miolo:#EFF3F1;--ritmo:#FF9B5E;--t-nota:12px;--t-micro:10px;--raio-g:22px;--r:7px;--pilula:999px;--r-chip:var(--pilula);--sombra:0 18px 48px rgba(0,0,0,.2);--f-solene:'NRO Serif',serif;--f-codigo:'IBM Plex Mono',monospace;--brilho:radial-gradient(red,blue)}
.botao{color:var(--tinta)} .botao.principal{background:var(--tinta)} .linha .nome{color:var(--tinta)}`;
function rodar(arquivos, extra = {}) {
  const repo = mkdtempSync(join(tmpdir(), 'auditoria-'));
  try {
    for (const [n, t] of Object.entries({ 'ui/nro-ui.css': BIBLIOTECA, ...arquivos })) { mkdirSync(dirname(join(repo, n)), { recursive: true }); writeFileSync(join(repo, n), t); }
    const app = { id: 'teste', nome: 'Teste', repo, estatico: { incluir: ['css', 'src', '*.js', '*.html'], ignorar: ['ui'], pecas: [], icones: ['icones.js'] }, biblioteca: ['ui/nro-ui.css'], bibliotecaAntiga: [], tokens: ['ui/nro-ui.css'], ...extra };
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
  ['M02', () => css('.a{font-size:11px}'), () => css('.ev .h{font-family:var(--f-codigo);font-size:11px}')],
  ['M03', () => css('.a{font-size:14.5px}'), () => css('.a{font-size:15px}')],
  ['M04', () => css('.a{border-radius:7px}'), () => css('.a{border-radius:var(--raio-g)} .n-retrato{border-radius:50%} .c{border-radius:0 var(--raio-m) var(--raio-m) 0} .d{border-radius:var(--raio-p,8px)}')],
  ['M04', () => css('.a{border-radius:var(--r)}'), () => css('.a{border-radius:var(--raio-p)}')],
  ['M04', () => css(`.a{border-radius:${RAIO_P}}`), () => css('.a{border-radius:0}')],
  ['M04', () => css('.botao-ic{border-radius:50%}'), () => css('.ponto{border-radius:50%} .spin{border-radius:50%}')],
  ['M27', () => css('.etapa{border-radius:var(--pilula)}'), () => css('.n-escolhas.varias label{border-radius:var(--pilula)}')],
  ['M27', () => css('.n-escolhas label{border-radius:var(--pilula)}'), () => css('.n-escolhas.varias>*,.n-escolha:has(input[type=checkbox]){border-radius:999px}')],
  ['M27', () => css('.a{border-radius:999px}'), () => css('.a{border-radius:var(--raio-p)}')],
  ['M27', () => css('.a{height:18px;border-radius:var(--raio-g)}'), () => css('.a{height:60px;border-radius:var(--raio-p)}')],
  ['M27', () => css('.x,.n-escolhas.varias>*{border-radius:var(--r-chip)}'), () => css('.n-escolhas.varias>*{border-radius:var(--r-chip)}')],
  ['M28', () => js('const a = `<header><span class="n-tag">Procedimento</span><h1>${t}</h1></header>`'), () => js('const a = `<header><h1>${t}</h1><span class="n-tag">Procedimento</span></header>`; const b = `<div class="chip"><h2>x</h2></div>`')],
  ['M28', () => css('.doc .eyebrow{background:var(--miolo)}'), () => css('.doc .eyebrow{color:var(--tinta);background:none}')],
  ['M05', () => css('.a{background:linear-gradient(red,blue)}'), () => css('.a{background:linear-gradient(var(--tinta) 0 0) 0/40% 100% no-repeat}')],
  ['M05', () => css('.a{background:linear-gradient(red,blue)} /* auditar: ok, tom próprio da tela */'), () => css('.a{background:repeating-linear-gradient(red,blue)} /* auditar: ok, a hachura: o que falta */')],
  ['M05', () => css('.a{background:var(--brilho)}'), () => css('.n-app::before{background:var(--brilho)}')],
  ['M06', () => css('.a{backdrop-filter:blur(8px)}'), () => css('.a{backdrop-filter:none}')],
  ['M07', () => css('.cartao{box-shadow:0 8px 20px rgba(var(--t),.2)}'), () => css('.faixa{box-shadow:-12px 0 0 var(--linha)} .janela{box-shadow:var(--sombra)} .cartao{box-shadow:0 0 0 1px var(--linha)} .cartao:hover{box-shadow:var(--sombra)}')],
  ['M08', () => css('.rotulo{text-transform:uppercase}'), () => css('.campo-codigo{text-transform:uppercase}')],
  ['M09', () => css('.item.on{background:var(--synapse)}'), () => css('.botao-confirma{background:var(--synapse)} .n-n{background:var(--destaque)} .etapa.agora::after{background:var(--destaque)}')],
  ['M10', () => css('.saudacao{font-family:var(--f-solene)}'), () => css('.saudacao{font-family:var(--f-titulo)}')],
  ['M10', () => js("el.style.font = `30px 'NRO Serif'`"), () => js("// NRO Serif só nas peças\nel.className = 'n-cab'")],
  ['M11', () => js('const a = `<svg viewBox="0 0 24 24"><path d="M1 1"/></svg>`'), () => js('const a = `<svg viewBox="0 0 ${w} ${h}"><path d="${d}"/></svg><svg viewBox="0 0 16 16">${m}</svg>`')],
  ['M11', () => tsx('export const A = () => <svg viewBox="0 0 24 24"><path d="M1 1"/></svg>;'), () => tsx('export const A = () => <Ic n="lixo" />;')],
  ['M35', () => js("x = UI.ic('nao-existe')"), () => js("x = UI.ic('excluir', 'p') + UI.ic(nome)")],
  ['M35', () => tsx('export const A = () => <Ic tam="p" n="nao-existe" />;'), () => tsx('export const A = () => <Ic className="a" n="excluir" />;')],
  ['M12', () => css('.minha-tela .botao{padding:20px}'), () => css('.minha-tela .botao{margin-left:auto} .minha-tela .nome{color:var(--tinta)}')],
  ['M13', () => js('const a = `<p style="margin-top:12px">x</p>`'), () => js('const a = `<i style="--v:40%"></i><i style="width:${p}%"></i>`')],
  ['M13', () => tsx("export const A = () => <p style={{ marginTop: 12 }}>x</p>;"), () => tsx("export const A = () => <p style={{ ['--v' as string]: v, left: pos.left }}>x</p>;")],
  ['M14', () => js("toast('Pronto 🎉')"), () => js("toast('Pronto ✓ →')")],
  ['M15', () => js("const a = nome + ' · ' + grupo"), () => js('// nome · grupo\nconst a = 1')],
  ['M15', () => tsx('export const A = () => <p>{a} · {b}</p>;'), () => tsx('export const A = () => <p>{a}, {b}</p>;')],
  ['M16', () => js('const a = `<p>Conta criada — entre agora</p>`'), () => js("const a = v || '—'; const b = '<td>—</td>'; const c = '10h – 12h'")],
  ['M16', () => js('const a = `<b>${x}</b> — ${y}`'), () => js('const a = `<b>${x}</b>, ${y}`')],
  ['M17', () => js("toast('Submeter nova revisão')"), () => js("toast('Enviar nova revisão'); from('tickets')")],
  ['M17', () => js("const a = '<h2>Pedir acesso</h2>'"), () => js("const a = '<h2>Solicitar acesso</h2>'; location.hash = '#/pedidos/novo'; function pedir(){} db.from('pedidos').select('pedido_id')")],
  ['M17', () => js("const a = `<p>${s.nome} está sem dono</p>`"), () => js("const a = `<p>${s.nome} está sem responsável</p>`; const b = s.dono?.nome")],
  ['M17', () => js("const a = '<button>Dar acesso</button>'"), () => js("const a = '<button>Conceder acesso</button><p>O portal pede a segunda etapa.</p>'")],
  ['M17', () => js("toast('Usuário apagado.')"), () => js("toast('Conta excluída.'); const a = '<label>Usuário do GitHub</label>'")],
  ['M33', () => js("const a = `<h2>O quadro de atividades</h2>`"), () => js("const a = `<h2>Quadro de atividades</h2>`; NRO.perguntar({ titulo:'Excluir o aviso?' }); const b = '<h2>A definir</h2>'")],
  ['M33', () => js("UI.secao({ titulo:'Que solicitação demora mais?' })"), () => js("UI.secao({ titulo:'Tempo por tipo de solicitação' })")],
  ['M33', () => tsx('export const A = () => <h1>Quem entra e quem sai</h1>;'), () => tsx('export const A = () => <h1>Entradas e saídas</h1>;')],
  ['M34', () => js("UI.vazio({ titulo:'Nada aqui', texto:'O que for atribuído a você aparece aqui.' })"), () => js("UI.vazio({ titulo:'Nenhuma atividade aberta.', acaoHtml:b }); UI.vazio({ titulo:'A agenda não carregou', texto:'Confira a conexão.' }); UI.vazio({ titulo:'Edital não encontrado.', texto:'O link pode estar errado.' })")],
  ['M18', () => css(".a{font-family:'Archivo',sans-serif}"), () => css('.a{font-family:var(--f-titulo)}')],
  ['M19', () => css('.a{text-align:center}'), () => css('.a{text-align:left}')],
  ['M20', () => css('.a{transition:opacity .5s}'), () => css('.a{transition:opacity 200ms ease 1s}')],
  ['M21', () => css(".data{font-family:var(--fm,'IBM Plex Mono')}"), () => css(".protocolo{font-family:var(--fm,'IBM Plex Mono')}")],
  ['M22', () => js('const a = `<svg class="n-pulso"></svg>`'), () => js("const a = 'Sem impulso'; /* o n-pulso saiu */ const b = `<i class=\"tom-impulso\"></i>`")],
  ['M22', () => js('const a = UI.pulso(3)'), () => js('const a = UI.riscos([1, 2])')],
  ['M22', () => css('.n-pulso{height:20px}'), () => css('.tom-impulso{color:var(--tinta)}')],
  ['M23', () => js('const a = `<section class="n-widget"><p>x</p>${b ? `<div class="n-superficie">y</div>` : ""}</section>`'), () => js('const a = `<section class="n-widget"><div class="miolo">x</div></section><section class="n-superficie">y</section>`')],
  ['M23', () => css('.n-widget .cartao{background:var(--superficie)}'), () => css('.cartao{background:var(--superficie)} .n-widget .cartao{background:var(--miolo)}')],
  ['M26', () => css('.chama svg{color:var(--ritmo)}'), () => css('.chama svg{color:var(--tt)} .cal-lab{--cc:var(--ritmo)} .serie i{background:var(--ritmo)}')],
  ['M26', () => js('const a = `<b style="color:var(--ritmo)">x</b>`'), () => js('const a = `<b class="tom-ritmo" style="--cc:var(--ritmo)">x</b>`')],
];
for (const [i, [regra, errado, certo]] of CASOS.entries()) test(`${regra} (${i + 1}): ${REGRAS[regra][2]}`, () => {
  assert.ok(errado().includes(regra), `devia apontar ${regra}: ${errado()}`);
  assert.ok(!certo().includes(regra), `não devia apontar ${regra}`);
});

/* as que só se veem na tela aberta estão em navegador.test.mjs */
test('toda regra tem caso', () => assert.deepEqual(Object.keys(REGRAS).filter(k => !['M00', 'M29'].includes(k) && REGRAS[k][4] !== 'tela' && !CASOS.some(c => c[0] === k)), []));
test('style={{…} as T} termina onde o objeto termina', () => {
  assert.deepEqual(tsx("export const A = () => <i style={{ '--p': `${v}%` } as CSSProperties} />;\nconst b = { role: 'img', x: { y: 1 }};"), []);
});
test('M17: a palavra que só vale num sistema não é acusada nos outros', () => {
  const texto = { 'x.js': "const a = '<b>Nova tarefa</b>'" };
  assert.deepEqual(rodar(texto, { id: 'membro' }).regras, ['M17']);
  assert.deepEqual(rodar(texto, { id: 'projects' }).regras, []);
});
test('M17: no cofre, usuário é o nome de entrar', () => {
  assert.deepEqual(rodar({ 'mod-cofre.js': "const a = '<b>Usuário copiado.</b>'" }).regras, []);
});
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

test('tela lida de longe: a letra e o raio em rem acompanham a TV, e o mínimo continua valendo', () => {
  const tv = t => rodar({ 'tv.css': t, 'index.html': '' }, { estatico: { incluir: ['*.css'], ignorar: ['ui'], pecas: [], icones: ['icones.js'], deLonge: ['tv.css'] } }).regras;
  assert.deepEqual(tv('.a{font-size:7.6rem;border-radius:1rem} .b{font-size:clamp(28px,4vw,52px)}'), []);
  assert.deepEqual(tv('.a{font-size:10px} .b{border-radius:7px}'), ['M02', 'M04']);
  assert.deepEqual(css('.a{font-size:7.6rem;border-radius:1rem}'), ['M03', 'M04']);
});
test('M29: a cor de texto da luz é medida contra o verde e contra o fundo dela', () => {
  const luz = erro => `:root{--axon:#00594F} .luz{--fundo:var(--axon);--miolo:rgba(255,255,255,.1);--tinta:#FFFFFF;--erro:${erro};--erro-fundo:rgba(255,255,255,.1)}`;
  assert.deepEqual(paresNaLuz(luz('#B3231A')).map(x => [x.token, x.mal.length]), [['--erro', 3]]);
  assert.deepEqual(paresNaLuz(luz('#FFC2BC')).map(x => x.mal.map(m => m.em)), [['--miolo', '--erro-fundo']]);
  assert.deepEqual(paresNaLuz(luz('#FFD0CB')), []);
});
