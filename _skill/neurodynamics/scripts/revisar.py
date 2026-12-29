#!/usr/bin/env python3
"""Confere uma peça contra a marca: PPTX, DOCX, PNG, JPG ou MP4.

    python3 revisar.py arquivo [arquivo...]

Diz o que está errado, onde e o que fazer. "erro" precisa mudar; "olhar" pede uma decisão.
Sai com 1 se houver erro. Não vê composição, hierarquia nem se o texto é verdade: para isso,
abra a peça como imagem e siga a lista de revisão em ../referencias/marca.md.
"""
import re
import subprocess
import sys
from pathlib import Path

import neuro as n

LETRAS = {"Archivo", "Archivo Medium", "Archivo SemiBold", "Instrument Sans", "Instrument Sans Medium", "IBM Plex Mono", "Instrument Serif", "NRO Letra"}
NEUTRAS = {n.MESA, n.SUPERFICIE, n.MIOLO, n.TINTA, n.TINTA2, n.TINTA3, n.LINHA, n.SYNAPSE, "#FFFFFF", "#000000", "#616C68", "#1D1D1F", "#050807",
           "#C4CCC9", "#9AA5A1", "#2E3533", "#F7F4EE", "#E6DFD3", "#C9BFAF", "#4A453E", "#595959"}
CORES = NEUTRAS | {c for f in n.FAMILIAS.values() for c in f} | {
    "#A9CCC4", "#93E8DB", "#5BBFB0", "#0B4F48", "#B3D9B0", "#C3D3C7", "#8AA894", "#2E4636", "#A9B9F6", "#BAB4F0", "#CDBEFC", "#A78BFA", "#3B2378",
    "#FFEE8A", "#FFD91A", "#594A00", "#FFCBA6", "#FF9B5E", "#FFAEB5", "#FF4F61", "#6E0A1A", "#FFB9D3", "#FF70A6", "#6B0F38", "#EBBAF5", "#D676EB", "#4E0F5E"}
EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u2712\u2714-\u27BF\uFE0F]")
achados = []


def achar(nivel, onde, o_que):
    if (nivel, onde, o_que) not in achados:
        achados.append((nivel, onde, o_que))


def conferir_texto(t, onde):
    t = t.strip()
    if not t:
        return
    trecho = f'"{t[:45]}"'
    if EMOJI.search(t):
        achar("erro", onde, f"emoji em {trecho}: tire")
    if "!" in t:
        achar("erro", onde, f"exclamação em {trecho}: use ponto, ou nada")
    if "·" in t or " | " in t:
        achar("erro", onde, f"ponto médio ou barra como separador em {trecho}: use vírgula ou outra linha")
    if "—" in t and not t.startswith("—"):
        achar("erro", onde, f"travessão em {trecho}: use vírgula, dois-pontos ou outra frase")
    letras = [c for c in t if c.isalpha()]
    if len(letras) > 12 and all(c.isupper() for c in letras) and " " in t:
        achar("erro", onde, f"caixa alta em {trecho}: use caixa de frase")
    if re.search(r"\d\.\d(?!\d{2})", t) and not re.search(r"\d\.\d+\.|v\d|https?:|www", t):
        achar("olhar", onde, f"ponto decimal em {trecho}? Em português é vírgula: 0,94")
    if re.search(r"lorem ipsum|\bXX+\b|\[(nome|data|título)[^\]]*\]", t, re.I):
        achar("erro", onde, f"texto de exemplo esquecido em {trecho}")


def conferir_xml(partes):
    """Cores e letras escritas no arquivo, por parte."""
    familias = set()
    for nome, xml in partes:
        for c in {f"#{x.upper()}" for x in re.findall(r'(?:srgbClr val|w:color w:val|w:fill)="([0-9A-Fa-f]{6})"', xml)}:
            if c not in CORES:
                achar("erro", nome, f"cor fora da paleta: {c}")
            for f, tons in n.FAMILIAS.items():
                if c in tons and c not in NEUTRAS and f not in ("cortex", "void"):
                    familias.add(f)
        for l in set(re.findall(r'<a:latin[^>]*typeface="([^"+]+)"', xml) + re.findall(r'w:ascii="([^"]+)"', xml)):
            if l not in LETRAS:
                achar("erro", nome, f"letra fora da marca: {l}. Títulos em Archivo, texto em Instrument Sans, dados em IBM Plex Mono")
    if len(familias) > 1:
        achar("olhar", "arquivo", f"mais de uma família de cor ({', '.join(sorted(familias))}): use uma por peça")


def pptx(arq):
    from pptx import Presentation
    p = Presentation(arq)
    W, H = p.slide_width, p.slide_height
    if abs(W / H - 16 / 9) > .01:
        achar("erro", "arquivo", "a apresentação não está em 16:9")
    partes = []
    for i, s in enumerate(p.slides, 1):
        onde = f"lâmina {i}"
        partes.append((onde, s.part.blob.decode("utf-8", "replace")))
        t = s.shapes.title
        if t is None or not t.text_frame.text.strip():
            achar("erro", onde, "sem título: o leitor de tela e o índice precisam dele")
        palavras = 0
        for f in s.shapes:
            if min(f.left, f.top) < -9525 or f.left + f.width > W + 9525 or f.top + f.height > H + 9525:
                achar("erro", onde, f'"{f.name}" sai da lâmina')
            if f.shape_type == 13 and not f._element.nvPicPr.cNvPr.get("descr") and "decorative" not in f._element.nvPicPr.xml:
                achar("erro", onde, f'imagem "{f.name}" sem texto alternativo')
            quadros = [f.text_frame] if f.has_text_frame else [c.text_frame for l in f.table.rows for c in l.cells] if f.has_table else []
            for q in quadros:
                conferir_texto(q.text.replace("\v", " "), onde)
                palavras += len(q.text.split())
                for par in q.paragraphs:
                    if par.alignment == 4:
                        achar("erro", onde, "texto justificado: alinhe à esquerda")
                    for r in par.runs:
                        if r.font.size and r.font.size.pt < 9:
                            achar("erro", onde, f"letra de {r.font.size.pt:g} pt: o mínimo é 9")
        if palavras > 110:
            achar("olhar", onde, f"{palavras} palavras: divida em duas")
    conferir_xml(partes)


