#!/usr/bin/env node
/* ============================================================
   gerar.mjs · monta os ícones a partir dos SVG

   svg/*.svg e svg/estado/{16,20}/*.svg são a fonte. Daqui saem
   icones.js, icones.mjs, icones.d.ts, icones.d.mts e ../react/nomes.d.ts. Não edite os
   gerados: mude o SVG ou o apelidos.json e rode de novo.

     node _biblioteca/icones/gerar.mjs            escreve
     node _biblioteca/icones/gerar.mjs --check    só confere (sai 1)
   ============================================================ */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url)), LIMITE = 30 * 1024;
const ESTADOS = ['rascunho', 'aberto', 'andamento1', 'andamento2', 'andamento3', 'espera', 'aprovado', 'recusado', 'cancelado', 'vencido'];
const TRILHO = ['inicio', 'caixa', 'agenda', 'atividades', 'pedidos', 'pessoas', 'acessos', 'recursos', 'projetos', 'gestao'];
const erros = [], falha = m => erros.push(m);

/* ---------- lê e confere a regra de traço ---------- */
const REGRA = { fill:'none', stroke:'currentColor', 'stroke-width':'1.5', 'stroke-linecap':'butt', 'stroke-linejoin':'miter' };
function ler(pasta, lado) {
  return Object.fromEntries(readdirSync(join(aqui, 'svg', pasta)).filter(f => f.endsWith('.svg')).sort().map(f => {
    const onde = join('svg', pasta, f), txt = readFileSync(join(aqui, onde), 'utf8'), m = txt.match(/<svg([^>]*)>([\s\S]*)<\/svg>/);
    if (!m) { falha(`${onde}: não é um SVG`); return [f, '']; }
    const at = n => m[1].match(new RegExp(`\\s${n}="([^"]*)"`))?.[1];
    if (at('viewBox') !== `0 0 ${lado} ${lado}`) falha(`${onde}: viewBox deve ser 0 0 ${lado} ${lado}`);
    for (const [n, v] of Object.entries(REGRA)) if (at(n) !== v) falha(`${onde}: ${n} deve ser "${v}"`);
    const miolo = m[2].replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').trim();
    if (/<(?!\/?(path|circle|rect|g)\b)/.test(miolo)) falha(`${onde}: use só path, circle, rect e g`);
    if (/\b(style|class|id|transform)=/.test(miolo) || /#[0-9a-f]{3,}|rgb/i.test(miolo)) falha(`${onde}: sem estilo, classe, id, transformação nem cor fixa`);
    if (lado === 24 && /\b(fill|stroke[\w-]*)=/.test(miolo)) falha(`${onde}: o traço é um só, sem preenchimento`);
    return [f.slice(0, -4), miolo];
  }));
}
const icones = ler('', 24), e16 = ler('estado/16', 16), e20 = ler('estado/20', 20);
for (const n of Object.keys(icones)) if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n)) falha(`${n}: nome em minúsculas, sem acento, com hífen`);
for (const n of TRILHO) if (!icones[n]) falha(`falta o espaço ${n}`);
for (const [l, e] of [[16, e16], [20, e20]]) if (Object.keys(e).sort().join() !== [...ESTADOS].sort().join()) falha(`svg/estado/${l}: esperava ${ESTADOS.join(', ')}`);

/* ---------- apelidos ---------- */
const secoes = JSON.parse(readFileSync(join(aqui, 'apelidos.json'), 'utf8')), apelidos = {};
for (const [s, mapa] of Object.entries(secoes)) if (typeof mapa === 'object') for (const [de, para] of Object.entries(mapa)) if (!icones[para]) falha(`apelidos.json, ${s}: "${de}" aponta para "${para}", que não existe`);
for (const s of ['biblioteca', 'portal', 'tour', 'labbio', 'projects']) for (const [de, para] of Object.entries(secoes[s])) {
  if (icones[de]) { if (de !== para && s !== 'projects') falha(`apelidos.json, ${s}: "${de}" já é um ícone e não pode virar "${para}"`); continue; }
  if (apelidos[de] && apelidos[de] !== para) { falha(`apelidos.json: "${de}" tem dois destinos, ${apelidos[de]} e ${para}`); continue; }
  apelidos[de] = para;
}

