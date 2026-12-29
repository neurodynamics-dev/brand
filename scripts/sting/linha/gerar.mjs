/* Grava os vídeos da linha de círculos. Sem opções, sai a versão escolhida: entrada e saída na irradia, piano elétrico no tom original.
     npm i --no-save @napi-rs/canvas      (uma vez, em scripts/)
     node gerar.mjs saida/ [--pecas entra,sai,fica] [--trocas irradia] [--fundos verde,preto,branco] [--formatos 16x9] [--tamanho HD|4K|8K] [--caminho direta|volta] [--som eletrico|cordas|...] [--tom grave|original|agudo]
     node gerar.mjs saida/ --transparente --fundos preto,branco      (ProRes 4444 e WebM; logo branca no "preto" e preta no "branco")
   A versão fixa usa os fundos cortex, void e branco. O som vem de trilha.py, que lista os instrumentos em VERSOES. */
import { createRequire } from 'node:module'; import { spawn, execFileSync } from 'node:child_process'; import { once } from 'node:events'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const aqui = import.meta.dirname, exige = createRequire(process.env.CANVAS_EM ? path.join(process.env.CANVAS_EM, 'x.js') : import.meta.url);
const { createCanvas, Path2D, GlobalFonts } = exige('@napi-rs/canvas'); globalThis.Path2D = Path2D; await import('./dados.js'); await import('./linha.js');
const fontes = path.join(aqui, '../../../_skill/neurodynamics/fontes'); GlobalFonts.registerFromPath(path.join(fontes, 'archivo-500.ttf'), 'Archivo'); GlobalFonts.registerFromPath(path.join(fontes, 'instrument-sans-400.ttf'), 'Instrument Sans');
const arg = (n, p) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : p; }, saida = process.argv[2], tam = arg('tamanho', 'HD'), M = { HD:1080, '4K':2160, '8K':4320 }[tam];
const FORM = { '16x9':[16, 9], '9x16':[9, 16], '4x5':[4, 5], '1x1':[1, 1] }; fs.mkdirSync(saida, { recursive:true }); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'linha-'));
const via = arg('caminho', 'direta'), extra = via === 'volta' ? '-volta' : '', trilha = arg('som', 'eletrico'), tom = arg('tom', 'original'), alfa = process.argv.includes('--transparente'), PADRAO = { entra:'irradia', sai:'irradia' };
const som = (p, troca) => { const f = path.join(tmp, `${p}-${troca}.wav`); if (!fs.existsSync(f)) execFileSync('python3', [path.join(aqui, 'trilha.py'), trilha, tom, p + extra, troca, f]); return f; };
const COR = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'], MATRIZ = 'scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=';
const OPACA = [['.mp4', 'yuv420p', ['-c:v', 'libx264', '-preset', 'medium', '-crf', '13', '-x264-params', 'ipratio=2.4:aq-mode=3:mbtree=0', '-profile:v', 'high', ...COR, '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart']]];
/* 8K em HEVC 10-bit, como os oficiais. Fila curta de quadros: em 8K cada um ocupa uns 100 MB */
const OITO = [['.mp4', 'yuv420p10le', ['-c:v', 'libx265', '-preset', 'medium', '-crf', '16', '-tag:v', 'hvc1', '-x265-params', 'log-level=error:rc-lookahead=12:bframes=3:frame-threads=2', ...COR, '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart']]];
const VAZADA = [['.mov', 'yuva444p10le', ['-c:v', 'prores_ks', '-profile:v', '4444', '-alpha_bits', '16', '-vendor', 'apl0', '-qscale:v', '9', ...COR, '-c:a', 'pcm_s24le']], ['.webm', 'yuva420p', ['-c:v', 'libvpx-vp9', '-crf', '18', '-b:v', '0', '-row-mt', '1', '-cpu-used', '4', '-auto-alt-ref', '0', ...COR, '-c:a', 'libopus', '-b:a', '192k']]];
async function gravar(nome, peca, w, h, wav) { const c = createCanvas(w, h), x = c.getContext('2d'), n = Math.round(peca.dur*60), sai = alfa ? VAZADA : tam === '8K' ? OITO : OPACA;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', '60', '-i', '-', ...(wav ? ['-i', wav] : []), ...sai.flatMap(([ext, pix, op]) => ['-map', '0:v', ...(wav ? ['-map', '1:a'] : []), '-vf', MATRIZ + pix, ...op, path.join(saida, nome + ext)])], { stdio:['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) { peca.desenha(x, i/60); const b = x.getImageData(0, 0, w, h).data; if (!ff.stdin.write(Buffer.from(b.buffer, b.byteOffset, b.byteLength))) await once(ff.stdin, 'drain'); }
  ff.stdin.end(); const [cod] = await once(ff, 'close'); if (cod) throw Error('falhou: ' + nome); console.log(nome); }
for (const p of arg('pecas', 'entra,sai,fica').split(',')) for (const f of arg('formatos', '16x9').split(',')) { const [a, b] = FORM[f], k = M/Math.min(a, b), w = Math.round(a*k), h = Math.round(b*k);
  if (p === 'fica') for (const fundo of arg('campos', 'cortex,void').split(',')) for (const n of arg('mostra', 'logo,texto').split(',')) await gravar(`NeuroDynamics-linha-fixa-${n}-${fundo}-${f}-${tam}`, Linha.fica({ w, h, fundo, transparente:alfa, ...(n === 'logo' ? {} : { logo:false, titulo:arg('titulo', 'Iniciaremos em breve'), apoio:arg('apoio', 'Já já a transmissão começa.') }) }), w, h);
  else for (const troca of arg('trocas', PADRAO[p]).split(',')) for (const fundo of arg('fundos', 'verde').split(',')) {
    const dif = [troca !== PADRAO[p] && troca, trilha !== 'eletrico' && trilha, tom !== 'original' && tom].filter(Boolean).map(v => '-' + v).join(''), cor = alfa ? (fundo === 'branco' ? 'transparente-logo-preta' : 'transparente-logo-branca') : fundo;
    await gravar(`NeuroDynamics-sting-${p === 'entra' ? 'entrada' : 'saida'}${extra}${dif}-${cor}-${f}-${tam}`, Linha[p]({ w, h, fundo, troca, caminho:via, transparente:alfa }), w, h, som(p, troca)); } }
fs.rmSync(tmp, { recursive:true });
