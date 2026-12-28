#!/usr/bin/env python3
"""A marca da NeuroDynamics em código: cores, letras, campo de cor e o sinal em pontos.

Os outros scripts partem daqui. Sozinho, desenha uma peça com uma foto que a
pessoa enviou (as do banco de imagens saem de gerar_peca, no conector):

    python3 neuro.py peca.json saida.png

    {"formato": "feed", "familia": "retina", "selo": "Pesquisa",
     "titulo": "O que o músculo diz antes do passo", "apoio": "Artigo no JNER",
     "foto": "minha-foto.jpg", "credito": "Foto: Ana Souza"}
"""
import json
import math
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
ASSETS, FONTES = RAIZ / "assets", RAIZ / "fontes"

# base, luz no canto de cima, sombra embaixo, claro (fundo de destaque em papel)
FAMILIAS = {
    "cortex": ("#00594F", "#2C9384", "#00352F", "#E3EFEC"), "void": ("#050807", "#00594F", "#00352F", "#E8EDEB"),
    "ion": ("#0E5750", "#2B9C90", "#073833", "#D9F7F2"), "retina": ("#142A75", "#3456E3", "#0D1C52", "#E0E6FC"),
    "neuron": ("#1F4A22", "#5AA65E", "#102E13", "#E4F2E3"), "nexo": ("#251C66", "#5A4ED4", "#17104A", "#E7E5FA"),
    "dendrito": ("#3B2A7A", "#7C67D9", "#21164D", "#EEE8FE"), "ritmo": ("#6B2E08", "#D9712F", "#451B02", "#FFEDE0"),
    "lumen": ("#5C4300", "#A8830A", "#3A2A00", "#FFF9D6"), "glia": ("#38483F", "#6E8577", "#222D27", "#E9EFEA"),
    "plexo": ("#7A1C48", "#CE4C86", "#4C0E2B", "#FFE6F0"), "iris": ("#5C2168", "#A855B9", "#381041", "#F8E7FC"),
    "impulso": ("#7F1722", "#D23F4C", "#520C14", "#FFE4E6"),
}
SYNAPSE = "#CEDC00"
MESA, SUPERFICIE, MIOLO = "#E8EDEB", "#FCFDFC", "#EFF3F1"          # os três planos do papel
TINTA, TINTA2, TINTA3, LINHA = "#0B1210", "#35403C", "#56615D", "#D5DCD9"
# largura, altura, faixa coberta pela rede em cima e embaixo
FORMATOS = {
    "feed": (1080, 1350, 0, 0), "quadrado": (1080, 1080, 0, 0), "story": (1080, 1920, 250, 320),
    "paisagem": (1200, 628, 0, 0), "thumb": (1280, 720, 0, 0), "slide": (1920, 1080, 0, 0),
}


class Erro(SystemExit):
    """Mensagem que diz o que mudar no arquivo de entrada."""


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def familia(nome):
    if nome not in FAMILIAS:
        raise Erro(f"Família desconhecida: {nome}. Use uma destas: {', '.join(FAMILIAS)}.")
    return FAMILIAS[nome]


def ler_json(caminho):
    try:
        return json.loads(Path(caminho).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        raise Erro(f"Não foi possível ler {caminho}: {e}")


@lru_cache(maxsize=256)
def fonte(nome, tam):
    return ImageFont.truetype(str(FONTES / f"{nome}.ttf"), max(1, round(tam)))


def largura(t, nome, tam, esp=0.0):
    return fonte(nome, tam).getlength(t) + esp * tam * max(0, len(t) - 1)


def quebrar(t, nome, tam, maxl, esp=0.0):
    """Linhas que cabem em maxl. Palavra maior que a linha é partida; a última linha não fica com uma palavra só."""
    larg = lambda s: largura(s, nome, tam, esp)
    saida = []
    for par in str(t).split("\n"):
        atual = ""
        for p in par.split():
            junto = f"{atual} {p}" if atual else p
            if larg(junto) <= maxl:
                atual = junto
                continue
            if atual:
                saida.append(atual)
            while larg(p) > maxl and len(p) > 1:
                n = len(p) - 1
                while n > 1 and larg(p[:n]) > maxl:
                    n -= 1
                saida.append(p[:n])
                p = p[n:]
            atual = p
        if atual:
            saida.append(atual)
        pen = saida[-2].split() if len(saida) > 1 else []
        if atual and " " not in atual and len(pen) >= 3:
            nova = f"{pen.pop()} {atual}"
            if larg(nova) <= maxl:
                saida[-2:] = [" ".join(pen), nova]
    return saida


def _luminancia(c):
    v = [x / 255 for x in c]
    v = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]


