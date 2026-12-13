#!/usr/bin/env python3
"""Forhåndsberegner lydnivå (bass/mellom/diskant) + kick-tidspunkt for hver sang.
Brukes når spillet åpnes direkte fra fil (file://), der nettleseren ikke lar
Web Audio analysere lydfiler. Over http(s) brukes live-analyse i stedet."""
import sys, subprocess, json, base64, os
import numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
TRACKS = json.load(open(sys.argv[3]))   # [{id, src, file}]
SR = 22050; FPS = 30; NFFT = 2048; HOP = SR // FPS
res = {}
for t in TRACKS:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, t['src']), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32); n = (len(x) - NFFT) // HOP
    win = np.hanning(NFFT); freqs = np.fft.rfftfreq(NFFT, 1 / SR)
    bands = {'bass': (30, 160), 'mid': (160, 2000), 'high': (2000, 9000)}
    env = {k: np.zeros(n) for k in bands}
    for i in range(n):
        sp = np.abs(np.fft.rfft(x[i * HOP:i * HOP + NFFT] * win)) ** 2
        for k, (lo, hi) in bands.items():
            m = (freqs >= lo) & (freqs < hi); env[k][i] = sp[m].mean()
    out = {'fps': FPS, 'dur': round(len(x) / SR, 2)}
    for k, e in env.items():
        e = np.log1p(e / (np.percentile(e, 50) + 1e-9) * 4)
        lo, hi = np.percentile(e, 5), np.percentile(e, 98)
        e = np.clip((e - lo) / (hi - lo + 1e-9), 0, 1)
        out[k] = base64.b64encode((e * 255).astype(np.uint8).tobytes()).decode()
        if k == 'bass': b = e
    # kick: topper i bass-flux
    flux = np.maximum(0, np.diff(b, prepend=b[0])); flux = np.convolve(flux, np.ones(2) / 2, 'same')
    thr = np.convolve(flux, np.ones(45) / 45, 'same') * 1.6 + 0.05
    kicks = []; last = -1
    for i in range(1, n - 1):
        if flux[i] > thr[i] and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1] and (i - last) >= int(0.22 * FPS):
            kicks.append(round(i / FPS, 2)); last = i
    out['kicks'] = kicks
    res[t['id']] = out
    print(t['id'], out['dur'], 'kicks', len(kicks), 'bass mean', round(float(b.mean()), 2))
with open(os.path.join(OUT, 'js/analysis-data.js'), 'w') as f:
    f.write('/* Forhåndsberegnet musikkanalyse – generert av tools/analyze_music.py */\nwindow.BS = window.BS || {};\nBS.ANALYSIS = ' + json.dumps(res, separators=(',', ':')) + ';\n')
