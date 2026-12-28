#!/usr/bin/env python3
"""Uma apresentação da NeuroDynamics em PowerPoint, com texto, tabelas e gráficos editáveis.

    python3 apresentacao.py roteiro.json saida.pptx

O roteiro (exemplo completo em ../exemplos/apresentacao.json):

    {"titulo": "...", "apoio": "...", "selo": "Conselho consultivo", "familia": "cortex",
     "confidencial": true, "laminas": [ ... ]}

Tipos de lâmina ("tipo"); todas aceitam "notas" (as do apresentador):
    secao     titulo, apoio
    texto     titulo, itens [até 6], foto e credito (opcionais)
    cartoes   titulo, cartoes [2 a 6 de {titulo, texto}]
    dados     titulo, numero, unidade, rotulo, detalhe, grafico, cartoes [até 2 de {titulo, texto, numero}]
    grafico   titulo, grafico, leitura
    tabela    titulo, colunas, linhas [até 9], fonte
    etapas    titulo, etapas [2 a 6 de {titulo, texto, estado: feito | agora | previsto}]
    citacao   texto, autor
    foto      titulo, foto, credito
    fim       titulo, apoio
"grafico": {"tipo": "colunas" | "linha" | "barras", "categorias": [...], "valores": [...], "previstos": 3, "nome": "Sessões"}
"previstos" é quantos valores do fim ainda não aconteceram: saem hachurados.
"""
import io
import re
import sys

from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION, XL_MARKER_STYLE
from pptx.enum.dml import MSO_LINE, MSO_PATTERN
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml import parse_xml
from pptx.util import Emu, Pt

import neuro as n

W, H = 1920, 1080  # a grade é em px; o arquivo sai em 13,33 × 7,5 polegadas
PX = 12192000 / W
M, VAO = 58, 21
TIT, TXT, MONO = "Archivo", "Instrument Sans", "IBM Plex Mono"
ARQ = {TIT: "archivo-400", TXT: "instrument-sans-400", MONO: "plex-mono-400"}
BRANCO = "#FFFFFF"

e = lambda v: Emu(int(v * PX))
cor = lambda h: RGBColor.from_string(h.lstrip("#"))


