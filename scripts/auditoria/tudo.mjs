#!/usr/bin/env node
/* Roda os três auditores, um navegador por vez, e escreve um relatório só:
   nota por critério e a lista do que consertar primeiro.

     node tudo.mjs --app membro                         o relatório na tela
     node tudo.mjs --app membro --app projects --sair pasta/base-2026-12-25
                                                        grava .json e .md
     node tudo.mjs --app membro --base ultima           só falha no que é novo
     --todas        todas as telas; sem isto, só as principais, em cerca de um minuto por auditor
     --so marca,acesso   roda só estes
     --rotas /,/caixa    só estas telas (e as janelas que abrem nelas)
     --raiz pasta        lê o app de outra pasta; com mais de um, --raiz membro=pasta
     --capturas pasta    guarda a imagem de cada tela conferida
     --json         o resultado em JSON, no lugar do relatório

   Sai com 1 quando há falha (ou falha nova, com --base). */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { argumentos, br, GRAVIDADES, json, lerApp, lerBase, lista, plural, ROTULO, sair, terminar } from './comum/base.mjs';
import { auditarMarca, auditarTelas, novosDeMarca, REGRAS, resumirMarca } from './marca.mjs';
import { agrupar, auditarAcesso, novosDeAcesso, resumirAcesso, VERIFICACOES } from './acesso.mjs';
import { auditarCarga, MEDIDAS, novosDeCarga, resumirCarga } from './carga.mjs';

const op = argumentos(process.argv.slice(2), ['app', 'base', 'sair', 'so', 'rotas', 'raiz', 'capturas']);
if (!op.app) sair('diga qual app: --app membro (pode repetir)');
const quais = op.so ? lista(op.so) : ['marca', 'acesso', 'carga'], rotas = lista(op.rotas);
const raizes = Object.fromEntries(lista(op.raiz).map(x => x.includes('=') ? x.split(/=(.*)/).slice(0, 2) : ['*', x]));
if (op.capturas) mkdirSync(op.capturas, { recursive: true });
const avisar = t => console.error(t);

/* Cada desvio vira uma linha de mesmo formato, venha de onde vier:
   alcance = parte das telas (ou dos arquivos) em que aparece. */
const deMarca = (rel, achados) => Object.keys(REGRAS).flatMap(k => {
  const l = achados.filter(a => a.regra === k); if (!l.length) return [];
  const onde = new Set(l.map(a => a.arquivo)), tela = l[0].linha === 0, total = tela ? rel.telas : rel.arquivos;
  return [{ auditor: 'marca', codigo: k, gravidade: REGRAS[k][1], o: REGRAS[k][2], como: REGRAS[k][3], n: l.length, em: Math.min(onde.size, total), total, de: tela ? 'telas' : 'arquivos', exemplo: `${l[0].arquivo}${l[0].linha ? `:${l[0].linha}` : ''}  ${l[0].trecho.slice(0, 80)}` }];
});
const deAcesso = (rel, achados) => Object.keys(VERIFICACOES).flatMap(k => GRAVIDADES.flatMap(grav => {
  /* a mesma verificação pode ter falhas de peso diferente: uma linha para cada */
  const l = achados.filter(a => a.codigo === k && a.gravidade === grav); if (!l.length) return [];
  const telas = new Set(l.map(a => `${a.rota}|${a.vista}|${a.tema}`)), g = agrupar(l)[0];
  return [{ auditor: 'acesso', codigo: k, gravidade: grav, o: VERIFICACOES[k][2], como: VERIFICACOES[k][3], n: l.reduce((s, a) => s + a.n, 0), em: Math.min(telas.size, rel.telas), total: rel.telas, de: 'telas', exemplo: `${g.rotas[0]}  ${g.alvo || g.detalhe || ''}${k === 'A02' ? `  ${g.detalhe}` : k === 'A15' || k === 'A01' ? `  ${g.detalhe}` : ''}`.slice(0, 170) }];
}));
const deCarga = (rel, achados) => Object.keys(MEDIDAS).flatMap(k => {
  const l = achados.filter(a => a.codigo === k); if (!l.length) return [];
  const pior = [...l].sort((a, b) => b.valor / (b.limite || 1) - a.valor / (a.limite || 1))[0], [, , o, u, como] = MEDIDAS[k], v = x => `${br(x, x % 1 ? (u ? 1 : 3) : 0)}${u ? ` ${u}` : ''}`;
  return [{ auditor: 'carga', codigo: k, gravidade: GRAVIDADES.find(g => l.some(a => a.gravidade === g)), o: `acima do orçamento: ${o}`, como, n: l.length, em: l.length, total: k === 'C11' ? Object.keys(rel.modulos).length : rel.telas.length, de: k === 'C11' ? 'módulos' : 'telas', exemplo: `${pior.rota}  ${v(pior.valor)} para ${v(pior.limite)}` }];
});

