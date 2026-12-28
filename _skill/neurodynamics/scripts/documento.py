#!/usr/bin/env python3
"""Um documento da NeuroDynamics em Word, com títulos, tabelas e estilos editáveis.

    python3 documento.py conteudo.json saida.docx

O conteúdo (exemplo completo em ../exemplos/documento.json):

    {"titulo": "...", "tipo": "Relatório", "codigo": "NRO-REL-014, rev. B", "familia": "cortex",
     "dados": [["Autoria", "Lucas Andrade"], ["Data", "28 de dezembro de 2026"]],
     "blocos": [ ... ]}

Blocos ("bloco"):
    secao      titulo, texto (string ou lista de parágrafos), itens (lista)
    tabela     titulo, colunas, linhas, fonte
    imagem     arquivo, descricao, credito
    destaque   titulo, texto      a conclusão ou o próximo passo: um por documento
    quebra     começa outra página
Em qualquer texto, **assim** sai em peso maior. "codigo" só quando o documento já tem um: o código vem de Arquivos, no SOMA.
"""
import re
import sys

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor

import neuro as n

TIT, TXT, MONO = "Archivo", "Instrument Sans", "IBM Plex Mono"
LARG = 210 - 2 * 22
NUM = re.compile(r"[<>≤≥~+−-]?\s*(R\$ ?)?[\d.,]+\s*(\S{1,6})?")


def el(nome, **at):
    e = OxmlElement(nome)
    for k, v in at.items():
        e.set(qn("w:" + k), str(v))
    return e


def fonte(alvo, nome, tam, cor):
    alvo.font.name, alvo.font.size, alvo.font.color.rgb = nome, Pt(tam), RGBColor.from_string(cor[1:])
    alvo.font.bold = alvo.font.italic = False
    rf = alvo.element.get_or_add_rPr().get_or_add_rFonts()
    for k in ("ascii", "hAnsi", "cs", "eastAsia"):
        rf.set(qn("w:" + k), nome)
    for k in ("asciiTheme", "hAnsiTheme", "cstheme", "eastAsiaTheme"):
        rf.attrib.pop(qn("w:" + k), None)


def pintar(cel, cor):
    cel._tc.get_or_add_tcPr().append(el("w:shd", val="clear", color="auto", fill=cor[1:]))


def margens(cel, **mm):
    m = el("w:tcMar")
    for lado in ("top", "left", "bottom", "right"):
        if lado in mm:
            m.append(el("w:" + lado, w=int(mm[lado] * 56.7), type="dxa"))
    cel._tc.get_or_add_tcPr().append(m)


def encostar(f):
    """Sem isto o Word e o LibreOffice põem 3 mm em volta da imagem."""
    for lado in "TBLR":
        f._inline.set("dist" + lado, "0")


def medir_tabela(t, larguras, recuo=0):
    """Larguras em mm, na grade e nas células, e a tabela encostada na margem."""
    t.autofit = False
    for g, l in zip(t._tbl.tblGrid.findall(qn("w:gridCol")), larguras):
        g.set(qn("w:w"), str(int(l * 56.7)))
    for lin in t.rows:
        for c, l in zip(lin.cells, larguras):
            c.width = Mm(l)
    pr = t._tbl.tblPr
    for nome in ("w:tblW", "w:tblInd", "w:tblCellMar"):
        for v in pr.findall(qn(nome)):
            pr.remove(v)
    mar = el("w:tblCellMar")
    mar.append(el("w:left", w=0, type="dxa"))
    mar.append(el("w:right", w=0, type="dxa"))
    pr.find(qn("w:tblLayout")).addprevious(el("w:tblW", w=int(sum(larguras) * 56.7), type="dxa"))
    pr.find(qn("w:tblLayout")).addprevious(el("w:tblInd", w=int(recuo * 56.7), type="dxa"))
    pr.find(qn("w:tblLayout")).addnext(mar)


