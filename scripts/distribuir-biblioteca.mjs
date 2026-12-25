#!/usr/bin/env node
/* ============================================================
   distribuir-biblioteca.mjs · leva a biblioteca de interface aos sistemas

   Monta _biblioteca/dist e copia para a pasta ui/ de cada sistema.
   O auditor de origem confere se a cópia bate com a fonte.

     node scripts/distribuir-biblioteca.mjs              monta e copia
     node scripts/distribuir-biblioteca.mjs ../membro    copia para um
     node scripts/distribuir-biblioteca.mjs --check      só confere (sai 1)
   ============================================================ */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'), dist = join(raiz, '_biblioteca', 'dist');
/* o Projetos tem build (Vite): o que é servido como está mora em public/ */
const SISTEMAS = [['../membro', 'ui'], ['../projects', 'public/ui']];
const args = process.argv.slice(2), confere = args.includes('--check'), alvos = args.filter(a => !a.startsWith('--'));
execFileSync(process.execPath, [join(raiz, '_biblioteca', 'montar.mjs')], { stdio:'inherit' });
const listar = d => readdirSync(d, { withFileTypes:true }).flatMap(e => e.isDirectory() ? listar(join(d, e.name)) : [join(d, e.name)]);
const arquivos = listar(dist).map(a => relative(dist, a));
let fora = 0;
for (const [sis, pasta] of SISTEMAS.filter(([s]) => !alvos.length || alvos.includes(s))) {
  const base = join(raiz, sis), destino = join(base, pasta);
  if (!existsSync(base)) { console.log(`  ${sis}: não encontrado, pulado`); continue; }
  const sobra = existsSync(destino) ? listar(destino).map(a => relative(destino, a)).filter(a => !arquivos.includes(a)) : [];
  let mudou = 0;
  for (const a of arquivos) {
    const novo = readFileSync(join(dist, a)), alvo = join(destino, a);
    if (existsSync(alvo) && readFileSync(alvo).equals(novo)) continue;
    mudou++; if (!confere) { mkdirSync(dirname(alvo), { recursive:true }); writeFileSync(alvo, novo); }
  }
  for (const a of sobra) { mudou++; if (!confere) rmSync(join(destino, a)); }
  fora += mudou; console.log(`  ${sis}/${pasta}: ${mudou ? `${mudou} arquivo(s) ${confere ? 'fora da fonte' : 'atualizado(s)'}` : 'em dia'}`);
}
if (confere && fora) process.exit(1);
