#!/usr/bin/env python3
"""Lê a logo oficial (assets/logo-imagotipo-white.svg) e prepara o que o desenhista (sting.c) usa.

Nada da logo é redesenhado: os contornos saem do SVG, e os campos (distância, caminho da onda)
são medidos sobre ele. Uso: python3 geometria.py <pasta de saída>"""
import re, struct, sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd

RAIZ = Path(__file__).resolve().parents[2]
SVG = RAIZ / 'assets/logo-imagotipo-white.svg'
LADO = 264.0      # o símbolo ocupa 0 a 264 nas unidades do SVG
FOLGA, RES = 14, 5  # borda do campo, em unidades, e amostras por unidade


def contornos(d, passo=.35):
    """Caminho SVG (M L C Z absolutos) em polígonos."""
    tk = re.findall(r'[MLCZ]|-?\d*\.?\d+(?:e-?\d+)?', d)
    i, cmd, p, out, cur = 0, None, None, [], []
    def num(n):
        nonlocal i
        v = [float(x) for x in tk[i:i + n]]; i += n
        return v
    while i < len(tk):
        if tk[i] in 'MLCZ':
            cmd = tk[i]; i += 1
            if cmd == 'Z':
                out.append(np.array(cur)); cur = []; continue
        if cmd == 'M':
            p = np.array(num(2)); cur = [p]; cmd = 'L'
        elif cmd == 'L':
            p = np.array(num(2)); cur.append(p)
        elif cmd == 'C':
            a, b, c = np.array(num(6)).reshape(3, 2)
            n = max(3, int(np.ceil((np.hypot(*(a - p)) + np.hypot(*(b - a)) + np.hypot(*(c - b))) / passo)))
            t = np.linspace(0, 1, min(n, 60) + 1)[1:, None]
            cur += list((1-t)**3*p + 3*(1-t)**2*t*a + 3*(1-t)*t*t*b + t**3*c); p = c
    return [c for c in out if len(c) > 2]


def pintar(polis, x0, y0, n, res):
    """Máscara booleana, regra não zero."""
    from PIL import Image, ImageDraw
    acc = np.zeros((n, n), int)
    for c in polis:
        im = Image.new('L', (n, n)); ImageDraw.Draw(im).polygon([((x-x0)*res, (y-y0)*res) for x, y in c], fill=1)
        area = np.sum(c[:, 0]*np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1)*c[:, 1])
        acc += np.array(im, int) * (1 if area > 0 else -1)
    return acc != 0


def linha_central(canal, x0, res):
    """A linha do meio da onda. Parte de um esboço e se recentra entre as duas margens."""
    esboco = np.array([(-6, 259), (8, 252), (40, 231), (80, 200), (112, 176), (130, 164), (150, 153), (178, 140), (208, 132), (230, 142),
        (237, 165), (231, 200), (214, 232), (188, 251), (168, 240), (155, 212), (136, 166), (116, 114), (98, 64), (78, 27), (54, 12),
        (30, 20), (10, 42), (-5, 62)], float)[::-1]
    def reamostrar(p, n):
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        t = np.linspace(0, s[-1], n)
        return np.c_[np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], s[-1]
    from scipy.interpolate import splprep, splev
    tck, _ = splprep(esboco.T, s=0); p = np.array(splev(np.linspace(0, 1, 1200), tck)).T
    dentro = lambda q: nd.map_coordinates(canal.astype(np.float32), [(q[:, 1]-x0)*res - .5, (q[:, 0]-x0)*res - .5], order=1, mode='nearest') > .5
    ds = np.arange(0, 22, .1)
    for volta in range(12):
        p, L = reamostrar(p, 1200)
        t = np.gradient(p, axis=0); t /= np.hypot(*t.T)[:, None]; nrm = np.c_[-t[:, 1], t[:, 0]]
        lado = []
        for sg in (1, -1):
            fora = ~np.array([dentro(p + nrm*sg*d) for d in ds])
            lado.append(np.where(fora.any(0), ds[fora.argmax(0)], np.nan))
        soma = lado[0] + lado[1]
        # só vale onde as duas margens são da onda: nem no cruzamento, nem onde a borda do quadrado corta
        m1, m2 = p + nrm*lado[0][:, None], p - nrm*lado[1][:, None]
        livre = lambda m: (m[:, 0] > 2) & (m[:, 1] < 262) & (m[:, 1] > .2)
        bom = (soma > 21.5) & (soma < 25.5) & dentro(p) & livre(m1) & livre(m2)
        bom = nd.binary_erosion(bom, iterations=6)
        c = p + nrm*((lado[0]-lado[1])/2)[:, None]
        u = np.linspace(0, 1, 1200)
        tck, _ = splprep(c[bom].T, u=u[bom], s=bom.sum()*.004)
        ini, fim = np.where(bom)[0][[0, -1]]
        meio = np.array(splev(u[ini:fim+1], tck)).T
        # as pontas saem do quadrado: o meio delas é a margem oficial mais meia largura
        p = np.r_[meio[::-1], [(6, 256.8), (-10, 264.5)]] if meio[0, 1] > meio[-1, 1] else np.r_[[(-10.5, 76.7), (5, 49.5)], meio, [(6, 256.8), (-10, 264.5)]]
        tck, _ = splprep(p.T, s=2); p = np.array(splev(np.linspace(0, 1, 1200), tck)).T
    p, L = reamostrar(p, 1200)
    # a meia largura em cada ponto; onde não há duas margens, interpola
    t = np.gradient(p, axis=0); t /= np.hypot(*t.T)[:, None]; nrm = np.c_[-t[:, 1], t[:, 0]]
    lado = [np.where(f.any(0), ds[f.argmax(0)], np.nan) for f in (~np.array([dentro(p + nrm*sg*d) for d in ds]) for sg in (1, -1))]
    soma = lado[0] + lado[1]; livre2 = livre(p + nrm*lado[0][:, None]) & livre(p - nrm*lado[1][:, None])
    ok = nd.binary_erosion((soma > 21.5) & (soma < 25.5) & dentro(p) & livre2, iterations=6)
    larg = nd.gaussian_filter1d(np.interp(np.arange(1200), np.where(ok)[0], np.maximum(*lado)[ok]), 8)
    return p, L, larg, ok


