"""Prepara a geometria imutável das assinaturas a partir dos ativos do brand."""
from pathlib import Path
import base64
import json
import xml.etree.ElementTree as ET

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
FONT = TTFont(ROOT / 'assets/v1/nro-letra.ttf')
GLYPHS = FONT.getGlyphSet()
CMAP = FONT.getBestCmap()
PLATFORMS = [
    ('studio', 'Studio'), ('broadcaster', 'Broadcaster'), ('soma', 'SOMA'),
    ('projects', 'Projects'), ('docs', 'Docs'), ('brand', 'Brand'),
    ('auth', 'Auth'), ('patrimonio', 'Patrimônio'),
]
KERN = FONT['kern'].kernTables[0].kernTable

def word(id_, name):
    outlines = []
    positions = []
    advance = 0
    previous = None
    for char in name:
        current = CMAP[ord(char)]
        advance += KERN.get((previous, current), 0)
        positions.append(advance)
        glyph = GLYPHS[current]
        previous = current
        pen = SVGPathPen(GLYPHS)
        glyph.draw(pen)
        if pen.getCommands():
            outlines.append([advance, pen.getCommands()])
        advance += glyph.width
    bottom = min(FONT['glyf'][CMAP[ord(c)]].yMin for c in name if c != ' ')
    # A base óptica acompanha o corpo das letras, com espaço extra para a cauda do j.
    body_bottom = min(FONT['glyf'][CMAP[ord(c)]].yMin for c in name if c not in ' jgpqy')
    first = FONT['glyf'][CMAP[ord(name[0])]]
    return dict(id=id_, name=name, width=advance, left=first.xMin,
                top=first.yMax, bottom=bottom, bodyBottom=body_bottom, positions=positions, outlines=outlines)

def official(filename):
    svg = ET.parse(ROOT / 'assets' / filename)
    square, wordmark, _ = [el.attrib['d'] for el in svg.iter() if el.tag.endswith('}path')]
    return dict(square=square, wordmark=wordmark)

def source(path):
    return base64.b64encode(path.read_bytes()).decode()

data = dict(platforms=[word(*p) for p in PLATFORMS],
            light=official('logo-imagotipo-black.svg'), dark=official('logo-imagotipo-white.svg'),
            font=source(ROOT / 'assets/v1/nro-letra.woff2'))
(HERE / 'geometria.js').write_text('/* Gerado por gerar.py. */\nconst assinaturas = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
