#!/usr/bin/env python3
"""As trilhas dramáticas da linha de círculos: tensão que cresce com a linha, um golpe quando a caixa se fecha, cauda longa.

Tudo é sintetizado aqui, sem amostras nem trechos de terceiros, e as quatro notas da marca (lá, mi, si, lá) seguem na harmonia.
Uso: python3 trilha.py <impacto|cordas|pulso|piano> <entra|sai|entra-volta|sai-volta> <saida.wav>"""
import os, sys, wave
import numpy as np
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt, sosfiltfilt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import som

SR = som.SR
LA1, MI2, LA2, MI3, LA3, SI3, DO4, MI4, SI4, LA4, MI5, LA5 = 55.0, 82.41, 110.0, 164.81, 220.0, 246.94, 277.18, 329.63, 493.88, 440.0, 659.26, 880.0
# quando a linha surge, quando a caixa se fecha (ou se abre), os dois blocos do nome, início da saída do som, fim, duração
TEMPOS = {'entra': (.12, 1.77, 2.29, 2.42, 3.85, 4.97, 5.0), 'entra-volta': (.12, 2.26, 2.78, 2.91, 4.35, 5.47, 5.5),
          'sai': (.30, 1.43, .62, .50, 2.55, 3.47, 3.5), 'sai-volta': (.30, 1.43, .62, .50, 2.80, 3.77, 3.8)}
VOLUME, PICO = -16.0, -1.5  # LUFS e dBTP
rng = np.random.default_rng(11)

passa = lambda y, tipo, f, o=2: sosfilt(butter(o, f, tipo, fs=SR, output='sos'), y)
curva = lambda t, a, b: (lambda u: u*u*(3 - 2*u))(np.clip((t - a)/(b - a), 0, 1))
def poe(y, s, t):
    i = int(t*SR); k = min(s.shape[1], y.shape[1] - i); y[:, i:i + k] += s[:, :k]
def anda(s, pos):  # posição de -1 (esquerda) a 1 (direita), com potência constante
    a = (np.clip(pos, -1, 1) + 1)*np.pi/4; return np.stack([s*np.cos(a), s*np.sin(a)])*1.414


def dente(f, t):
    """Dente de serra sem dobras, com a frequência variando no tempo."""
    d = f/SR; p = (np.cumsum(d) + rng.uniform()) % 1; y = 2*p - 1
    a = p < d; u = p[a]/d[a]; y[a] -= 2*u - u*u - 1
    b = p > 1 - d; u = (p[b] - 1)/d[b]; y[b] -= u*u + 2*u + 1
    return y


def naipe(f, t, brilho, vozes=6, larg=.75):
    """Um naipe de arcos numa nota: várias vozes quase afinadas, com vibrato próprio, e o timbre abrindo com `brilho` (0 a 1)."""
    y = np.zeros((2, len(t)))
    for v in range(vozes):
        vib = 5*curva(t, .2, 1.4)*np.sin(2*np.pi*rng.uniform(4.6, 5.9)*t + rng.uniform(0, 6.28)); lento = np.interp(t, np.arange(0, t[-1] + .6, .5), rng.normal(0, 2.5, len(np.arange(0, t[-1] + .6, .5))))
        y += anda(dente(f*2**((rng.normal(0, 5) + vib + lento)/1200), t), np.full(len(t), larg*(2*v/(vozes - 1) - 1)))/vozes
    cortes = np.array([260, 620, 1500, 3400, 6800.]); alvo = np.log(260) + np.clip(brilho, 0, 1)*np.log(6800/260); out = np.zeros_like(y)
    for i, c in enumerate(cortes):  # filtro que abre: passagem gradual entre versões de fase zero
        out += sosfiltfilt(butter(1, c, fs=SR, output='sos'), y)*np.interp(alvo, np.log(cortes), np.eye(5)[i])
    return out


def golpe(f, corpo=1.0, longo=1.0):
    """O golpe: um grave que cai até a nota, a pele de um tambor grande e um estalo curto. A saturação dá harmônicos para caixas pequenas."""
    t = np.arange(int(4.5*SR))/SR; fr = f*(1 + 1.5*np.exp(-t/.030) + .22*np.exp(-t/.13)); ph = 2*np.pi*np.cumsum(fr)/SR
    bate = lambda rapido, d: .68*np.exp(-t/rapido) + .32*np.exp(-t/(d*longo))  # soco curto e corpo que fica
    y = 1.25*np.sin(ph)*bate(.11, .85)
    for r, a, d in ((2, .85, .75), (3, .50, .52), (3.97, .30, .34), (4.92, .20, .24), (6.1, .12, .15)): y += corpo*a*np.sin(r*ph + rng.uniform(0, .5))*bate(.09, d)
    pele = passa(rng.normal(size=(2, len(t))), 'bandpass', [90, 850])*np.exp(-t/.045)*1.9*corpo; estalo = passa(rng.normal(size=(2, len(t))), 'bandpass', [1600, 5200])*np.exp(-t/.010)*.75*corpo
    return np.tanh(1.15*(y + pele + estalo)*(1 - np.exp(-t/.0012)))


