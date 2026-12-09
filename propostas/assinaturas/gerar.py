"""Prepara a geometria imutável das assinaturas a partir dos ativos do brand."""
from pathlib import Path
import base64
import json
import re
import xml.etree.ElementTree as ET

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
FONT = TTFont(ROOT / 'assets/v1/nro-letra.ttf')
GLYPHS = FONT.getGlyphSet()
CMAP = FONT.getBestCmap()
PLATFORMS = [
    ('studio', 'Studio', 'iris', 'Íris'),
    ('broadcaster', 'Broadcaster', 'ritmo', 'Ritmo'),
    ('portal', 'Portal do Membro', 'cortex', 'Cortex'),
    ('projects', 'Projects', 'retina', 'Retina'),
    ('docs', 'Docs', 'ion', 'Íon'),
    ('manual', 'Manual da Marca', 'neuron', 'Neuron'),
]
palette = dict(re.findall(r'--([\w-]+):\s*(#[\da-fA-F]{6})', (ROOT / 'design-system/tokens.css').read_text()))
# The N starts at x=344.01. Its ink runs from y=72.04 to y=192.64.
# Baseline and cap height belong to the vector artwork, not a CSS line box.
def word(id_, name, family, label):
    outlines = []
    advance = 0
    for char in name:
        glyph = GLYPHS[CMAP[ord(char)]]
        pen = SVGPathPen(GLYPHS)
        glyph.draw(pen)
        if pen.getCommands():
            outlines.append([advance, pen.getCommands()])
        advance += glyph.width
    bottom = min(FONT['glyf'][CMAP[ord(c)]].yMin for c in name if c != ' ')
    first = FONT['glyf'][CMAP[ord(name[0])]]
    return dict(id=id_, name=name, family=label, width=advance, left=first.xMin,
                top=first.yMax, bottom=bottom, outlines=outlines, paper=palette[family+'-light'],
                light=palette[family+'-dark'], dark=palette[family+'-medium'])

def official(filename):
    svg = ET.parse(ROOT / 'assets' / filename)
    square, wordmark, registered = [el.attrib['d'] for el in svg.iter() if el.tag.endswith('}path')]
    return dict(square=square, wordmark=wordmark, registered=registered)

def source(path):
    return base64.b64encode(path.read_bytes()).decode()

data = dict(platforms=[word(*p) for p in PLATFORMS],
            light=official('logo-imagotipo-black.svg'), dark=official('logo-imagotipo-white.svg'),
            font=source(ROOT / 'assets/v1/nro-letra.woff2'))
(HERE / 'geometria.js').write_text('/* Gerado por gerar.py. */\nconst assinaturas = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
