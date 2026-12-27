/* O acesso.mjs, o carga.mjs e as telas do marca.mjs numa página com erros de propósito: cada
   verificação aponta a tela errada e não aponta a certa.
   node --test scripts/auditoria/testes/navegador.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditarAcesso, resumirAcesso, novosDeAcesso } from '../acesso.mjs';
import { auditarTelas } from '../marca.mjs';
import { auditarCarga, acharDeCarga, novosDeCarga, resumirCarga } from '../carga.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), 'pagina');
const app = janelas => ({
  id: 'teste', nome: 'Teste', repo, servir: '.', abertura: 'livre',
  rotas: { temas: { papel: 'claro' }, larguras: { computador: [1440, 900], celular: [390, 844] }, rotas: [{ rota: '/errada', principal: true }, { rota: '/certa', principal: true }], janelas },
  orcamento: { rede: { nome: 'teste', latencia_ms: 20, baixa_kbps: 5000, sobe_kbps: 1000 }, cpu: 1, repeticoes: 1, folga: { peso: .1, tempo: .5 }, abertura: { total_kb: 1, pedidos: 50, cls: .1, sem_display: 0, modulo_kb: 30 }, modulos: [] },
});

test('acesso: aponta a tela errada e poupa a certa', { timeout: 90_000 }, async () => {
  const a = app([{ nome: 'falsa', rota: '/errada', abrir: '#abre' }, { nome: 'boa', rota: '/certa', abrir: '#abre' }, { nome: 'sumida', rota: '/certa', abrir: '#nao-existe' }]);
  const r = await auditarAcesso(a, { todas: true }), de = rota => [...new Set(r.achados.filter(x => x.rota === rota).map(x => x.codigo))].sort();
  /* A07 e A14 não têm par nesta página; A09 aparece junto do A08 */
  assert.deepEqual(de('/errada'), ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A08', 'A09', 'A10', 'A11', 'A12', 'A13']);
  assert.deepEqual(r.achados.filter(x => x.rota === '/certa').map(x => `${x.codigo} ${x.vista} ${x.alvo} ${x.detalhe}`), []);
  assert.deepEqual(r.janelas.map(j => j.conferida), [true, true, false]);
  const foco = r.achados.find(x => x.codigo === 'A05'); assert.match(foco.alvo, /sem-foco/);
  /* a mesma medida contra ela mesma não tem nada novo; sem a base, tem */
  const base = resumirAcesso({ ...a, repo: '/' }, r);
  assert.equal(novosDeAcesso(r.achados, base).length, 0);
  assert.ok(novosDeAcesso([...r.achados, { codigo: 'A01', regra: 'color-contrast', rota: '/certa', vista: 'celular', tema: 'papel', n: 1 }], base).length === 1);
});

test('acesso: a exceção da ficha vale só com motivo, só naquela verificação, e aparece no relatório', { timeout: 90_000 }, async () => {
  const a = app([]); a.rotas.rotas = [{ rota: '/errada', aceitos: { A10: 'o gesto da tela disputaria com a pinça', A12: ' ' } }];
  const r = await auditarAcesso(a, { todas: true }), cods = new Set(r.achados.map(x => x.codigo));
  assert.ok(!cods.has('A10')); assert.ok(cods.has('A12') && cods.has('A01'), 'sem motivo não vale, e o resto continua contando');
  assert.deepEqual(resumirAcesso({ ...a, repo: '/' }, r).aceitos, [{ codigo: 'A10', rota: '/errada', motivo: 'o gesto da tela disputaria com a pinça' }]);
});

test('marca: planos, linhas, luz, Synapse e serifa na tela aberta', { timeout: 90_000 }, async () => {
  const a = app([]); a.rotas.rotas = [{ rota: '/planos-errados' }, { rota: '/planos-certos' }];
  const r = await auditarTelas(a, { achados: [], usos: { Cor: 0, Letra: 0, Forma: 0 } }, { todas: true }), de = t => r.achados.filter(x => x.arquivo === `tela /${t}`);
  assert.deepEqual(r.telasQueFalharam, []);
  assert.deepEqual(de('planos-errados').map(x => x.regra).sort(), ['M04', 'M09', 'M10', 'M23', 'M24', 'M24', 'M25', 'M27', 'M28']);
  assert.deepEqual(de('planos-certos'), []);
});

test('pintura: uma por bloco, com o valor escrito e o texto legível por cima', { timeout: 90_000 }, async () => {
  const a = app([]); a.rotas.rotas = [{ rota: '/pintura-errada' }, { rota: '/pintura-certa' }, { rota: '/pintura-tarde' }];
  const r = await auditarTelas(a, { achados: [], usos: { Cor: 0, Letra: 0, Forma: 0 } }, { todas: true }), de = t => r.achados.filter(x => x.arquivo === `tela /${t}`).map(x => x.regra).sort();
  assert.deepEqual([de('pintura-errada'), de('pintura-certa')], [['M30', 'M31', 'M32'], []]);
  const s = await auditarAcesso(a, { todas: true, largura: 'computador' }), px = t => s.achados.filter(x => x.codigo === 'A15' && x.rota === `/${t}`);
  assert.match(px('pintura-errada')[0].detalhe, /Meta sem o valor.*4,5, sobre #777777/); assert.equal(px('pintura-certa').length, 0);
  assert.match(px('pintura-tarde')[0].detalhe, /Chega depois.*sobre #eeeeee/); assert.equal(s.semDesenho, 0);
});

test('carga: mede, aponta o que passa do orçamento e respeita a linha de base', { timeout: 90_000 }, async () => {
  const a = app([]); a.rotas.rotas = [{ rota: '/certa', principal: true }, { rota: '/pula', principal: true }];
  const r = await auditarCarga(a, { todas: true }), achados = acharDeCarga(a, r), de = rota => achados.filter(x => x.rota === rota).map(x => x.codigo);
  assert.ok(de('/pula').includes('C09'), 'o pulo de 500 px aparece no CLS');
  assert.ok(!de('/certa').includes('C09'));
  assert.ok(de('/certa').includes('C01') && de('/certa').includes('C13'));
  const base = resumirCarga({ ...a, repo: '/' }, r);
  assert.equal(novosDeCarga(a, achados, base).length, 0);
  base.telas.find(t => t.rota === '/pula').cls = 0;
  assert.deepEqual(novosDeCarga(a, achados, base).map(x => x.codigo), ['C09']);
});
