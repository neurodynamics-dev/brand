#!/usr/bin/env python3
"""O motivo do sting (lá 3, mi 5, si 4, lá 5) em outros instrumentos, tons e arranjos, no ritmo do sting oficial.

O si cai quando a caixa se fecha, e o último lá quando o nome termina de entrar. Na saída, o motivo toca de trás para a frente.
Os instrumentos são gravações do banco MuseScore General (licença MIT, com partes em CC0 e domínio público):
    apt-get install fluidsynth musescore-general-soundfont      (ou aponte BANCO para um .sf2/.sf3)
Uso: python3 trilha.py <versao> <grave|original|agudo> <entra|sai|entra-volta|sai-volta> <troca> <saida.wav>
     python3 trilha.py todas pasta/      (todas as versões e tons, na entrada e na saída, com as trocas escolhidas)"""
import os, struct, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import som

SR, BANCO = som.SR, os.environ.get('BANCO', '/usr/share/sounds/sf3/MuseScore_General.sf3')
MOTIVO, RITMO = (57, 76, 71, 81), (0, .35, 1.03, 2.07)  # notas MIDI e instantes medidos no sting oficial
TONS = {'grave': -5, 'original': 0, 'agudo': 5}  # mi, lá, ré
# quando a caixa se fecha, na entrada, ou se abre, na saída: o instante em que a imagem mais muda, medido em cada troca
GOLPE = {'entra': {'irradia': 1.82, 'abre': 1.81, 'fecha': 1.77, 'varre': 1.80, 'escoa': 1.77}, 'sai': {'irradia': 1.24, 'abre': 1.39, 'fecha': 1.46, 'varre': 1.43, 'escoa': 1.43}}
# início da saída do som, fim, duração
TEMPOS = {'entra': (3.9, 4.97, 5.0), 'entra-volta': (4.4, 5.47, 5.5), 'sai': (2.95, 3.95, 4.0), 'sai-volta': (3.05, 3.77, 3.8)}
VOLUME, PICO = -20.0, -3.0  # LUFS e dBTP
PIANO, ELETRICO, CELESTA, VIBRA, MARIMBA, VIOLAO, CELLO, PIZZ, HARPA, CORDAS, TROMPA, CLARINETE, FLAUTA = 0, 4, 8, 11, 12, 24, 42, 45, 46, 48, 60, 71, 73


def tempos(cena, troca='escoa'):
    g = GOLPE[cena.split('-')[0]][troca] + (.49 if cena == 'entra-volta' else 0)
    return [g - RITMO[2] + r for r in RITMO] if cena.startswith('entra') else [g - (RITMO[3] - RITMO[2]) + RITMO[3] - r for r in RITMO]


