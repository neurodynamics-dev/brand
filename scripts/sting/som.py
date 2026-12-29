#!/usr/bin/env python3
"""O som dos stings: as quatro notas da assinatura (lá 3, mi 5, si 4, lá 5), num piano abafado, presas à imagem.

O motivo é o do sting de novembro de 2026; aqui o timbre é sintetizado, sem amostras de terceiros.
Uso: python3 som.py <cena> <completa|curta> <saida.wav>"""
import sys, wave
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt

SR = 48000
LA3, MI5, SI4, LA5 = 220.0, 659.26, 493.88, 880.0
# (instantes das quatro notas), início da saída, fim do som, duração: os mesmos tempos de sting.c
TEMPOS = {
    'traco':  {'completa': ((.30, .86, 1.58, 2.36), 4.50, 5.40, 5.5), 'curta': ((.10, .42, .82, 1.22), 2.40, 2.95, 3.0)},
    'ponto':  {'completa': ((.32, 1.30, 1.66, 2.16), 4.45, 5.30, 5.4), 'curta': ((.11, .60, .84, 1.16), 2.42, 2.95, 3.0)},
    'cursor': {'completa': ((.30, .82, 1.36, 2.46), 4.10, 5.00, 5.1), 'curta': ((.10, .42, .72, 1.25), 2.32, 2.85, 2.9)},
    'recuo':  {'completa': ((.26, .62, 1.02, 1.62), 4.15, 4.90, 5.0), 'curta': ((.06, .28, .52, .88), 2.38, 2.85, 2.9)},
    'foco':   {'completa': ((.36, .74, 1.12, 1.58), 3.45, 4.12, 4.2), 'curta': ((.12, .32, .52, .78), 1.78, 2.15, 2.2)},
    # a linha de círculos (linha/linha.js): chega, entra na onda, vira caixa, nome; na saída, o motivo ao contrário
    'linha-entra': {'completa': ((.22, .88, 1.60, 2.42), 3.60, 4.95, 5.0)},
    'linha-sai': {'completa': ((2.05, 1.50, .92, .48), 2.45, 3.45, 3.5)},
    'linha-entra-volta': {'completa': ((.22, 1.28, 2.10, 2.92), 4.00, 5.45, 5.5)},
    'linha-sai-volta': {'completa': ((2.20, 1.50, .92, .48), 2.60, 3.75, 3.8)},
}
DIGITA = {'completa': (1.70, 2.45), 'curta': (.80, 1.24)}  # as letras do Cursor
rng = np.random.default_rng(7)


def nota(f, forca, dur=5.0):
    """Corda com feltro: parciais levemente desafinadas, agudos que somem antes, martelo macio."""
    t = np.arange(int(dur*SR))/SR; y = np.zeros((2, len(t)))
    for n in range(1, 15):
        fn = f*n*np.sqrt(1 + 3.2e-4*n*n)
        if fn > 9000: break
        a = np.exp(-.62*(n-1)*(f/330)**.35)*(1.0 if n > 1 else 1.15)
        tau = 2.6*(220/f)**.42/(1 + .42*(n-1)); env = .72*np.exp(-t/(tau*.42)) + .28*np.exp(-t/(tau*1.7))
        for canal in (0, 1):
            for cents, g in ((-.7 - .3*canal, .5), (.8 + .4*canal, .5)):  # duas cordas: o batimento lento
                y[canal] += a*g*env*np.sin(2*np.pi*fn*2**(cents/1200)*t + rng.uniform(0, .6))
    ataque = 1 - np.exp(-t/.0035); martelo = sosfilt(butter(2, [180, 900], 'bandpass', fs=SR, output='sos'), rng.normal(size=len(t)))*np.exp(-t/.012)*.05
    return forca*(y*ataque + martelo)


def sala(seg=2.4):
    """Resposta de sala: ruído que decai, mais escuro com o tempo, diferente em cada ouvido."""
    n = int(seg*SR); t = np.arange(n)/SR; ir = np.zeros((2, n))
    for lo, hi, rt in ((120, 500, 2.2), (500, 2000, 1.7), (2000, 6000, .9)):
        ir += sosfilt(butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), rng.normal(size=(2, n)))*np.exp(-6.9*t/rt)
    ir *= 1 - np.exp(-t/.02); ir /= np.sqrt((ir**2).sum(1, keepdims=True))
    return np.concatenate([np.zeros((2, int(.018*SR))), ir], 1)


def compor(cena, dur):
    ts, sai, fim, total = TEMPOS[cena][dur]; n = int(round(total*SR)); y = np.zeros((2, n + SR*8))
    macio = {'foco': .82}.get(cena, 1.0)
    for t, f, v in zip(ts, (LA3, MI5, SI4, LA5), (.95, .60, .66, .62)):
        s = nota(f, v*macio); i = int(t*SR); y[:, i:i + s.shape[1]] += s
    # o chão: lá e mi graves, quase um sopro, que chegam com a logo
    t = np.arange(y.shape[1])/SR; sobe = np.clip((t - min(ts))/(max(ts) - min(ts) + .2), 0, 1); sobe = sobe*sobe*(3 - 2*sobe)
    for f, g in ((110, .085), (164.81, .045)):
        for c in (0, 1): y[c] += g*sobe*np.sin(2*np.pi*f*(1 + (c - .5)*.0012)*t)
    if cena == 'cursor':  # um toque quase mudo por letra
        a, b = DIGITA[dur]
        for k in range(14):
            i = int((a + (b - a)*k/14)*SR); u = np.arange(int(.03*SR))/SR
            c = sosfilt(butter(2, [1500, 4200], 'bandpass', fs=SR, output='sos'), rng.normal(size=len(u)))*np.exp(-u/.0035)*(.075 + .02*rng.uniform())
            y[:, i:i + len(u)] += c
    r = sala(); molhado = np.stack([fftconvolve(y[c], r[c])[:y.shape[1]] for c in (0, 1)])
    y = (y + .34*molhado)[:, :n]
    y = sosfilt(butter(2, 45, 'highpass', fs=SR, output='sos'), y); t = np.arange(n)/SR
    f = np.clip((fim - t)/(fim - sai), 0, 1); y *= (f*f*(3 - 2*f))**1.3  # some junto com a logo
    return y*10**(-9/20)/np.abs(y).max()


if __name__ == '__main__':
    y = compor(sys.argv[1], sys.argv[2]); q = np.clip(np.round(y.T*(2**23 - 1)), -2**23, 2**23 - 1).astype('<i4')
    b = q.reshape(-1, 1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(sys.argv[3], 'wb') as w: w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(b)
