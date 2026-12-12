"""Extrai três tons de cada quadro do clipe da Janela e da foto estática."""
import json
from pathlib import Path
from subprocess import check_output

root = Path(__file__).resolve().parent
media = root / 'media'

def palette(path):
    raw = check_output(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-vf',
                        'scale=48:27:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    size = 48 * 27 * 3
    frames = []
    for offset in range(0, len(raw), size):
        frame = raw[offset:offset + size]
        colors = sorted(zip(frame[::3], frame[1::3], frame[2::3]),
                        key=lambda rgb: sum(rgb))
        lit = [rgb for rgb in colors if max(rgb) >= 36] or colors
        tones = [lit[round((len(lit)-1) * q)] for q in (.40, .84, .97)]
        frames.append(''.join(bytes(rgb).hex() for rgb in tones))
    return frames

data = {'poster': palette(root.parent/'downloads/banco/hero-corredor-protese.jpg')[0]}
for ext in ['webm', 'mp4']:
    src = media / ('01.' + ext)
    times = check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_frames',
                          '-show_entries', 'frame=best_effort_timestamp_time', '-of', 'json', str(src)])
    frames = palette(src)
    pts = json.loads(times)['frames']
    assert len(frames) == len(pts) and all(abs(float(f['best_effort_timestamp_time']) - i/25) < .001
                                          for i, f in enumerate(pts))
    data[ext] = frames
(media/'paleta-01.js').write_text('// Gerado por propostas/gerar-paleta.py. 25 quadros por segundo.\nconst tonsJanela = ' + json.dumps(data, separators=(',', ':')) + ';\n')