def partitura(versao, cena, troca='escoa'):
    """Devolve [(canal, instrumento, nota, força, início, duração)] e [(canal, controle, valor, instante)]. A primeira nota do motivo é a mais grave, também na saída."""
    a, b, c, d = tempos(cena, troca); entra = cena.startswith('entra'); fim = TEMPOS[cena][2]; N, C = [], []; la, mi, si, La = MOTIVO
    toca = lambda ins, nota, v, t, canal=0, ate=None: N.append((canal, ins, nota, v, max(.005, t), (ate or fim + 1) - t))
    def cresce(canal, pontos, passo=.02):
        for (t0, v0), (t1, v1) in zip(pontos, pontos[1:]):
            for t in np.arange(t0, t1, passo): C.append((canal, 11, int(round(v0 + (v1 - v0)*(t - t0)/(t1 - t0))), t))
    motivo = lambda ins, v, oit=0, canal=0, peso=(1.05, .92, .95, 1.0): [toca(ins, n + oit, min(127, int(v*k)), t, canal) for n, k, t in zip(MOTIVO, peso, (a, b, c, d))]
    if versao == 'piano': motivo(PIANO, 58)
    if versao == 'vibrafone': motivo(VIBRA, 74)
    if versao == 'violao':  # um baixo por baixo do motivo e o acorde aberto, dedilhado, na última nota
        motivo(VIOLAO, 100, peso=(.52, 1.25, 1.10, 1.18)); toca(VIOLAO, la - 12, 40, a)
        if entra: toca(VIOLAO, la - 5, 30, c); [toca(VIOLAO, n, 30 + 5*i, d - .20 + .04*i) for i, n in enumerate((45, 52, 57, 64, 71))]
        else: [toca(VIOLAO, n, 46 - 4*i, d + .04*(i + 1)) for i, n in enumerate((76, 71, 64))]
    if versao == 'harpa':  # a última nota chega por um arpejo que corre com o nome
        motivo(HARPA, 92, peso=(.85, 1.0, 1.0, 1.25)); toca(HARPA, la - 12, 50, a)
        escada = (57, 59, 64, 69, 71, 76)
        if entra: [toca(HARPA, n, 32 + 5*i, d - .068*(6 - i)) for i, n in enumerate(escada)]
        else: [toca(HARPA, n, 56 - 5*i, d + .068*(i + 1)) for i, n in enumerate(escada[::-1])]
    if versao == 'celesta':  # uma oitava acima, sobre cordas que respiram
        motivo(CELESTA, 88, 12)
        for n, v in ((45, 62), (52, 58), (57, 50), (59, 40)): toca(CORDAS, n, v, .05 if entra else .02, 1)
        cresce(1, [(0, 4), (c, 66), (d, 84), (fim, 60)] if entra else [(0, 8), (.35, 74), (c, 70), (fim - .3, 14)]); C.append((1, 7, 74, 0))
    if versao == 'marimba':  # cada nota se repete e some, como um impulso
        motivo(MARIMBA, 92); p = RITMO[1]/2
        for n, t, k in ((la, a, 1 if entra else 4), (si, c, 4 if entra else 3), (La, d, 7 if entra else 4)): [toca(MARIMBA, n, int(76*.70**i), t + p*(i + 1)) for i in range(k)]
        toca(MARIMBA, la - 12, 74, a); toca(MARIMBA, la - 12, 64, d)
    if versao == 'cordas':  # dedilhadas no motivo, e o arco entra com a caixa e abre em maior
        [toca(PIZZ, n, v, t, 2 + i) for i, (n, v, t) in enumerate(zip(MOTIVO, (92, 112, 108, 118), (a, b, c, d)))]; toca(PIZZ, la - 12, 40, a, 6)
        if entra:
            for n, v in ((45, 60), (52, 58), (57, 54)): toca(CORDAS, n, v, c - .10, 1)
            for n, v in ((59, 50), (61, 56), (69, 44)): toca(CORDAS, n, v, d - .10, 1)
            cresce(1, [(0, 10), (c - .1, 14), (d, 92), (fim, 74)])
        else:
            for n, v in ((45, 58), (52, 56), (57, 52), (61, 52)): toca(CORDAS, n, v, .02, 1, c + .5 if n == 61 else None)
            cresce(1, [(0, 10), (.35, 78), (c, 74), (fim - .3, 12)])
        C.append((1, 7, 84, 0))
    if versao == 'eletrico':  # o mesmo motivo, com a harmonia andando por baixo
        motivo(ELETRICO, 76)
        baixo = ((a, (45, 52)), (c, (50, 54, 57, 61)), (d, (45, 52, 56, 61))) if entra else ((d, (45, 52, 56, 61)), (c, (50, 54, 61)), (a, (45, 52)))
        for i, (t, ns) in enumerate(baixo): [toca(ELETRICO, n, 54, t + .012*j, 1, baixo[i + 1][0] + .05 if i < 2 else None) for j, n in enumerate(ns)]
    if versao == 'quarteto':  # cada nota com um instrumento, e as quatro ficam soando juntas
        for i, (ins, n, t, v, vol) in enumerate(((CELLO, la, a, 72 if entra else 96, 66 if entra else 108), (CLARINETE, mi, b, 78, 100), (TROMPA, si, c, 82, 108), (FLAUTA, La, d, 84, 108))):
            toca(ins, n, v, t - .05, i); C.append((i, 7, vol, 0)); ate = fim if entra else min(fim, t + 1.5); cresce(i, [(max(0, t - .06), 54), (t + .28, 104), (max(t + .3, ate), 62)])
    return N, C


VERSOES = ('violao', 'harpa', 'vibrafone', 'celesta', 'marimba', 'cordas', 'eletrico', 'quarteto', 'piano')


