#!/usr/bin/env node
/* Leva as skills e os agentes de interface do brand para os sistemas que os usam.

     node scripts/levar-skills.mjs                       para os sistemas de auditoria/apps/ que estiverem ao lado
     node scripts/levar-skills.mjs ../website             só para este
     node scripts/levar-skills.mjs --check               não grava: sai com 1 se alguma cópia estiver diferente

   A origem é brand/.claude. A cópia leva um aviso logo depois do cabeçalho. O que o
   destino tem de próprio fica como está; uma cópia que saiu da origem é removida. */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { raizDoRepositorio, sistemas } from './auditoria/comum/base.mjs';

const BRAND = join(dirname(fileURLToPath(import.meta.url)), '..'), ORIGEM = join(BRAND, '.claude');
const AVISO = 'Cópia de neurodynamics-dev/brand', SO_AQUI = new Set(['banco-de-imagens']);
const checar = process.argv.includes('--check'), ditos = process.argv.slice(2).filter(a => !a.startsWith('--'));
for (const d of ditos) if (!existsSync(resolve(d))) { console.error(`não achei ${resolve(d)}`); process.exit(2); }
/* .claude fica na raiz do repositório, mesmo que o sistema more numa subpasta (docs/web). O que mora no brand já lê a origem */
const destinos = [...new Set(ditos.length ? ditos.map(d => raizDoRepositorio(resolve(d))) : sistemas().filter(s => existsSync(s.repo)).map(s => s.raiz))].filter(d => d !== resolve(BRAND));
if (!destinos.length) { console.log('nenhum destino além do brand'); process.exit(ditos.length ? 0 : 2); }

const pastas = d => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name) : []);
const arquivos = [
  ...pastas(join(ORIGEM, 'skills')).filter(n => !SO_AQUI.has(n)).map(n => join('skills', n, 'SKILL.md')),
  ...readdirSync(join(ORIGEM, 'agents')).filter(n => n.endsWith('.md')).map(n => join('agents', n)),
].sort();
const copia = f => readFileSync(join(ORIGEM, f), 'utf8').replace(/^(---\n[\s\S]*?\n---\n)/, `$1\n<!-- ${AVISO}/.claude/${f}. Mude lá e rode node scripts/levar-skills.mjs. -->\n`);

let diferentes = 0;
for (const d of destinos) {
  const nome = relative(join(BRAND, '..'), d), feitos = [];
  for (const f of arquivos) {
    const alvo = join(d, '.claude', f), novo = copia(f);
    if (existsSync(alvo) && readFileSync(alvo, 'utf8') === novo) continue;
    /* arquivo de mesmo nome escrito no próprio destino não é nosso para trocar */
    if (existsSync(alvo) && !readFileSync(alvo, 'utf8').includes(AVISO)) { console.error(`${nome}: .claude/${f} é do próprio repositório, não troquei`); diferentes++; continue; }
    if (!checar) { mkdirSync(dirname(alvo), { recursive: true }); writeFileSync(alvo, novo); }
    feitos.push(f);
  }
  const doDestino = [...pastas(join(d, '.claude/skills')).map(n => join('skills', n, 'SKILL.md')), ...(existsSync(join(d, '.claude/agents')) ? readdirSync(join(d, '.claude/agents')).map(n => join('agents', n)) : [])];
  for (const f of doDestino) {
    const alvo = join(d, '.claude', f);
    if (arquivos.includes(f) || !existsSync(alvo) || !readFileSync(alvo, 'utf8').includes(AVISO)) continue;
    if (!checar) rmSync(f.startsWith('skills') ? dirname(alvo) : alvo, { recursive: true });
    feitos.push(`${f} (saiu da origem)`);
  }
  if (checar) diferentes += feitos.length;
  console.log(feitos.length ? `${nome}: ${checar ? 'diferente' : 'levado'}\n  ${feitos.join('\n  ')}` : `${nome}: em dia, ${arquivos.length} arquivos`);
}
if (diferentes) process.exitCode = 1;