const apps = {}, textos = []; let falhas = 0;
for (const nome of [].concat(op.app)) {
  const app = lerApp(nome, raizes[nome] || raizes['*']), sai = apps[nome] = {}, itens = [], ops = { rotas, todas: op.todas, capturas: op.capturas };
  const conta = (rot, n, t) => { if (n % 10 === 0 || n === t) avisar(`  ${nome}, ${rot}: ${n} de ${t}`); };
  if (quais.includes('marca')) {
    avisar(`${app.nome}: marca`);
    const r = auditarMarca(app); if (app.rotas) await auditarTelas(app, r, { ...ops, aoMedir: (n, t) => conta('telas da marca', n, t) });
    const rel = sai.marca = resumirMarca(app, r), novos = novosDeMarca(r.achados, lerBase(op.base, nome, 'marca'));
    falhas += novos.filter(a => REGRAS[a.regra][1] !== 'sugestao').length; itens.push(...deMarca(rel, novos));
  }
  if (quais.includes('acesso') && app.rotas) {
    avisar(`${app.nome}: acesso`);
    const r = await auditarAcesso(app, { ...ops, aoMedir: (n, t) => conta('acesso', n, t) });
    const rel = sai.acesso = resumirAcesso(app, r), novos = novosDeAcesso(r.achados, lerBase(op.base, nome, 'acesso'));
    falhas += novos.filter(a => a.gravidade !== 'sugestao').length; itens.push(...deAcesso(rel, novos));
  }
  if (quais.includes('carga') && app.orcamento) {
    avisar(`${app.nome}: carga`);
    const r = await auditarCarga(app, { ...ops, aoMedir: t => avisar(`  ${nome}, carga: ${t.rota}`) });
    const rel = sai.carga = resumirCarga(app, r), novos = novosDeCarga(app, rel.achados, lerBase(op.base, nome, 'carga'));
    falhas += novos.filter(a => a.gravidade !== 'sugestao').length; itens.push(...deCarga(rel, novos));
  }
  /* primeiro o que impede; dentro de cada gravidade, o que aparece em mais lugares */
  itens.sort((a, b) => GRAVIDADES.indexOf(a.gravidade) - GRAVIDADES.indexOf(b.gravidade) || b.em / b.total - a.em / a.total || b.n - a.n);
  textos.push(relatorio(app, sai, itens));
}

const cabeca = `# Auditoria das interfaces\n\nMedida em ${new Date().toISOString().slice(0, 10)} por \`scripts/auditoria/tudo.mjs\`. A nota vai de 0 a 10 e é a parte do que foi conferido que está certa: 10 quer dizer nenhum desvio que peça correção.${op.todas ? '' : ' Só as telas principais; `--todas` abre todas.'}${op.base ? ' As listas trazem só o que é novo em relação à linha de base.' : ''}\n`;
const md = [cabeca, ...textos].join('\n'), dados = { em: new Date().toISOString(), ...(op.todas ? { todas: true } : {}), apps };
if (op.sair) {
  const f = resolve(op.sair); mkdirSync(dirname(f), { recursive: true });
  writeFileSync(`${f}.json`, emLinhas(dados) + '\n'); writeFileSync(`${f}.md`, md);
  json(`${f}.json`); avisar(`\n${f}.json\n${f}.md`);
}
if (op.json) console.log(JSON.stringify(dados, null, 1)); else if (!op.sair) console.log(md);
avisar(falhas ? `\n${plural(falhas, 'falha', 'falhas')}${op.base ? ' além da linha de base' : ''}` : `\nnada ${op.base ? 'novo ' : ''}que impeça ou peça correção`);
terminar(falhas);

