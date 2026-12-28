#!/usr/bin/env python3
"""Um vídeo da NeuroDynamics em MP4: cartelas com o sinal em movimento, fotos, clipes e o sting no fim.

    python3 video.py roteiro.json saida.mp4

Precisa do ffmpeg. O roteiro (exemplo em ../exemplos/video.json):

    {"formato": "story", "familia": "retina", "sting": "escuro", "trilha": "musica.mp3",
     "cenas": [
       {"titulo": "O que o músculo diz antes do passo", "selo": "Pesquisa", "segundos": 4, "fala": "legenda desta cena"},
       {"titulo": "...", "foto": "foto.jpg", "credito": "Foto: Ana Souza", "segundos": 4},
       {"titulo": "...", "clipe": "bancada.mp4", "inicio": 2, "segundos": 5, "som": true}]}

formato: story (9:16), feed (4:5), quadrado (1:1) ou slide (16:9).
sting: escuro (engenharia, bancada, evento) ou claro (saúde, cuidado). É o arquivo oficial, inteiro, uma vez, no fim. "nenhum" tira.
trilha: só com licença. Ela sai antes do sting: o piano toca sozinho.
fala: vai para um .srt ao lado do vídeo.
"""
import os
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image

import neuro as n

QPS = 30
STING = {"story": "9x16", "feed": "4x5", "quadrado": "1x1", "slide": "16x9"}
X264 = ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(QPS), "-video_track_timescale", "15360",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2"]


def ff(*a, **k):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *map(str, a)], stderr=subprocess.PIPE, **k)
    if r.returncode:
        raise n.Erro("ffmpeg: " + r.stderr.decode(errors="replace")[-600:])


def sonda(arq, campo, fluxo=None):
    a = ["ffprobe", "-v", "error", *(["-select_streams", fluxo, "-show_entries", f"stream={campo}"] if fluxo else ["-show_entries", f"format={campo}"]),
         "-of", "csv=p=0", str(arq)]
    return subprocess.run(a, capture_output=True, text=True).stdout.strip()


def cena(c, i, r, w, h, seguro, pasta):
    seg = float(c.get("segundos", 4))
    if not 1 <= seg <= 60:
        raise n.Erro(f"Cena {i + 1}: segundos entre 1 e 60.")
    p = {"familia": r.get("familia", "cortex"), **c}
    midia = c.get("foto") or c.get("clipe")
    if midia and not Path(midia).exists():
        raise n.Erro(f"Cena {i + 1}: não achei {midia}.")
    fundo, camada, caixa, (calmo, centro) = n.compor(p, w, h, seguro, bool(midia))
    if caixa:  # o ffmpeg pede medidas pares
        x, y = caixa[0], caixa[1]
        cw, ch = (caixa[2] - x) // 2 * 2, (caixa[3] - y) // 2 * 2
        mascara = n.mascara_cantos(cw, ch, n.raio(w, h))
        if c.get("foto"):
            fundo.paste(n.recorte(c["foto"], cw, ch), (x, y), mascara)
    total, sai = round(seg * QPS), pasta / f"{i:02d}.mp4"
    quadros = pasta / f"q{i}.mp4"
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(QPS), "-i", "-",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", str(quadros)]
    ps = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    alfa = camada.getchannel("A")
    parado = None
    for q in range(total):
        entra = min(1, (q + 1) / (QPS * .25))  # o texto entra em 0,25 s, sem quique
        if caixa and entra == 1 and parado:
            ps.stdin.write(parado)
            continue
        img = fundo.copy()
        if not caixa:
            img.paste((255, 255, 255), (0, 0), n.pontos(w, h, p.get("semente", i + 1) + q / QPS * .035, centro, calmo, escala=1))
        img.paste(camada.convert("RGB"), (0, 0), alfa if entra == 1 else alfa.point(lambda v: int(v * entra)))
        bruto = img.tobytes()
        if entra == 1:
            parado = bruto
        ps.stdin.write(bruto)
    ps.stdin.close()
    if ps.wait():
        raise n.Erro(f"Cena {i + 1}: o ffmpeg não gravou os quadros.")
    mudo = ["-f", "lavfi", "-t", seg, "-i", "anullsrc=r=48000:cl=stereo"]
    if c.get("clipe"):
        dur = float(sonda(c["clipe"], "duration") or 0)
        if dur - float(c.get("inicio", 0)) < seg - .05:
            raise n.Erro(f"Cena {i + 1}: o clipe acaba antes. Ele tem {dur:.1f} s; ajuste inicio ou segundos.")
        mascara.save(pasta / f"m{i}.png")
        som = c.get("som") and sonda(c["clipe"], "codec_type", "a:0")
        filtro = (f"[1:v]scale={cw}:{ch}:force_original_aspect_ratio=increase,crop={cw}:{ch},fps={QPS},format=rgba[v];[2:v]format=gray,loop=-1:1,fps={QPS}[m];"
                  f"[v][m]alphamerge[r];[0:v][r]overlay={x}:{y}:shortest=0[o]")
        ff("-i", quadros, "-ss", c.get("inicio", 0), "-t", seg, "-i", c["clipe"], "-i", pasta / f"m{i}.png", *mudo, "-filter_complex", filtro,
           "-map", "[o]", "-map", "1:a:0" if som else "3:a", "-t", seg, *X264, sai)
    else:
        ff("-i", quadros, *mudo, "-map", "0:v", "-map", "1:a", "-t", seg, *X264, sai)
    return sai, seg


