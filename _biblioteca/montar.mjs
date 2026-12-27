#!/usr/bin/env node
/* Junta fonte/ em dist/: nro-ui.css, nro-ui.js e as fontes. É tudo o que um
   sistema precisa. Uso: node _biblioteca/montar.mjs */
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, copyFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url)), fonte = join(aqui, 'fonte'), dist = join(aqui, 'dist');
export const VERSAO = '1.0.0';
const selo = n => `/* NRO UI ${VERSAO}, gerado de brand/_biblioteca/${n}. Não edite aqui: edite a fonte e rode scripts/distribuir-biblioteca.mjs. */\n`;
const ler = p => readFileSync(p, 'utf8').trim() + '\n';
rmSync(dist, { recursive:true, force:true }); for (const d of ['fontes', 'marca']) mkdirSync(join(dist, d), { recursive:true });

/* fonte/*.css em ordem de nome; blocos com comportamento próprio moram em fonte/blocos/ (um .css e um .js por bloco) */
const dir = join(fonte, 'blocos'), blocos = existsSync(dir) ? readdirSync(dir).sort() : [];
const css = [...readdirSync(fonte).filter(f => f.endsWith('.css')).sort().map(f => join(fonte, f)), ...blocos.filter(f => f.endsWith('.css')).map(f => join(dir, f))];
writeFileSync(join(dist, 'nro-ui.css'), selo('fonte') + css.map(ler).join('\n'));

const icones = join(aqui, 'icones', 'icones.js');
const js = [...(existsSync(icones) ? [icones] : []), join(fonte, 'ui.js'), ...blocos.filter(f => f.endsWith('.js')).map(f => join(dir, f))];
writeFileSync(join(dist, 'nro-ui.js'), selo('fonte') + js.map(ler).join('\n'));
for (const d of ['fontes', 'marca']) for (const f of readdirSync(join(aqui, d))) copyFileSync(join(aqui, d, f), join(dist, d, f));
console.log(`NRO UI ${VERSAO}: ${css.length} folhas, ${js.length} scripts, ${(readFileSync(join(dist, 'nro-ui.css')).length / 1024).toFixed(0)} kB de estilo, ${(readFileSync(join(dist, 'nro-ui.js')).length / 1024).toFixed(0)} kB de script`);
