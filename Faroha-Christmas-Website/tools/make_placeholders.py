"""Creates placeholder photos and music ONLY where a real file is missing.
Needs Pillow, numpy and ffmpeg. You never need to run this to use the site."""
import os, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw

root = os.path.join(os.path.dirname(__file__), '..')
for n in range(1, 16):
    path = os.path.join(root, 'photos', f'photo-{n:02d}.jpg')
    if os.path.exists(path):
        continue
    img = Image.new('RGB', (900, 1000), (44, 54, 92))
    d = ImageDraw.Draw(img)
    d.ellipse((300, 180, 600, 480), outline=(255, 224, 150), width=10)
    for y, text, size in ((300, str(n), 90), (600, 'PLACEHOLDER', 80), (720, f'replace photo-{n:02d}.jpg', 52)):
        d.text((450, y), text, fill=(255, 233, 176), anchor='mm', font_size=size)
    img.save(path, quality=85)

mp3 = os.path.join(root, 'music', 'christmas-music.mp3')
if not os.path.exists(mp3):
    # "Jingle Bells" (James Pierpont, 1857, public domain) as a soft music box
    rate, beat = 44100, 0.42
    f = dict(C=523.25, D=587.33, E=659.25, F=698.46, G=783.99)
    tune = ('E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2 '
            'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 G1 G1 F1 D1 C4').split()
    total = sum(float(t[1:]) for t in tune) * beat
    out = np.zeros(int((total + .5) * rate))
    at = 0.0
    for t in tune:
        freq, t_start = f[t[0]], int(at * rate)
        x = np.arange(int(1.6 * rate)) / rate
        note = (np.sin(2*np.pi*freq*x) + .25*np.sin(4*np.pi*freq*x) + .1*np.sin(6*np.pi*freq*x))
        note *= np.exp(-x * 3.2) * np.minimum(1, x / .005)
        end = min(len(out), t_start + len(note))
        out[t_start:end] += note[:end - t_start]
        at += float(t[1:]) * beat
    out = (out / np.abs(out).max() * .5 * 32767).astype(np.int16)
    tmp = mp3 + '.wav'
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(out.tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-b:a', '96k', mp3], check=True)
    os.remove(tmp)
