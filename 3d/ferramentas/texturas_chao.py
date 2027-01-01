# Texturas do chão: tira as manchas grandes (que denunciam a repetição), iguala o brilho médio e guarda a máscara de pedra.
# uso: texturas_chao.py pasta_png pasta_saida   (PNGs do Poly Haven, CC0: dirt_floor, leafy_grass, rocky_trail_02, marble_cliff_03, rocky_terrain)
import numpy as np, sys
from PIL import Image
SRC, OUT = sys.argv[1:3]
def le(n, t='albedo'): return np.asarray(Image.open(f'{SRC}/{n}_{t}.png').convert('RGB')).astype(float) / 255
def borra(a, s):  # desfoque periódico
    h, w = a.shape[:2]; fy, fx = np.fft.fftfreq(h)[:, None], np.fft.fftfreq(w)[None]; g = np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2))
    return np.dstack([np.fft.ifft2(np.fft.fft2(a[..., c]) * g).real for c in range(a.shape[2])])
def plana(a, s, forca=1, croma=.5, contraste=1, lim=3):
    l = a.mean(2, keepdims=True); b = borra(l, s); d = (l - b * forca - l.mean() * (1 - forca)); d *= contraste; sd = d.std(); d = np.clip(d, -lim * sd, lim * sd)
    c = a - l; c = (c - c.mean((0, 1))) * croma; lim2 = 2.5 * c.std(); return np.clip(.6 + d + np.clip(c, -lim2, lim2), 0, 1)
def grava(a, n, q=84): Image.fromarray((a * 255).round().astype('u1')).save(f'{OUT}/{n}.webp', quality=q, alpha_quality=90, method=6)
grava(plana(le('dirt_floor'), 40, .9, .25, 1.1), 'chao_terra')
grava(plana(le('leafy_grass'), 40, .9, .22, 1.05), 'chao_relva')
grava(plana(le('rocky_trail_02'), 40, .9, .45, 1.25), 'chao_cascalho')
grava(plana(le('marble_cliff_03'), 90, .6, .35, .95), 'chao_rocha')
e = le('rocky_terrain'); m = np.clip((e[..., 0] - e[..., 1] - .035) / .07, 0, 1) * np.clip((e.mean(2) - .22) / .12, 0, 1); m = borra(m[..., None], 1.0)
p = plana(e, 60, .5, .25, 1); l = e.mean(2, keepdims=True); dentro = (l * m).sum() / m.sum(); fora = (l * (1 - m)).sum() / (1 - m).sum(); p = np.clip(.6 + (l - (dentro * m + fora * (1 - m))) * 1.15, 0, 1).repeat(3, 2)
grava(np.dstack([p, m]), 'chao_encosta', 86); print('pedra na encosta', m.mean())
for n, s in (('cascalho', 'rocky_trail_02'), ('rocha', 'marble_cliff_03'), ('encosta', 'rocky_terrain')): grava(le(s, 'normal'), f'chao_{n}_n', 86)