def marca_srt(t):
    ms = round(t * 1000)
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def main():
    if len(sys.argv) != 3:
        raise n.Erro(__doc__)
    if not shutil.which("ffmpeg"):
        raise n.Erro("Falta o ffmpeg neste ambiente. Entregue o roteiro e as cartelas em PNG (neuro.py) e use o kit de vídeo do Studio.")
    r, saida = n.ler_json(sys.argv[1]), Path(sys.argv[2])
    if r.get("formato") not in STING:
        raise n.Erro(f"formato: use um destes: {', '.join(STING)}.")
    if not r.get("cenas"):
        raise n.Erro("O roteiro precisa de cenas.")
    st = r.get("sting", "escuro")
    if st not in ("escuro", "claro", "nenhum"):
        raise n.Erro("sting: use escuro, claro ou nenhum.")
    w, h, a, b = n.FORMATOS[r["formato"]]
    with tempfile.TemporaryDirectory() as tmp:
        pasta, partes, t, srt = Path(tmp), [], 0.0, []
        with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as ex:
            feitas = [ex.submit(cena, c, i, r, w, h, (a, b), pasta) for i, c in enumerate(r["cenas"])]
            prontas = []
            for f in feitas:
                try:
                    prontas.append(f.result())
                except n.Erro:
                    for o in feitas:
                        o.cancel()
                    raise
                print(f"cena {len(prontas)} de {len(feitas)}", flush=True)
        for c, (arq, seg) in zip(r["cenas"], prontas):
            partes.append(arq)
            if c.get("fala"):
                srt.append(f"{len(srt) + 1}\n{marca_srt(t)} --> {marca_srt(t + seg)}\n{c['fala']}\n")
            t += seg
        junta = pasta / "conteudo.mp4"
        (pasta / "l.txt").write_text("".join(f"file '{p}'\n" for p in partes))
        ff("-f", "concat", "-safe", "0", "-i", pasta / "l.txt", "-c", "copy", junta)
        if r.get("trilha"):
            com = pasta / "trilha.mp4"
            ff("-i", junta, "-stream_loop", "-1", "-i", r["trilha"], "-filter_complex",
               f"[1:a]volume=0.35,atrim=0:{t},afade=t=in:d=0.4,afade=t=out:st={max(0, t - 1.2)}:d=1.2[m];[0:a][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.9[a]",
               "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", com)
            junta = com
        if st == "nenhum":
            shutil.copy(junta, saida)
        else:  # corte seco; só o tamanho do quadro muda, sempre para menos
            fim = pasta / "sting.mp4"
            ff("-i", n.ASSETS / "sting" / f"NeuroDynamics-sting-{st}-{STING[r['formato']]}-4K.mp4", "-vf", f"scale={w}:{h}:flags=lanczos", *X264, fim)
            ff("-i", junta, "-i", fim, "-filter_complex", "[0:v]setsar=1[v0];[1:v]setsar=1[v1];[v0][0:a][v1][1:a]concat=n=2:v=1:a=1[v][a]",
               "-map", "[v]", "-map", "[a]", *X264, "-movflags", "+faststart", saida)
    if srt:
        saida.with_suffix(".srt").write_text("\n".join(srt), encoding="utf-8")
    print(f"{saida}: {w}×{h}, {float(sonda(saida, 'duration')):.1f} s" + (f", com {saida.with_suffix('.srt').name}" if srt else ""))


if __name__ == "__main__":
    main()