class Doc:
    def __init__(self, r):
        self.r, self.base = r, n.familia(r.get("familia", "cortex"))[0]
        self.claro = n.familia(r.get("familia", "cortex"))[3]
        d = self.d = Document()
        s = d.sections[0]
        s.page_width, s.page_height = Mm(210), Mm(297)
        s.left_margin = s.right_margin = Mm(22)
        s.top_margin, s.bottom_margin, s.header_distance, s.footer_distance = Mm(36), Mm(24), Mm(16), Mm(12)
        p = d.core_properties
        p.title, p.author, p.language = r["titulo"], r.get("autor", "NeuroDynamics"), "pt-BR"
        st = d.styles
        for nome, fam, tam, cor, antes, depois, entre in (
                ("Normal", TXT, 10.5, n.TINTA2, 0, 6, 1.4), ("Title", TIT, 30, n.TINTA, 0, 6, 1.0), ("Heading 1", TIT, 14, n.TINTA, 0, 5, 1.15),
                ("Heading 2", TIT, 12, n.TINTA, 8, 4, 1.15), ("Caption", TXT, 8.5, n.TINTA3, 3, 6, 1.2), ("List Bullet", TXT, 10.5, n.TINTA2, 0, 3, 1.4),
                ("Header", TXT, 9, n.TINTA3, 0, 0, 1.2), ("Footer", TXT, 8.5, n.TINTA3, 0, 0, 1.2)):
            e = st[nome]
            fonte(e, fam, tam, cor)
            f = e.paragraph_format
            f.space_before, f.space_after, f.line_spacing, f.alignment = Pt(antes), Pt(depois), entre, WD_ALIGN_PARAGRAPH.LEFT
        rp = st["Title"].element.get_or_add_rPr()
        for v in rp.findall(qn("w:spacing")):
            rp.remove(v)
        rp.find(qn("w:color")).addnext(el("w:spacing", val=-20))
        for v in st["Footer"].element.get_or_add_pPr().findall(qn("w:tabs")):
            st["Footer"].element.pPr.remove(v)
        for b in st["Title"].element.get_or_add_pPr().findall(qn("w:pBdr")):
            st["Title"].element.pPr.remove(b)
        st["Normal"].element.get_or_add_rPr().append(el("w:lang", val="pt-BR"))
        for nome in ("Heading 1", "Heading 2"):
            st[nome].paragraph_format.keep_with_next = True
        self.cabecalho(s)

    def corridas(self, p, t, cor=None, fam=None, tam=None):
        for i, parte in enumerate(re.split(r"\*\*(.+?)\*\*", str(t))):
            if parte:
                r = p.add_run(parte)
                if i % 2:
                    r.bold = True
                if fam or tam or cor:
                    fonte(r, fam or TXT, tam or 10.5, cor or n.TINTA2) if not i % 2 else None
                    if i % 2 and cor:
                        r.font.color.rgb = RGBColor.from_string(cor[1:])
        return p

    def cabecalho(self, s):
        t = s.header.add_table(1, 2, Mm(LARG))
        medir_tabela(t, [LARG / 2] * 2)
        a, b = t.rows[0].cells
        for c in (a, b):
            margens(c, left=0, right=0)
        f = a.paragraphs[0].add_run().add_picture(str(n.ASSETS / "logo-imagotipo-black.png"), width=Mm(40))
        f._inline.docPr.set("descr", "NeuroDynamics")
        encostar(f)
        p = b.paragraphs[0]
        p.style, p.alignment = self.d.styles["Header"], WD_ALIGN_PARAGRAPH.RIGHT
        if self.r.get("tipo"):
            p.add_run(self.r["tipo"])
        if self.r.get("codigo"):
            if self.r.get("tipo"):
                p.add_run().add_break()
            c = p.add_run(self.r["codigo"].replace("-", "\u2011"))  # o código não quebra entre linhas
            fonte(c, MONO, 8.5, n.TINTA3)
        s.header._element.remove(s.header.paragraphs[0]._p) if len(s.header.paragraphs) > 1 else None
        s.header._element.append(s.header._element[0]) if s.header._element[0].tag == qn("w:p") else None
        p = s.footer.paragraphs[0]
        p.paragraph_format.tab_stops.clear_all()
        p.paragraph_format.tab_stops.add_tab_stop(Mm(LARG), alignment=2)
        p.add_run(self.r.get("rodape", self.r["titulo"]) + "\t")
        for campo, depois in (("PAGE", " de "), ("NUMPAGES", "")):
            r = p.add_run()
            for x in (el("w:fldChar", fldCharType="begin"), None, el("w:fldChar", fldCharType="end")):
                if x is None:
                    x = el("w:instrText")
                    x.text = campo
                r._r.append(x)
            p.add_run(depois)

    def recorte(self, cor):
        """Um recorte de cor na largura da página: é onde mora cada parte do documento."""
        t = self.d.add_table(1, 1)
        medir_tabela(t, [LARG])
        c = t.rows[0].cells[0]
        pintar(c, cor)
        margens(c, top=5, left=6, bottom=4, right=6)
        self.d.add_paragraph().paragraph_format.space_after = Pt(0)
        v = self.d.paragraphs[-1]
        v.paragraph_format.line_spacing = Pt(9)
        return c

    def escrever(self, c, b, cor=None):
        p = c.paragraphs[0]
        if b.get("titulo"):
            p.style = self.d.styles["Heading 1"]
            r = p.add_run(b["titulo"])
            if cor:
                r.font.color.rgb = RGBColor.from_string(cor[1:])
            p = None
        textos = b.get("texto") or []
        for t in [textos] if isinstance(textos, str) else textos:
            p = p or c.add_paragraph()
            self.corridas(p, t, cor)
            p = None
        for t in b.get("itens") or []:
            q = c.add_paragraph(style="List Bullet") if p is None else p
            q.style, p = self.d.styles["List Bullet"], None
            self.corridas(q, t, cor)
        c.paragraphs[-1].paragraph_format.space_after = Pt(0)

    def tabela(self, b):
        cols, lin = b["colunas"], b["linhas"]
        if any(len(l) != len(cols) for l in lin):
            raise n.Erro(f'Tabela "{b.get("titulo", "")}": todas as linhas precisam de {len(cols)} células.')
        c = self.recorte(n.MIOLO)
        if b.get("titulo"):
            c.paragraphs[0].style = self.d.styles["Heading 1"]
            c.paragraphs[0].add_run(b["titulo"])
        t = c.add_table(len(lin) + 1, len(cols))
        t._tbl.tblPr.append(el("w:tblCaption", val=b.get("titulo", "Tabela")))
        pesos = [max(6, max(len(str(l[k])) for l in [cols] + lin)) ** .7 for k in range(len(cols))]
        medir_tabela(t, [(LARG - 12) * p / sum(pesos) for p in pesos])
        num = [k > 0 and all(NUM.fullmatch(str(l[k]).strip()) for l in lin) for k in range(len(cols))]
        t.rows[0]._tr.get_or_add_trPr().append(el("w:tblHeader"))
        for i, linha in enumerate([cols] + lin):
            t.rows[i]._tr.get_or_add_trPr().append(el("w:cantSplit"))
            for k, v in enumerate(linha):
                x = t.cell(i, k)
                if i:
                    br = el("w:tcBorders")
                    br.append(el("w:top", val="single", sz=4, space=0, color=n.LINHA[1:]))
                    x._tc.get_or_add_tcPr().append(br)
                margens(x, top=1.4, left=0 if k == 0 else 2, bottom=1.4, right=0 if k == len(cols) - 1 else 2)
                p = x.paragraphs[0]
                p.paragraph_format.space_after, p.paragraph_format.line_spacing = Pt(0), 1.2
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT if num[k] else WD_ALIGN_PARAGRAPH.LEFT
                self.corridas(p, v, n.TINTA3 if i == 0 else n.TINTA, MONO if num[k] and i else TXT, 9.5)
        p = c.add_paragraph(b.get("fonte", ""), style="Caption")
        p.paragraph_format.space_after = Pt(0)
        if not b.get("fonte"):
            p.paragraph_format.line_spacing = Pt(3)

    def montar(self):
        self.d.add_paragraph(self.r["titulo"], style="Title")
        if self.r.get("dados"):
            p = self.d.add_paragraph()
            p.paragraph_format.space_after = Pt(14)
            for i, (k, v) in enumerate(self.r["dados"]):
                if i:
                    p.add_run().add_break()
                self.corridas(p, f"{k}: ", n.TINTA3)
                self.corridas(p, v, n.TINTA)
        if sum(b.get("bloco") == "destaque" for b in self.r["blocos"]) > 1:
            raise n.Erro("Só um destaque por documento: a conclusão ou o próximo passo.")
        for i, b in enumerate(self.r["blocos"], 1):
            tipo = b.get("bloco")
            try:
                if tipo == "secao":
                    self.escrever(self.recorte(n.MIOLO), b)
                elif tipo == "destaque":
                    self.escrever(self.recorte(self.claro), b, n.TINTA)
                elif tipo == "tabela":
                    self.tabela(b)
                elif tipo == "imagem":
                    p = self.d.add_paragraph()
                    p.paragraph_format.keep_with_next = True
                    f = p.add_run().add_picture(b["arquivo"], width=Mm(LARG))
                    encostar(f)
                    if f.height > Mm(190):
                        f.width, f.height = int(f.width * Mm(190) / f.height), Mm(190)
                    f._inline.docPr.set("descr", b["descricao"])
                    self.d.add_paragraph(". ".join(filter(None, [b["descricao"].rstrip("."), b.get("credito")])), style="Caption")
                elif tipo == "quebra":
                    self.d.add_page_break()
                else:
                    raise n.Erro(f"Bloco {i}: tipo desconhecido ({tipo}). Use secao, tabela, imagem, destaque ou quebra.")
            except KeyError as k:
                raise n.Erro(f"Bloco {i} ({tipo}): falta o campo {k}.")
            except OSError as e:
                raise n.Erro(f"Bloco {i}: a imagem não abriu: {e}")
        return self.d


def main():
    if len(sys.argv) != 3:
        raise n.Erro(__doc__)
    r = n.ler_json(sys.argv[1])
    if not r.get("titulo") or not r.get("blocos"):
        raise n.Erro("O conteúdo precisa de titulo e blocos.")
    Doc(r).montar().save(sys.argv[2])
    print(f"{sys.argv[2]}: {len(r['blocos'])} blocos")


if __name__ == "__main__":
    main()
