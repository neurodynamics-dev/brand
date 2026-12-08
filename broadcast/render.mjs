// Gera os arquivos de vídeo das animações, quadro a quadro (as animações são pausadas e posicionadas no tempo,
// então o laço fecha sem emenda). Precisa de playwright e ffmpeg.
//   node broadcast/render.mjs espera  "modo=breve&lang=pt"          saida.mp4      # laço de 12 s, H.264 1080p
//   node broadcast/render.mjs tarja   "nome=Maria&titulo=Firmware"  saida.webm 5    # VP9 com alfa; o 5 é o tempo parada
//   node broadcast/render.mjs abertura "titulo=Olá&sub=Texto"       saida.mp4      # 6 s
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');   // playwright instalado local ou globalmente (NODE_PATH)
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const [tipo, query = '', saida, extra] = process.argv.slice(2);
if (!tipo || !saida) { console.error('uso: render.mjs espera|tarja|abertura "<query>" <saida> [segundos parada]'); process.exit(1); }
const FPS = 30, W = 1920, H = 1080;
const dir = mkdtempSync(path.join(tmpdir(), 'ndbc-'));
const base = 'file://' + path.dirname(fileURLToPath(import.meta.url)) + '/';
const alfa = tipo === 'tarja';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
const q = new URLSearchParams(query); if (tipo === 'espera') q.set('deriva', '0'); if (alfa) q.set('transparente', '1');
const nome = alfa ? 'tarja' : tipo;
await p.goto(base + nome + '.html?' + q.toString() + (alfa ? '&dur=0' : ''));
await p.waitForTimeout(400);
const pos = (t) => p.evaluate((t) => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), t);
let n = 0; const quadro = async () => p.screenshot({ path: path.join(dir, String(n++).padStart(5, '0') + '.png'), omitBackground: alfa });
if (tipo === 'espera') { for (let i = 0; i < 12 * FPS; i++) { await pos(i / FPS * 1000); await quadro(); } }
else if (tipo === 'abertura') { for (let i = 0; i < 6 * FPS; i++) { await pos(i / FPS * 1000); await quadro(); } }
else {
  const parada = parseFloat(extra) || 5, entra = 1.5, sai = 0.9;
  for (let i = 0; i < Math.round(entra * FPS); i++) { await pos(i / FPS * 1000); await quadro(); }
  for (let i = 0; i < Math.round(parada * FPS); i++) await quadro();            // parada: o último quadro se repete
  await p.evaluate(() => NDBroadcast.tarja.sair()); await p.waitForTimeout(50);
  for (let i = 0; i < Math.round(sai * FPS); i++) { await pos(i / FPS * 1000); await quadro(); }
}
await b.close();
const ent = ['-y', '-framerate', String(FPS), '-i', path.join(dir, '%05d.png')];
const cod = alfa ? ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '26', '-auto-alt-ref', '0']
                 : ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '14', '-preset', 'slow', '-movflags', '+faststart'];
execFileSync('ffmpeg', [...ent, ...cod, saida], { stdio: 'ignore' });
rmSync(dir, { recursive: true, force: true });
console.log('ok', saida);
