#!/usr/bin/env python3
"""Monta a skill de IA (_skill/neurodynamics) e a leva para o portal.

    python3 scripts/empacotar-skill.py [../membro]            grava em <membro>/marca/skill/
    python3 scripts/empacotar-skill.py [../membro] --conferir  só confere (sai com erro se estiver velho)

Leva três coisas: o neurodynamics.zip que a pessoa baixa em Marca, Skill de IA; o marca.md, que o conector
lê em guia_da_marca; e as letras com que gerar_peca escreve. O zip sai igual enquanto o conteúdo não muda.
"""
import io
import re
import sys
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SKILL = RAIZ / "_skill" / "neurodynamics"
LETRAS = ["archivo-400", "archivo-450", "instrument-sans-400", "instrument-sans-500"]

args = [a for a in sys.argv[1:] if not a.startswith("--")]
membro = Path(args[0]) if args else RAIZ.parent / "membro"
if not (membro / "mod-marca.js").exists():
    sys.exit(f"Não achei o portal em {membro}. Diga onde está o repositório membro.")

texto = (SKILL / "SKILL.md").read_text("utf-8")
nome, descricao = (re.search(rf"^{c}: (.+)$", texto, re.M) for c in ("name", "description"))
if not nome or nome[1] != SKILL.name or not descricao or len(descricao[1]) > 200:
    sys.exit("SKILL.md: name igual ao da pasta, e description de até 200 caracteres.")
for alvo in re.findall(r"\]\((?!https?:)([^)#]+)\)|`((?:scripts|exemplos|referencias|fontes)/[\w./-]*)`", texto):
    if not (SKILL / (alvo[0] or alvo[1])).exists():
        sys.exit(f"SKILL.md aponta para {alvo[0] or alvo[1]}, que não existe.")

b = io.BytesIO()
with zipfile.ZipFile(b, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for f in sorted(SKILL.rglob("*")):
        rel = f.relative_to(SKILL.parent)
        if f.is_file() and "__pycache__" not in rel.parts and not f.name.startswith("."):
            i = zipfile.ZipInfo(rel.as_posix(), (2026, 1, 1, 0, 0, 0))
            i.compress_type, i.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            z.writestr(i, f.read_bytes())

saida = {"neurodynamics.zip": b.getvalue(), "marca.md": (SKILL / "referencias" / "marca.md").read_bytes()}
saida |= {f"fontes/{n}.ttf": (SKILL / "fontes" / f"{n}.ttf").read_bytes() for n in LETRAS}
destino = membro / "marca" / "skill"
velhos = [n for n, c in saida.items() if not (destino / n).exists() or (destino / n).read_bytes() != c]
if "--conferir" in sys.argv:
    sys.exit(f"Velho no portal: {', '.join(velhos)}. Rode: python3 scripts/empacotar-skill.py" if velhos else 0)
for n in velhos:
    (destino / n).parent.mkdir(parents=True, exist_ok=True)
    (destino / n).write_bytes(saida[n])
print(f"{destino}: {', '.join(velhos) or 'nada mudou'} ({len(b.getvalue()) / 1e6:.1f} MB no zip)")
