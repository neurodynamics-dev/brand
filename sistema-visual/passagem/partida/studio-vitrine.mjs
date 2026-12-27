/* Monta a vitrine navegável do Studio: as telas de verdade com o banco falso dos testes, em páginas
   soltas que abrem em qualquer servidor de arquivos. Nada nela fala com o banco nem com o Instagram.
   Uso, na pasta do Studio, com a biblioteca já instalada: node <este arquivo> <pasta de saída> */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
const saida = resolve(process.argv[2] || 'vitrine'), meio = resolve('dist-vitrine');
if (existsSync(saida) && readdirSync(saida).length && !existsSync(join(saida, 'vitrine.js'))){ console.error(`${saida} já tem outra coisa dentro. Escolha uma pasta vazia.`); process.exit(1); }
execFileSync('npx', ['vite', 'build', '--mode', 'teste', '--base', './', '--outDir', meio, '--emptyOutDir', '--sourcemap', 'false', '--logLevel', 'warn'], { stdio:'inherit' });
rmSync(saida, { recursive:true, force:true }); mkdirSync(saida, { recursive:true });
for (const f of readdirSync(meio)) if (!['CNAME', 'privacidade.html'].includes(f)) cpSync(join(meio, f), join(saida, f), { recursive:true });
rmSync(meio, { recursive:true, force:true }); rmSync(join(saida, 'ds', 'VERSAO'), { force:true });

/* endereços a partir da raiz viram relativos: a vitrine pode morar numa subpasta */
const relativo = t => t.replace(/(["'`(=])\/(ui|ds|marcas|assets)\//g, '$1$2/').replace(/(["'])\/(tema\.js|antigo\.css|favicon\.png)/g, '$1$2');
const js = join(saida, 'assets');
for (const f of readdirSync(js)) if (/\.(js|css)$/.test(f)) writeFileSync(join(js, f), relativo(readFileSync(join(js, f), 'utf8')));
const antigo = join(saida, 'antigo.css'); writeFileSync(antigo, relativo(readFileSync(antigo, 'utf8')));
let html = relativo(readFileSync(join(saida, 'index.html'), 'utf8')).replace(/ crossorigin/g, '');
html = html.replace(/<title>[^<]*/, '<title>Studio: proposta de interface').replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n<meta name="claude:search" content="Proposta navegável da interface do Studio, o sistema de publicações da NeuroDynamics. As telas de verdade rodam com dados inventados: início, quadro, calendário, criador de peças, banco de imagens, publicados e analytics, com os gráficos em barrinhas.">\n<script src="vitrine.js"></script>');
writeFileSync(join(saida, 'index.html'), html);

/* a sessão falsa e, no lugar de cada foto de fora, um desenho nas cores da casa */
writeFileSync(join(saida, 'vitrine.js'), `window.__teste = { postRecente: true };
(() => {
  const F = ['#004D45', '#2C6E63', '#5F827E', '#CEDC00', '#93E6D7', '#1C1C1C', '#A9B8B4'], D = ['#93E6D7', '#CEDC00', '#F2F4F0', '#004D45', '#004D45', '#93E6D7', '#114433'], vistos = new Map();
  const desenho = n => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="' + F[n % 7] + '"/><circle cx="' + (90 + n * 23 % 120) + '" cy="' + (150 + n * 37 % 90) + '" r="' + (60 + n * 11 % 50) + '" fill="none" stroke="' + D[n % 7] + '" stroke-width="10"/><rect x="30" y="' + (290 + n * 7 % 40) + '" width="' + (110 + n * 19 % 110) + '" height="14" fill="' + D[n % 7] + '"/></svg>');
  addEventListener('error', e => { const i = e.target; if (i?.tagName !== 'IMG' || i.src.startsWith('data:') || i.dataset.vitrine) return; i.dataset.vitrine = '1'; if (!vistos.has(i.src)) vistos.set(i.src, vistos.size); i.src = desenho(vistos.get(i.src)); e.stopImmediatePropagation(); }, true);
})();
`);
console.log('vitrine em ' + saida);
