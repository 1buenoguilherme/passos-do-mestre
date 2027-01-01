// Mapa, relevo, chão e água. 1 unidade = 1 metro; x para leste, z para o sul.
import * as THREE from 'three';
import { nuvem, crista, erodir, assentar, mapaRegioes, materialChao, chaoLeve, malhaChao, montanhas, afloramentos, rasteiro } from './relevo.js';
export const P = (px, py) => [(px - 1100) * .17, (py - 1300) * .17];
export const LUGAR = { cana: P(520, 430), sicar: P(850, 1230), cafarnaum: P(1330, 480), betsaida: P(1700, 250), betania: P(1130, 2130), jerico: P(1400, 1840), jerusalem: P(800, 1930), emaus: P(420, 2010) };
export const NEBLINA = 0xc3cacb; // cor do ar ao longe, igual à do horizonte
export const X0 = -262, X1 = 268, Z0 = -292, Z1 = 262;
const lago = { c: P(1850, 860), a: 640 * .17, b: 450 * .17 }, mar = { c: P(1640, 2500), a: 52, b: 62 };
const estradas = [
  [[300, 560], [420, 505], [520, 490], [640, 520], [760, 570], [860, 720], [900, 900], [880, 1080], [860, 1240]],
  [[900, 900], [1000, 790], [1110, 660], [1220, 560], [1330, 500]], [[1330, 500], [1335, 380], [1400, 290], [1510, 245], [1620, 250], [1700, 285]], [[1330, 500], [1420, 520], [1470, 540]],
  [[1220, 560], [1130, 700], [1105, 860], [1130, 1010], [1190, 1160], [1290, 1290], [1390, 1420], [1430, 1560], [1425, 1700], [1400, 1850]],
  [[860, 1240], [890, 1400], [905, 1600], [935, 1760], [1010, 1870], [1030, 2000], [1060, 2090], [1130, 2140]], [[1130, 2140], [1200, 2085], [1280, 2000], [1340, 1930], [1400, 1850]],
  [[1030, 2000], [1000, 2120], [900, 2190], [740, 2190], [590, 2140], [480, 2080], [420, 2040]]].map(l => l.map(p => P(...p)));
export const trechos = [], linhas = [];
for (const l of estradas) { const c = new THREE.CatmullRomCurve3(l.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.ceil(c.getLength() / 5), q = c.getSpacedPoints(n); linhas.push(q.map(p => [p.x, p.z])); for (let i = 0; i < n; i++) trechos.push([q[i].x, q[i].z, q[i + 1].x, q[i + 1].z]); }
const rio = []; for (let i = 0; i <= 60; i++) { const t = i / 60, [x, z] = P(1640 + 34 * Math.sin(t * 15) + 20 * Math.sin(t * 6 + 1) - t * 10, 1270 + t * 900); rio.push([x, z]); }
export const pontosRio = rio;
const seg = (x, z, a, b, c, d) => { const l = (c - a) ** 2 + (d - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)); };
export const distEstrada = (x, z) => { let m = 1e9; for (const [a, b, c, d] of trechos) { if (Math.abs(a - x) > m + 6 || Math.abs(b - z) > m + 6) continue; m = Math.min(m, seg(x, z, a, b, c, d)); } return m; };
const distRio = (x, z) => { if (z < rio[0][1] - 40 || z > rio[60][1] + 40 || Math.abs(x - rio[30][0]) > 60) return 99; let m = 1e9; for (let i = 0; i < 60; i++) m = Math.min(m, seg(x, z, ...rio[i], ...rio[i + 1])); return m; };
const elipse = (e, x, z) => { const u = (x - e.c[0]) / e.a, v = (z - e.c[1]) / e.b, r = Math.hypot(u, v); if (r < 1e-3) return -e.b; return (r - 1) * r / Math.hypot(u / e.a, v / e.b); }; // distância aproximada à margem (negativa dentro)
export const distAgua = (x, z) => Math.min(elipse(lago, x, z) + 3 * Math.sin(x * .06 + z * .09), elipse(mar, x, z), distRio(x, z) - 3.4);

