// Casas, templo, barcos e objetos do século I. Tudo é montado por código e reunido por material, para desenhar pouco.
import * as THREE from 'three';
import { leve as LEVE, Fosco } from './modo.js';
import { altura, ruido } from './terreno.js';
// repetição da textura por metro
const DENS = { pedra_calcaria: .42, pedra_amarela: .42, basalto: .38, cantaria: .3, reboco: .4, tabuas: .8, madeira: .9, palha: .7, lajes: .45, rocha: .25, linho: 1.6, barro: 1, escuro: 1, barro_solto: .42, silhar: .25, marmore: .25, sombra: 1, ouro: 1, rede: .8 };
let semente = 7; export const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647; export const semear = s => { semente = s; };
const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mistura = (a, b, t) => a + (b - a) * t;
const R2 = (x, y) => ruido(x + 40, y + 40) - .5; // ruído centrado em zero
const TERRA = [.60, .49, .36];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Obra {
  constructor(longe = 0, leve = false) { this.leve = leve; this.longe = longe; // versão simples, para ver de longe
    this.baldes = {}; this.m = new THREE.Matrix4(); this.solidos = []; this.rot = 0; }
  // leva as próximas peças para (x, z), com giro em radianos
  em(x, z, rot = 0, y = altura(x, z)) { this.m.makeRotationY(rot).setPosition(x, y, z); this.rot = rot; this.y = y; semear(1 + Math.abs(Math.round(x * 131 + z * 7919)) % 2147483000); return this; }
  // acrescenta triângulos a um material. Vértices na mesma posição dividem a normal: as quinas saem suaves.
  // base: escurece perto do chão; tinta(x, y, z, i) devolve [r, g, b, reboco] que multiplica a cor.
  malha(mat, pos, uv, idx, cor = '#fff', base = 0, tinta = null) {
    const b = this.baldes[mat] ??= { pos: [], nor: [], uv: [], cor: [], reb: [], idx: [] }, o = b.pos.length / 3, c = new THREE.Color(cor), v = V(), n = pos.length / 3;
    const nx = new Float32Array(pos.length), chave = new Map(), rep = new Int32Array(n);
    for (let i = 0; i < n; i++) { const k = Math.round(pos[i * 3] * 500) + ',' + Math.round(pos[i * 3 + 1] * 500) + ',' + Math.round(pos[i * 3 + 2] * 500); if (!chave.has(k)) chave.set(k, i); rep[i] = chave.get(k); }
    for (let t = 0; t < idx.length; t += 3) {
      const [i, j, k] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], ax = pos[j] - pos[i], ay = pos[j + 1] - pos[i + 1], az = pos[j + 2] - pos[i + 2], bx = pos[k] - pos[i], by = pos[k + 1] - pos[i + 1], bz = pos[k + 2] - pos[i + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
      for (const q of [idx[t], idx[t + 1], idx[t + 2]]) { const r = rep[q] * 3; nx[r] += x; nx[r + 1] += y; nx[r + 2] += z; }
    }
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], r = rep[i] * 3, k = base ? 1 - base * limita(1 - y / 1.1) ** 1.5 : 1, t = tinta ? tinta(x, y, z, i) : null;
      v.set(nx[r], nx[r + 1], nx[r + 2]).transformDirection(this.m); b.nor.push(v.x, v.y, v.z);
      v.set(x, y, z).applyMatrix4(this.m); b.pos.push(v.x, v.y, v.z);
      t ? b.cor.push(c.r * k * t[0], c.g * k * t[1], c.b * k * t[2]) : b.cor.push(c.r * k, c.g * k, c.b * k); b.reb.push(t ? t[3] || 0 : 0);
    }
    for (const q of uv) b.uv.push(q); for (const q of idx) b.idx.push(q + o);
  }
  // painel a-b na base, subindo h; com pequenas irregularidades para não parecer de plástico
  muro(mat, ax, az, bx, bz, y0, h, { torto = .05, cor, base = .35, para = 0, inv = 0 } = {}) {
    const L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L, n = Math.max(1, Math.round(L / 1.1)), k = Math.max(1, Math.round(h / 1.1)), d = DENS[mat], p = [], u = [], ix = [], s = sorte() * 50;
    for (let j = 0; j <= k; j++) for (let i = 0; i <= n; i++) {
      const t = i / n, v = j / k, e = (ruido(ax * 3 + t * L * .9 + s, v * h * .9 + az) - .5) * 2 * torto * (i && i < n ? 1 : 0) - para * v;
      p.push(ax + (bx - ax) * t + nx * e, y0 + v * h + (j == k && i && i < n ? (ruido(t * L * 1.3 + s, 9) - .5) * torto * 1.4 : 0), az + (bz - az) * t + nz * e); u.push((t * L + s) * d, v * h * d);
      if (i < n && j < k) { const a = j * (n + 1) + i, b = a + n + 1; inv ? ix.push(a, a + 1, b, a + 1, b + 1, b) : ix.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    this.malha(mat, p, u, ix, cor, base);
  }
  lamina(mat, x, y, z, w, h, d, { cor, rx = 0, ry = 0, rz = 0, base = 0 } = {}) {
    const k = DENS[mat], M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z), p = [], u = [], ix = [], s = sorte() * 9;
    for (const [a, b, c, W, H] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1], w, h], [[-1, 0, 0], [0, 1, 0], [0, 0, -1], w, h], [[0, 0, -1], [0, 1, 0], [1, 0, 0], d, h], [[0, 0, 1], [0, 1, 0], [-1, 0, 0], d, h], [[1, 0, 0], [0, 0, -1], [0, 1, 0], w, d], [[1, 0, 0], [0, 0, 1], [0, -1, 0], w, d]]) {
      const o = p.length / 3; for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = V(...[0, 1, 2].map(i => (a[i] * q + b[i] * r + c[i]) * [w, h, d][i] / 2)).applyMatrix4(M); p.push(v.x, v.y, v.z); u.push((q * W / 2 + s) * k, (r * H / 2 + s) * k); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    this.malha(mat, p, u, ix, cor, base);
  }
  // bloco de quinas arredondadas. n = 3: aresta boleada; n = 2: pedra bruta, quase um seixo
  bloco(mat, x, y, z, w, h, d, { cor, rx = 0, ry = 0, rz = 0, base = 0, r, ruim = 0, n = 3, tinta } = {}) {
    if (this.longe) return this.lamina(mat, x, y, z, w, h, d, { cor, rx, ry, rz, base });
    const k = DENS[mat], M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z), H = [w / 2, h / 2, d / 2], p = [], u = [], ix = [], s = sorte() * 9, v = V();
    r ??= Math.min(.03, Math.min(w, h, d) * .22); r = Math.min(r, ...H);
    const passos = H.map(a => n == 2 ? [-1, 0, 1] : [-1, -(1 - r / a), 1 - r / a, 1]), N = passos[0].length;
    for (let e = 0; e < 3; e++) for (const lado of [-1, 1]) {
      const a = (e + 1) % 3, b = (e + 2) % 3, o = p.length / 3;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const q = [0, 0, 0]; q[e] = lado * H[e]; q[a] = passos[a][i] * H[a]; q[b] = passos[b][j] * H[b];
        const c = q.map((t, m) => limita(t, -(H[m] - r), H[m] - r)), L = Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) || 1;
        for (let m = 0; m < 3; m++) q[m] = c[m] + (q[m] - c[m]) / L * r;
        if (ruim) { const f = 1 + R2(q[0] / w * 2.3 + s + q[2], q[1] / h * 2.1 + q[2] / d * 1.9 + s * 3) * ruim; for (let m = 0; m < 3; m++) q[m] *= f; }
        v.set(...q).applyMatrix4(M); p.push(v.x, v.y, v.z); u.push((q[e == 0 ? 2 : 0] + s) * k, (q[e == 1 ? 2 : 1] + s) * k);
        if (i < N - 1 && j < N - 1) { const f = o + j * N + i; lado > 0 ? ix.push(f, f + 1, f + N, f + 1, f + N + 1, f + N) : ix.push(f, f + N, f + 1, f + 1, f + N, f + N + 1); }
      }
    }
    this.malha(mat, p, u, ix, cor, base, tinta);
  }
  pedra(mat, x, y, z, w, h, d, o = {}) { this.bloco(mat, x, y, z, w, h, d, { n: 2, r: Math.min(w, h, d) * .42, ruim: .5, ry: sorte() * 6, rz: (sorte() - .5) * .3, ...o }); }
  caixa(mat, x, y, z, w, h, d, o = {}) { if (Math.min(w, h, d) >= .035) return this.bloco(mat, x, y, z, w, h, d, o); this.lamina(mat, x, y, z, w, h, d, o); }
  // sólido de revolução: perfil [[raio, y], ...]
  torno(mat, x, y, z, perfil, { cor, n = 14, rx = 0, rz = 0, ry = 0, ruim = 0, tinta } = {}) {
    if (this.longe) n = Math.min(n, 6);
    const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z), k = DENS[mat], p = [], u = [], ix = [], R = Math.max(...perfil.map(q => q[0])), volta = Math.max(1, Math.round(2 * Math.PI * R * k)); let s = 0;
    perfil.forEach(([r, h], j) => { if (j) s += Math.hypot(r - perfil[j - 1][0], h - perfil[j - 1][1]); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, g = ruim ? 1 + R2(Math.cos(a) * 1.6 + x, Math.sin(a) * 1.6 + h * 2.2 + z) * ruim * 2 : 1, v = V(Math.cos(a) * r * g, h, Math.sin(a) * r * g).applyMatrix4(M); p.push(v.x, v.y, v.z); u.push(i / n * volta, s * k); if (i < n && j) { const b = j * (n + 1) + i, c = b - n - 1; ix.push(c, b, c + 1, c + 1, b, b + 1); } } });
    this.malha(mat, p, u, ix, cor, 0, tinta);
  }
  vara(mat, a, b, r, cor, n = 6) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); this.torno(mat, ...a, [[r, 0], [r * .9, L]], { cor, n, rx: e.x, ry: e.y, rz: e.z }); }
  // pano ou rede esticado entre quatro cantos, com barriga
  pano(mat, a, b, c, d, { cor, barriga = .25, n = 8 } = {}) {
    const p = [], u = [], ix = [], A = V(...a), B = V(...b), C = V(...c), D = V(...d), L = A.distanceTo(B), H = A.distanceTo(D), k = DENS[mat];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const s = i / n, t = j / n, q = A.clone().lerp(B, s).lerp(D.clone().lerp(C, s), t); q.y -= barriga * Math.sin(Math.PI * s) * (.4 + .6 * Math.sin(Math.PI * t)) + .03 * Math.sin(s * 19); p.push(q.x, q.y, q.z); u.push(s * L * k, t * H * k); if (i < n && j < n) { const o = j * (n + 1) + i; ix.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } }
    this.malha(mat, p, u, ix, cor);
  }
  // obstáculos, em coordenadas da peça atual
  cubo(x, z, w, d, h = 3) { const c = Math.cos(this.rot), s = Math.sin(this.rot), e = this.m.elements; this.solidos.push({ x: e[12] + c * x + s * z, z: e[14] - s * x + c * z, w: w / 2, d: d / 2, c, s, topo: this.y + h }); }
  disco(x, z, r, h = 1) { const c = Math.cos(this.rot), s = Math.sin(this.rot), e = this.m.elements; this.solidos.push({ x: e[12] + c * x + s * z, z: e[14] - s * x + c * z, r, topo: this.y + h }); }
  // sombra de contato: faixa escura que se desfaz, colada ao chão em volta de um retângulo arredondado
  sombra(x, z, w, d, larg = 1, forca = .6, ry = 0) {
    if (this.longe) return;
    const p = [], ix = [], n = 28, e = this.m.elements, c = Math.cos(this.rot), s = Math.sin(this.rot), cr = Math.cos(ry), sr = Math.sin(ry), b = this.baldes.sombra ??= { pos: [], nor: [], uv: [], cor: [], reb: [], idx: [] };
    const o = b.pos.length / 3, niveis = [[-.35, forca], [.1, forca * .8], [larg * .4, forca * .3], [larg, 0]];
    niveis.forEach(([q, al], j) => { for (let i = 0; i <= n; i++) {
      const a = i / n * 6.2832, C = Math.cos(a), S = Math.sin(a), f = (Math.abs(C) ** 8 + Math.abs(S) ** 8) ** -.125, px = C * f * (w / 2 + q), pz = S * f * (d / 2 + q), lx = x + cr * px + sr * pz, lz = z - sr * px + cr * pz;
      const X = e[12] + c * lx + s * lz, Z = e[14] - s * lx + c * lz; b.pos.push(X, altura(X, Z) + .035, Z); b.nor.push(0, 1, 0); b.uv.push(0, 0); b.cor.push(.07, .05, .03, al);
      if (i < n && j) { const t = o + j * (n + 1) + i, q0 = t - n - 1; b.idx.push(q0, q0 + 1, t, q0 + 1, t + 1, t); }
    } });
  }
  terminar(mats) {
    const g = new THREE.Group();
    for (const [n, b] of Object.entries(this.baldes)) {
      const q = new THREE.BufferGeometry(), at = (k, a, t) => q.setAttribute(k, new THREE.Float32BufferAttribute(a, t));
      at('position', b.pos, 3); at('normal', b.nor, 3); at('uv', b.uv, 2); at('color', b.cor, n == 'sombra' ? 4 : 3); if (mats[n].userData.reboco) at('reboco', b.reb, 1);
      
      // malhas grandes viram pedaços de 14 m que dividem os mesmos vértices, para a câmera descartar o que não aparece
      const pedacos = {}; if (b.idx.length > 9000 && n != 'sombra') for (let t = 0; t < b.idx.length; t += 3) { const v = b.idx[t] * 3; (pedacos[Math.floor(b.pos[v] / 14) + ',' + Math.floor(b.pos[v + 2] / 14)] ??= []).push(b.idx[t], b.idx[t + 1], b.idx[t + 2]); } else pedacos.t = b.idx;
      for (const idx of Object.values(pedacos)) { const q2 = new THREE.BufferGeometry(), cx = new THREE.Box3(), P = new THREE.Vector3(); for (const k in q.attributes) q2.setAttribute(k, q.attributes[k]); q2.setIndex(idx); for (const i of idx) cx.expandByPoint(P.fromArray(b.pos, i * 3)); q2.boundingSphere = cx.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(q2, mats[n]); m.castShadow = n != 'escuro' && n != 'sombra'; m.receiveShadow = n != 'sombra'; m.matrixAutoUpdate = false; if (n == 'sombra') m.renderOrder = 1; g.add(m); }
    }
    return g;
  }

  // ---- construções ----
  // Paredes de um cômodo numa casca só: planta de cantos redondos, faces tortas, topo ondulado e vãos com fundura.
  // vaos: [{ lado 0 frente | 1 direita | 2 fundo | 3 esquerda, c: centro, w, y0, y1 }]; reb: quanto do reboco sobrou (0 a 1)
  paredes(mat, w, d, h, { vaos = [], cor, reb = 0, topo = 'mureta', esp = .4 } = {}) {
    const a = w / 2, b = d / 2, R = .2 + sorte() * .16, s0 = sorte() * 90, ix = [], p = [], u = [], tom = [], dens = DENS[mat], inc = [(sorte() - .5) * .035, (sorte() - .5) * .035];
    const lados = [[[0, 1], [1, 0], a, b], [[1, 0], [0, -1], b, a], [[0, -1], [-1, 0], a, b], [[-1, 0], [0, 1], b, a]]; // normal, direção, meia largura, afastamento
    const planta = []; let S = 0;
    lados.forEach(([N, D, m, af], l) => {
      const cortes = vaos.filter(v => v.lado == l).flatMap(v => [v.c - v.w / 2, v.c + v.w / 2]), fixos = [-(m - R), ...cortes, m - R].sort((i, j) => i - j), q = [];
      for (let i = 0; i + 1 < fixos.length; i++) { const L = fixos[i + 1] - fixos[i], n = Math.max(1, Math.round(L / (this.longe ? 1.8 : this.leve ? .75 : .5))); for (let k = 0; k < n; k++) q.push(fixos[i] + L * k / n); } q.push(m - R);
      q.forEach((t, i) => { if (planta.length) S += i ? t - q[i - 1] : R * .52; planta.push({ x: N[0] * af + D[0] * t, z: N[1] * af + D[1] * t, n: N, l, t, S }); });
      for (const g of this.longe ? [.5] : [.33, .67]) { const q2 = lados[(l + 1) % 4], an = g * 1.5708, n = [N[0] * Math.cos(an) + q2[0][0] * Math.sin(an), N[1] * Math.cos(an) + q2[0][1] * Math.sin(an)], cx = N[0] * (af - R) + D[0] * (m - R), cz = N[1] * (af - R) + D[1] * (m - R); S += R * .52; planta.push({ x: cx + n[0] * R, z: cz + n[1] * R, n, l: -1, t: 0, S }); }
    });
    planta.push({ ...planta[0], S: S + R * .52 }); const per = S + R * .52;
    const furos = vaos; if (this.longe) vaos = [];
    const H = h + (topo == 'mureta' ? .5 : 0), teto = Math.max(.9, ...vaos.map(v => v.y1)); let ys = [-.7, 0, .35, H, ...vaos.flatMap(v => [v.y0, v.y1])].sort((i, j) => i - j).filter((y, i, l) => !i || y - l[i - 1] > .03);
    ys = ys.flatMap((y, i) => { if (!i) return [y]; const L = y - ys[i - 1], n = Math.max(1, Math.round(L / (this.longe ? 1.8 : this.leve ? .8 : .55))); return Array.from({ length: n }, (_, k) => ys[i - 1] + L * (k + 1) / n); });
    const volta = (f, S) => { const t = S / per, q = limita((t - .88) / .12); return f(S) * (1 - q) + f(S - per) * q; }; // o ruído fecha sem emenda
    const baixo = (S, y) => volta(s => R2(s * .32 + s0, y * .33) * .3 + R2(s * 1.5 + s0, y * 1.7 + 7) * (.1 - .05 * reb), S), cume = S => volta(s => R2(s * .28 + s0, 3.3) * .55 + R2(s * 1.35, s0) * .24, S);
    const borda = (q, y) => vaos.find(v => v.lado == q.l && Math.abs(Math.abs(q.t - v.c) - v.w / 2) < .01 && y > v.y0 - .01 && y < v.y1 + .01 || v.lado == q.l && Math.abs(q.t - v.c) < v.w / 2 && (Math.abs(y - v.y0) < .01 || Math.abs(y - v.y1) < .01));
    const ponto = (q, y, dentro = 0, dy = 0) => {
      let e = baixo(q.S, y) - y * .035 - dentro, Y = y <= teto ? y : teto + (y - teto) * (H + cume(q.S) - teto) / (H - teto), lx = 0; const v = borda(q, y);
      if (v) { e -= .045; if (Math.abs(q.t - v.c) > v.w / 2 - .01) lx = R2(y * 2.1 + s0, q.t * 3) * .09; else if (y > v.y0 + .01 || v.y0 > .1) Y += R2(q.t * 3 + s0, y) * .08; }
      const D = q.l >= 0 ? lados[q.l][1] : [0, 0]; return [q.x + q.n[0] * e + D[0] * lx + inc[0] * y, Y + dy, q.z + q.n[1] * e + D[1] * lx + inc[1] * y];
    };
    const perfil = ys.map(y => [y, 0, 0]); if (topo == 'mureta') perfil.push([H, .05, .045], [H, .15, .07], [H, esp - .1, .05], [H, esp, -.05], [h - .1, esp + .02, 0]); else perfil.push([H, .2, .02]);
    const n = planta.length, suj = (S, y) => limita(1 - y / (.25 + 1.1 * ruido(S * .8 + s0, 4)));
    const cordaCor = (q, y, j) => { // pé sujo de terra, escorridos da chuva, manchas largas
      const t = suj(q.S, y) * .75, mancha = 1 + R2(q.S * .45 + s0, y * .5) * .34, chuva = 1 - .28 * limita((ruido(q.S * 2.3, s0) - .55) * 3) * limita((y - h + 1.5) / 1.6) - (y < .02 ? .25 : 0), m = mancha * chuva;
      const f = reb ? limita(reb + R2(q.S * .55 + s0, y * .6 + 3) * 1.1 - suj(q.S, y) * .35 - (borda(q, y) ? .2 : 0)) : 0; return [m * mistura(1, TERRA[0], t), m * mistura(1, TERRA[1], t), m * mistura(1, TERRA[2], t), f]; };
    let V0 = 0; perfil.forEach(([y, de, dy], j) => { if (j) V0 += Math.max(.06, Math.hypot(y - perfil[j - 1][0], de - perfil[j - 1][1])); planta.forEach((q, i) => {
      const P = ponto(q, y, de, dy); p.push(...P); u.push((q.S + s0) * dens, V0 * dens); tom.push(cordaCor(q, y, j));
      if (i < n - 1 && j < perfil.length - 1) { const o = j * n + i, q2 = planta[i + 1], ym = (y + perfil[j + 1][0]) / 2, tm = (q.t + q2.t) / 2;
        if (j < ys.length - 1 && q.l >= 0 && q2.l == q.l && vaos.some(v => v.lado == q.l && Math.abs(tm - v.c) < v.w / 2 && ym > v.y0 && ym < v.y1)) return; ix.push(o, o + 1, o + n, o + 1, o + n + 1, o + n); }
    }); });
    // ombreiras, verga e peitoril: a borda do vão entra na parede
    for (const v of vaos) { const N = lados[v.lado][0], borda = [], qs = planta.filter(q => q.l == v.lado && Math.abs(q.t - v.c) < v.w / 2 + .01), yy = ys.filter(y => y > v.y0 - .01 && y < v.y1 + .01);
      for (const y of yy) borda.push([qs[0], y]); for (const q of qs.slice(1)) borda.push([q, v.y1]); for (const y of yy.slice(0, -1).reverse()) borda.push([qs.at(-1), y]); for (const q of qs.slice(1, -1).reverse()) borda.push([q, v.y0]); borda.push(borda[0]);
      const o = p.length / 3; let L = 0; borda.forEach(([q, y], i) => { const P = ponto(q, y); if (i) L += Math.hypot(q.t - borda[i - 1][0].t, y - borda[i - 1][1]); for (const [f, k] of [[0, .92], [.1, .72], [v.fundo || .42, .3]]) { p.push(P[0] - N[0] * f, P[1], P[2] - N[1] * f); u.push((L + s0) * dens, f * dens); tom.push([k, k, k, reb * .8]); } if (i) { const g = o + i * 3, k = g - 3; for (const t of [0, 1]) ix.push(k + t, g + t, k + t + 1, g + t, g + t + 1, k + t + 1); } });
      const f = (v.fundo || .42) - .02, c = lados[v.lado], X = c[0][0] * (c[3] - f) + c[1][0] * v.c, Z = c[0][1] * (c[3] - f) + c[1][1] * v.c; this.lamina('escuro', X, (v.y0 + v.y1) / 2, Z, c[0][0] ? .01 : v.w + .5, v.y1 - v.y0 + .4, c[0][0] ? v.w + .5 : .01);
    }
    for (const v of this.longe ? furos : []) { const [N, D, , af] = lados[v.lado], f = af + .1 - v.y1 * .035; this.lamina(v.tipo == 'porta' ? 'tabuas' : 'escuro', N[0] * f + D[0] * v.c, (v.y0 + v.y1) / 2, N[1] * f + D[1] * v.c, N[0] ? .02 : v.w, v.y1 - v.y0, N[0] ? v.w : .02, { cor: '#8d7356' }); }
    this.malha(mat, p, u, ix, cor, 0, (x, y, z, i) => tom[i]); return { lados, teto, H };
  }
  // telhado plano: terra batida sobre galhos e vigas, com borda de barro irregular
  telhado(w, d, h, { beiral = 0, cor = '#d9c19a', vigas = 1 } = {}) {
    const a = w / 2 + (beiral ? .2 : -.34), b = d / 2 + (beiral ? .2 : -.34), n = this.longe ? 12 : 32, s0 = sorte() * 70, p = [], u = [], ix = [], aneis = beiral ? [[.0, .11], [.5, .13], [.9, .09], [.985, .05], [1, -.03], [.985, -.13], [.9, -.17]] : [[0, .1], [.5, .09], [.85, .03], [1, -.02]];
    aneis.forEach(([r, y], j) => { for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, C = Math.cos(t), S = Math.sin(t), f = (Math.abs(C) ** 9 + Math.abs(S) ** 9) ** (-1 / 9), g = r * (1 + (r > .8 && beiral ? R2(C * 3 + s0, S * 3) * .1 : 0)), x = C * f * a * g, z = S * f * b * g; p.push(x, h + y + R2(x * .7 + s0, z * .7) * .13 * (r > .95 ? .7 : 1), z); u.push(x * .42, z * .42 + (j > 4 ? y : 0)); if (i < n && j) { const o = j * (n + 1) + i, q = o - n - 1; ix.push(q, q + 1, o, q + 1, o + 1, o); } } });
    this.malha('barro_solto', p, u, ix, cor, 0, (x, y, z) => { const m = .86 + R2(x + s0, z) * .4; return [m, m * .97, m * .92]; });
    if (!vigas || this.longe) return;
    for (let x = -w / 2 + .5 + sorte() * .3; x < w / 2 - .35; x += .62 + sorte() * .38) for (const s of [-1, 1]) this.vara('madeira', [x, h - .17, s * (d / 2 - .3)], [x + (sorte() - .5) * .1, h - .2 - sorte() * .05, s * (d / 2 + .1 + sorte() * .2)], .05 + sorte() * .035, '#a58a6c', 6);
    if (beiral) for (const [L, F, t] of [[w, d, 0], [d, w, 1]]) for (let q = -L / 2; q < L / 2; q += .13 + sorte() * .12) for (const s of [-1, 1]) { const e = .1 + sorte() * .24, g = (sorte() - .5) * .2, A = [q, h - .1, s * (F / 2 - .1)], B = [q + g, h - .1 - sorte() * .05, s * (F / 2 + e)]; this.vara('palha', t ? [A[2], A[1], A[0]] : A, t ? [B[2], B[1], B[0]] : B, .012 + sorte() * .014, '#8f7753', 3); }
  }
  // mesmas medidas nas duas versões: a semente vem da posição (ver em())
  casa(w, d, h, mat, { porta = 1, escada = sorte() < .45, toldo = 0, cor = '#fff', janelas = 2, rebocada = 0, potes = 1, anexo = 0, beiral = sorte() < .4, patio = 1, alto = 0 } = {}) {
    const a = w / 2, b = d / 2, px = porta * a * .35, pw = .92 + sorte() * .14, ph = 1.78 + sorte() * .14, reb = rebocada ? .74 : sorte() < .5 ? .16 + sorte() * .2 : 0, vaos = [{ lado: 0, c: px, w: pw, y0: .06, y1: ph, tipo: 'porta' }];
    const medAnexo = [.5 + sorte() * .14, .55 + sorte() * .14, .74 + sorte() * .1, sorte() * .3, sorte()], L1 = this.longe;
    const jan = (lado, c, y = h * .6 + sorte() * .15) => vaos.push({ lado, c, w: .42 + sorte() * .16, y0: y, y1: y + .48 + sorte() * .12, tipo: 'janela', fundo: .36 });
    if (janelas > 1) jan(0, -porta * a * .45); if (janelas) { jan(2, a * .3); jan(3, -.2); if (!escada) jan(1, .3); }
    this.paredes(mat, w, d, h, { vaos, cor, reb, topo: beiral ? 'liso' : 'mureta' }); this.telhado(w, d, h, { beiral });
    if (!L1) for (const v of vaos) this.vao(v, w, d, mat, cor, reb);
    // pedras maiores nas quinas e soltas junto ao pé da parede
    if (!L1) for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let y = .1, k = sorte() * 2 | 0; y < h - .2; k++) { const H = .24 + sorte() * .14, L = .42 + sorte() * .3, e = y * .035; if (sorte() > reb * 1.1 + .12) this.bloco(mat, sx * (a - e - (k % 2 ? L : .26) / 2 + .045), y + H / 2, sz * (b - e - (k % 2 ? .26 : L) / 2 + .045), k % 2 ? L : .26, H - .03, k % 2 ? .26 : L, { cor, n: this.leve ? 2 : 3, r: this.leve ? .1 : .07, ruim: .12, tinta: () => { const t = .88 + sorte() * .05; return [t, t, t]; } }); y += H; }
    if (!L1) for (let i = 0; i < 9; i++) { const t = sorte() * 2 - 1, f = sorte() < .5, s = sorte() < .5 ? -1 : 1, r = .1 + sorte() ** 2 * .3, x = f ? t * a : s * (a + .1 + sorte() * .3), z = f ? s * (b + .1 + sorte() * .3) : t * b; if (Math.abs(x - px) < 1 && z > b) continue; this.pedra(mat, x, r * .1, z, r * 1.5, r, r * 1.2, { cor }); }
    this.sombra(0, 0, w, d, 1.5, .62);
    if (escada && d > 3.6) this.escada(mat, a, b, d, h, cor);
    if (toldo) { const x0 = -a * .5, x1 = a * .95; for (const [x, t] of [[x0, .05], [x1, -.06], [(x0 + x1) / 2, .02]]) this.vara('madeira', [x + t, -.1, b + 2.1], [x, 2.15, b + 2.1], .05, '#b0936f', 7); this.pano('linho', [x0, 2.5, b - .05], [x1, 2.5, b - .05], [x1, 2.15, b + 2.15], [x0, 2.15, b + 2.15], { cor: toldo, barriga: .2, n: 12 }); }
    if (potes && !L1) { const x = -porta * a * .72; this.pote(x, b + .46, .36 + sorte() * .12); this.pote(x + .6, b + .42, .28, '#86543a'); if (sorte() < .5) this.cesto(x + .2, b + 1, .26); }
    this.cubo(0, 0, w + .1, d + .1, h + .5);
    const novo = (x, z, y, giro, f) => { const M = this.m.clone(), R = this.rot, Y = this.y, E = M.elements, c = Math.cos(R), q = Math.sin(R); this.em(E[12] + c * x + q * z, E[14] - q * x + c * z, R + giro, Y + y); f(); this.m.copy(M); this.rot = R; this.y = Y; };
    if (alto && !beiral) novo(alto * (a - w * .24 - .1), -b + d * .36 + .1, h - .1, (sorte() - .5) * .06, () => { // quarto de cima, com esteiras e feixes secando no terraço
      const W = w * .48, D = d * .7, H = 2.05, v = [{ lado: 0, c: -alto * .4, w: .8, y0: .12, y1: 1.62, tipo: 'porta' }, { lado: alto > 0 ? 1 : 3, c: .2, w: .42, y0: 1, y1: 1.45, tipo: 'janela', fundo: .36 }]; const reb2 = rebocada ? .74 : .4; this.paredes(mat, W, D, H, { vaos: v, cor, reb: reb2, topo: 'liso' }); this.telhado(W, D, H, { beiral: 1 }); if (!L1) for (const q of v) this.vao(q, W, D, mat, cor, reb2); });
    if (!beiral && !L1) for (let i = 0; i < 3; i++) { const x = -(alto || 1) * (.3 + sorte() * (a - 1.1)), z = (sorte() - .5) * (d - 2); this.vara('palha', [x - .5, h + .22, z], [x + .5, h + .3 + sorte() * .1, z + .3], .15, '#c9a765', 8); }
    if (anexo) { // cômodo mais baixo ao lado e quintal murado na frente dele
      const s = anexo, wa = w * medAnexo[0], da = d * medAnexo[1], ha = h * medAnexo[2], M = this.m.clone(), R = this.rot, Y = this.y, x = s * (a + wa / 2 - .22), z = -b + da / 2 + .12 + medAnexo[3], E = M.elements, c = Math.cos(R), q = Math.sin(R);
      this.em(E[12] + c * x + q * z, E[14] - q * x + c * z, R + (medAnexo[4] - .5) * .09, Y); this.casa(wa, da, ha, mat, { porta: -s, escada: 0, cor, janelas: 1, rebocada, potes: 0, beiral: !beiral, patio: 0 }); this.m.copy(M); this.rot = R; this.y = Y;
      if (patio) { const zf = z + da / 2, xf = s * (a + wa - .35), zz = Math.max(b - .1, zf + 2.1); this.cerca(mat, [[xf, zf - .1], [xf + s * .15, zz], [s * (a + 1.25), zz + .15]], 1.15, cor, .4); if (L1) return; this.forno(s * (a + wa - 1.2), zf + .85, mat); this.lenha(s * (a + .5), zf + .55); }
    }
  }
  // madeira e pedras do vão
  vao(v, w, d, mat, cor, reb) {
    const L = [[0, 1, 1, 0, d / 2], [1, 0, 0, -1, w / 2], [0, -1, -1, 0, d / 2], [-1, 0, 0, 1, w / 2]][v.lado], ry = [0, 1.5708, 3.1416, -1.5708][v.lado], H = v.y1 - v.y0;
    const em = (t, f, y) => [L[0] * (L[4] + f) + L[2] * (v.c + t), y, L[1] * (L[4] + f) + L[3] * (v.c + t)], p = (m, t, f, y, W, A, D, o = {}) => this.bloco(m, ...em(t, f, y), W, A, D, { ry, ...o }), e = -v.y1 * .035;
    const viga = reb > .5 || sorte() < .45; p(viga ? 'madeira' : mat, (sorte() - .5) * .08, e - .1, v.y1 + .1, v.w + .5 + sorte() * .25, viga ? .15 : .24, .3, { cor: viga ? '#a78c6c' : cor, ruim: .1, r: viga ? .06 : .05, rz: (sorte() - .5) * .04 });
    if (v.tipo == 'porta') {
      const n = 4, l = v.w / n; for (let i = 0; i < n; i++) p('tabuas', -v.w / 2 + l * (i + .5), -.24 + (i % 2) * .008, v.y0 + H / 2, l - .014, H + .02, .045, { cor: ['#bd9f7b', '#a98b68', '#b39472', '#a08260'][i], r: .01, tinta: (x, y) => { const k = .6 + .4 * limita((y - .05) / .6) - .25 * limita((y - v.y1 + .35) / .35); return [k, k * .98, k * .95]; } });
      for (const q of [.24, .76]) p('madeira', 0, -.2, v.y0 + H * q + (sorte() - .5) * .05, v.w - .06, .1, .04, { cor: '#8a6d4e', r: .012, rz: (sorte() - .5) * .03 });
      p('madeira', v.w * .32, -.185, v.y0 + H * .5, .035, .2, .05, { cor: '#6f5740' });
      p(mat, 0, .08, .02, v.w + .35, .16, .62, { cor, r: .06, ruim: .1 });
    } else { p(viga ? 'madeira' : mat, 0, -.1, v.y0 - .04, v.w + .24, .09, .3, { cor: viga ? '#9c8160' : cor, r: .035, ruim: .1 }); for (const q of [-.28, 0, .27]) this.vara('madeira', em(q * v.w, -.16, v.y0 - .05), em(q * v.w + (sorte() - .5) * .05, -.16, v.y1 + .05), .016 + sorte() * .008, '#8a6f52', 5); this.vara('madeira', em(-v.w / 2, -.15, v.y0 + H * .55), em(v.w / 2, -.15, v.y0 + H * (.5 + sorte() * .1)), .014, '#80664a', 5); }
  }
  escada(mat, a, b, d, h, cor) { if (this.longe) { const L = Math.min(d - .5, Math.round(h / .26) * .31); for (let k = 0; k < 4; k++) this.lamina(mat, a + .4, (k + .5) * h / 8 - .1, b - .4 - (k + .5) * L / 4, .9, (k + .5) * h / 4 + .2, L / 4, { cor }); this.cubo(a + .47, 0, .98, d, 1.6); return; } // degraus de pedra bruta encostados na parede, sobre um corpo maciço
    const n = Math.round(h / .26), L = Math.min(d - .5, n * .31), l = L / n; for (let k = 0; k < n; k++) { const t = (k + 1) * h / n, z = b - .4 - (k + .5) * l, W = .92 + R2(k * 1.7, d) * .16; this.bloco(mat, a + .4, t / 2 - .32, z, W, t + .5, l + .09, { cor, r: .05, ruim: .03, tinta: (x, y) => { const q = .62 + .38 * limita(y / .8); return [q, q * .97, q * .92]; } }); this.bloco(mat, a + .44, t - .03, z + .02, W + .1, .12, l + .07, { cor, r: .045, ruim: .09, rz: (sorte() - .5) * .03 }); }
    this.sombra(a + .45, b - .4 - L / 2, .95, L, .7, .5); this.cubo(a + .47, 0, .98, d, 1.6);
  }
  forno(x, z, mat) { this.torno('barro', x, -.06, z, [[.52, 0], [.56, .14], [.5, .36], [.36, .54], [.24, .6], [.2, .58], [.16, .3], [0, .28]], { cor: '#9c7350', n: 16, ruim: .12 }); for (let i = 0; i < 7; i++) { const t = i * .9; this.pedra(mat, x + Math.cos(t) * .62, .03, z + Math.sin(t) * .62, .28, .2, .22); } this.sombra(x, z, 1, 1, .5, .5); this.disco(x, z, .6, .7); } // tabun: forno de pão
  lenha(x, z) { for (let i = 0; i < 16; i++) { const y = (i / 6 | 0), q = (i % 6) * .15 - .38 + y * .07; this.vara('madeira', [x - .5 + sorte() * .15, .07 + y * .12, z + q], [x + .45 + sorte() * .25, .08 + y * .12 + sorte() * .04, z + q + (sorte() - .5) * .14], .045 + sorte() * .03, '#a98d6e', 5); } this.sombra(x, z, 1, .9, .4, .5); }
  // muro baixo de pedra seca, seguindo o chão: miolo ondulado e pedras soltas por cima
  cerca(mat, pts, h = 1.05, cor, esp = .42) {
    const E = this.m.elements, c = Math.cos(this.rot), s = Math.sin(this.rot), chao = (x, z) => altura(E[12] + c * x + s * z, E[14] - s * x + c * z) - this.y, s0 = sorte() * 60, dens = DENS[mat];
    const eixo = []; let T = 0; for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(L / (this.longe ? 1.6 : this.leve ? .6 : .4))); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n; eixo.push([ax + (bx - ax) * t, az + (bz - az) * t, T + L * t]); } T += L;
      const g = Math.atan2(bz - az, bx - ax), R = this.rot, m = Math.max(1, Math.round(L / 3)); for (let k = 0; k < m; k++) { const f = (k + .5) / m, mx = ax + (bx - ax) * f, mz = az + (bz - az) * f; this.solidos.push({ x: E[12] + c * mx + s * mz, z: E[14] - s * mx + c * mz, w: L / m / 2, d: esp / 2 + .05, c: Math.cos(R - g), s: Math.sin(R - g), topo: this.y + chao(mx, mz) + h }); } }
    const perfil = [[-.5, -.5], [-.56, 0], [-.52, .4], [-.46, .78], [-.34, .95], [0, 1], [.34, .95], [.46, .78], [.52, .4], [.56, 0], [.5, -.5]], K = perfil.length, N = eixo.length, p = [], u = [], ix = [], tt = [];
    eixo.forEach(([x, z, L], i) => { const A = eixo[Math.max(0, i - 1)], B = eixo[Math.min(N - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l, nz = (B[0] - A[0]) / l, y = chao(x, z), ponta = Math.min(L, T - L) < .05, H = h * (.9 + R2(L * .5 + s0, 2) * .38) * (ponta ? .78 : 1);
      let q = 0; perfil.forEach(([o, v], j) => { if (j) q += Math.hypot((o - perfil[j - 1][0]) * esp, (v - perfil[j - 1][1]) * h); const e = o * esp * (ponta ? .55 : 1) + R2(L * 1.3 + s0, j * .9) * .17, Y = v < 0 ? -.5 : v * H + R2(L * 1.9, j + s0) * .1; p.push(x + nx * e, y + Y, z + nz * e); u.push((L + s0) * dens, q * dens); const f = limita(1 - Y / .5) * .7, m = .96 + R2(L * .8, j * .5 + s0) * .3; tt.push([m * mistura(1, TERRA[0], f), m * mistura(1, TERRA[1], f), m * mistura(1, TERRA[2], f)]); if (i < N - 1 && j < K - 1) { const a = i * K + j; ix.push(a, a + K, a + 1, a + K, a + K + 1, a + 1); } });
      if (ponta) { const o = i * K; for (let j = 1; j < K - 1; j++) i ? ix.push(o, o + j + 1, o + j) : ix.push(o, o + j, o + j + 1); } });
    this.malha(mat, p, u, ix, cor, 0, (x, y, z, i) => tt[i]);
    if (this.longe) return;
    for (let L = .15; L < T; L += .3 + sorte() * .28) { const i = Math.min(N - 2, Math.max(0, eixo.findIndex(q => q[2] > L) - 1)), [x, z] = eixo[i], g = .26 + sorte() * .26, H = h * (.9 + R2(eixo[i][2] * .5 + s0, 2) * .38); this.pedra(mat, x + (sorte() - .5) * esp * .5, chao(x, z) + H + .01, z + (sorte() - .5) * esp * .5, g, .17 + sorte() * .1, g * .8, { cor, tinta: () => [.84, .81, .75] }); if (sorte() < .35) this.pedra(mat, x + (sorte() < .5 ? -1 : 1) * esp * (.8 + sorte()), chao(x, z) + .02, z + (sorte() < .5 ? -1 : 1) * esp * (.7 + sorte()), g * .8, .16, g * .7, { cor }); }
    for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; this.sombra((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az), esp, .8, .5, -Math.atan2(bz - az, bx - ax)); }
  }
  // ---- objetos ----
  pote(x, z, r = .3, cor = '#9a6746', y = 0) { const h = r * 2.3; this.torno('barro', x, y - .03, z, [[.0, 0], [r * .45, 0], [r * .85, h * .3], [r, h * .52], [r * .78, h * .78], [r * .42, h * .9], [r * .4, h * .97], [r * .55, h * 1.03], [r * .45, h * 1.03], [r * .33, h * .93], [r * .3, h * .7]], { cor, n: 20, ruim: .03, tinta: (X, Y, Z) => { const k = (.7 + .3 * limita((Y - y) / (h * .5))) * (.88 + .26 * ruido(X * 9 + Z * 7, Y * 11)) * (Y - y > h * .9 && Math.hypot(X - x, Z - z) < r * .4 ? .4 : 1); return [k, k * .97, k * .93]; } }); if (!y) this.sombra(x, z, r, r, r * 1.1, .55); for (const s of [-1, 1]) this.torno('barro', x + s * r * .6, y + h * .84, z, [[.02, -.09], [.035, 0], [.02, .09]], { cor, n: 5, rz: s * .7 }); }
  talha(x, z, y = 0, agua = 0) { // pedra calcária torneada, com filetes e marcas do cinzel
    const e = .94 + sorte() * .1, t0 = sorte() * 9; this.torno('pedra_lisa', x, y, z, [[0, 0], [.19, 0], [.21, .02], [.2, .07], [.14, .11], [.125, .15], [.17, .2], [.26, .31], [.325, .46], [.35, .62], [.352, .72], [.338, .74], [.345, .765], [.338, .79], [.345, .83], [.365, .85], [.378, .88], [.37, .915], [.33, .925], [.29, .9], [.28, .72], [0, .7]].map(([a, b]) => [a * e, b * e]), { cor: '#b5a27c', n: 26, ruim: .02, tinta: (X, Y, Z) => { const k = (.66 + .34 * limita(Y / .5)) * (.9 + .24 * ruido(Math.atan2(Z - z, X - x) * 3 + t0, Y * 5)) * (Math.hypot(X - x, Z - z) < .3 && Y > .6 ? .55 : 1); return [k, k * .97, k * .9]; } });
    this.sombra(x, z, .42, .42, .32, .55); this.disco(x, z, .36, .95); }
  cesto(x, z, r = .3, y = 0, pao = 0) { this.torno('palha', x, y, z, [[0, 0], [r * .7, 0], [r * .95, r * .6], [r, r * 1.05], [r * 1.06, r * 1.1], [r * .92, r * 1.06], [r * .75, r * .3], [0, r * .25]], { cor: '#c9a267', n: 18, ruim: .05 }); if (pao) for (let i = 0; i < 6; i++) { const a = i * 1.05; this.pao(x + Math.cos(a) * r * .45, y + r * (.95 + (i % 2) * .12), z + Math.sin(a) * r * .45, r * .42); } }
  pao(x, y, z, r = .13) { this.torno('barro', x, y, z, [[0, 0], [r, .01], [r * .95, r * .35], [r * .5, r * .5], [0, r * .52]], { cor: '#c98f4e', n: 14, ruim: .08 }); }
  mesa(x, z, w, d, h = .5) { // tábuas soltas sobre cavaletes de galhos
    const n = Math.max(2, Math.round(d / .26)), l = d / n; for (let i = 0; i < n; i++) this.bloco('tabuas', x + (sorte() - .5) * .07, h + (sorte() - .5) * .008, z - d / 2 + l * (i + .5), w + (sorte() - .5) * .08, .055, l - .012, { cor: ['#c0a17a', '#ad8f6a', '#b6986f'][i % 3], r: .016, ry: (sorte() - .5) * .012, ruim: .02 });
    for (const a of [-1, 1]) { const X = x + a * (w / 2 - .25); for (const b of [-1, 1]) this.vara('madeira', [X + a * .04, -.05, z + b * (d / 2 - .02)], [X, h - .02, z + b * (d / 2 - .16)], .042, '#9a7c5a', 7); this.vara('madeira', [X, h - .05, z - d / 2 + .04], [X, h - .05, z + d / 2 - .04], .038, '#8d7152', 6); }
    this.sombra(x, z, w, d, .35, .4); this.cubo(x, z, w, d, h); }
  tapete(x, z, w, d, cor) { this.caixa('linho', x, .03, z, w, .03, d, { cor }); for (const s of [-1, 1]) this.caixa('linho', x, .037, z + s * d * .36, w, .03, d * .07, { cor: '#e8dcc0' }); }
  poco(x, z) { // boca de pedras encurvadas em duas fiadas, tampa partida, corda e balde de couro
    const pe = (n, r, y, w, h, d, cor, g0) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + g0, e = sorte(); this.bloco('rocha', x + Math.cos(a) * r, y + e * .02, z + Math.sin(a) * r, w * (.9 + e * .1), h, d, { ry: -a + 1.5708, r: .06, ruim: .1, cor, tinta: (X, Y) => { const k = (.78 + e * .22) * (.6 + .4 * limita(Y / .5)); return [k, k * .97, k * .9]; } }); } };
    pe(15, 1.36, .02, .6, .3, .5, '#f3e6cc', 0); pe(11, .84, .28, .53, .36, .36, '#f6ead2', .2); pe(10, .83, .62, .56, .33, .38, '#fff3dc', .5);
    this.torno('rocha', x, 0, z, [[.66, .72], [.62, .5], [.62, -.9]], { n: 20, cor: '#6b5f4e' }); this.torno('escuro', x, -.3, z, [[.66, 0], [0, 0]], { n: 16 }); this.torno('rocha', x, -.08, z, [[1.25, .12], [.9, .14]], { n: 20, cor: '#c9b894' });
    for (let i = 0; i < 9; i++) { const a = sorte() * 6.28, r = 1.75 + sorte() * .5; this.pedra('rocha', x + Math.cos(a) * r, .02, z + Math.sin(a) * r, .3, .18, .24, { cor: '#e6d8ba' }); }
    for (let i = 0; i < 4; i++) this.torno('palha', x + .78, .8 + i * .035, z + .1, [[.19 - i * .012, 0], [.22 - i * .012, .018], [.19 - i * .012, .036], [.15, .03]], { cor: '#b8975f', n: 16, ruim: .05 }); this.torno('barro', x - .76, .79, z + .2, [[0, 0], [.13, .01], [.17, .2], [.15, .27], [.12, .2]], { cor: '#5f4029', ruim: .1 }); this.vara('palha', [x - .76, 1.05, z + .07], [x - .76, 1.05, z + .33], .012, '#7a5a38', 4); this.sombra(x, z, 2.6, 2.6, .9, .55); this.disco(x, z, 1.6, .9);
  }
  moinho(x, z) { this.torno('basalto', x, 0, z, [[.36, 0], [.36, .16], [.0, .18]], { cor: '#b5aca2', n: 24, ruim: .05 }); this.torno('basalto', x, .17, z, [[.33, 0], [.33, .13], [.09, .15], [.06, .1]], { cor: '#d2c8bc', n: 18 }); this.vara('madeira', [x + .24, .28, z], [x + .24, .52, z], .022, '#a08058'); this.torno('linho', x, .01, z, [[.75, 0], [.0, .02]], { cor: '#cdbd98', n: 12 }); this.cesto(x - .8, z + .25, .24, 0); this.disco(x, z, .45, .4); }
  tear(x, z) { for (const s of [-1, 1]) this.vara('madeira', [x + s * .8, 0, z], [x + s * .8, 2, z - .35], .05, '#9b7d5a'); this.vara('madeira', [x - .95, 1.95, z - .34], [x + .95, 1.95, z - .34], .055, '#8d6f4d'); this.vara('madeira', [x - .85, .75, z + .03], [x + .85, .75, z + .03], .03, '#a88a64');
    this.pano('linho', [x - .62, 1.9, z - .3], [x + .62, 1.9, z - .3], [x + .62, 1.15, z - .14], [x - .62, 1.15, z - .14], { cor: '#8d4a42', barriga: 0 }); for (let i = 0; i < 22; i++) this.caixa('linho', x - .6 + i * .057, .72, z - .07, .008, .9, .008, { cor: '#e6d9bd', rx: -.14 }); for (let i = 0; i < 11; i++) this.torno('barro', x - .57 + i * .114, .2, z + .02, [[.01, .14], [.045, .07], [.04, 0], [0, 0]], { cor: '#a26a45', n: 7 }); this.cubo(x, z - .15, 1.9, .5, 2); }
  prensa(x, z) { this.torno('basalto', x, -.1, z, [[1.1, 0], [1.1, .6], [.95, .68], [.9, .5], [.2, .48], [.2, .8], [0, .8]], { n: 30, cor: '#c9c0b4', ruim: .05 }); this.torno('basalto', x + .25, 1.0, z, [[0, 0], [.48, 0], [.5, .05], [.5, .27], [.48, .32], [0, .32]], { n: 18, rz: -Math.PI / 2, cor: '#ddd3c6' }); this.vara('madeira', [x - .3, 1.02, z], [x + 2.3, 1.02, z], .06, '#8f7250'); this.vara('madeira', [x, .5, z], [x, 1.35, z], .08, '#8f7250'); this.disco(x, z, 1.15, .7); this.pote(x - 1.6, z + .5, .32); this.pote(x - 1.5, z - .4, .36, '#86543a'); this.cesto(x + .9, z + 1.5, .34); }
  barco(x, z, rot, { y = -.25, vela = 1, L = 8.2, terra = 0 } = {}) {
    this.em(x, z, rot, y); const n = 14, m = 7, p = [], q = [], u = [], ix = [], iy = [], B = 1.12, sec = t => { const s = Math.max(.02, 1 - Math.abs(t) ** 2.6); return [B * s ** .75, 1.02 + .55 * Math.abs(t) ** 2.4, .0 + .42 * Math.abs(t) ** 3]; };
    for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, [b, h, f] = sec(t); for (let j = 0; j <= m * 2; j++) { const a = (j / m - 1), y = f + (h - f) * Math.abs(a) ** 1.9, w = b * Math.sin(Math.min(1, Math.abs(a) * 1.12) * 1.5708) * Math.sign(a); p.push(t * L / 2, y, w); q.push(t * L / 2 * .97, y + .05, w * .93); u.push(t * L / 2 * .8, j * .22 * .8); if (i < n && j < m * 2) { const o = i * (2 * m + 1) + j, r = o + 2 * m + 1; ix.push(o, o + 1, r, o + 1, r + 1, r); iy.push(o, r, o + 1, o + 1, r, r + 1); } } }
    this.malha('tabuas', p, u, ix, '#8a6c4c'); this.malha('tabuas', q, u, iy, '#a98a66');
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const A = sec(i / n * 2 - 1), C = sec((i + 1) / n * 2 - 1); this.vara('madeira', [(i / n - .5) * L, A[1] + .02, s * A[0]], [((i + 1) / n - .5) * L, C[1] + .02, s * C[0]], .055, '#7c5f42', 5); }
    for (const t of [-.55, -.1, .4]) { const [b, h] = sec(t); this.caixa('tabuas', t * L / 2, h - .28, 0, .3, .06, b * 1.8, { cor: '#b39470' }); } for (const t of [-.8, .78]) { const [b, h] = sec(t); this.caixa('tabuas', t * L / 2, h - .16, 0, 1.2, .05, b * 1.55, { cor: '#a5865f' }); }
    if (vela) { this.vara('madeira', [.5, .1, 0], [.5, 5.2, 0], .075, '#8a6d4c', 7); this.vara('madeira', [.55, 4.75, -2.1], [.55, 4.75, 2.1], .05, '#8a6d4c', 6); this.torno('linho', .55, 4.66, -2, [[.02, 0], [.12, .15], [.14, 2], [.12, 3.85], [.02, 4]], { rx: Math.PI / 2, cor: '#ddcfae', n: 8 }); for (const s of [-1, 1]) this.vara('palha', [.5, 5.1, 0], [s * 3.6, 1.35, 0], .012, '#a08a60', 4); }
    this.pano('rede', [-2.6, 1.1, -.9], [-1.2, 1.05, -.95], [-1.0, .95, .8], [-2.5, 1, .9], { barriga: .5, cor: '#bfae8d' }); for (const s of [-1, 1]) this.vara('madeira', [-.6, 1.12, s * .9], [2.2, 1.3, s * 1.5], .035, '#a98d68', 5); if (terra || y > -.6) this.cubo(0, 0, L * .9, 2.1, 1.4);
  }
  redes(x, z, rot, n = 3) { this.em(x, z, rot); for (let i = 0; i <= n; i++) this.vara('madeira', [i * 2.2, -.3, 0], [i * 2.2 + .05, 1.9, 0], .05, '#9a7d5b', 5); for (let i = 0; i < n; i++) { this.pano('rede', [i * 2.2, 1.85, 0], [i * 2.2 + 2.2, 1.85, 0], [i * 2.2 + 2.2, .25, .25], [i * 2.2, .3, .2], { barriga: .22, cor: '#c8b692' }); } this.vara('palha', [0, 1.86, 0], [n * 2.2, 1.86, 0], .02, '#a68b5c', 4); this.cubo(n * 1.1, .1, n * 2.2, .4, 1.9); }
  rede(x, z) { this.pano('rede', [x - 1, .25, z - .8], [x + .9, .18, z - .9], [x + 1, .1, z + .8], [x - .9, .2, z + .9], { barriga: -.22, cor: '#bdab86' }); this.pano('rede', [x - .6, .2, z - .7], [x + 1, .12, z - .3], [x + .6, .12, z + 1], [x - 1, .12, z + .5], { barriga: -.3, cor: '#a8966f' }); }
  feixe(x, z, rot = 0) { for (let i = 0; i < 9; i++) { const a = i * .7; this.vara('palha', [x + Math.cos(a) * .2, 0, z + Math.sin(a) * .2], [x - Math.cos(a + .4) * .24, 1.05, z - Math.sin(a + .4) * .24], .05, '#dcb768', 5); } this.torno('palha', x, .5, z, [[.12, 0], [.14, .08]], { cor: '#b08c4a' }); this.disco(x, z, .3, .9); }
  sinagoga() { // salão de basalto com pórtico; aspecto imaginado a partir do material das casas da vila
    const c = '#e4dcd2'; this.casa(9.5, 12, 4.6, 'basalto', { escada: 0, janelas: 0, potes: 0, cor: c, porta: 0, beiral: false });
    for (const x of [-3.9, -1.9, 1.9, 3.9]) this.coluna(x, 8.2, 3.3, .27, 'pedra_lisa', '#8d7f6c', .1);
    for (let i = 0; i < 4; i++) this.bloco('basalto', -3.55 + i * 2.37, 3.6, 8.2, 2.34, .42, .56, { cor: c, r: .05, ruim: .03 }); this.em2(0, 7.15, () => { for (let x = -4.5; x < 4.6; x += .55) this.vara('madeira', [x, 3.92, -1.35], [x + .04, 3.84, 1.55], .06, '#a38766', 6); }); this.bloco('palha', 0, 4.03, 7.2, 9.5, .16, 2.9, { cor: '#b79c74', rx: .03, r: .07, ruim: .04 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) this.bloco('pedra_lisa', -4.1 + i * 1.64, -.02, 6.45 + j * .98, 1.6, .3, .95, { cor: ['#94897a', '#85796b', '#8c8172'][(i + j) % 3], r: .04, ruim: .03 }); for (let i = 0; i < 4; i++) this.bloco('pedra_lisa', -2.1 + i * 1.4, -.12, 9.15, 1.36, .28, .5, { cor: '#857a6c', r: .05, ruim: .04 });
    for (const s of [-1, 1]) this.bloco('pedra_lisa', s * 3, .34, 6.35, 2.4, .42, .46, { cor: '#8c8172', r: .05, ruim: .03 }); this.sombra(0, 7.6, 9.8, 3.4, 1, .5);
  }
  em2(x, z, f) { const M = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeTranslation(x, 0, z)); f(); this.m.copy(M); }
  coluna(x, z, h, r, mat = 'pedra_lisa', cor = '#f2e9d6', y = 0, n = 16) { if (n < 9) { this.torno(mat, x, y, z, [[r * 1.5, 0], [r * 1.5, .1], [r, .25], [r * .86, h - r * 2.6], [r * 1.42, h - r * .4], [r * 1.5, h]], { cor, n }); return; } // base com toros, fuste com leve êntase, capitel em sino e ábaco
    this.torno(mat, x, y + .1, z, [[r * 1.45, 0], [r * 1.5, .05], [r * 1.42, .1], [r * 1.18, .13], [r * 1.24, .18], [r * 1.15, .22], [r, .27], [r, h * .35], [r * .86, h - r * 2.6], [r * .96, h - r * 2.5], [r * .88, h - r * 2.35], [r * .98, h - r * 1.6], [r * 1.25, h - r * .75], [r * 1.42, h - r * .45]], { cor, n }); this.caixa(mat, x, y + .05, z, r * 3.1, .12, r * 3.1, { cor }); this.caixa(mat, x, y + h - .03, z, r * 3, r * .4, r * 3, { cor }); this.disco(x, z, r * 1.5, h); }
  templo() { // cenário: proporções pelo que se lê em Josefo e na Mishná (Middot), em escala menor que a real
    const A = 29, B = 23, P = 8, c = '#f3e6cc', idade = (x, y, z) => { const k = .84 + .3 * ruido(x * .12 + z * .1 + 20, y * .22 + 5) - .14 * limita(1 - (y + 1) / 5); return [k, k * .985, k * .95]; }, alvo = (x, y, z) => { const k = .9 + .16 * ruido(x * .3 + z * .25 + 9, y * .4); return [k, k, k * .985]; };
    const S = (m, x, y, z, w, h, d, o = {}) => this.bloco(m, x, P + y, z, w, h, d, { cor: m == 'marmore' ? '#fffaf0' : c, r: .06, tinta: alvo, ...o }), som = this.solidos.length;
    // plataforma: muros de arrimo de silhares, com pilastras na metade de cima e cornija
    for (const [x0, z0, x1, z1] of [[A, B, -A, B], [-A, -B, A, -B], [A, -B, A, B], [-A, B, -A, -B]]) this.muro('silhar', x0, z0, x1, z1, -6, P + 6, { cor: c, torto: 0, base: .3, para: .35 });
    for (const [L, F, t] of [[A, B, 0], [B, A, 1]]) for (let q = -L + 1.1; q < L; q += 2.7) for (const s of [-1, 1]) t ? this.bloco('silhar', s * (F - .2), P - 2.3, q, .5, 4.5, 1.05, { cor: c, tinta: idade }) : this.bloco('silhar', q, P - 2.3, s * (F - .2), 1.05, 4.5, .5, { cor: c, tinta: idade });
    for (const [L, F, t] of [[A, B, 0], [B, A, 1]]) for (const s of [-1, 1]) for (const [y, e, h] of [[P + .05, .3, .34], [P - 4.6, .14, .22]]) t ? this.bloco('pedra_lisa', s * (F - .12), y, 0, .5 + e, h, L * 2 + .5, { cor: c, r: .09 }) : this.bloco('pedra_lisa', 0, y, s * (F - .12), L * 2 + .5, h, .5 + e, { cor: c, r: .09 });
    this.lamina('lajes', 0, P - .15, 0, A * 2 - 1.8, .3, B * 2 - 1.8, { cor: '#efe3cb' });
    // pórticos: duas fileiras de colunas, teto de cedro; ao sul, a basílica real, mais alta
    const fila = (x0, z0, dx, dz, n, h) => { for (let i = 0; i < n; i++) this.coluna(x0 + dx * i, z0 + dz * i, h, .3, 'pedra_lisa', c, P, 8); }, nx = 24, px = (A * 2 - 3) / (nx - 1);
    for (const r of [2.6, 4.9]) fila(-A + 1.5, -B + r, px, 0, nx, 4.6); for (const r of [2.4, 4.8, 7.2]) fila(-A + 1.5, B - r, px, 0, nx, r == 7.2 ? 5 : 5.6); for (const r of [2.6, 4.9]) fila(-A + r, -B + 7, 0, 2.6, 11, 4.6);
    S('marmore', 0, 4.85, -B + 4.9, A * 2 - 1, .5, .7); S('tabuas', 0, 5.25, -B + 2.9, A * 2 - .8, .25, 5, { cor: '#b98a62' }); S('silhar', 0, 2.6, -B + .35, A * 2 - .4, 5.2, .5, { tinta: idade }); S('marmore', 0, 5.5, -B + .35, A * 2, .3, .8);
    S('marmore', 0, 5.3, B - 7.2, A * 2 - 1, .55, .7); S('tabuas', 0, 5.75, B - 6.1, A * 2 - .8, .25, 2.9, { cor: '#b98a62' }); S('marmore', 0, 6.6, B - 4.8, A * 2 - 1, 1.9, .5); S('tabuas', 0, 7.75, B - 3.5, A * 2 - .6, .28, 3.6, { cor: '#b98a62' }); S('silhar', 0, 3.7, B - .4, A * 2 - .4, 7.4, .55, { tinta: idade }); S('marmore', 0, 7.5, B - .4, A * 2, .35, .9);
    S('marmore', -A + 4.9, 4.85, 0, .7, .5, B * 2 - 12); S('tabuas', -A + 2.9, 5.25, 0, 5, .25, B * 2 - 11, { cor: '#b98a62' }); S('silhar', -A + .35, 2.6, 0, .5, 5.2, B * 2 - .4, { tinta: idade }); S('silhar', A - .35, .9, 0, .45, 1.7, B * 2 - .4, { tinta: idade }); S('marmore', A - .35, 1.8, 0, .6, .2, B * 2 - .2);
    // átrios internos: muro com portas e câmaras baixas
    for (const s of [-1, 1]) { S('silhar', 3, 2.3, s * 11.5, 40, 4.6, .8, { tinta: idade }); S('marmore', 3, 4.75, s * 11.5, 40.4, .35, 1.1); for (const x of [-9, 1, 11]) { S('marmore', x, 2.9, s * 11.9, 3.2, 5.8, .5); S('ouro', x, 2, s * 12.2, 1.7, 3.9, .1, { cor: '#fff' }); S('marmore', x, 6, s * 11.9, 3.7, .4, .9); } }
    for (const z of [-7.2, 7.2]) S('silhar', 23, 2.3, z, .8, 4.6, 9.4, { tinta: idade }); for (const z of [-2.3, 2.3]) S('marmore', 23, 3.2, z, 1.2, 6.4, 1.2); S('marmore', 23, 6.7, 0, 1.5, .8, 6.4); S('ouro', 23.1, 2.6, 0, .2, 5.2, 3.4, { cor: '#fff' }); S('silhar', -17, 2.3, 0, .8, 4.6, 23, { tinta: idade });
    // santuário voltado para o leste (+x): pórtico largo, nave alta e câmaras laterais mais baixas
    const X = -2; for (let i = 0; i < 9; i++) S('marmore', X + 5.1 - i * .0 + (8 - i) * .42 / 2, .14 + i * .24, 0, 2 + (8 - i) * .42, .25, 15 - i * .25, { r: .04 }); S('marmore', X - 7, 1.05, 0, 24, 2.1, 19);
    S('marmore', X + 2.4, 13.6, 0, 4.4, 23, 20); S('marmore', X - 9, 12, 0, 19, 19.8, 9.4); for (const s of [-1, 1]) S('marmore', X - 9, 7.6, s * 6.1, 18.6, 11, 3.6);
    const F = X + 4.6; S('escuro', F + .03, 7.2, 0, .05, 10.4, 5.2, { tinta: null }); S('linho', F + .09, 7.1, 0, .06, 10.2, 4.9, { cor: '#6a3350', tinta: (x, y, z) => { const k = .75 + .3 * Math.sin(z * 9); return [k, k, k]; } }); // véu
    [[3, 10.8, .5], [3.55, 11.5, .3]].forEach(([e, h, g], i) => { for (const s of [-1, 1]) S(i ? 'marmore' : 'ouro', F + .1, 2 + h / 2, s * e, g, h, .55, { cor: '#fff' }); S(i ? 'marmore' : 'ouro', F + .1, 2.1 + h, 0, g, .6, e * 2 + .5, { cor: '#fff' }); }); // ombreiras e verga douradas
    for (let i = 0; i < 5; i++) S('marmore', F + .12, 13.9 + i * .62, 0, .34, .26, 7.4 + i * .8, { r: .05 }); // cinco vigas sobre a entrada, como na Mishná
    for (const z of [-8.6, -5.2, 5.2, 8.6]) { const o = { n: 18 }; this.torno('pedra_lisa', F + .12, P + 2.1, z, [[.95, 0], [.95, .3], [.78, .5], [.74, .8], [.72, 7], [.62, 17.2], [.74, 17.3], [.66, 17.6], [.8, 18.6], [1.05, 19.2]], { cor: '#fff6e6', ...o }); S('ouro', F + .12, 21.5, z, 1.9, .35, 1.9, { cor: '#fff' }); }
    S('marmore', X + 2.5, 22.3, 0, 5.4, 1, 21); S('marmore', X + 2.5, 23.1, 0, 6, .5, 21.6, { r: .12 }); S('ouro', X + 2.5, 23.5, 0, 5.8, .3, 21.4, { cor: '#fff' }); S('marmore', X + 2.4, 24.5, 0, 4.4, 1.8, 20); S('marmore', X + 2.4, 25.5, 0, 4.8, .3, 20.4);
    S('marmore', X - 9, 22.1, 0, 19.4, .5, 10); for (const s of [-1, 1]) { S('marmore', X - 9, 13.2, s * 6.1, 19, .4, 4.1); for (let x = -17; x < 0; x += 2.6) { S('marmore', X + x, 17.2, s * 4.75, .6, 8, .4); S('marmore', X + x, 7.4, s * 7.95, .6, 10.8, .4); S('escuro', X + x + 1.3, 18.6, s * 4.72, .6, 1.3, .06, { tinta: null }); } }
    for (let i = 0; i < 24; i++) for (const s of [-1, 1]) this.torno('ouro', X - 18 + i * .78, P + 22.3, s * 4.8, [[.06, 0], [.0, .8]], { n: 4 }); for (let i = 0; i < 26; i++) this.torno('ouro', X + 4.7, P + 25.6, -10 + i * .8, [[.06, 0], [0, .8]], { n: 4 });
    for (let i = 0; i < 3; i++) S('pedra_lisa', 11.5, .5 + i * .85, 0, 5.6 - i * .5, .9, 5.6 - i * .5, { cor: '#d8cbb0' }); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) S('pedra_lisa', 11.5 + a * 1.9, 2.9, b * 1.9, .5, .6, .5, { cor: '#d8cbb0' }); S('pedra_lisa', 11.5, 1.05, 5, 2.4, .5, 6, { rx: .4, cor: '#d8cbb0' }); // altar e rampa
    this.solidos.length = som; this.cubo(0, 0, A * 2 + .6, B * 2 + .6, P + 8);
  }
  // colina de rocha em camadas, com fendas; "oco" afunda uma face plana para a boca do túmulo
  rochedo(r, h, cor = '#e6d6b8', n = 84, m = 30, oco = null) {
    const p = [], u = [], ix = [], s = sorte() * 90, T3 = (x, y, z, f) => ruido(x * f + s, y * f * 1.3 + z * f * .8 + 30) + ruido(z * f + s * 1.3, y * f - x * f * .7 + 60) - 1;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const a = (i % n) / n * 6.2832, t = j / m, C = Math.cos(a), S = Math.sin(a), b = Math.max(0, Math.cos(t * 1.5708)) ** .55 * r; let y = -1 + (h + 1) * Math.sin(t * 1.5708) ** .85;
      const camada = Math.abs(((y + T3(C * 3, 0, S * 3, .5)) * 1.15) % 1 - .5) * 2, R = b * (1 + T3(C * 2.2, t, S * 2.2, .9) * .2 + T3(C * r, y, S * r, .8) * .09 + T3(C * r, y, S * r, 2.1) * .045) - (camada < .3 ? (.3 - camada) * .8 : 0) * (t < .85 ? 1 : 0);
      let x = C * Math.max(0, R), z = S * Math.max(0, R); y += T3(x, 0, z, .45) * .7 * t; if (oco != null) { const q = limita((3 - Math.abs(x) + R2(y, x) * .8) / .7) * limita((3.1 - y) / .6); if (z > oco) z = mistura(z, oco + R2(x * 1.7, y * 1.7) * .12, q); }
      p.push(x, y, z); u.push(a * r * .2, (y - b * .35) * .25); if (i < n && j < m) { const o = j * (n + 1) + i, q = o + n + 1; ix.push(o, q, o + 1, o + 1, q, q + 1); }
    }
    this.malha('rocha', p, u, ix, cor, .3, (x, y, z) => { const k = .82 + .36 * ruido(x * .7 + s, y * .9 + z * .6) - .3 * limita((.16 - Math.abs(ruido(x * .9 + 9, y * 1.4 + z) - .5)) * 6) * .5; return [k, k * .98, k * .94]; }); this.sombra(0, 0, r * 1.55, r * 1.55, 2, .5);
  }
  tumulo() { // gruta talhada na rocha, com canaleta para a pedra redonda
    const z = 3.2; this.rochedo(6.4, 4.8, '#f1e5cb', 84, 30, z); this.disco(0, -.6, 4.5, 5); this.cubo(0, 1.5, 5, 3.4, 4); const c = '#dccba6', o = { cor: c, r: .07, ruim: .05 };
    this.lamina('escuro', 0, .8, z + .2, 1.44, 1.66, .02); for (const [f, k] of [[.24, .35], [.34, .6]]) { for (const s of [-1, 1]) this.lamina('rocha', s * .73, .8, z + f, .06, 1.68, .12, { cor: new THREE.Color(c).multiplyScalar(k) }); this.lamina('rocha', 0, 1.64, z + f, 1.5, .06, .12, { cor: new THREE.Color(c).multiplyScalar(k * .7) }); }
    this.bloco('rocha', .02, 1.9, z + .2, 2.7, .46, .5, { ...o, rz: .012 }); for (const s of [-1, 1]) this.bloco('rocha', s * 1.02, .78, z + .18, .54, 1.85, .48, { ...o, rz: s * .015 });
    this.bloco('rocha', .7, -.02, z + .34, 5, .2, .34, o); this.bloco('rocha', .7, .06, z + .86, 5.1, .34, .26, { ...o, ruim: .1 }); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; this.pedra('rocha', s * (1.6 + sorte() * 2.6), .05, z + .9 + sorte() * 1.3, .3 + sorte() * .5, .25 + sorte() * .3, .3 + sorte() * .4, { cor: c }); } this.sombra(0, z + .6, 4, .8, .9, .45);
  }
  aprisco(r, mat, cor) { const pts = []; for (let i = 1; i <= 11; i++) { const a = i / 12 * 6.2832 + 1.2; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } this.cerca(mat, pts, 1.15, cor); }
  tenda(x, z, cor) { const P = [[-1.6, 2, -1.3], [1.6, 2, -1.3], [1.6, 2.1, 1.3], [-1.6, 2.1, 1.3]]; for (const q of P) this.vara('madeira', [x + q[0], 0, z + q[2]], [x + q[0], q[1], z + q[2]], .045, '#9b7f5d', 5); this.pano('linho', ...P.map(q => [x + q[0] * 1.08, q[1], z + q[2] * 1.08]), { cor, barriga: .22 }); this.mesa(x, z, 2.2, .9, .75); }
}
// detalhe fino de perto (a mesma textura em outra escala) e, nas paredes, reboco que descasca conforme o atributo "reboco"
let grao = null;
function rico(m, { reboco, detalhe = .5 } = {}) {
  if (LEVE) { if (!reboco) return m; m.userData.reboco = 1; // celular: só o reboco, com duas leituras de textura
    m.onBeforeCompile = s => { s.uniforms.tDet = { value: grao }; s.uniforms.tReb = { value: reboco }; s.vertexShader = 'attribute float reboco;\nvarying float vReb;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvReb=reboco;');
      s.fragmentShader = 'uniform sampler2D tReb,tDet;\nvarying float vReb;\nfloat mReb=0.;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float g=texture2D(tDet,vMapUv*.8).g; vec3 r1=texture2D(tReb,vMapUv*.9).rgb; mReb=vReb>.01?smoothstep(.16,.27,vReb+(g-.55)*.8-.28):0.; diffuseColor.rgb=mix(diffuseColor.rgb,r1*.98,mReb); }`)
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale*(1.-.8*mReb);')); }; m.customProgramCacheKey = () => 'ricoLeve'; return m; }
  if (reboco) m.userData.reboco = 1;
  m.onBeforeCompile = s => {
    s.uniforms.tDet = { value: grao };
    if (reboco) { s.uniforms.tReb = { value: reboco }; s.vertexShader = 'attribute float reboco;\nvarying float vReb;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvReb=reboco;'); }
    s.fragmentShader = (reboco ? 'uniform sampler2D tReb;\nvarying float vReb;\n' : '') + 'uniform sampler2D tDet;\nfloat mReb=0.;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float perto=1.-smoothstep(2.,14.,vViewPosition.z); float fino=dot(texture2D(tDet,vMapUv*3.3+.37).rgb,vec3(.33)); diffuseColor.rgb*=1.+${detalhe}*perto*(fino/.56-1.);
      ${reboco ? `if(vReb>.01){ vec3 r1=texture2D(tReb,vMapUv*.9).rgb, r2=texture2D(tReb,vMapUv*3.1+.2).rgb; float g=textureLod(tDet,vMapUv*.8,2.5).g, k=dot(textureLod(map,vMapUv,3.).rgb,vec3(.33)), q=vReb+(g-.55)*1.1+(k-dot(textureLod(map,vMapUv,7.).rgb,vec3(.33)))*-.7-.28; mReb=smoothstep(.22,.25,q); float beira=smoothstep(.12,.21,q)*(1.-mReb); diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*beira),r1*(.72+.45*r2.g)*1.06,mReb); }` : ''}`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', `mapN.xy=mapN.xy*(1.-.8*mReb)+${detalhe}*.5*perto*(1.-mReb)*(texture2D(normalMap,vNormalMapUv*3.3+.37).xy*2.-1.); mapN.xy *= normalScale;`));
  };
  m.customProgramCacheKey = () => 'rico' + !!reboco + detalhe + !!m.normalMap; return m;
}
export function materiais(tex) {
  const P = (n, o = {}) => Fosco({ vertexColors: true, roughness: .94, map: tex(n), ...o }), N = (n, k = 1) => ({ normalMap: tex(n + '_n', false), normalScale: new THREE.Vector2(k, k) }), liso = o => Fosco({ vertexColors: true, side: THREE.DoubleSide, ...o }), barro = tex('barro'); grao = tex('rocha');
  return {
    pedra_calcaria: rico(P('pedra_calcaria', N('pedra_calcaria', 1.5)), { reboco: barro }), pedra_amarela: rico(P('pedra_amarela', N('pedra_amarela', 1.5)), { reboco: barro }), basalto: rico(P('basalto', { ...N('basalto', 1.5), color: new THREE.Color(2.05, 1.98, 1.92) }), { reboco: barro }),
    marmore: rico(P('silhar', { ...N('silhar', .55), color: new THREE.Color(1.3, 1.36, 1.5), roughness: .6 }), { detalhe: .2 }), silhar: rico(P('silhar', N('silhar', 1.1)), { detalhe: .35 }), barro_solto: rico(P('barro', N('reboco', .8))),
    tabuas: P('tabuas', { side: THREE.DoubleSide }), madeira: rico(P('madeira', N('madeira', .8))), palha: P('palha', { side: THREE.DoubleSide }), lajes: P('lajes'), rocha: rico(P('rocha', N('rocha', 1.4))),
    linho: liso({ roughness: .95, ...N('linho', .5) }), barro: liso({ roughness: .85, ...N('reboco', .35) }), pedra_lisa: liso({ roughness: .8, ...N('rocha', .3) }),
    escuro: new THREE.MeshBasicMaterial({ color: 0x0b0805 }), ouro: Fosco({ color: 0xd9a441, metalness: .8, roughness: .38, vertexColors: true }), rede: Fosco({ vertexColors: true, map: tex('rede'), alphaTest: .35, side: THREE.DoubleSide, roughness: 1 }),
    sombra: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
  };
}
DENS.pedra_lisa = .5;