def main(saida):
    saida = Path(saida); saida.mkdir(parents=True, exist_ok=True)
    ds = re.findall(r' d="([^"]+)"', SVG.read_text())
    simbolo, nome, reg = (contornos(d) for d in ds[:3])
    # letras: junta contornos que se tocam na horizontal (o furo do "e", o pingo do "i")
    nome.sort(key=lambda c: c[:, 0].min()); letras = []
    for c in nome:
        if letras and c[:, 0].min() < max(k[:, 0].max() for k in letras[-1]) - 1: letras[-1].append(c)
        else: letras.append([c])
    grupos = [[c] for c in simbolo] + letras + [reg]
    print('peças do símbolo', len(simbolo), 'letras', len(letras))

    n = int((LADO + 2*FOLGA)*RES); x0 = -FOLGA
    tinta = pintar(simbolo, x0, x0, n, RES)
    # o quadrado inteiro: cantos do próprio contorno direito
    yy, xx = (np.mgrid[0:n, 0:n] + .5)/RES + x0
    r = np.where((xx < 132) & (yy > 132), 24.4, 26.7)      # raios medidos no traçado oficial
    dx = np.maximum(np.abs(xx-132) - (132-r), 0); dy = np.maximum(np.abs(yy-132) - (132-r), 0)
    quadrado = nd.binary_fill_holes((np.hypot(dx, dy) <= r) | tinta) & (np.abs(xx-132) <= 132) & (np.abs(yy-132) <= 132)
    canal = quadrado & ~tinta
    # fora do quadrado, a continuação do canal nas duas pontas
    p, L, larg, bom = linha_central(canal, x0, RES)
    print('comprimento da onda', round(L, 1), 'meia largura', round(float(larg.min()), 2), 'a', round(float(larg.max()), 2), 'medido em', round(float(bom.mean()), 2))

    from scipy.spatial import cKDTree
    meio = int(np.argmax(p[:, 0]))                         # a ponta direita da volta separa os dois ramos
    def ramo(a, b):
        d, k = cKDTree(p[a:b]).query(np.c_[xx.ravel(), yy.ravel()])
        return d.reshape(n, n), (k.reshape(n, n) + a)/1199.0*L
    (d1, s1), (d2, s2) = ramo(0, meio + 1), ramo(meio, 1200); d = np.minimum(d1, d2)
    dcan = nd.distance_transform_edt(~canal)/RES          # distância até o canal, fora dele
    # cada peça do símbolo fecha ao mesmo tempo: a distância vai de 0, no canal, a 100, no ponto mais longe da peça
    pecas, np_ = nd.label(nd.binary_dilation(tinta, iterations=2)); mx = nd.maximum(dcan, pecas, range(1, np_ + 1))
    perto = nd.distance_transform_edt(pecas == 0, return_distances=False, return_indices=True)
    dcan = dcan/np.array([1, *mx])[pecas[tuple(perto)]]*100
    dmar = nd.distance_transform_edt(~tinta)/RES          # distância até a tinta, dentro do canal
    # o meio do canal: sem o trecho em que a onda passa por baixo de si, nem a ponta arredondada
    amostra = lambda c: nd.map_coordinates(c, [(p[:, 1]-x0)*RES - .5, (p[:, 0]-x0)*RES - .5], order=1, mode='nearest')
    ramo2 = np.arange(1200) > meio + 150; cruza = np.where(ramo2, amostra(d1), 99).argmin()
    vale = (amostra(dmar) > 9.6) & ~((np.arange(1200) > cruza) & (amostra(d1) < 14))
    dv = cKDTree(p[vale]).query(np.c_[xx.ravel(), yy.ravel()])[0].reshape(n, n)
    q = np.where(tinta, 1.0, dv/(dv + dmar + 1e-6))         # 0 no meio do canal, 1 na margem
    campos = [d1, s1, d2, s2, dcan, dmar, q]
    with open(saida/'geometria.bin', 'wb') as f:
        f.write(struct.pack('<5i2f', n, len(p), len(grupos), len(simbolo), len(letras), RES, FOLGA))
        f.write(struct.pack('<f', L)); f.write(p.astype('<f4').tobytes()); f.write(larg.astype('<f4').tobytes())
        for c in campos: f.write(c.astype('<f4').tobytes())
        for g in grupos:
            f.write(struct.pack('<i', len(g)))
            for c in g: f.write(struct.pack('<i', len(c))); f.write(c.astype('<f4').tobytes())
    if '--ver' in sys.argv:
        from PIL import Image, ImageDraw
        im = Image.fromarray(np.uint8(np.dstack([tinta*255, canal*120, quadrado*60]))); dr = ImageDraw.Draw(im)
        dr.line([tuple((q_-x0)*RES) for q_ in p], fill=(255, 255, 0), width=3)
        im.save(saida/'geometria.png')


if __name__ == '__main__':
    main(sys.argv[1])