def tocar(pedidos, folga=11):
    """Toca vários pedidos de uma vez, um depois do outro, e devolve cada um já separado."""
    ev = []
    for i, (versao, tom, cena, troca) in enumerate(pedidos):
        N, C = partitura(versao, cena, troca); o = .5 + i*folga
        for k in range(8): ev += [(o - .4, 0, bytes([0xB0 | k, 120, 0])), (o - .4, 1, bytes([0xB0 | k, 121, 0])), (o - .4, 2, bytes([0xB0 | k, 7, 100])), (o - .4, 2, bytes([0xB0 | k, 11, 110])), (o - .4, 2, bytes([0xB0 | k, 91, 0]))]
        ev += [(o - .3, 3, bytes([0xC0 | k, p])) for k, p in {(n[0], n[1]) for n in N}]
        ev += [(o + t - (.29 if t == 0 else 0), 4, bytes([0xB0 | k, cc, min(127, max(0, v))])) for k, cc, v, t in C]
        for k, _, n, v, t, dur in N: ev += [(o + t, 6, bytes([0x90 | k, n + TONS[tom], v])), (o + t + dur, 5, bytes([0x80 | k, n + TONS[tom], 0]))]
    ev.sort(key=lambda e: (round(e[0]*1000), e[1])); b, antes = b'\0\xff\x51\x03\x0f\x42\x40', 0
    def var(x):
        s = [x & 127]
        while x := x >> 7: s.append(x & 127 | 128)
        return bytes(s[::-1])
    for t, _, m in ev + [(.5 + len(pedidos)*folga, 9, b'\xff\x2f\x00')]: q = round(t*1000); b += var(q - antes) + m; antes = q
    with tempfile.TemporaryDirectory() as p:
        open(p + '/a.mid', 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 1000) + b'MTrk' + struct.pack('>I', len(b)) + b)
        subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.5', '-r', str(SR), '-o', 'synth.polyphony=512', '-O', 'float', '-T', 'raw', '-F', p + '/a.raw', BANCO, p + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        y = np.fromfile(p + '/a.raw', '<f4').reshape(-1, 2).T.astype(float)
    for i, pedido in enumerate(pedidos): cena = pedido[2]; j = int((.5 + i*folga)*SR); yield pedido, acaba(y[:, j:j + int((TEMPOS[cena][2] + .5)*SR)], cena)


def volume(y):
    """Volume integrado pela BS.1770, em LUFS."""
    z = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], y); z = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], z)
    b = int(.4*SR); p = np.array([(z[:, i:i + b]**2).mean(1).sum() for i in range(0, z.shape[1] - b, b//4)]); L = -.691 + 10*np.log10(p + 1e-12); p = p[L > -70]; L = L[L > -70]
    return -.691 + 10*np.log10(p[L > -.691 + 10*np.log10(p.mean()) - 10].mean())


def acaba(y, cena):
    """A mesma sala para todos os instrumentos, a saída suave e o volume por igual."""
    som.rng = np.random.default_rng(7); r = som.sala(); m = np.stack([fftconvolve(y[c], r[c])[:y.shape[1]] for c in (0, 1)]); sai, fim, total = TEMPOS[cena]; n = int(round(total*SR))
    y = sosfilt(butter(2, 38, 'highpass', fs=SR, output='sos'), y + .30*m)[:, :n]; t = np.arange(n)/SR; f = np.clip((fim - t)/(fim - sai), 0, 1); y = y*(f*f*(3 - 2*f))**1.2; y[:, :240] *= np.linspace(0, 1, 240)
    y *= 10**((VOLUME - volume(y))/20); pico = np.abs(resample_poly(y, 4, 1, axis=1)).max(); return y*min(1, 10**(PICO/20)/pico)


def grava(y, f):
    q = np.clip(np.round(y.T*(2**23 - 1)), -2**23, 2**23 - 1).astype('<i4'); b = q.reshape(-1, 1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(f, 'wb') as w: w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(b)


if __name__ == '__main__':
    if sys.argv[1] == 'todas':
        os.makedirs(sys.argv[2], exist_ok=True)
        for (v, t, c, _), y in tocar([(v, t, *c) for v in VERSOES for t in TONS for c in (('entra', 'irradia'), ('sai', 'irradia'))]): grava(y, os.path.join(sys.argv[2], f'{v}-{t}-{c}.wav'))
    else: grava(next(tocar([tuple(sys.argv[1:5])]))[1], sys.argv[5])
