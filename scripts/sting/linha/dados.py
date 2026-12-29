#!/usr/bin/env python3
"""Grava dados.js: a linha central da onda e os três pedaços da logo oficial (símbolo, Neuro, Dynamics).

Uso: python3 ../geometria.py pasta/ && python3 dados.py pasta/"""
import json, re, struct, sys
from pathlib import Path
import numpy as np
AQUI = Path(__file__).resolve().parent
with open(Path(sys.argv[1])/'geometria.bin', 'rb') as f:
    n = struct.unpack('<5i2f', f.read(28))[1]; L, = struct.unpack('<f', f.read(4)); p = np.frombuffer(f.read(n*8), '<f4').reshape(-1, 2)
s, k = np.linspace(0, L, n), np.linspace(0, L, 121)
onda = [[round(float(np.interp(v, s, p[:, 0])), 1), round(float(np.interp(v, s, p[:, 1])), 1)] for v in k]
simb, nome, reg = re.findall(r' d="([^"]+)"', (AQUI.parents[2]/'assets/logo-imagotipo-white.svg').read_text())
partes = re.findall(r'M[^M]*', nome); x = lambda c: float(re.match(r'M(-?[\d.]+)', c)[1])
d = {'onda': onda, 'simbolo': simb, 'neuro': ''.join(c for c in partes if x(c) < 780), 'dynamics': ''.join(c for c in partes if x(c) >= 780) + reg}
(AQUI/'dados.js').write_text('/* gerado de assets/logo-imagotipo-white.svg por dados.py */\nglobalThis.LINHA_DADOS=' + json.dumps(d, separators=(',', ':')) + ';\n')
