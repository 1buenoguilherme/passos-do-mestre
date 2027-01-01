# Atlas de ramos das árvores (recursos/texturas/arvores.webp) e cantaria herodiana (silhar.webp).
# uso: python arvores.py PASTA_FOLHAS_EZTREE PASTA_POLYHAVEN SAIDA
# As folhas largas vêm das imagens do ez-tree (MIT), recoloridas; oliveira, palma e cipreste são desenhadas aqui.
import numpy as np, sys
from PIL import Image, ImageFilter
SRC, PH, OUT = sys.argv[1:4]; rng = np.random.default_rng(11)
def sprite(cor, L, W, clara=.16):  # folha lanceolada com nervura, curvatura e variação de luz
    k = 3; w, h = int(L * k), max(4, int(W * k)); y, x = np.mgrid[0:h, 0:w]; t = (x + .5) / w; s = ((y + .5) / h - .5) * 2; prof = np.sin(np.pi * t ** .85) ** .8 * .96
    a = np.clip((prof - abs(s)) * h / 3, 0, 1); q = s / np.maximum(prof, .05); luz = .86 + .24 * q + .16 * np.cos(t * 3) + .05 * np.sin(t * 42 + abs(q) * 9); nerv = np.exp(-(q / .1) ** 2) * clara * 1.6
    c = np.array(cor, float)[None, None] * luz[..., None] + 255 * nerv[..., None] * .5; im = np.dstack([c.clip(0, 255), a * 255]).astype('u1'); return Image.fromarray(im, 'RGBA'), k
def cola(base, sp, x, y, ang, esc=1.):
    im, k = sp; w, h = im.size; e = esc / k * Z; im = im.resize((max(2, int(w * e)), max(2, int(h * e))), Image.LANCZOS); w, h = im.size; g = Image.new('RGBA', (2 * w, 2 * w)); g.paste(im, (w, w - h // 2)); g = g.rotate(-np.degrees(ang), Image.BICUBIC)
    X, Y = int(x * Z - w), int(y * Z - w); so = Image.new('RGBA', g.size, (18, 20, 12, 0)); so.putalpha(g.getchannel('A').point(lambda v: int(v * .42)).filter(ImageFilter.GaussianBlur(3))); m = base.getchannel('A')
    cam = Image.new('RGBA', base.size); cam.paste(so, (X + 3, Y + 5)); q = np.array(cam.getchannel('A')).astype(float) * (np.array(m) > 120); cam.putalpha(Image.fromarray(q.astype('u1'))); base.alpha_composite(cam); c2 = Image.new('RGBA', base.size); c2.paste(g, (X, Y)); base.alpha_composite(c2)
def galho(base, P, w0, w1, cor):
    from PIL import ImageDraw
    d = ImageDraw.Draw(base)
    for i in range(len(P) - 1): w = (w0 + (w1 - w0) * i / len(P)) * Z; d.line([P[i][0] * Z, P[i][1] * Z, P[i + 1][0] * Z, P[i + 1][1] * Z], fill=tuple(cor) + (255,), width=max(1, int(w)))
def caixa(v, r, e):  # média móvel no eixo e
    k = np.concatenate([np.repeat(v.take([0], e), r + 1, e), v, np.repeat(v.take([-1], e), r, e)], e).cumsum(e); n = 2 * r + 1; L = k.shape[e]; return (k.take(range(n, L), e) - k.take(range(0, L - n), e)) / n
def sangra(im, tam):  # reduz e espalha a cor para fora do recorte (sem halo)
    im = im.resize(tam, Image.LANCZOS); a = np.array(im).astype(float); al = a[..., 3:] / 255; cor = a[..., :3]; out = cor * (al > .5); peso = (al > .5).astype(float)
    for r in (2, 5, 12, 40):
        f = lambda v: caixa(caixa(v, r, 0), r, 1); b, p = f(out), f(peso); novo = (peso < .5) & (p > .002); out = np.where(novo, b / np.maximum(p, 1e-5), out); peso = np.where(novo, 1, peso)
    return Image.fromarray(np.dstack([out.clip(0, 255), a[..., 3]]).astype('u1'), 'RGBA')
Z = 2
def verde(c, v=12): return np.clip(np.array(c) + rng.normal(0, v) + rng.normal(0, v * .35, 3), 10, 245)
def oliveira(n, seed):
    b = Image.new('RGBA', (512 * Z, 512 * Z)); ramos = []
    def ramo(x, y, a, L, w, niv):
        P = [(x, y)]; k = int(L / 11)
        for i in range(k):
            a += rng.normal(0, .07) + (.12 * (-1.57 - a) if niv == 2 else 0); x += 11 * np.cos(a); y += 11 * np.sin(a); P.append((x, y))
            if niv and i > 1 and rng.random() < .62: ramo(x, y, a + rng.choice([-1, 1]) * rng.uniform(.45, .95), L * rng.uniform(.3, .55) * (1 - .4 * i / k), w * .55, niv - 1)
        ramos.append((P, w, a))
    ramo(256, 508, -1.57, 400, 6, 2)
    for P, w, a in ramos: galho(b, P, w, 1, (92, 82, 66))
    for P, w, a in ramos:
        sh = rng.uniform(.72, 1.1)
        for i in range(1, len(P)):
            d = np.arctan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0])
            for s in (-1, 1):
                if rng.random() < (.9 if w < 4 else .5): prata = rng.random() < .24; cola(b, sprite(verde((150, 158, 132) if prata else (98, 110, 72)) * sh, 36, 7.5), *P[i], d + s * rng.uniform(.45, 1), rng.uniform(.7, 1.1))
        cola(b, sprite(verde((112, 124, 84)) * sh, 36, 7.5), *P[-1], a, .95)
    return sangra(b, (512, 512))