def salao(seg=4.6):
    """Um salão grande: a cauda é escura e longa."""
    n = int(seg*SR); t = np.arange(n)/SR; ir = np.zeros((2, n))
    for lo, hi, rt, g in ((90, 400, 3.9, 1), (400, 1800, 3.2, 1), (1800, 6500, 1.7, .8)): ir += g*passa(rng.normal(size=(2, n)), 'bandpass', [lo, hi])*np.exp(-6.9*t/rt)
    ir *= 1 - np.exp(-t/.035); ir /= np.sqrt((ir**2).sum(1, keepdims=True)); return np.concatenate([np.zeros((2, int(.026*SR))), ir], 1)


molha = lambda y, r: np.stack([fftconvolve(y[c], r[c])[:y.shape[1]] for c in (0, 1)])


def puxa(notas, r, dur, forca=2.2):
    """A puxada: a cauda do próprio acorde, ao contrário, que cresce e para de repente antes do golpe."""
    n = int(dur*SR); y = np.zeros((2, n + SR))
    for f, g in notas: s = som.nota(f, g, 2.5); y[:, :min(s.shape[1], y.shape[1])] += s[:, :y.shape[1]]
    m = molha(y, r)[:, int(.05*SR):int(.05*SR) + n][:, ::-1]; u = np.linspace(0, 1, n); m = m*u**forca; m[:, -int(.012*SR):] *= np.linspace(1, 0, int(.012*SR))
    return m/np.abs(m).max()


def vento(dur, sobe, de, ate):
    """O ar da linha passando: ruído macio que segue a ponta pela tela."""
    n = int(dur*SR); u = np.linspace(0, 1, n); z = rng.normal(size=n); y = np.zeros(n); cs = np.array([260, 600, 1300, 2700.]); alvo = np.interp(u if sobe else 1 - u, [0, 1], np.log([260, 2700]))
    for i, c in enumerate(cs): y += passa(z, 'bandpass', [c*.7, c*1.4])*np.interp(alvo, np.log(cs), np.eye(4)[i])
    e = u**2.6 if sobe else (1 - np.exp(-u/.05))*(1 - u)**2.0; e[-600:] *= np.linspace(1, 0, 600); y = anda(y*e, de + (ate - de)*u); return y/np.abs(y).max()