class Deck:
    def __init__(self, r):
        self.r, self.fam = r, r.get("familia", "cortex")
        self.base, _, self.sombra, _ = n.familia(self.fam)
        self.p = Presentation()
        self.p.slide_width, self.p.slide_height = e(W), e(H)
        self.total = len(r["laminas"]) + 1
        self.p.core_properties.title = r["titulo"]
        self.p.core_properties.author = r.get("autor", "NeuroDynamics")
        self.p.core_properties.language = "pt-BR"

    # -------- peças da grade --------
    def nova(self, titulo, fundo=n.MESA):
        """Uma lâmina com o título no espaço de título: é ele que o leitor de tela e o índice usam."""
        s = self.p.slides.add_slide(self.p.slide_layouts[5])
        s.background.fill.solid()
        s.background.fill.fore_color.rgb = cor(fundo)
        s.shapes.title.text = titulo
        self.s = s
        return s

    def caixa(self, x, y, w, h, fundo, r=21):
        f = self.s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, e(x), e(y), e(w), e(h))
        f.adjustments[0] = min(.5, r / min(w, h))
        f.fill.solid()
        f.fill.fore_color.rgb = cor(fundo)
        f.line.fill.background()
        f._element.remove(f._element.find("{http://schemas.openxmlformats.org/presentationml/2006/main}style"))  # sem a sombra do tema
        return f

    def imagem(self, im, x, y, w, h, r=0, alt=""):
        b = io.BytesIO()
        im.save(b, "JPEG", quality=92, subsampling=0)
        b.seek(0)
        f = self.s.shapes.add_picture(b, e(x), e(y), e(w), e(h))
        if r:
            f.auto_shape_type = MSO_SHAPE.ROUNDED_RECTANGLE
            av = f._element.spPr.prstGeom.get_or_add_avLst()
            for g in list(av):
                av.remove(g)
            av.append(parse_xml('<a:gd xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="adj" fmla="val %d"/>' % int(50000 * min(1, 2 * r / min(w, h)))))
        c = f._element.nvPicPr.cNvPr
        c.set("descr", alt)
        if not alt:  # fundo: o leitor de tela pula
            c.append(parse_xml('<a:extLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:ext uri="{C183D7F6-B498-43B3-948B-1728B52AA6E4}">'
                               '<adec:decorative xmlns:adec="http://schemas.microsoft.com/office/drawing/2017/decorative" val="1"/></a:ext></a:extLst>'))
        return f

    def marca(self, arq, x, y, larg):
        f = self.s.shapes.add_picture(str(n.ASSETS / arq), e(x), e(y), width=e(larg))
        f._element.nvPicPr.cNvPr.set("descr", "NeuroDynamics")

    def cabe(self, t, x_w, h, tam, minimo, fam, entre, esp=0):
        """O maior corpo, de tam a minimo (px), em que o texto cabe na caixa."""
        itens = t if isinstance(t, list) else [t]
        while tam >= minimo:
            ls = sum(len(n.quebrar(i, ARQ[fam], tam, x_w * .97, esp)) for i in itens)
            if ls * tam * entre + (len(itens) - 1) * tam * .55 <= h:
                return tam
            tam -= 1
        raise n.Erro(f'Lâmina {self.i}: o texto não cabe. Encurte ou divida em duas: "{str(itens[0])[:60]}"')

    def texto(self, t, x, y, w, h, tam, c=n.TINTA, fam=TXT, minimo=None, entre=1.35, esp=0, negrito=False,
              fim=False, base=False, forma=None, marcador=False):
        tam = self.cabe(t, w - (tam * 1.1 if marcador else 0), h, tam, minimo or tam * .7, fam, entre, esp)
        f = forma or self.s.shapes.add_textbox(e(x), e(y), e(w), e(h))
        if forma is not None:
            f.left, f.top, f.width, f.height = e(x), e(y), e(w), e(h)
        q = f.text_frame
        if forma is not None:
            q.clear()
            self.s.shapes._spTree.append(f._element)  # por cima do que já foi desenhado
        q.word_wrap = True
        q.margin_left = q.margin_right = q.margin_top = q.margin_bottom = 0
        q.vertical_anchor = MSO_ANCHOR.BOTTOM if base else MSO_ANCHOR.TOP
        itens = t if isinstance(t, list) else [t]
        for i, item in enumerate(itens):
            p = q.paragraphs[0] if i == 0 else q.add_paragraph()
            p.alignment = PP_ALIGN.RIGHT if fim else PP_ALIGN.LEFT
            p.line_spacing = entre / 1.2
            if i:
                p.space_before = Pt(tam * .55 * PX / 12700)
            if marcador:
                pPr = p._p.get_or_add_pPr()
                rec = str(int(tam * 1.1 * PX))
                pPr.set("marL", rec)
                pPr.set("indent", "-" + rec)
                ns = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"'
                pPr.append(parse_xml(f'<a:buClr {ns}><a:srgbClr val="{self.base[1:]}"/></a:buClr>'))
                pPr.append(parse_xml(f'<a:buFont {ns} typeface="Arial"/>'))
                pPr.append(parse_xml(f'<a:buChar {ns} char="•"/>'))
            for j, linha in enumerate(str(item).split("\n")):
                if j:
                    p.add_line_break()
                r = p.add_run()
                r.text = linha
                r.font.name, r.font.size, r.font.bold = fam, Pt(round(tam * PX / 12700 * 2) / 2), negrito
                r.font.color.rgb = cor(c)
                rPr = r._r.get_or_add_rPr()
                rPr.set("lang", "pt-BR")
                if esp:
                    rPr.set("spc", str(int(esp * tam * PX / 127)))
        return f

    def titulo_em(self, t, x, y, w, h, tam, c=n.TINTA, base=False):
        return self.texto(t, x, y, w, h, tam, c, TIT, entre=1.04, esp=-.035, base=base, forma=self.s.shapes.title)

    # -------- os moldes --------
    def cheia(self, d, fam=None):
        """Capa, seção e fim: o campo de cor inteiro com o sinal."""
        fam = fam or self.fam
        self.nova(d["titulo"], n.familia(fam)[0])
        fundo = n.campo(W, H, fam)
        lim = lambda v: min(1, max(0, v))
        calmo = lambda x, y: max(lim((230 - y) / 110), lim((y - 330) / 130) * lim((1500 - x) / 200))
        fundo.paste((255, 255, 255), (0, 0), n.pontos(W, H, d.get("semente", self.i or 1), .5, calmo))
        f = self.imagem(fundo, 0, 0, W, H)
        self.s.shapes._spTree.remove(f._element)
        self.s.shapes._spTree.insert(2, f._element)  # atrás do título
        self.marca("logo-imagotipo-white.png", 90, 84, 400)
        if d.get("selo"):
            self.texto(d["selo"], 1100, 100, 730, 50, 30, BRANCO, fim=True)
        baixo = 90
        if d.get("apoio"):
            self.texto(d["apoio"], 90, 850, 1300, 140, 34, BRANCO, base=True)
            baixo = 250
        self.titulo_em(d["titulo"], 86, 300, 1330, H - 300 - baixo, 138, BRANCO, base=True)

    def corpo(self, d):
        """Lâmina de conteúdo: a marca e a página no alto, o título, e a área livre (x, y, w, h)."""
        if not d.get("titulo"):
            raise n.Erro(f"Lâmina {self.i}: falta o titulo.")
        self.nova(d["titulo"])
        self.marca("logo-imagotipo-black.png", M, M - 6, 250)
        self.texto(f"{self.r.get('rodape') or self.r['titulo']}, {self.i + 1} de {self.total}", 700, M, W - 700 - M, 34, 22, n.TINTA3, fim=True, minimo=14)
        self.titulo_em(d["titulo"], M, 122, W - 2 * M, 84, 69)
        y = 228
        base = H - M
        if self.r.get("confidencial"):
            self.texto("Proprietário e confidencial", M, H - 46, 600, 28, 19, n.TINTA3)
            base = H - 62
        return M, y, W - 2 * M, base - y

    def cartao(self, c, x, y, w, h, destaque=False):
        self.caixa(x, y, w, h, self.base if destaque else n.SUPERFICIE)
        tinta, tinta2 = (BRANCO, BRANCO) if destaque else (n.TINTA, n.TINTA2)
        p, yy = 40, y + 36
        grande = h > 420 and not c.get("numero")
        if c.get("titulo"):
            tt = 48 if grande else 30
            ls = min(3, len(n.quebrar(c["titulo"], "archivo-400", tt, (w - 2 * p) * .97)))
            self.texto(c["titulo"], x + p, yy, w - 2 * p, tt * 1.15 * ls + 8, tt, tinta, TIT, entre=1.12, esp=-.02 if grande else 0)
            yy += tt * 1.15 * ls + 16
        if c.get("numero"):
            t = min(96, 1.6 * (w - 2 * p) / max(1, len(str(c["numero"]))))
            self.texto(str(c["numero"]), x + p, yy, w - 2 * p, t * 1.15, t, tinta, TIT, entre=1.05, esp=-.05)
            yy += t * 1.15 + 8
        if c.get("texto"):  # no pé do cartão: o vazio fica no meio, e não sobra no fim
            self.texto(c["texto"], x + p, yy, w - 2 * p, y + h - 36 - yy, 34, tinta2, minimo=21, base=True)

    def grafico(self, g, x, y, w, h, claro=False):
        cats, vals = g.get("categorias"), g.get("valores")
        if not cats or not vals or len(cats) != len(vals):
            raise n.Erro(f"Lâmina {self.i}: categorias e valores do gráfico precisam ter o mesmo tamanho.")
        tipos = {"colunas": XL_CHART_TYPE.COLUMN_CLUSTERED, "barras": XL_CHART_TYPE.BAR_CLUSTERED, "linha": XL_CHART_TYPE.LINE_MARKERS}
        tipo = g.get("tipo", "colunas")
        if tipo not in tipos:
            raise n.Erro(f"Lâmina {self.i}: tipo de gráfico: use {', '.join(tipos)}.")
        casas = max(len(str(float(v)).split(".")[1].rstrip("0")) for v in vals)
        dados = CategoryChartData(number_format="0." + "0" * casas if casas else "#,##0")
        dados.categories = [str(c) for c in cats]
        dados.add_series(g.get("nome", "Valor"), vals)
        f = self.s.shapes.add_chart(tipos[tipo], e(x), e(y), e(w), e(h), dados)
        f._element.nvGraphicFramePr.cNvPr.set("descr", f"{g.get('nome', 'Gráfico')}: " + ", ".join(f"{c} {v}" for c, v in zip(cats, vals)))
        ch = f.chart
        tinta = cor(BRANCO if claro else self.base)
        letra = cor(BRANCO if claro else n.TINTA2)
        ch.has_legend = ch.has_title = False
        ch.font.name, ch.font.size, ch.font.color.rgb = TXT, Pt(12), letra
        ch.value_axis.visible = False
        ch.value_axis.has_major_gridlines = False
        if min(vals) >= 0:
            ch.value_axis.minimum_scale = 0
        ch.category_axis.format.line.fill.background()
        ch.category_axis.has_major_gridlines = False
        if tipo == "barras":
            ch.category_axis.reverse_order = True
        pl = ch.plots[0]
        pl.has_data_labels = True
        pl.data_labels.font.size, pl.data_labels.font.name, pl.data_labels.font.color.rgb = Pt(12), MONO, letra
        pl.data_labels.show_value = True
        pl.data_labels.number_format, pl.data_labels.number_format_is_linked = dados.number_format, False
        serie, prev = pl.series[0], int(g.get("previstos", 0))
        if tipo == "linha":
            pl.data_labels.position = XL_LABEL_POSITION.ABOVE
            serie.smooth = False
            serie.format.line.color.rgb, serie.format.line.width = tinta, Pt(2.5)
            serie.marker.style, serie.marker.size = XL_MARKER_STYLE.CIRCLE, 8
            serie.marker.format.fill.solid()
            serie.marker.format.fill.fore_color.rgb = tinta
            serie.marker.format.line.fill.background()
            for i in range(len(vals) - prev, len(vals)):
                serie.points[i].format.line.dash_style = MSO_LINE.DASH
                serie.points[i].format.line.color.rgb = tinta
            return
        pl.gap_width = 40
        serie.format.fill.solid()
        serie.format.fill.fore_color.rgb = tinta
        for i in range(len(vals) - prev, len(vals)):
            fl = serie.points[i].format.fill
            fl.patterned()
            fl.pattern = MSO_PATTERN.WIDE_UPWARD_DIAGONAL
            fl.fore_color.rgb = tinta
            fl.back_color.rgb = cor(self.base if claro else n.SUPERFICIE)

    # -------- os tipos --------
    def secao(self, d):
        self.cheia(d)

    fim = secao

    def texto_(self, d):
        x, y, w, h = self.corpo(d)
        itens = d.get("itens") or []
        if not 1 <= len(itens) <= 6:
            raise n.Erro(f"Lâmina {self.i}: de 1 a 6 itens.")
        if d.get("foto"):
            wf = round(w * .42)
            self.foto_em(d, x + w - wf, y, wf, h)
            w -= wf + VAO
        self.caixa(x, y, w, h, n.SUPERFICIE)
        self.texto(itens, x + 48, y + 46, w - 96, h - 92, 54, n.TINTA2, minimo=28, entre=1.3, marcador=len(itens) > 1)

    def foto_em(self, d, x, y, w, h):
        cred = 34 if d.get("credito") else 0
        im = n.recorte(d["foto"], round(w * 1.25), round((h - cred) * 1.25))
        self.imagem(im, x, y, w, h - cred, 21, d.get("descricao") or d.get("titulo", ""))
        if cred:
            self.texto(d["credito"], x, y + h - 26, w, 26, 18, n.TINTA3, minimo=14)

    def foto(self, d):
        self.foto_em(d, *self.corpo(d))

    def cartoes(self, d):
        x, y, w, h = self.corpo(d)
        cs = d.get("cartoes") or []
        if not 2 <= len(cs) <= 6:
            raise n.Erro(f"Lâmina {self.i}: de 2 a 6 cartões.")
        col = 2 if len(cs) in (2, 4) else 3
        lin = -(-len(cs) // col)
        cw, chh = (w - VAO * (col - 1)) / col, (h - VAO * (lin - 1)) / lin
        for i, c in enumerate(cs):
            l, k = divmod(i, col)
            ult = len(cs) - l * col
            largo = (w - VAO * (ult - 1)) / ult if ult < col else cw  # a fileira incompleta se estica
            self.cartao(c, x + k * (largo + VAO), y + l * (chh + VAO), largo, chh, c.get("destaque"))

    def dados(self, d):
        x, y, w, h = self.corpo(d)
        cs = (d.get("cartoes") or [])[:2]
        wq = round((w - VAO) * .575) if cs else w
        fundo = n.campo(round(wq), round(h), self.fam)
        self.imagem(fundo, x, y, wq, h, 21)
        p = 44
        if d.get("rotulo"):
            self.texto(d["rotulo"], x + p, y + 38, wq - 2 * p, 40, 30, BRANCO, TIT)
        if d.get("detalhe"):
            self.texto(d["detalhe"], x + p, y + 80, wq - 2 * p, 34, 24, BRANCO)
        num = str(d.get("numero", ""))
        if not num:
            raise n.Erro(f"Lâmina {self.i}: falta o numero.")
        tn = min(150 if d.get("grafico") else 300, 1.5 * (wq - 2 * p) / len(num))
        ln = n.largura(num, "archivo-400", tn, -.05)
        yn = y + 122 if d.get("grafico") else y + h - p - tn * 1.1
        self.texto(num, x + p - tn * .04, yn, ln * 1.15 + 20, tn * 1.1, tn, BRANCO, TIT, entre=1.0, esp=-.05)
        if d.get("unidade"):
            self.texto(d["unidade"], x + p + ln + 26, yn + tn * .62, wq - 2 * p - ln - 26, 44, 32, BRANCO)
        if d.get("grafico"):
            self.grafico(d["grafico"], x + p - 14, yn + tn * 1.15, wq - 2 * p + 28, y + h - yn - tn * 1.15 - 20, claro=True)
        ch = (h - VAO * (len(cs) - 1)) / max(1, len(cs))
        for i, c in enumerate(cs):
            self.cartao(c, x + wq + VAO, y + i * (ch + VAO), w - wq - VAO, ch)

    def grafico_(self, d):
        x, y, w, h = self.corpo(d)
        if d.get("leitura"):
            self.caixa(x, y + h - 110, w, 110, self.base)
            self.texto(d["leitura"], x + 40, y + h - 82, w - 80, 66, 32, BRANCO, minimo=22, entre=1.2)
            h -= 110 + VAO
        self.caixa(x, y, w, h, n.SUPERFICIE)
        self.grafico(d["grafico"], x + 30, y + 30, w - 60, h - 50)

    def tabela(self, d):
        x, y, w, h = self.corpo(d)
        cols, lin = d.get("colunas") or [], d.get("linhas") or []
        if not cols or not lin or len(lin) > 9 or any(len(l) != len(cols) for l in lin):
            raise n.Erro(f"Lâmina {self.i}: até 9 linhas, todas com {len(cols)} células.")
        if d.get("fonte"):
            self.texto(d["fonte"], x, y + h - 28, w, 28, 20, n.TINTA3)
            h -= 28 + 14
        ah = min(92, (h - 60) / (len(lin) + 1))
        self.caixa(x, y, w, ah * (len(lin) + 1) + 60, n.SUPERFICIE)
        f = self.s.shapes.add_table(len(lin) + 1, len(cols), e(x + 40), e(y + 30), e(w - 80), e(ah * (len(lin) + 1)))
        t = f.table
        t.horz_banding = False
        f._element.graphic.graphicData.tbl.tblPr.remove(f._element.graphic.graphicData.tbl.tblPr.find("{http://schemas.openxmlformats.org/drawingml/2006/main}tableStyleId"))
        pesos = [max(6, max(len(str(l[c])) for l in [cols] + lin)) ** .7 for c in range(len(cols))]
        num = [c > 0 and all(re.fullmatch(r"[<>≤≥~+−-]?\s*(R\$ ?)?[\d.,]+\s*(\S{1,6})?", str(l[c]).strip()) for l in lin) for c in range(len(cols))]
        tam = min(28, ah * .42)
        for c in range(len(cols)):
            t.columns[c].width = e((w - 80) * pesos[c] / sum(pesos))
        for i, linha in enumerate([cols] + lin):
            t.rows[i].height = e(ah)
            for c, v in enumerate(linha):
                cel = t.cell(i, c)
                cel.fill.background()
                cel.vertical_anchor = MSO_ANCHOR.MIDDLE
                cel.margin_left, cel.margin_right, cel.margin_top, cel.margin_bottom = e(0 if c == 0 else 14), e(0 if c == len(cols) - 1 else 14), 0, 0
                p = cel.text_frame.paragraphs[0]
                p.alignment = PP_ALIGN.RIGHT if num[c] else PP_ALIGN.LEFT
                r = p.add_run()
                r.text = str(v)
                r.font.name = MONO if num[c] and i else TXT
                r.font.size, r.font.bold = Pt(round(tam * PX / 12700)), False
                r.font.color.rgb = cor(n.TINTA3 if i == 0 else n.TINTA)
                ns, pr = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"', cel._tc.get_or_add_tcPr()
                fio = f'<a:solidFill><a:srgbClr val="{n.LINHA[1:]}"/></a:solidFill>'
                for k, b in enumerate(("lnL", "lnR", "lnT", "lnB")):  # só o fio de cima, e não no cabeçalho
                    pr.insert(k, parse_xml(f'<a:{b} {ns} w="9525">{fio if b == "lnT" and i else "<a:noFill/>"}</a:{b}>'))

    def etapas(self, d):
        x, y, w, h = self.corpo(d)
        es = d.get("etapas") or []
        if not 2 <= len(es) <= 6:
            raise n.Erro(f"Lâmina {self.i}: de 2 a 6 etapas.")
        cw = (w - VAO * (len(es) - 1)) / len(es)
        nomes = {"feito": "Feito", "agora": "Agora", "previsto": "Previsto"}
        for i, c in enumerate(es):
            est = c.get("estado", "previsto")
            if est not in nomes:
                raise n.Erro(f"Lâmina {self.i}: estado: use feito, agora ou previsto.")
            xx = x + i * (cw + VAO)
            self.caixa(xx, y, cw, h, n.SUPERFICIE)
            b = self.caixa(xx + 30, y + 34, cw - 60, 26, self.base, 7)
            if est == "previsto":  # cheio aconteceu, hachurado falta
                b.fill.patterned()
                b.fill.pattern = MSO_PATTERN.WIDE_UPWARD_DIAGONAL
                b.fill.fore_color.rgb, b.fill.back_color.rgb = cor("#9AA5A1"), cor(n.SUPERFICIE)
            elif est == "feito":
                b.fill.fore_color.rgb = cor(self.sombra)
            self.texto(nomes[est], xx + 30, y + 78, cw - 60, 32, 24, self.base if est == "agora" else n.TINTA3)
            self.texto(c["titulo"], xx + 30, y + 126, cw - 60, 170, 46, fam=TIT, minimo=26, entre=1.12, esp=-.02)
            if c.get("texto"):
                self.texto(c["texto"], xx + 30, y + 310, cw - 60, h - 346, 32, n.TINTA2, minimo=21, base=True)

    def citacao(self, d):
        self.nova(d["texto"][:80])
        self.marca("logo-imagotipo-black.png", M, M - 6, 250)
        self.imagem(n.campo(W - 2 * M, H - 150 - M, self.fam), M, 150, W - 2 * M, H - 150 - M, 21)
        self.titulo_em(f"“{d['texto']}”", 150, 230, 1560, 560, 104, BRANCO)
        if d.get("autor"):
            self.texto(d["autor"], 150, 850, 1560, 60, 36, BRANCO)

    def montar(self):
        self.i = 0
        self.cheia(self.r)
        tipos = {"texto": self.texto_, "grafico": self.grafico_, **{k: getattr(self, k) for k in
                 ("secao", "cartoes", "dados", "tabela", "etapas", "citacao", "foto", "fim")}}
        for self.i, d in enumerate(self.r["laminas"], 1):
            if d.get("tipo") not in tipos:
                raise n.Erro(f"Lâmina {self.i}: tipo desconhecido ({d.get('tipo')}). Use: {', '.join(tipos)}.")
            try:
                tipos[d["tipo"]](d)
            except KeyError as k:
                raise n.Erro(f"Lâmina {self.i} ({d['tipo']}): falta o campo {k}.")
            if d.get("notas"):
                self.s.notes_slide.notes_text_frame.text = d["notas"]
        return self.p


def main():
    if len(sys.argv) != 3:
        raise n.Erro(__doc__)
    r = n.ler_json(sys.argv[1])
    if not r.get("titulo") or not r.get("laminas"):
        raise n.Erro("O roteiro precisa de titulo e laminas.")
    Deck(r).montar().save(sys.argv[2])
    print(f"{sys.argv[2]}: {len(r['laminas']) + 1} lâminas")


if __name__ == "__main__":
    main()