A = Image.new('RGBA', (1024, 1024)); A.paste(oliveira(0, 0), (0, 0)); print('oliva')
def foto(n, tam, mult, sat=1., giro=None):  # recolore um ramo fotografado
    im = Image.open(f'{SRC}/{n}_color.png').convert('RGBA'); a = np.array(im).astype(float); l = (a[..., :3] @ [.35, .5, .15]); m = a[..., 3] > 128; l = l / np.median(l[m]); det = a[..., :3] / np.maximum(a[..., :3].mean(-1, keepdims=True), 1); c = np.array(mult)[None, None] * l[..., None] * (1 + (det - det[m].mean(0)) * .35 * sat)
    a[..., :3] = c.clip(0, 255); ys, xs = np.where(m); im = Image.fromarray(a.astype('u1'), 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)); w, h = im.size; s = max(w, h); q = Image.new('RGBA', (s, s)); q.paste(im, ((s - w) // 2, s - h)); return q
def denso(n, mult, lado):  # três ramos sobrepostos em leque, para encher o cartão
    b = Image.new('RGBA', (1024, 1024))
    for ang, e, dy in ((38, .78, 0), (-36, .8, 10), (14, .9, 0), (-12, 1., 0)):
        q = foto(n, 0, np.array(mult) * rng.uniform(.82, 1.12)); s = int(1000 * e); q = q.resize((s, s), Image.LANCZOS); g = Image.new('RGBA', (2 * s, 2 * s)); g.paste(q, (s // 2, 0)); g = g.rotate(ang, Image.BICUBIC, center=(s, s)); c = Image.new('RGBA', b.size); c.paste(g, (512 - s, 1018 - s)); b.alpha_composite(c)
    return sangra(b, (lado, lado))
A.paste(denso('aspen', (92, 101, 54), 512), (512, 0)); A.paste(denso('ash', (92, 104, 62), 512), (512, 512)); print('figo')
b = Image.new('RGBA', (512 * Z, 256 * Z)); galho(b, [(4, 128), (300, 128), (508, 128)], 6, 2, (158, 146, 98))
for i in range(84):
    t = i / 83; x = 22 + t * 482; L = 120 * np.sin(np.pi * min(1, .18 + t * .84)) ** .6
    for s in (-1, 1): cola(b, sprite(verde((104, 120, 68), 9) * rng.uniform(.75, 1.1), 120, 8, .1), x, 128, s * (1.1 - .62 * t) + rng.normal(0, .06), L * rng.uniform(.86, 1.04) / 120)
A.paste(sangra(b, (512, 256)), (0, 512))
b = Image.new('RGBA', (256 * Z, 256 * Z))
for r in range(46):
    x, y = 128 + rng.normal(0, 30), rng.uniform(90, 250); a = -1.57 + (x - 128) / 90 + rng.normal(0, .2); sh = rng.uniform(.55, 1.15)
    for i in range(18):
        x += 5 * np.cos(a); y += 5 * np.sin(a)
        for s in (-1, 1): cola(b, sprite(verde((62, 80, 50), 8) * sh, 15, 4, .05), x, y, a + s * rng.uniform(.3, .7), rng.uniform(.7, 1.1))
A.paste(sangra(b, (256, 256)), (0, 768)); b = denso('ash', (98, 100, 60), 256); A.paste(b, (256, 768)); A.save(f'{OUT}/arvores.webp', quality=86)
# silhar herodiano: blocos grandes, margem lisa em volta e face levemente almofadada; relevo em mapa de normais
N = 512; bruto = np.asarray(Image.open(f'{PH}/rock_boulder_dry_albedo.png').convert('L').resize((N, N))).astype(float) / 255; bruto = (bruto - bruto.mean()); y, x = np.mgrid[0:N, 0:N]; alt = np.zeros((N, N)); tom = np.zeros((N, N)); H = 128
for f in range(4):
    larg = [[200, 140, 172], [150, 210, 152], [180, 120, 212], [132, 190, 190]][f]; x0 = [0, 70, 30, 110][f]
    for w in larg:
        u = (x - x0) % N; v = y - f * H; m = (u < w) & (v >= 0) & (v < H); d = np.minimum(np.minimum(u, w - 1 - u), np.minimum(v, H - 1 - v)).astype(float); a = np.clip(d / 2.2, 0, 1) * .55 + np.clip((d - 11) / 3, 0, 1) * .6; alt[m] = a[m] + (bruto[m] * .55) * (d[m] > 12) + bruto[m] * .08; tom[m] = rng.uniform(-.07, .07); x0 += w
g = lambda a, e: (np.roll(a, -1, e) - np.roll(a, 1, e)); n = np.dstack([-g(alt, 1) * 1.5, g(alt, 0) * 1.5, np.ones((N, N))]); n /= np.linalg.norm(n, axis=2, keepdims=True); Image.fromarray(((n * .5 + .5) * 255).astype('u1')).save(f'{OUT}/silhar_n.webp', quality=82)
c = np.array([222, 205, 172])[None, None] * (1 + tom + bruto * .42)[..., None] * (.62 + .38 * np.clip(alt / .5, 0, 1))[..., None]; Image.fromarray(c.clip(0, 255).astype('u1')).save(f'{OUT}/silhar.webp', quality=82)
# reboco de barro com palha: cor mais clara, manchas suaves
p = np.asarray(Image.open(f'{PH}/withered_grass_albedo.png').convert('RGB').resize((N, N))).astype(float); q = np.asarray(Image.open(f'{PH}/clay_plaster_albedo.png').convert('L').resize((N, N))).astype(float); q = q / q.mean(); cinza = p.mean(-1, keepdims=True); r = (np.array([206, 184, 148]) * (1 + (cinza / cinza.mean() - 1) * .42)) * (1 + (q[..., None] - 1) * .8); Image.fromarray(r.clip(0, 255).astype('u1')).save(f'{OUT}/barro.webp', quality=82)
