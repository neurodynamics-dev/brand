#!/usr/bin/env node
/* ============================================================
   distribuir-biblioteca.mjs · leva a biblioteca de interface aos sistemas

   Monta _biblioteca/dist e copia para a pasta ui/ de cada sistema: os que
   têm ficha em scripts/auditoria/apps/ (sistema novo: preparar-sistema.mjs).
   Se a ficha tem "react", copia também _biblioteca/react/ para essa pasta.
   O auditor de origem confere se a cópia bate com a fonte.

     node scripts/distribuir-biblioteca.mjs              monta e copia
     node scripts/distribuir-biblioteca.mjs ../membro    copia para um
     node scripts/distribuir-biblioteca.mjs --check      só confere (sai 1)
   ============================================================ */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sistemas } from './auditoria/comum/base.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), dist = join(raiz, '_biblioteca', 'dist');
const args = process.argv.slice(2), confere = args.includes('--check'), alvos = args.filter(a => !a.startsWith('--')).map(a => existsSync(resolve(a)) ? resolve(a) : resolve(raiz, a));
const todos = sistemas(), estranho = alvos.find(a => !todos.some(s => s.repo === a));
if (estranho) { console.error(`${estranho} não tem ficha em scripts/auditoria/apps/. Sistema novo: node scripts/preparar-sistema.mjs ../pasta`); process.exit(2); }
execFileSync(process.execPath, [join(raiz, '_biblioteca', 'montar.mjs')], { stdio:'inherit' });
const listar = d => readdirSync(d, { withFileTypes:true }).flatMap(e => e.isDirectory() ? listar(join(d, e.name)) : [join(d, e.name)]);
/* a camada React só vai para quem a pede na ficha ("react": "src/nro") */
const camada = join(raiz, '_biblioteca', 'react'), temCamada = existsSync(camada) && listar(camada).length > 0;
let fora = 0;
/** Deixa destino igual a origem: copia o que mudou e apaga o que sobrou. */
function igualar(origem, destino, rotulo) {
  const arquivos = listar(origem).map(a => relative(origem, a)), sobra = existsSync(destino) ? listar(destino).map(a => relative(destino, a)).filter(a => !arquivos.includes(a)) : [];
  let mudou = 0;
  for (const a of arquivos) {
    const novo = readFileSync(join(origem, a)), alvo = join(destino, a);
    if (existsSync(alvo) && readFileSync(alvo).equals(novo)) continue;
    mudou++; if (!confere) { mkdirSync(dirname(alvo), { recursive:true }); writeFileSync(alvo, novo); }
  }
  for (const a of sobra) { mudou++; if (!confere) rmSync(join(destino, a)); }
  fora += mudou; console.log(`  ${rotulo}: ${mudou ? `${mudou} arquivo(s) ${confere ? 'fora da fonte' : 'atualizado(s)'}` : 'em dia'}`);
}
for (const { repo: base, pasta, react } of todos.filter(s => !alvos.length || alvos.includes(s.repo))) {
  const sis = relative(raiz, base);
  if (!existsSync(base)) { console.log(`  ${sis}: não encontrado, pulado`); continue; }
  igualar(dist, join(base, pasta), `${sis}/${pasta}`);
  if (react && temCamada) igualar(camada, join(base, react), `${sis}/${react}`);
  else if (react) console.log(`  ${sis}/${react}: pulado, _biblioteca/react ainda não existe`);
}
if (confere && fora) process.exit(1);