/* ---------------- o relatório ---------------- */
function relatorio(app, r, itens) {
  const cel = t => String(t).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim(), cod = t => `\`${cel(t).replace(/`/g, "'")}\``;
  const l = [`## ${app.nome}\n`, `Commit \`${(r.marca || r.acesso || r.carga).commit || 'cópia sem git'}\`.\n`];
  const criterios = [['Marca', r.marca, 'usos conferidos'], ['Acesso', r.acesso, 'telas'], ['Carga', r.carga, 'medidas']].filter(x => x[1]);
  l.push('| Critério | Nota | Fora | Conferido |', '|---|---:|---:|---:|');
  for (const [a, rel, un] of criterios) for (const [g, n] of Object.entries(rel.notas)) l.push(`| ${a}: ${g.toLowerCase()} | ${br(n.nota, 1)} | ${br(n.fora)} | ${br(n.usos)} ${un} |`);
  l.push('');
  if (r.marca) l.push(`Marca: ${plural(r.marca.arquivos, 'arquivo', 'arquivos')}${r.marca.telas ? ` e ${plural(r.marca.telas, 'tela aberta', 'telas abertas')}` : ''}, ${plural(r.marca.total, 'desvio', 'desvios')}, ${plural(r.marca.excecoes.com, 'exceção com motivo', 'exceções com motivo')}.\n`);
  const nao = [...(r.marca?.telasQueFalharam || []), ...(r.acesso?.janelas || []).filter(j => !j.conferida).map(j => `janela ${j.nome}: ${j.motivo}`), ...(r.acesso?.pinturasSemDesenho ? [`${r.acesso.pinturasSemDesenho} pinturas que não desenharam em 8 s: o texto foi medido sobre o degradê do CSS`] : [])];
  if (nao.length) l.push('Não conferido:\n', ...nao.map(x => `- ${x}`), '');
  l.push('### O que mais atrapalha\n');
  if (!itens.length) l.push('Nada a corrigir.\n');
  else {
    l.push('Primeiro o que impede uma tela de subir; dentro de cada gravidade, o que aparece em mais lugares.\n', '| | Desvio | Gravidade | Alcance | Vezes | Exemplo | Como corrigir |', '|---:|---|---|---:|---:|---|---|');
    itens.forEach((x, i) => l.push(`| ${i + 1} | ${x.codigo} ${cel(x.o)} | ${ROTULO[x.gravidade]} | ${br(x.em)} de ${br(x.total)} ${x.de} | ${br(x.n)} | ${cod(x.exemplo)} | ${cel(x.como)} |`)); l.push('');
  }
  if (r.carga) {
    const cols = [['total_kb', 'Total, KB'], ['js_kb', 'JS'], ['css_kb', 'CSS'], ['fontes_kb', 'Fontes'], ['imagens_kb', 'Imagens'], ['pedidos', 'Pedidos'], ['bloqueio_ms', 'Trava, ms'], ['lcp_ms', 'LCP, ms'], ['cls', 'CLS']], o = r.carga.orcamento;
    l.push('### Peso e tempo por tela\n', `Celular, ${r.carga.condicoes.rede.nome} (${br(r.carga.condicoes.rede.baixa_kbps)} kbps, ${r.carga.condicoes.rede.latencia_ms} ms), processador ${r.carga.condicoes.cpu} vezes mais lento, sem nada guardado.\n`, `| Tela | ${cols.map(c => c[1]).join(' | ')} |`, `|---|${cols.map(() => '---:').join('|')}|`, `| Orçamento | ${cols.map(([k]) => br(o[k], k === 'cls' ? 1 : 0)).join(' | ')} |`);
    for (const t of r.carga.telas) l.push(`| \`${t.rota}\` | ${cols.map(([k]) => t[k] === undefined ? '' : br(t[k], k === 'cls' ? 3 : 0)).join(' | ')} |`);
    const pri = r.carga.telas[0];
    if (pri) l.push('', `### O que \`${pri.rota}\` baixa na primeira carga\n`, '| Arquivo | Tipo | KB |', '|---|---|---:|', ...pri.arquivos.slice(0, 25).map(a => `| \`${a.nome}\` | ${a.tipo} | ${br(a.kb, 1)} |`), ...(pri.arquivos.length > 25 ? [`| mais ${pri.arquivos.length - 25} arquivos | | ${br(pri.arquivos.slice(25).reduce((s, a) => s + a.kb, 0), 1)} |`] : []));
    l.push('');
  }
  if (r.marca) {
    const p = Object.entries(r.marca.porArquivo).map(([a, x]) => [a, Object.values(x).reduce((s, n) => s + n, 0)]).sort((a, b) => b[1] - a[1]).slice(0, 10);
    if (p.length) l.push('### Onde a marca mais desvia\n', '| Arquivo | Desvios |', '|---|---:|', ...p.map(([a, n]) => `| \`${a}\` | ${br(n)} |`), '');
  }
  return l.join('\n');
}
/** JSON com quebra até o nível do auditor e do seu conteúdo: um diff legível sem duas mil linhas de chave. */
function emLinhas(v, nivel = 0) {
  if (nivel >= 5 || !v || typeof v !== 'object') return JSON.stringify(v);
  const p = Object.entries(v); if (!p.length) return JSON.stringify(v);
  const lado = ' '.repeat(nivel + 1), l = Array.isArray(v);
  return `${l ? '[' : '{'}\n${p.map(([k, x]) => `${lado}${l ? '' : `${JSON.stringify(k)}: `}${nivel >= 3 && !l && k === 'chaves' ? JSON.stringify(x) : emLinhas(x, nivel + 1)}`).join(',\n')}\n${' '.repeat(nivel)}${l ? ']' : '}'}`;
}
