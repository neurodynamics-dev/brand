"""Gera os mestres compatíveis e NRO Serif variável com fontTools + Brotli.

Execute com python3 gerar.py. Na grade de desenho, cada
unidade do desenho vale 10 unidades da fonte (1000 UPM).
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from math import hypot
import unicodedata

from fontTools import varLib
from fontTools.designspaceLib import DesignSpaceDocument, AxisDescriptor, SourceDescriptor, InstanceDescriptor
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.agl import UV2AGL
from desenho import GLIFOS

DESTINO = Path(__file__).resolve().parents[3] / 'assets/v1'
# Os acentos têm a própria espessura e ficam afastados das hastes.
ACENTOS = {
    '\u0301': 'M-6 -5 L2 -17 H11 L-1 -5 Z',
    '\u0300': 'M-11 -17 H-2 L6 -5 H1 Z',
    '\u0302': 'M-12 -5 L-2 -16 H3 L13 -5 H7 L0 -10 L-6 -5 Z',
    '\u0308': 'M-9 -14 A3.7 3.7 0 1 1 -9 -6.6 A3.7 3.7 0 1 1 -9 -14 Z M7 -14 A3.7 3.7 0 1 1 7 -6.6 A3.7 3.7 0 1 1 7 -14 Z',
    '\u0303': 'M-13 -7 Q-9 -18 -1 -13 Q6 -8 11 -15 L13 -12 Q9 -2 1 -7 Q-6 -12 -11 -5 Z',
    '\u0327': 'M-1 -1 H4 L1 5 Q10 5 9 11 Q8 18 -5 19 L-7 15 Q3 14 3 11 Q4 8 -4 8 Z',
    '\u030a': 'M0 -20 A7.5 7.5 0 1 1 0 -5 A7.5 7.5 0 1 1 0 -20 Z M0 -16 A3.5 3.5 0 1 0 0 -9 A3.5 3.5 0 1 0 0 -16 Z',
    '\u030c': 'M-12 -16 H-7 L0 -10 L7 -16 H13 L3 -5 H-2 Z',
    '\u0304': 'M-12 -13 H12 V-8 H-12 Z',
    '\u0306': 'M-12 -16 H-8 Q0 -6 8 -16 H12 Q10 -4 0 -4 Q-10 -4 -12 -16 Z',
    '\u0307': 'M0 -14 A4 4 0 1 1 0 -6 A4 4 0 1 1 0 -14 Z',
    '\u030b': 'M-10 -5 L-4 -17 H3 L-5 -5 Z M1 -5 L7 -17 H14 L6 -5 Z',
}
def nome(ch):
    return UV2AGL.get(ord(ch), 'uni%04X' % ord(ch))

def parte(path, dx=0, dy=0, sx=1, sy=1):
    return (path, dx, dy, sx, sy)

def formas():
    letras = {ch: (w, [parte(d)]) for ch,(w,d) in GLIFOS.items()}
    def repetir(ch, ref, deslocamentos, largura):
        letras[ch] = largura, [parte(GLIFOS[ref][1], x) for x in deslocamentos]
    repetir('“','‘',[0,13],29)
    repetir('”','’',[0,13],29)
    repetir('…','.',[0,16,32],48)
    for ch,w,path in [('«',34,'M15 25 V32 L7 43 L15 54 V61 L1 45 V41 Z M31 25 V32 L23 43 L31 54 V61 L17 45 V41 Z'),
                      ('»',34,'M2 25 L16 41 V45 L2 61 V54 L10 43 L2 32 Z M18 25 L32 41 V45 L18 61 V54 L26 43 L18 32 Z'),
                      ('−',50,'M4 37 H46 V43 H4 Z')]:
        letras[ch] = w, [parte(path)]
    for ch,ref in [('¿','?'),('¡','!')]:
        w,d=GLIFOS[ref];letras[ch]=w,[parte(d,w,90,-1,-1)]
    for ch,ref in [('ª','a'),('º','o'),('¹','1'),('²','2'),('³','3')]:
        w,d=GLIFOS[ref];letras[ch]=w*.6,[parte(d,0,-9 if ch in 'ªº' else 0,.59,.59)]
    letras['®']=68,[parte('M32 -1 A32 35 0 1 1 32 69 A32 35 0 1 1 32 -1 Z M32 4 A27 30 0 1 0 32 64 A27 30 0 1 0 32 4 Z'),parte(GLIFOS['R'][1],17,15,.54,.54)]
    letras['©']=68,[letras['®'][1][0],parte(GLIFOS['C'][1],16,15,.55,.55)]
    for code in range(0xC0,0x180):
        ch=chr(code)
        decomp=unicodedata.normalize('NFD',ch)
        if len(decomp)!=2 or decomp[1] not in ACENTOS or decomp[0] not in GLIFOS:continue
        base,accent=decomp
        w,d=GLIFOS['ı' if base=='i' else base]
        y=70 if accent=='\u0327' else (0 if base.isupper() or base=='l' else 20)
        letras[ch]=w,[parte(d),parte(ACENTOS[accent],w/2-1,y)]
    for ch in [' ','\u00a0','\u202f','\u2009']:
        letras[ch]=(24 if ch in ' \u00a0' else 13),[]
    for accent,d in ACENTOS.items():
        letras[accent]=0,[parte(d,-24,70 if accent=='\u0327' else 20)]
    return letras

def contornos(partes):
    pen=TTGlyphPen(None)
    curva=Cu2QuPen(pen,max_err=0.7)
    for d,x,y,sx,sy in partes:
        parse_path(d,TransformPen(curva,(10*sx,0,0,-10*sy,14+10*x,700-10*y)))
    return pen.glyph()

def peso(glyph, distance):
    # O deslocamento segue a bissetriz local. Os dois mestres mantêm
    # pontos correspondentes; o limite protege os encontros agudos.
    start=0
    for end in glyph.endPtsOfContours:
        pts=list(glyph.coordinates[start:end+1])
        for i,(x,y) in enumerate(pts):
            a,b=pts[i-1],pts[(i+1)%len(pts)]
            u=(x-a[0],y-a[1]);v=(b[0]-x,b[1]-y)
            nu,nv=hypot(*u),hypot(*v)
            if not nu or not nv:continue
            nx,ny=-u[1]/nu,u[0]/nu
            mx,my=-v[1]/nv,v[0]/nv
            divisor=max(.42,1+nx*mx+ny*my)
            glyph.coordinates[start+i]=(round(x+distance*(nx+mx)/divisor),round(y+distance*(ny+my)/divisor))
        start=end+1

KERN={'AV':-69,'AW':-50,'AY':-62,'AT':-47,'FA':-24,'LA':-10,'LT':-44,'LV':-52,'LY':-54,'PA':-45,'TA':-53,'Te':-54,'To':-54,'Ta':-53,'Tu':-36,'Ty':-33,'Tr':-34,'VA':-67,'Va':-40,'Ve':-36,'Vo':-38,'WA':-48,'Wa':-26,'Wo':-26,'YA':-63,'Ya':-51,'Ye':-52,'Yo':-51,'Yu':-36,'ry':-7,'va':-15,'vo':-15,'we':-9,'yo':-15,'f.':-39,'T.':-53,'V.':-59,'P.':-63,'Sh':-8,'pe':-5}

def mestre(letras,weight,target):
    fb=FontBuilder(1000,isTTF=True)
    chars={ord(ch):nome(ch) for ch in letras}
    fb.setupGlyphOrder(['.notdef',*chars.values()])
    glifos={};metrics={}
    for ch,(width,parts) in [(None,(52,[parte('M4 1 H46 V70 H4 Z M10 7 V64 H40 V7 Z') ])),*letras.items()]:
        gn=nome(ch) if ch else '.notdef'
        glyph=contornos(parts)
        if parts and weight==700:peso(glyph,15)
        glyph.recalcBounds(None)
        adv=round(width*10+ (0 if width==0 else 21)+(12 if weight==700 and parts and width else 0))
        glifos[gn]=glyph;metrics[gn]=(adv,glyph.xMin)
    fb.setupGlyf(glifos);fb.setupCharacterMap(chars);fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=940,descent=-260)
    fb.setupOS2(fsType=0,sTypoAscender=940,sTypoDescender=-260,sTypoLineGap=0,usWinAscent=950,usWinDescent=270,sxHeight=500,sCapHeight=700,usWeightClass=weight,fsSelection=0x80|(0x40 if weight==400 else 0x20))
    fb.font['OS/2'].version=4
    style='Regular' if weight==400 else 'Bold'
    fb.setupNameTable(dict(familyName='NRO Serif',styleName=style,fullName='NRO Serif '+style,psName='NROSerif-'+style,uniqueFontIdentifier='NeuroDynamics:NROSerif:'+style+':1.000',version='Version 1.000',manufacturer='NeuroDynamics',description='Serifada de interface da NeuroDynamics.'))
    fb.setupPost();fb.setupMaxp()
    fb.font['head'].macStyle=0 if weight==400 else 1
    fb.font['head'].created=fb.font['head'].modified=3800000000
    fb.font.recalcTimestamp=False
    # As classes estendem os pares às variantes acentuadas.
    family={}
    for ch in letras:
        key=unicodedata.normalize('NFD',ch)[0]
        family.setdefault(key,[]).append(nome(ch))
    kern='\n'.join('pos ['+' '.join(family[a])+'] ['+' '.join(family[b])+'] '+str(v)+';' for (a,b),v in KERN.items())
    # Composição canônica também cobre texto digitado com acentos separados.
    subs=[]
    for ch in letras:
        d=unicodedata.normalize('NFD',ch)
        if len(d)==2 and all(ord(c) in chars for c in d):subs.append(f'sub {nome(d[0])} {nome(d[1])} by {nome(ch)};')
    addOpenTypeFeaturesFromString(fb.font,'languagesystem DFLT dflt; languagesystem latn dflt; feature kern {'+kern+'} kern; feature ccmp {'+'\n'.join(subs)+'} ccmp;')
    fb.save(target)

def gerar():
    DESTINO.mkdir(parents=True,exist_ok=True)
    letras=formas()
    with TemporaryDirectory() as tmp:
        ds=DesignSpaceDocument()
        axis=AxisDescriptor();axis.tag='wght';axis.name='Weight';axis.minimum=axis.default=400;axis.maximum=700;ds.addAxis(axis)
        for w in (400,700):
            t=Path(tmp)/f'{w}.ttf';mestre(letras,w,t)
            src=SourceDescriptor();src.name=str(w);src.path=str(t);src.location={'Weight':w};ds.addSource(src)
        for w, style in [(400,'Regular'),(500,'Medium'),(600,'Semibold'),(700,'Bold')]:
            instance=InstanceDescriptor()
            instance.familyName='NRO Serif';instance.styleName=style;instance.location={'Weight':w}
            ds.addInstance(instance)
        variable,_,_=varLib.build(ds)
        variable.recalcTimestamp=False
        variable.save(DESTINO/'nro-serif.ttf')
        variable.flavor='woff2';variable.save(DESTINO/'nro-serif.woff2')
    print(f'{len(letras)} caracteres; eixo wght 400–700.')

if __name__=='__main__':gerar()