def docx(arq):
    from docx import Document
    d = Document(arq)
    corpo = d.element.body
    for p in corpo.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p"):
        conferir_texto("".join(t.text or "" for t in p.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t")), "texto")
    xml = d.part.blob.decode("utf-8", "replace") if not hasattr(d.element, "xml") else d.element.xml
    if 'w:jc w:val="both"' in xml:
        achar("erro", "texto", "texto justificado: alinhe à esquerda")
    s = d.sections[0]
    if abs(s.page_width.mm - 210) > 1 or abs(s.page_height.mm - 297) > 1:
        achar("erro", "página", "a folha não é A4")
    if not re.search(r'w:pStyle w:val="(Title|Heading\d)"', xml):
        achar("erro", "texto", "sem estilo de título: o Word não monta o índice")
    for v in re.findall(r"<wp:docPr [^>]*>", xml):
        if 'descr="' not in v or 'descr=""' in v:
            achar("erro", "imagem", "sem texto alternativo")
    conferir_xml([("texto", xml)])


def imagem(im, onde="imagem"):
    import numpy as np
    w, h = im.size
    if onde == "imagem" and not any(abs(w / h - a / b) < .01 and w >= a for a, b in [(f[0], f[1]) for f in n.FORMATOS.values()] + [(1584, 396)]):
        achar("olhar", onde, f"{w}×{h} não é um formato da marca: {', '.join(f'{k} {f[0]}×{f[1]}' for k, f in n.FORMATOS.items())}")
    a = np.asarray(im.convert("RGB").resize((160, max(1, round(160 * h / w)))), int)
    borda = np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3), a[:, :4].reshape(-1, 3), a[:, -4:].reshape(-1, 3)])
    # cada ponto da borda tem de cair entre dois tons de uma família, ou num neutro
    melhor = 1.0
    for tons in [[n.rgb(c) for c in f[:3]] for f in n.FAMILIAS.values()] + [[n.rgb(c)] * 2 for c in (n.MESA, n.SUPERFICIE, "#FFFFFF", "#F7F4EE")]:
        d = np.full(len(borda), 1e9)
        for i in range(len(tons)):
            for j in range(i + 1, len(tons)):
                p, v = np.array(tons[i], float), np.array(tons[j], float) - tons[i]
                t = np.clip(((borda - p) @ v) / max(1e-9, v @ v), 0, 1)[:, None]
                d = np.minimum(d, np.linalg.norm(borda - p - t * v, axis=1))
        melhor = min(melhor, float((d > 40).mean()))
    if melhor > .35:
        achar("olhar", onde, "o fundo não parece um campo de cor nem um papel da marca")


def video(arq):
    import tempfile
    from PIL import Image
    v = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration", "-of", "default=nw=1", arq],
                       capture_output=True, text=True).stdout
    at = dict(l.split("=") for l in v.splitlines() if "=" in l and not l.startswith("codec_type"))
    w, h, dur = int(at.get("width", 0)), int(at.get("height", 0)), float(at.get("duration", 0))
    if not w:
        achar("erro", "vídeo", "sem imagem")
        return
    if min(w, h) < 1080:
        achar("erro", "vídeo", f"{w}×{h}: o menor lado precisa de 1080")
    if "codec_type=audio" not in v:
        achar("erro", "vídeo", "sem trilha de áudio: o sting precisa do piano")
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(max(0, dur - 1)), "-i", arq, "-frames:v", "1", f"{t}/f.png"])
        cantos = [Image.open(f"{t}/f.png").convert("RGB").getpixel(p) for p in ((4, 4), (w - 5, 4), (4, h - 5), (w - 5, h - 5))] if Path(f"{t}/f.png").exists() else []
    if not cantos or not any(all(max(abs(a - b) for a, b in zip(c, n.rgb(f))) < 14 for c in cantos) for f in ("#00352F", "#FFFFFF", "#050807")):
        achar("olhar", "vídeo", "não achei o sting no encerramento")


def main():
    if len(sys.argv) < 2:
        raise n.Erro(__doc__)
    falhou = False
    for arq in sys.argv[1:]:
        achados.clear()
        ext = Path(arq).suffix.lower()
        if not Path(arq).exists():
            raise n.Erro(f"Não achei {arq}.")
        if ext in (".pptx", ".docx"):
            (pptx if ext == ".pptx" else docx)(arq)
        elif ext in (".png", ".jpg", ".jpeg"):
            from PIL import Image
            imagem(Image.open(arq))
        elif ext == ".mp4":
            video(arq)
        else:
            raise n.Erro(f"{arq}: use PPTX, DOCX, PNG, JPG ou MP4.")
        erros = sum(a[0] == "erro" for a in achados)
        falhou |= erros > 0
        print(f"{arq}: {erros} erros, {len(achados) - erros} para olhar")
        for nivel, onde, o_que in sorted(achados, key=lambda a: a[0]):
            print(f"  {nivel:5}  {onde}: {o_que}")
    sys.exit(falhou)


if __name__ == "__main__":
    main()