// ruído de valor
const per = new Uint8Array(512); { let s = 9301; for (let i = 0; i < 256; i++) per[i] = i; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1);[per[i], per[j]] = [per[j], per[i]]; } per.copyWithin(256, 0, 256); }
export const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => per[per[a & 255] + (b & 255)] / 255, a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (; o--;) { s += a * ruido(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };
const suave = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

const ALT = [[520, 430, 10], [300, 560, 12], [760, 570, 9], [900, 900, 8.5], [850, 1230, 10], [1110, 660, 5], [1330, 480, 1.9], [1400, 290, 2.6], [1700, 250, 2], [1105, 860, 4], [1190, 1160, 3], [1390, 1420, 1.8], [1400, 1840, 2], [1280, 2000, 8], [1130, 2130, 15], [1030, 2000, 24], [1010, 1870, 26], [940, 1770, 21], [1060, 2090, 19], [1100, 1830, 20], [905, 1600, 15], [740, 1930, 17], [740, 2190, 17], [420, 2010, 14], [300, 1000, 15], [300, 1600, 18], [1500, 2100, 1], [1700, 1500, 1.5], [1900, 1500, 9]].map(([a, b, h]) => [...P(a, b), h]);
const PG = 2.5, PASSO = 1.25, GXN = Math.round((X1 - X0) / PG) + 1, GZN = Math.round((Z1 - Z0) / PG) + 1, NX = (GXN - 1) * 2 + 1, NZ = (GZN - 1) * 2 + 1; // grade da erosão e grade final
let folga = 0; // última liberdade do terreno: 0 em estradas e praças, 1 longe delas
function alturaExata(x, z) {
  let s = 0, w = 0; for (const [a, b, h] of ALT) { const k = 1 / (((x - a) ** 2 + (z - b) ** 2) ** 1.25 + 40); s += h * k; w += k; } let y = s / w;
  const de = distEstrada(x, z); let dv = 1e9; for (const k in LUGAR) { const [a, b] = LUGAR[k]; dv = Math.min(dv, Math.hypot(x - a, z - b) - (k == 'jerusalem' ? 34 : 24)); }
  const livre = Math.min(suave(4, 44, de), suave(0, 40, dv)), wx = x + nuvem(x * .016, z * .016 + 5, 2) * 22, wz = z + nuvem(x * .016 + 9, z * .016, 2) * 22;
  const morro = Math.max(0, .5 + nuvem(wx * .0125 + 3, wz * .0125 + 8, 3)), cr = crista(wx * .012 + 1, wz * .012, 4);
  y += livre * (morro ** 1.4 * 30 + morro * cr * 11 - 6) + nuvem(x * .07, z * .07, 2) * (.5 + livre * 1.6);
  // Gerizim (sul) e Ebal (norte) fecham o vale de Sicar; o terceiro é o alto do Monte das Oliveiras
  for (const [px, py, h, r, al] of [[540, 1355, 31, 54, .62], [630, 1030, 29, 44, .62], [1120, 1880, 9, 15, 1]]) { const [a, b] = P(px, py), u = (wx - a) / r, v = (wz - b) / (r * al), t = Math.hypot(u, v); y += h * suave(1.7, .05, t) * (.86 + .22 * cr) * Math.max(livre, .1); }
  const fora = Math.max(X0 + 62 - x, x - X1 + 42, Z0 + 46 - z, z - Z1 + 50, 0); y += suave(0, 62, fora) * (5 + 9 * cr + 12 * morro);
  const da = distAgua(x, z); folga = livre * suave(10, 30, da); // margem: desce até a água e afunda
  if (da < 26) { const m = suave(0, 26, da); y = da > 0 ? Math.min(y, .12 + da * .11 + m * m * Math.max(0, y - 3)) : Math.max(-3, da * .22) + .1; }
  return y;
}
let H;
export function altura(x, z) { // igual aos triângulos da malha
  let u = (x - X0) / PASSO, v = (z - Z0) / PASSO; u = Math.max(0, Math.min(NX - 1.001, u)); v = Math.max(0, Math.min(NZ - 1.001, v));
  const i = u | 0, j = v | 0, f = u - i, g = v - j, a = H[j * NX + i], b = H[j * NX + i + 1], c = H[(j + 1) * NX + i], d = H[(j + 1) * NX + i + 1];
  return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
}
export const inclinacao = (x, z) => Math.hypot(altura(x + 1, z) - altura(x - 1, z), altura(x, z + 1) - altura(x, z - 1)) / 2;
export const planos = []; // [x, z, raio, altura]: bases aplainadas (construções)
export function prepararRelevo() {
  const G = new Float32Array(GXN * GZN), solto = new Float32Array(GXN * GZN);
  for (let j = 0; j < GZN; j++) for (let i = 0; i < GXN; i++) { G[j * GXN + i] = alturaExata(X0 + i * PG, Z0 + j * PG); solto[j * GXN + i] = folga; }
  erodir(G, GXN, GZN, solto, 26000); assentar(G, GXN, GZN, solto, PG * .62, 26);
  // dobra a grade com curva suave (Catmull-Rom) e acrescenta o miúdo
  H = new Float32Array(NX * NZ); const q = (i, j) => G[Math.max(0, Math.min(GZN - 1, j)) * GXN + Math.max(0, Math.min(GXN - 1, i))], meio = (a, b, c, d) => (9 * (b + c) - a - d) / 16;
  for (let j = 0; j < GZN; j++) for (let i = 0; i < GXN; i++) H[j * 2 * NX + i * 2] = G[j * GXN + i];
  for (let j = 0; j < GZN; j++) for (let i = 0; i < GXN - 1; i++) H[j * 2 * NX + i * 2 + 1] = meio(q(i - 1, j), q(i, j), q(i + 1, j), q(i + 2, j));
  for (let j = 0; j < GZN - 1; j++) for (let i = 0; i < NX; i++) { const f = k => H[Math.max(0, Math.min(GZN - 1, k)) * 2 * NX + i]; H[(j * 2 + 1) * NX + i] = meio(f(j - 1), f(j), f(j + 1), f(j + 2)); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const l = solto[(j >> 1) * GXN + (i >> 1)]; if (l > .02) H[j * NX + i] += l * (nuvem(i * .21, j * .21, 2) * .7); }
  for (const [x, z, r, y] of planos) { const h = y ?? altura(x, z); const k = Math.ceil((r + 8) / PASSO), ci = Math.round((x - X0) / PASSO), cj = Math.round((z - Z0) / PASSO); for (let j = cj - k; j <= cj + k; j++) for (let i = ci - k; i <= ci + k; i++) { if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const q = suave(r + 7, r, Math.hypot(X0 + i * PASSO - x, Z0 + j * PASSO - z)); H[j * NX + i] += (h - H[j * NX + i]) * q; } }
}

export function criarChao(tex, lajes = [], leve = false) {
  // máscara por pixel: R trilha, G relva, B areia/margem, A profundidade da água
  const N = 1024, dados = new Uint8Array(N * N * 4), larg = X1 - X0, alt = Z1 - Z0;
  const perto = new Float32Array(N * N).fill(99), pincel = (x, z, r, f) => { const a = Math.max(0, Math.floor((x - r - X0) / larg * N)), b = Math.min(N - 1, Math.ceil((x + r - X0) / larg * N)), c = Math.max(0, Math.floor((z - r - Z0) / alt * N)), d = Math.min(N - 1, Math.ceil((z + r - Z0) / alt * N)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) f(j * N + i, X0 + (i + .5) / N * larg, Z0 + (j + .5) / N * alt); };
  for (const [a, b, c, d] of trechos) pincel((a + c) / 2, (b + d) / 2, 7.5, (k, x, z) => { perto[k] = Math.min(perto[k], seg(x, z, a, b, c, d)); });
  for (const [x, z, r] of lajes) pincel(x, z, r + 6, (k, px, pz) => { perto[k] = Math.min(perto[k], Math.max(0, Math.hypot(px - x, pz - z) - r + 1.2 + (fbm(px * .16, pz * .16, 2) - .37) * (r > 6 ? 9 : 2.5))); });
  const [bx, bz] = LUGAR.betsaida, [jx, jz] = LUGAR.jerico;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, x = X0 + (i + .5) / N * larg, z = Z0 + (j + .5) / N * alt, n = fbm(x * .35, z * .35, 2) - .37, da = (i & 3) && (j & 3) ? null : distAgua(x, z);
    const ag = da ?? dados.ag; dados.ag = ag;
    dados[k * 4] = 255 * suave(3.5, .5, perto[k] + n * 3);
    const verde = Math.max(suave(30, 6, ag) * .95, suave(46, 20, Math.hypot(x - bx, z - bz)) * 1.1, suave(40, 16, Math.hypot(x - jx, z - jz)) * .8, suave(40, -140, z) * .42) + (fbm(x * .05 + 40, z * .05, 3) - .45) * 1.1;
    dados[k * 4 + 1] = 255 * Math.max(0, Math.min(1, verde)) * suave(.5, 3, ag); dados[k * 4 + 2] = 255 * suave(4.2, 1.2, ag + n * 3); dados[k * 4 + 3] = 255 * Math.max(0, Math.min(1, -ag / 15));
  }
  const mascara = new THREE.DataTexture(dados, N, N); mascara.magFilter = THREE.LinearFilter; mascara.minFilter = THREE.LinearMipmapLinearFilter; mascara.generateMipmaps = true; mascara.needsUpdate = true;
  const caixa = [X0, Z0, larg, alt], regioes = mapaRegioes(caixa, LUGAR, altura, distAgua), solo = (leve ? chaoLeve : materialChao)(tex, mascara, regioes, caixa), malha = malhaChao(H, NX, NZ, PASSO, X0, Z0, solo, leve), g = new THREE.Group(); g.add(malha.grupo);
  g.add(montanhas(tex, altura, caixa));
  const vivos = [malha];
  return { grupo: g, assar: r => solo.userData.assar?.(r, malha.blocos), relevo: (x, z) => { for (const v of vivos) v.atualizar(x, z); },
    // depois de construções e árvores: afloramentos, capim, flores e seixos, sem invadir o que já existe
    cobrir({ livre, solidos, leve, vento }) { const reg = regioes.image, basalto = (x, z) => reg.data[((Math.max(0, Math.min(255, (z - Z0) / alt * 256 | 0))) * 256 + Math.max(0, Math.min(255, (x - X0) / larg * 256 | 0))) * 4 + 2] / 255;
      const a = afloramentos(tex, { altura, inclinacao, distEstrada, distAgua, livre, solidos, caixa, basalto }, leve ? 90 : 130), c = rasteiro({ H, NX, NZ, PASSO, X0, Z0, caixa, mascara, regioes, solidos, distAgua, leve, vento }); g.add(a.grupo, c.grupo); vivos.push(a, c); } };
}
