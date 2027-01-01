# Gera recursos/texturas/dobra.webp: dobras miúdas do pano (r e g = inclinação, b = altura). uso: python3 dobra.py SAIDA.webp
import sys, numpy as np
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
from PIL import Image
g = np.random.default_rng(4); N = 512; h = 0
for sy, sx, w in ((70, 16, 1.), (40, 9, .55), (14, 5, .28), (6, 6, .12)):
    n = gf(g.normal(size=(N, N)), (sy, sx), mode='wrap'); n /= n.std(); h = h + w * (1 - abs(n) * .9)
y, x = np.mgrid[:N, :N]; d = [gf(g.normal(size=(N, N)), 45, mode='wrap') for _ in 'ab']
h = mc(h, [y + d[0] / d[0].std() * 14, x + d[1] / d[1].std() * 20], mode='grid-wrap', order=1); h = gf(h, 1.6, mode='wrap'); h = (h - h.mean()) / h.std()
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; k = .22 / gx.std()
Image.fromarray((np.clip(np.dstack([.5 + gx * k * .6, .5 - gy * k * .6, .5 + h * .17]), 0, 1) * 255).astype('u1')).save(sys.argv[1], quality=82)