def compor(trilha, cena):
    ini, g, neuro, dyn, sai, fim, total = TEMPOS[cena]; n = int(round(total*SR)); N = n + SR*2; t = np.arange(N)/SR; seco = np.zeros((2, N)); pouco = np.zeros((2, N)); antes = np.zeros((2, N)); r = salao(); entra = cena.startswith('entra')
    if trilha == 'piano': y = som.compor('linha-' + cena, 'completa'); return mestre(y, n, None, None)
    if trilha == 'impacto':
        if entra:
            poe(antes, .58*puxa([(LA2, .9), (MI3, .7), (SI3, .5), (MI4, .35)], r, g - ini - .045), ini); poe(antes, .20*vento(g - ini - .045, True, -.9, -.25), ini)
            poe(seco, 1.5*golpe(LA1, 1, 1.15), g)
            b = curva(t, g, g + .05)*np.exp(-np.maximum(t - g, 0)/1.15)
            for f, v in ((LA1, .15), (LA2, .19), (MI3, .15)): seco += v*b*naipe(f, t, .22 + .42*np.exp(-np.maximum(t - g, 0)/.35), 5, .5)
            for f, v, q in ((MI4, .30, neuro), (SI4, .26, neuro), (LA5, .22, dyn)): poe(seco, som.nota(f, v), q)
        else:
            poe(antes, som.nota(LA3, .34), .02); poe(antes, .55*puxa([(LA2, .9), (MI3, .7), (SI3, .5)], r, g - ini - .045), ini)
            poe(seco, 1.25*golpe(LA1, .9, .9), g); poe(pouco, .34*vento(1.9, False, -.35, 1), g); poe(seco, som.nota(MI4, .22), g + .02); poe(seco, som.nota(LA3, .26), g + .02)
        chuva = .42
    elif trilha == 'cordas':
        if entra:
            b = .12 + .62*curva(t, ini, g)**1.5 - .34*curva(t, neuro + .25, total); cheio = np.interp(t, [0, ini, (ini + g)/2, g - .03, g + .05, neuro + .1, total, N/SR], [0, .02, .20, .74, .92, 1, .62, .5])**1.15
            passo = (g - ini)/3
            for f, v, q in ((LA2, .30, ini), (MI3, .25, ini), (LA3, .24, ini + passo*.6), (MI4, .22, ini + passo*1.5), (SI4, .17, ini + passo*2.2), (DO4, .24, neuro - .04), (LA4, .18, neuro), (LA5, .070, dyn)): seco += v*cheio*curva(t, q, q + .42)*naipe(f, t, b, 6)
            seco += .20*curva(t, g - .02, g + .05)*np.exp(-np.maximum(t - g, 0)/1.6)*naipe(LA1, t, np.full(N, .3), 5, .35)
            k = ini + .25
            while k < g - .10: poe(antes, .42*((k - ini)/(g - ini))**2.0*golpe(LA2, .55, .22), k); k += rng.uniform(.062, .078)  # o rufo que cresce por baixo
            poe(seco, 1.15*golpe(LA1, .8, 1.0), g); poe(seco, som.nota(MI5, .14), neuro); poe(seco, som.nota(LA5, .16), dyn)
        else:
            b = .55 - .45*curva(t, .4, total)
            for f, v, q in ((LA5, .06, dyn - .1), (LA4, .16, neuro), (DO4, .19, neuro + .25), (SI4, .16, g - .25), (MI4, .21, g + .25), (LA3, .24, g + .8), (MI3, .24, g + 1.2), (LA2, .30, g + 1.3)): seco += v*(1 - curva(t, q, q + .7))*curva(t, 0, .12)*naipe(f, t, b, 6)
            poe(seco, .75*golpe(LA1, .7, .9), g); poe(pouco, .16*vento(1.8, False, -.35, 1), g)
        chuva = .50
    else:  # pulso: batidas que se aproximam, um silêncio curto, e a descarga
        if entra:
            for q, v in zip(ini + (g - ini)*np.array([.06, .40, .64, .80, .90]), (.20, .30, .42, .56, .72)): s = golpe(LA1, .75, .16); poe(antes, .95*v*s, q)
            poe(antes, .30*vento(g - ini - .10, True, -.9, -.25), ini); u = curva(t, ini, g - .10)**2*(t < g - .10); u = uniform_filter1d(u, 480)
            antes += .16*u*naipe(MI3, t, .2 + .6*u, 4, .4) + .20*u*naipe(LA2, t, .2 + .5*u, 4, .4)
            poe(seco, 1.5*golpe(LA1, 1, 1.2), g); z = np.arange(int(3.4*SR))/SR
            for f, v, q in ((SI4, .17, g), (MI5, .16, neuro), (LA5, .15, dyn)): poe(seco, np.stack([v*np.sin(2*np.pi*f*(1 + c*.0009)*z)*(1 - np.exp(-z/.006))*np.exp(-z/1.1)*(1 + .35*np.sin(2*np.pi*2*f*z)) for c in (-1, 1)]), q)
        else:
            poe(seco, 1.3*golpe(LA1, 1, .55), g); poe(antes, .42*puxa([(LA2, .9), (MI3, .6)], r, g - ini - .06), ini)
            for q, v, p in ((g + .40, .74, .2), (g + .74, .56, .5), (g + 1.05, .40, .75), (g + 1.32, .28, .95)): s = golpe(LA1, .75, .18).mean(0); poe(seco, .8*v*anda(s, np.full(len(s), p)), q)
            poe(pouco, .22*vento(1.9, False, -.35, 1), g)
        chuva = .34
    cala = np.where(t < g, 1 - .985*curva(t, g - .075, g - .040), 0); resta = .22 if trilha == 'impacto' else .30
    a = antes + chuva*molha(passa(antes, 'highpass', 85), r); a = a*np.maximum(cala, resta*curva(t, g + .02, g + .30)*(t >= g))  # depois do golpe, só um resto do eco anterior
    m = molha(passa(seco, 'highpass', 85) + .5*pouco, r); y = seco + pouco + chuva*m
    if trilha == 'cordas' and entra: y *= np.where(t < g, 1 - .75*curva(t, g - .075, g - .040), 1)
    y += a
    return mestre(y, n, sai, fim)


def volume(y):
    """Volume integrado pela BS.1770, em LUFS."""
    z = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], y); z = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], z)
    b = int(.4*SR); p = np.array([(z[:, i:i + b]**2).mean(1).sum() for i in range(0, z.shape[1] - b, b//4)]); L = -.691 + 10*np.log10(p + 1e-12); p = p[L > -70]; L = L[L > -70]
    q = -.691 + 10*np.log10(p.mean()) - 10; return -.691 + 10*np.log10(p[L > q].mean())


def mestre(y, n, sai, fim):
    y = passa(y, 'highpass', 30)[:, :n]; t = np.arange(n)/SR
    if sai: f = np.clip((fim - t)/(fim - sai), 0, 1); y = y*(f*f*(3 - 2*f))**1.2; y[:, :240] *= np.linspace(0, 1, 240)
    teto = 10**(PICO/20)*.985
    for _ in range(6):  # sobe até o volume pedido, segurando só os picos
        y = y*10**((VOLUME - volume(y))/20); pico = np.abs(np.stack([resample_poly(c, 4, 1) for c in y])).reshape(2, -1, 4).max((0, 2)); g = np.minimum(1, teto/np.maximum(pico, 1e-9)); y = y*uniform_filter1d(minimum_filter1d(g, 481), 241)
    return y


if __name__ == '__main__':
    y = compor(sys.argv[1], sys.argv[2]); q = np.clip(np.round(y.T*(2**23 - 1)), -2**23, 2**23 - 1).astype('<i4'); b = q.reshape(-1, 1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(sys.argv[3], 'wb') as w: w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(b)
