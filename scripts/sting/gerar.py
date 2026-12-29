#!/usr/bin/env python3
"""Gera a coleção de stings e de animações da logo.

  python3 gerar.py saida/                        tudo em 4K (H.264, 60 fps)
  python3 gerar.py saida/ --cenas traco,recuo --fundos verde --formatos 16x9 --tamanho 8K
  python3 gerar.py saida/ --alfa                 fundo transparente: ProRes 4444 (edição) e WebM (OBS e web)
  python3 gerar.py saida/ --conferir             confere os arquivos já gerados

Precisa de gcc, ffmpeg e, no Python, numpy, scipy e Pillow. As cenas estão em sting.c, o som em som.py."""
import argparse, itertools, os, subprocess, sys, tempfile, time
from pathlib import Path

AQUI = Path(__file__).resolve().parent
STINGS = ['traco', 'ponto', 'cursor', 'recuo', 'foco']
LACOS = ['pulso', 'recolhe', 'respira', 'mergulho', 'pulso-simbolo', 'respira-simbolo', 'mergulho-simbolo']
FUNDOS = ['preto', 'verde', 'branco']
FORMATOS = {'16x9': (16, 9), '9x16': (9, 16), '4x5': (4, 5), '1x1': (1, 1)}
MENOR = {'HD': 1080, '4K': 2160, '8K': 4320}
COR = '-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv'.split()


def medidas(formato, tam):
    a, b = FORMATOS[formato]; m = MENOR[tam]; k = m/min(a, b); return round(a*k), round(b*k)


def nome(cena, dur, fundo, formato, tam):
    tipo = 'sting' if cena in STINGS else 'logo'
    return f'NeuroDynamics-{tipo}-{cena}' + (f'-{dur}' if tipo == 'sting' else '') + f'-{fundo}-{formato}-{tam}'


def preparar(tmp):
    subprocess.run([sys.executable, AQUI/'geometria.py', tmp], check=True, stdout=subprocess.DEVNULL)
    subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-o', tmp/'sting', AQUI/'sting.c', '-lm'], check=True)
    for c, d in itertools.product(STINGS, ('completa', 'curta')): subprocess.run([sys.executable, AQUI/'som.py', c, d, tmp/f'{c}-{d}.wav'], check=True)


def rodar(tmp, cena, dur, fundo, w, h, modo, saida, extra):
    pix = {'yuv': 'yuv420p10le', 'yuv8': 'yuv420p', 'alfa': 'rgba64le'}[modo]
    ent = ['-f', 'rawvideo', '-pix_fmt', pix, '-s', f'{w}x{h}', '-r', '60', *(COR if modo != 'alfa' else []), '-i', '-']
    som = ['-i', str(tmp/f'{cena}-{dur}.wav')] if cena in STINGS else []
    p = subprocess.Popen([tmp/'sting', tmp/'geometria.bin', cena, dur, str(w), str(h), fundo, modo], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ent, *som, *extra, str(saida)], stdin=p.stdout, check=True); p.stdout.close()
    if p.wait(): raise SystemExit(f'falhou: {saida}')


def main():
    a = argparse.ArgumentParser(); a.add_argument('saida', type=Path)
    a.add_argument('--cenas', default=','.join(STINGS + LACOS)); a.add_argument('--fundos', default=','.join(FUNDOS)); a.add_argument('--formatos', default=','.join(FORMATOS))
    a.add_argument('--duracoes', default='completa,curta'); a.add_argument('--tamanho', default='4K', choices=MENOR); a.add_argument('--alfa', action='store_true'); a.add_argument('--conferir', action='store_true')
    o = a.parse_args(); o.saida.mkdir(parents=True, exist_ok=True); lista = []
    for c in o.cenas.split(','):
        for d in (o.duracoes.split(',') if c in STINGS else ['completa']):
            for f, r in itertools.product(o.fundos.split(',') if not o.alfa else ['branco', 'preto'], o.formatos.split(',')): lista.append((c, d, f, r))
    if o.conferir: return conferir(o, lista)
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t); preparar(tmp); t0 = time.time()
        for i, (c, d, f, r) in enumerate(lista, 1):
            w, h = medidas(r, o.tamanho)
            if o.alfa:  # aqui "branco" e "preto" são a cor da logo
                fundo = 'preto' if f == 'branco' else 'branco'; n = nome(c, d, f'transparente-logo-{f}', r, o.tamanho)
                rodar(tmp, c, d, fundo, w, h, 'alfa', o.saida/f'{n}.mov', ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-alpha_bits', '16', '-vendor', 'apl0', '-qscale:v', '9', *COR, '-c:a', 'pcm_s24le'])
                rodar(tmp, c, d, fundo, w, h, 'alfa', o.saida/f'{n}.webm', ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-crf', '18', '-b:v', '0', '-row-mt', '1', '-cpu-used', '3', '-auto-alt-ref', '0', *COR, '-c:a', 'libopus', '-b:a', '192k'])
            else:
                v = ['-c:v', 'libx265', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p10le', '-tag:v', 'hvc1', '-x265-params', 'log-level=error'] if o.tamanho == '8K' else \
                    ['-c:v', 'libx264', '-preset', 'slow' if o.tamanho == '4K' else 'medium', '-crf', '13', '-x264-params', 'ipratio=2.4:aq-mode=3:mbtree=0', '-pix_fmt', 'yuv420p', '-profile:v', 'high']
                rodar(tmp, c, d, f, w, h, 'yuv' if o.tamanho == '8K' else 'yuv8', o.saida/(nome(c, d, f, r, o.tamanho) + '.mp4'), [*v, *COR, '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart'])
            print(f'{i}/{len(lista)} {c} {d} {f} {r}  {time.time() - t0:.0f} s', flush=True)


def conferir(o, lista):
    """Cada sting começa e termina no fundo limpo; cada animação termina como começou, com a logo em tela o tempo todo."""
    import numpy as np
    ruim = 0
    for c, d, f, r in lista:
        arq = o.saida/(nome(c, d, f, r, o.tamanho) + '.mp4'); W, H = medidas(r, o.tamanho); w = 480; h = round(480*H/W/2)*2
        p = subprocess.run(['ffmpeg', '-v', 'error', '-i', arq, '-vf', f'scale={w}:{h}:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
        q = np.frombuffer(p, np.uint8).reshape(-1, h, w).astype(int); amp = np.ptp(q.reshape(len(q), -1), axis=1); e = []
        if c in STINGS:
            if amp[0] > 3: e.append(f'primeiro quadro não é limpo ({amp[0]})')
            if amp[-1] > 3: e.append(f'último quadro não é limpo ({amp[-1]})')
        else:
            if np.abs(q[0] - q[-1]).max() > 6: e.append('o laço dá um salto')
            if amp.min() < 60: e.append(f'a logo some no quadro {amp.argmin()}')
        borda = max(np.ptp(q[len(q)*55//100][k]) for k in (0, -1)) if c in STINGS else 0
        if borda > 3: e.append('a logo parada encosta na borda')
        ruim += bool(e); print('ERRO' if e else 'ok', arq.name, len(q), '; '.join(e))
    print(f'{len(lista)} arquivos, {ruim} com erro'); sys.exit(bool(ruim))


if __name__ == '__main__': main()
