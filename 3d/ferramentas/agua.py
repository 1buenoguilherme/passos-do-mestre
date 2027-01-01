# Gera recursos/texturas/agua_ondas.webp (512 px, emenda perfeita): R,G = inclinação das ondas; B = altura.
# Espectro direcional de vento sintetizado por FFT; feito para este jogo, sem fonte externa.
import numpy as np
from PIL import Image
N = 512; rng = np.random.default_rng(31)
k = np.fft.fftfreq(N) * N; kx, ky = np.meshgrid(k, k); K = np.hypot(kx, ky); K[0, 0] = 1
ang = np.arctan2(ky, kx) - .5
dire = .12 + np.abs(np.cos(ang)) ** 3                         # vento dominante, com ondas cruzadas
amp = np.exp(-(5.5 / K) ** 2) * K ** -2.15 * np.exp(-(K / 74) ** 2) * dire
h = np.fft.ifft2(amp * np.exp(2j * np.pi * rng.random((N, N)))).real
h /= h.std(); h = h + .16 * (h ** 2 - 1)                      # cristas um pouco mais finas que os vales
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)); s = np.hypot(gx, gy).std() * 5
c = lambda a: np.clip(a * 127.5 + 127.5, 0, 255).astype('u1')
Image.fromarray(np.dstack([c(gx / s), c(gy / s), c(h / 3.2)])).save('recursos/texturas/agua_ondas.webp', quality=90)
