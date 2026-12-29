/* Grava os vídeos da linha de círculos.
     npm i --no-save @napi-rs/canvas      (uma vez, em scripts/)
     node gerar.mjs saida/ [--pecas entra,sai,fica] [--trocas escoa] [--fundos verde] [--formatos 16x9] [--tamanho HD|4K] [--caminho direta|volta] [--som violao] [--tom grave|original|agudo]
   A versão fixa usa os fundos cortex, void e branco. O som vem de trilha.py, que lista os instrumentos em VERSOES. */
import { createRequire } from 'node:module'; import { spawn, execFileSync } from 'node:child_process'; import { once } from 'node:events'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const aqui = import.meta.dirname, exige = createRequire(process.env.CANVAS_EM ? path.join(process.env.CANVAS_EM, 'x.js') : import.meta.url);
const { createCanvas, Path2D, GlobalFonts } = exige('@napi-rs/canvas'); globalThis.Path2D = Path2D; await import('./dados.js'); await import('./linha.js');
const fontes = path.join(aqui, '../../../_skill/neurodynamics/fontes'); GlobalFonts.registerFromPath(path.join(fontes, 'archivo-500.ttf'), 'Archivo'); GlobalFonts.registerFromPath(path.join(fontes, 'instrument-sans-400.ttf'), 'Instrument Sans');
const arg = (n, p) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : p; }, saida = process.argv[2], tam = arg('tamanho', 'HD'), M = { HD:1080, '4K':2160 }[tam];
const FORM = { '16x9':[16, 9], '9x16':[9, 16], '4x5':[4, 5], '1x1':[1, 1] }; fs.mkdirSync(saida, { recursive:true }); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'linha-'));
const via = arg('caminho', 'direta'), extra = via === 'volta' ? '-volta' : '', trilha = arg('som', 'violao'), tom = arg('tom', 'original');
const som = p => { const f = path.join(tmp, p + '.wav'); if (!fs.existsSync(f)) execFileSync('python3', [path.join(aqui, 'trilha.py'), trilha, tom, p + extra, f]); return f; };
async function gravar(nome, peca, w, h, wav) { const c = createCanvas(w, h), x = c.getContext('2d'), n = Math.round(peca.dur*60), cor = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'];
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', '60', '-i', '-', ...(wav ? ['-i', wav] : []), '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '13', '-x264-params', 'ipratio=2.4:aq-mode=3:mbtree=0', '-profile:v', 'high', ...cor, '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', path.join(saida, nome + '.mp4')], { stdio:['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) { peca.desenha(x, i/60); const b = x.getImageData(0, 0, w, h).data; if (!ff.stdin.write(Buffer.from(b.buffer, b.byteOffset, b.byteLength))) await once(ff.stdin, 'drain'); }
  ff.stdin.end(); const [cod] = await once(ff, 'close'); if (cod) throw Error('falhou: ' + nome); console.log(nome); }
for (const p of arg('pecas', 'entra,sai,fica').split(',')) for (const f of arg('formatos', '16x9').split(',')) { const [a, b] = FORM[f], k = M/Math.min(a, b), w = Math.round(a*k), h = Math.round(b*k);
  if (p === 'fica') for (const fundo of arg('campos', 'cortex,void').split(',')) for (const [n, o] of [['logo', {}], ['texto', { logo:false, titulo:arg('titulo', 'Iniciaremos em breve'), apoio:arg('apoio', 'Já já a transmissão começa.') }]]) await gravar(`NeuroDynamics-linha-fixa-${n}-${fundo}-${f}-${tam}`, Linha.fica({ w, h, fundo, ...o }), w, h);
  else for (const troca of arg('trocas', Linha.TROCAS.join()).split(',')) for (const fundo of arg('fundos', 'verde').split(',')) await gravar(`NeuroDynamics-linha-${p === 'entra' ? 'entrada' : 'saida'}${extra}-${troca}-${trilha}-${tom}-${fundo}-${f}-${tam}`, Linha[p]({ w, h, fundo, troca, caminho:via }), w, h, som(p)); }
fs.rmSync(tmp, { recursive:true });