/* ---------- escreve ---------- */
const chave = n => /^[a-z]\w*$/i.test(n) ? n : `'${n}'`;
const objeto = (o, r = '    ') => `{\n${Object.entries(o).map(([k, v]) => `${r}${chave(k)}:'${v}'`).join(',\n')}\n${r.slice(2)}}`;
const ordem = [...TRILHO.filter(n => icones[n]), ...Object.keys(icones).filter(n => !TRILHO.includes(n))];
const naOrdem = (o, l) => Object.fromEntries(l.filter(n => o[n]).map(n => [n, o[n]]));
const AVISO = 'Gerado por _biblioteca/icones/gerar.mjs a partir de svg/. Não edite aqui.';
const js = `/* NRO · Ícones. ${AVISO}
   ${ordem.length} ícones de 24 e ${ESTADOS.length} marcas de estado de 16 e 20. Parte do traço vem do Lucide (ISC) e do Feather (MIT): LICENCA.md.
     ic('caixa')   ic('caixa', { tamanho:24, titulo:'Caixa', classe:'g' })   ic('caixa', 'g')
     estadoIcone('aprovado')   estadoIcone('espera', { tamanho:20, titulo:'Em espera' }) */
(function (raiz) {
  'use strict';
  var I = ${objeto(naOrdem(icones, ordem))};
  var E = ${objeto(naOrdem(e16, ESTADOS))};
  var G = ${objeto(naOrdem(e20, ESTADOS))};
  E.andamento = E.andamento2; G.andamento = G.andamento2;
  /* os nomes de antes, cada um no desenho novo */
  var A = {};
  '${Object.entries(apelidos).map(([a, b]) => `${a}:${b}`).join(' ')}'
    .split(' ').forEach(function (p) { p = p.split(':'); A[p[0]] = p[1]; I[p[0]] = I[p[1]]; });

  var faltou = {}, tem = function (o, n) { return Object.prototype.hasOwnProperty.call(o, n); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function miolo(o, nome) {
    if (tem(o, nome)) return o[nome];
    if (nome && !faltou[nome] && raiz.console) { faltou[nome] = 1; console.warn('Ícone sem desenho: ' + nome); }
    return '';
  }
  /* sem tamanho, vale o do CSS da página (e o do atributo, se não houver CSS) */
  function svg(d, lado, padrao, classe, traco, op) {
    var t = Number(op.tamanho) || 0, l = t || padrao;
    return '<svg class="' + classe + (op.classe ? ' ' + esc(op.classe) : '') + '" width="' + l + '" height="' + l + '"' + (t ? ' style="width:' + t + 'px;height:' + t + 'px"' : '') +
      ' viewBox="0 0 ' + lado + ' ' + lado + '"' + traco + (op.titulo ? ' role="img"><title>' + esc(op.titulo) + '</title>' : ' aria-hidden="true" focusable="false">') + d + '</svg>';
  }
  function ic(nome, op) {
    op = typeof op === 'string' ? { classe:op } : op || {};
    return svg(miolo(I, nome), 24, 20, 'ic', ' fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="butt" stroke-linejoin="miter"', op);
  }
  function estadoIcone(nome, op) {
    op = op || {};
    var g = op.tamanho >= 20;
    return svg(miolo(g ? G : E, nome), g ? 20 : 16, 16, 'ic-estado', ' fill="none"', op);
  }
  var api = { NRO_ICONES:I, NRO_ESTADOS:E, NRO_ESTADOS_20:G, NRO_APELIDOS:A, ic:ic, estadoIcone:estadoIcone };
  for (var k in api) raiz[k] = api[k];
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
`;
const nomes = ['NRO_ICONES', 'NRO_ESTADOS', 'NRO_ESTADOS_20', 'NRO_APELIDOS', 'ic', 'estadoIcone'];
const mjs = `/* ${AVISO} O mesmo icones.js, com nome para importar. */
import './icones.js';
export const { ${nomes.join(', ')} } = globalThis;
`;
const uniao = l => l.map(n => `'${n}'`).join(' | ');
const dts = `/* ${AVISO} */
export type NomeIcone =
  ${ordem.reduce((a, n) => { const u = a.at(-1); (u && u.join(' | ').length + n.length < 150) ? u.push(`'${n}'`) : a.push([`'${n}'`]); return a; }, []).map(l => l.join(' | ')).join('\n  | ')};
export type ApelidoIcone = ${uniao(Object.keys(apelidos))};
export type NomeEstado = ${uniao([...ESTADOS, 'andamento'])};
export interface OpcoesIcone {
  /** Lado em px. Sem ele, vale o CSS da página (20 px nos ícones e 16 px nos estados, se não houver). */
  tamanho?: number;
  /** Nome acessível. Sem ele, o ícone é decorativo e o leitor de tela o pula. */
  titulo?: string;
  classe?: string;
}
export type FazIcone = (nome: NomeIcone | ApelidoIcone, opcoes?: OpcoesIcone | string) => string;
export type FazEstado = (nome: NomeEstado, opcoes?: OpcoesIcone) => string;
declare global {
  /** nome → miolo do SVG, em viewBox 0 0 24 24 */
  var NRO_ICONES: Record<NomeIcone | ApelidoIcone, string>;
  /** nome → miolo do SVG, em viewBox 0 0 16 16 */
  var NRO_ESTADOS: Record<NomeEstado, string>;
  /** nome → miolo do SVG, em viewBox 0 0 20 20 */
  var NRO_ESTADOS_20: Record<NomeEstado, string>;
  var NRO_APELIDOS: Record<ApelidoIcone, NomeIcone>;
  var ic: FazIcone;
  var estadoIcone: FazEstado;
}
`;
const dmts = `/* ${AVISO} */
import type { ApelidoIcone, FazEstado, FazIcone, NomeEstado, NomeIcone } from './icones.js';
export type * from './icones.js';
export const NRO_ICONES: Record<NomeIcone | ApelidoIcone, string>;
export const NRO_ESTADOS: Record<NomeEstado, string>;
export const NRO_ESTADOS_20: Record<NomeEstado, string>;
export const NRO_APELIDOS: Record<ApelidoIcone, NomeIcone>;
export const ic: FazIcone;
export const estadoIcone: FazEstado;
`;
if (Buffer.byteLength(js) >= LIMITE) falha(`icones.js tem ${Buffer.byteLength(js)} bytes; o limite é ${LIMITE}`);
if (erros.length) { console.error(erros.map(e => '  ' + e).join('\n')); process.exit(1); }

const confere = process.argv.includes('--check'); let fora = 0;
/* os nomes também vão para a camada React, que é copiada inteira para o app */
for (const [f, txt] of [['icones.js', js], ['icones.mjs', mjs], ['icones.d.ts', dts], ['icones.d.mts', dmts], ['../react/nomes.d.ts', dts]]) {
  const p = join(aqui, f);
  if (existsSync(p) && readFileSync(p, 'utf8') === txt) continue;
  fora++; if (!confere) writeFileSync(p, txt); else console.log(`  ${f}: fora da fonte`);
}
console.log(`${ordem.length} ícones, ${ESTADOS.length} marcas de estado, ${Object.keys(apelidos).length} apelidos, ${(Buffer.byteLength(js) / 1024).toFixed(1)} KB${confere ? fora ? '' : ', em dia' : `, ${fora} arquivo(s) escrito(s)`}`);
if (confere && fora) process.exit(1);