def contraste(a, b):
    la, lb = sorted((_luminancia(a), _luminancia(b)), reverse=True)
    return (la + .05) / (lb + .05)


def campo(w, h, nome="cortex"):
    """O campo de cor: a base, a luz no canto de cima à direita e a sombra embaixo à esquerda."""
    base, luz, sombra = (np.array(rgb(c), float) for c in familia(nome)[:3])
    f = 1.0
    while f > 0 and contraste(base + (luz - base) * f, (255, 255, 255)) < 4.5:
        f -= .05
    y, x = np.mgrid[0:h, 0:w]
    def mancha(cx, cy, rx, ry, fim):
        d = np.hypot((x / w - cx) / rx, (y / h - cy) / ry)
        return np.clip(1 - d / fim, 0, 1)[..., None]
    img = np.broadcast_to(base, (h, w, 3))
    img = img + (sombra - img) * mancha(0, 1, .9, .7, .72)
    img = img + (luz - img) * mancha(.92, 0, .95, .7, .7) * f
    return Image.fromarray(np.uint8(np.clip(img + .5, 0, 255)))


def pontos(w, h, semente=1.0, centro=.46, calmo=None, escala=2):
    """O sinal em pontos, como máscara (L). calmo(x, y) de 0 a 1 apaga onde passa texto."""
    m = Image.new("L", (w * escala, h * escala), 0)
    d = ImageDraw.Draw(m)
    passo, s = .0245 * math.sqrt(w * h), semente * 7.3
    y = passo / 2
    while y < h:
        x = passo / 2
        while x < w:
            u, v = x / w, y / h
            c = centro + .16 * math.sin(u * 5.2 + s) + .07 * math.sin(u * 11 + s * 2.1)
            k = max(0, 1 - abs(v - c) / (.2 + .12 * math.sin(u * 3 + s)))
            r = (k ** 1.6 * .42 + .045) * passo
            op = (.16 + .62 * k * (.35 + .65 * u)) * (1 - .85 * (calmo(x, y) if calmo else 0))
            if op > .02:
                d.ellipse([(x - r) * escala, (y - r) * escala, (x + r) * escala, (y + r) * escala], fill=int(op * 255))
            x += passo
        y += passo
    return m.resize((w, h), Image.LANCZOS) if escala > 1 else m


def escrever(d, x, y, t, nome, tam, cor=(255, 255, 255, 255), esp=0.0):
    """Escreve com a linha de base em y e o espaço entre letras em fração do corpo."""
    f = fonte(nome, tam)
    if not esp:
        d.text((x, y), t, font=f, fill=cor, anchor="ls")
        return
    for i, ch in enumerate(t):
        # a posição sai da linha inteira, para guardar o kerning da fonte
        d.text((x + f.getlength(t[:i + 1]) - f.getlength(ch) + esp * tam * i, y), ch, font=f, fill=cor, anchor="ls")


