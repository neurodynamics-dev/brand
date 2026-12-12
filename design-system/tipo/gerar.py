"""Constrói NRO Letra a partir de traços originais em uma grade de 14 unidades.

Ferramentas de autoria: Inkscape e fontTools com Brotli. Os consumidores só
recebem a fonte pronta. As coordenadas sobem a partir da linha de base.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET
import subprocess
import unicodedata

from fontTools.fontBuilder import FontBuilder
from fontTools.ttLib import newTable
from fontTools.ttLib.tables._k_e_r_n import KernTable_format_0
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path

# Largura de desenho e linhas centrais. O espaço lateral é somado na exportação.
LETRAS = {
    'A': (10, 'M0 0 4.5 13.7 Q5 15 5.5 13.7 L10 0 M2 5.5 H8'),
    'B': (9.1, 'M0 .25 V13.75 Q2.25 14.1 4.65 14.1 Q8.9 14.1 8.9 10.5 Q8.9 7.1 4.55 7.1 Q9.1 7.1 9.1 3.65 Q9.1 -.08 4.65 -.08 Q2.3 -.08 0 .25 Z M0 7.1 H4.55'),
    'C': (10, 'M10 12.3 Q8.5 14 5.5 14 Q0 14 0 7 Q0 0 5.5 0 Q8.5 0 10 1.8'),
    'D': (9.9, 'M0 .3 V13.7 Q2.1 14.2 4.1 14.2 Q9.9 14.2 9.9 7 Q9.9 -.1 4.1 -.1 Q2 -.1 0 .3 Z'),
    'E': (8, 'M8 14 H0 V0 H8 M0 7.1 H6.7'),
    'F': (8, 'M0 0 V14 H8 M0 7 H6.6'),
    'G': (10, 'M9.8 12.3 Q8.5 14 5.5 14 Q0 14 0 7 Q0 0 5.6 0 Q8.5 0 10 1.6 V6.3 H6.2'),
    'H': (9.2, 'M0 0 V14 M9.2 0 V14 M0 7 H9.2'),
    'I': (2.4, 'M1.2 0 V14'),
    'J': (7.6, 'M7.6 14 V4.5 Q7.6 0 3.8 0 Q.9 0 0 2.2'),
    'K': (9.4, 'M0 0 V14 M9 14 0 5.5 M3.9 9.2 9.4 0'),
    'L': (8, 'M0 14 V0 H8'),
    'M': (11, 'M0 0 V14 L5.5 5.8 11 14 V0'),
    'N': (10, 'M0 0 V14 L10 0 V14'),
    'O': (11, 'M5.5 14 Q11 14 11 7 Q11 0 5.5 0 Q0 0 0 7 Q0 14 5.5 14 Z'),
    'P': (9, 'M0 0 V14 H4.4 Q9 14 9 9.7 Q9 5.5 4.4 5.5 H0'),
    'Q': (11.5, 'M5.5 14 Q11 14 11 7 Q11 0 5.5 0 Q0 0 0 7 Q0 14 5.5 14 Z M7.7 3.2 11.5 -1'),
    'R': (9.6, 'M0 0 V14 H4.4 Q9 14 9 10 Q9 6.2 4.4 6.2 H0 M4.4 6.2 9.6 0'),
    'S': (9.2, 'M8.9 13.45 Q6.85 14.07 4.65 14.07 Q.4 14.07 .4 10.55 Q.4 7.66 4.9 7.08 Q9.15 6.53 9.15 3.56 Q9.15 -.04 4.51 -.04 Q2.16 -.04 0 .66'),
    'T': (10, 'M0 14 H10 M5 14 V0'),
    'U': (10, 'M0 14 V5 Q0 0 5 0 Q10 0 10 5 V14'),
    'V': (10, 'M0 14 5 0 10 14'),
    'W': (15, 'M0 14 3.6 0 7.5 10 11.4 0 15 14'),
    'X': (10, 'M0 0 10 14 M0 14 10 0'),
    'Y': (10, 'M0 14 5 7 10 14 M5 7 V0'),
    'Z': (9, 'M0 14 H9 L0 0 H9'),
}
OVAL = 'M4.2 9.8 Q8.4 9.8 8.4 4.9 Q8.4 0 4.2 0 Q0 0 0 4.9 Q0 9.8 4.2 9.8 Z'
LETRAS.update({
    'a': (7.6, 'M.6 8.9 Q2.5 9.8 4.4 9.8 Q7.6 9.8 7.6 6.3 V.65 Q5.8 0 3.5 0 Q0 0 0 2.65 Q0 5.4 3.8 5.4 Q5.5 5.4 7.6 5'),
    'b': (8.1, 'M0 14.7 V.65 Q1.9 0 4.1 0 Q8.1 0 8.1 4.95 Q8.1 9.8 4.1 9.8 Q2.2 9.8 0 9.1'),
    'c': (7.4, 'M7.4 9.25 Q5.6 9.8 4 9.8 Q0 9.8 0 4.95 Q0 0 4 0 Q5.8 0 7.4 .63'),
    'd': (8.1, 'M8.1 14.7 V.65 Q6.2 0 4 0 Q0 0 0 4.95 Q0 9.8 4.1 9.8 Q5.9 9.8 8.1 9.1'),
    'e': (8.25, 'M.2 4.85 H8.25 Q8.25 9.8 4.18 9.8 Q0 9.8 0 4.98 Q0 0 4.55 0 Q6.55 0 8 .68'),
    'f': (5.7, 'M1.3 0 V10.9 Q1.3 14.5 4.6 14.5 H5.7 M0 9.4 H5.1'),
    'g': (8.2, 'M8.2 .7 Q6.1 0 4.1 0 Q0 0 0 4.9 Q0 9.8 4.1 9.8 Q6.2 9.8 8.2 9.05 V-.8 Q8.2 -4.5 4.6 -4.5 Q2.6 -4.5 .6 -3.9'),
    'h': (8, 'M0 14.7 V0 M0 9 Q2 9.8 4.1 9.8 Q8 9.8 8 5.35 V0'),
    'i': (0.4, 'M.2 0 V10.2 M.2 12 V13.7'),
    'j': (0.4, 'M.2 10.2 V-.9 Q.2 -3.55 -1.95 -3.55 H-2.58 M.2 12 V13.7'),
    'k': (8.1, 'M0 14.7 V0 M7.7 9.8 3.55 5.05 7.9 0'),
    'l': (0.4, 'M.2 14.7 V0'),
    'm': (12.7, 'M0 0 V9 Q1.65 9.8 3.7 9.8 Q6.55 9.8 6.55 5.4 V0 M5.8 8.9 Q7.6 9.8 9.4 9.8 Q12.7 9.8 12.7 5.4 V0'),
    'n': (8, 'M0 0 V9 Q2.05 9.8 4.2 9.8 Q8 9.8 8 5.35 V0'),
    'o': (8.4, OVAL),
    'p': (8.1, 'M0 -4.5 V9.12 Q1.95 9.8 4.1 9.8 Q8.1 9.8 8.1 4.9 Q8.1 0 4.1 0 Q2.1 0 0 .7'),
    'q': (8.1, 'M8.1 -4.5 V9.12 Q6.15 9.8 4 9.8 Q0 9.8 0 4.9 Q0 0 4 0 Q6 0 8.1 .7'),
    'r': (5.1, 'M0 0 V9.04 Q2 9.8 4.1 9.8 Q4.65 9.8 5.1 9.7'),
    's': (7.2, 'M7.05 9.22 Q5.2 9.8 3.55 9.8 Q.2 9.8 .2 7.35 Q.2 5.32 3.64 4.96 Q7.1 4.59 7.1 2.56 Q7.1 0 3.62 0 Q1.7 0 0 .59'),
    't': (4.6, 'M1.45 13.1 V3 Q1.45 .72 3.55 .72 H4.55 M-.45 9.7 H4.5'),
    'u': (8, 'M0 9.8 V4.45 Q0 0 3.85 0 Q5.9 0 8 .81 V9.8'),
    'v': (8.5, 'M0 9.8 4.25 0 8.5 9.8'),
    'w': (12.8, 'M0 9.8 3.1 0 6.4 7.5 9.7 0 12.8 9.8'),
    'x': (8.1, 'M0 9.8 8.1 0 M0 0 8.1 9.8'),
    'y': (8.5, 'M0 9.8 4.3 .2 M8.5 9.8 3.2 -2.8 Q2.5 -4.6 .4 -4.6'),
    'z': (7.3, 'M0 9.8 H7.3 L0 0 H7.3'),
})
ACENTOS = {'acute':'M-1 1 1.5 3', 'grave':'M1 1 -1.5 3', 'circumflex':'M-2 1 0 3 2 1',
           'dieresis':'M-1.7 1.6 V1.8 M1.7 1.6 V1.8', 'tilde':'M-2.5 1.3 Q-1.4 3 -.1 1.9 Q1.2 .8 2.5 2.4',
           'cedilla':'M.2 -.2 -.8 -1.5 Q2.3 -1.7 1.2 -3.3 Q.4 -4.3 -1.4 -3.8'}
MARCAS = dict(zip('\u0301\u0300\u0302\u0308\u0303\u0327', ACENTOS))
destino = Path(__file__).resolve().parents[2] / 'assets/v1'
chars = list(LETRAS) + list('áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ')
glyphs = {n: TTGlyphPen(None).glyph() for n in ['.notdef','space']}
metrics = {'.notdef': (500, 0), 'space': (260, 0)}
cmap = {32:'space'}

with TemporaryDirectory() as tmp:
    svg = ET.Element('svg', xmlns='http://www.w3.org/2000/svg', width='64', height='64')
    for char, (width, d) in (LETRAS | {'dotlessi': (1.3, 'M.2 0 V9.8')} | {k:(0,v) for k,v in ACENTOS.items()}).items():
        ET.SubElement(svg, 'path', id=char, d=d, style='fill:none;stroke:black;stroke-width:1.6;stroke-linecap:butt;stroke-linejoin:round')
    filename = Path(tmp)/'traits.svg'
    ET.ElementTree(svg).write(filename,encoding='utf-8')
    subprocess.run(['inkscape',str(filename),'--actions=select-all;object-stroke-to-path;export-filename:'+str(Path(tmp)/'contours.svg')+';export-plain-svg;export-do'],check=True)
    paths = {el.get('id'):el.get('d') for el in ET.parse(Path(tmp)/'contours.svg').iter() if el.get('d')}
    for char in chars:
        original, *accent = unicodedata.normalize('NFD',char)
        width = LETRAS[original][0]
        pen = TTGlyphPen(None)
        curve = Cu2QuPen(pen, 0.7, reverse_direction=True)
        scale = 48
        base = 'dotlessi' if original == 'i' and accent else original
        parse_path(paths[base],TransformPen(curve,(scale,0,0,scale,70,0)))
        if accent:
            key = MARCAS[accent[0]]
            y = 0 if key=='cedilla' else 14.8 if original.isupper() else 10.8
            parse_path(paths[key],TransformPen(curve,(scale,0,0,scale,70+width*scale/2,y*scale)))
        name = 'uni%04X' % ord(char)
        glyph = pen.glyph()
        if original == 'A':
            # Prolonga as bordas inclinadas das duas hastes até a linha de base.
            # Os quatro vértices dos terminais estão abaixo da barra transversal.
            for i, (x, y) in enumerate(glyph.coordinates):
                if abs(y) < scale:
                    slope = 4.5 / 13.7 if x < 70 + width * scale / 2 else -4.5 / 13.7
                    glyph.coordinates[i] = (round(x - y * slope), 0)
        # Corte oblíquo nas hastes altas. A inclinação é pequena para
        # permanecer visível sem formar pontas no tamanho do cabeçalho.
        if original in 'bdhklt':
            topo = max(y for x, y in glyph.coordinates)
            for i, (x, y) in enumerate(glyph.coordinates):
                if y == topo:
                    glyph.coordinates[i] = (x, y + (6 if x >= (70 + width * scale / 2 if original == 'd' else 72) else -6))
        # Espaçamento pela borda de tinta. No j, a haste tem o mesmo eixo
        # do i e a cauda avança sob a letra anterior.
        left = 47 if original in 'ijlI' else 35 if original == 't' else 43
        right = 49 if original in 'ijlI' else 35 if original in 'tr' else 43
        xmin = min(x for x, y in glyph.coordinates)
        if original == 'j':
            stem = min(x for x, y in glyph.coordinates if y >= 480)
            left -= stem - xmin
        glyph.coordinates.translate((left - xmin, 0))
        glyphs[name] = glyph
        metrics[name] = (max(x for x,y in glyph.coordinates) + right, left)
        cmap[ord(char)] = name

font = FontBuilder(1000,isTTF=True)
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(cmap)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
# Ajustes ópticos em unidades por mil, também lidos pelo exportador SVG.
pairs = {
    'Po': -16, 'Pr': -18, 'Br': -9, 'St': -22, 'rt': -10, 'ta': -9,
    'tu': -8, 'ts': -6, 'Pa': -34, 'Au': -25,
    # O vazio junto às diagonais e aos terminais abertos varia conforme o vizinho.
    'MA': -24, 'SO': -13, 'ro': -34, 'ra': -29, 'ri': -12,
    'ca': -23, 'cs': -18, 'ct': -9, 'te': -13, 'st': -10, 'at': -12,
    # Um pouco de ar entre hastes paralelas, sobretudo em tamanho de cabeçalho.
    'di': 6, 'im': 5, 'ni': 5,
}
kern = newTable('kern')
kern.version = 0
sub = KernTable_format_0()
sub.version, sub.coverage = 0, 1
sub.kernTable = {(cmap[ord(a)], cmap[ord(b)]): v for (a,b),v in pairs.items()}
kern.kernTables = [sub]
font.font['kern'] = kern
font.setupHorizontalHeader(ascent=920,descent=-260)
font.setupNameTable({'familyName':'NRO Letra','styleName':'Regular','fullName':'NRO Letra Regular','psName':'NROLetra-Regular','version':'Version 0.5','uniqueFontIdentifier':'NRO Letra Regular 0.5'})
font.setupOS2(sTypoAscender=920,sTypoDescender=-260,usWinAscent=920,usWinDescent=260,usWeightClass=400)
font.setupPost()
font.font['head'].fontRevision = 0.5
font.font.recalcTimestamp = False
font.font['head'].created = font.font['head'].modified = 3847737600
font.save(destino/'nro-letra.ttf')
font.font.flavor = 'woff2'
font.save(destino/'nro-letra.woff2')