def compor(p, w, h, seguro=(0, 0), janela=False):
    """A peça em partes: (fundo, camada de texto, caixa da imagem ou None, calmo).

    O mesmo desenho de gerar_peca, no conector. Quem anima mexe só no sinal."""
    deitada = w > h * 1.2
    u = min(w, h * 1.3) if deitada else w
    M = u * .065
    x0, x1 = M, (w * (.56 if janela else .7) if deitada else w - M)
    xs = w - M if deitada and not janela else x1
    larg, topo, chao = x1 - x0, seguro[0] + M, h - seguro[1] - M
    camada = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    d = ImageDraw.Draw(camada)

    hl = u * (.27 if deitada else .34) * 214 / 1253
    logo = Image.open(ASSETS / "logo-imagotipo-white.png").convert("RGBA")
    logo = logo.resize((round(hl * logo.width / logo.height), round(hl)), Image.LANCZOS)
    camada.alpha_composite(logo, (round(x0), round(topo)))
    selo = p.get("selo")
    if selo:
        t, livre = u * .028, xs - x0 - logo.width - u * .1
        real = largura(selo, "instrument-sans-500", t)
        if real > livre:
            t = max(t * .72, t * livre / real)
            real = largura(selo, "instrument-sans-500", t)
            if real > livre + 2:
                raise Erro(f'O selo "{selo}" não cabe. Encurte.')
        b = topo + hl / 2 + t * .35
        escrever(d, xs - real, b, selo, "instrument-sans-500", t)
        if p.get("destacar_selo"):
            cx, cy, r = xs - real - t * .75, b - t * .35, t * .32
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SYNAPSE)
    abaixo = topo + hl + M * .8

    if not p.get("titulo"):
        raise Erro("Falta o titulo.")
    fmin = h * .34 if janela and not deitada else 0
    tt, k = u * (.075 if p.get("numero") else .114), 1.0
    for _ in range(16):
        blocos = []
        if p.get("numero"):
            n = str(p["numero"])
            t = u * .25 * k
            t *= min(1, larg / largura(n, "archivo-400", t, -.05))
            blocos.append((t * .8 + u * .035, lambda y, t=t, n=n: escrever(d, x0 - t * .03, y + t * .74, n, "archivo-400", t, esp=-.05)))
        ls = quebrar(p["titulo"], "archivo-450", tt, larg, -.04)
        blocos.append((len(ls) * tt - tt * .1, lambda y, ls=ls, t=tt: [escrever(d, x0 - t * .03, y + t * (i + .78), l, "archivo-450", t, esp=-.04) for i, l in enumerate(ls)]))
        for chave, corpo, antes, op in (("apoio", max(.8, k) * u * .036, u * .035, 230), ("credito", max(u * .02, 13), u * .03, 217)):
            if p.get(chave):
                ls = quebrar(p[chave], "instrument-sans-400", corpo, larg)
                blocos.append((antes + len(ls) * corpo * 1.4, lambda y, ls=ls, t=corpo, a=antes, op=op: [escrever(d, x0, y + a + t * (1.4 * i + 1), l, "instrument-sans-400", t, (255, 255, 255, op)) for i, l in enumerate(ls)]))
        alt = sum(b[0] for b in blocos)
        if alt <= chao - abaixo - fmin - (M * .7 if fmin else 0):
            break
        k *= .93
        tt *= .93
    else:
        raise Erro(f'O texto não cabe: "{p["titulo"][:50]}…". Encurte o título ou o apoio.')
    y0 = y = chao - alt
    for a, des in blocos:
        des(y)
        y += a

    caixa = None
    if janela:
        caixa = (x1 + M, M, w - M, h - M) if deitada else (M, abaixo, w - M, y0 - M * .7)
        caixa = tuple(round(v) for v in caixa)
    folga, ramo = u * .05, u * .12
    lim = lambda v: min(1, max(0, v))
    def calmo(x, yy):
        alto = lim((topo + hl + folga + ramo - yy) / ramo)
        ey = lim((yy - (y0 - folga - ramo * .4)) / ramo)
        ex = lim((x1 + ramo - x) / ramo) if deitada else 1
        return max(alto * (ex if deitada and not selo else 1), ey * ex)
    centro = .5 if deitada else min(.5, max(.24, (abaixo + y0) / 2 / h))
    return campo(w, h, p.get("familia", "cortex")), camada, caixa, (calmo, centro)


def recorte(caminho, w, h):
    try:
        im = ImageOps.exif_transpose(Image.open(caminho)).convert("RGB")
    except OSError as e:
        raise Erro(f"Não foi possível abrir a imagem {caminho}: {e}")
    return ImageOps.fit(im, (w, h), Image.LANCZOS)


def mascara_cantos(w, h, r):
    m = Image.new("L", (w * 3, h * 3), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w * 3 - 1, h * 3 - 1], r * 3, fill=255)
    return m.resize((w, h), Image.LANCZOS)


def raio(w, h):
    return round((min(w, h * 1.3) if w > h * 1.2 else w) * .03)


def peca(p, w, h, seguro=(0, 0)):
    fundo, camada, caixa, (calmo, centro) = compor(p, w, h, seguro, bool(p.get("foto")))
    if caixa:
        cw, ch = caixa[2] - caixa[0], caixa[3] - caixa[1]
        fundo.paste(recorte(p["foto"], cw, ch), caixa[:2], mascara_cantos(cw, ch, raio(w, h)))
    else:
        fundo.paste((255, 255, 255), (0, 0), pontos(w, h, p.get("semente", 1), centro, calmo))
    return Image.alpha_composite(fundo.convert("RGBA"), camada).convert("RGB")


def main():
    if len(sys.argv) != 3:
        raise Erro(__doc__)
    p = ler_json(sys.argv[1])
    if p.get("formato") not in FORMATOS:
        raise Erro(f"formato: use um destes: {', '.join(FORMATOS)}.")
    w, h, a, b = FORMATOS[p["formato"]]
    peca(p, w, h, (a, b)).save(sys.argv[2])
    print(f"{sys.argv[2]}: {w}×{h}")


if __name__ == "__main__":
    main()
