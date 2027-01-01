// Árvores, arbustos, trigo, pedras e ovelhas, desenhados em grupos (InstancedMesh) com duas distâncias.
import * as THREE from 'three';
import { Fosco } from './modo.js';
import { altura, ruido } from './terreno.js';
import { sorte, semear } from './construcoes.js';
import { rochaGeo, materialRocha } from './relevo.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), T = 6.2832;
export const vento = { value: 0 };
class Tec { // junta triângulos
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(p, n, u, s, c) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, s); this.c.push(c, c, c); return this.p.length / 3 - 1; }
  tubo(pts, raios, n = 7, du = 1, dv = .5, nos = n > 5 ? .16 : 0) { let base = 0, L = 0; pts.forEach((p, k) => { const d = (pts[k + 1] || p).clone().sub(pts[k - 1] || p).normalize(), a = Math.abs(d.x) > .9 ? V(0, 0, 1) : V(1, 0, 0), x = a.clone().cross(d).normalize(), y = d.clone().cross(x); if (k) L += p.distanceTo(pts[k - 1]); const o = this.p.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * T, q = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)), g = 1 + nos * (Math.sin(t * 3 + k * .7) * .6 + Math.sin(t * 5 - k * .9 + 1) * .4) * (k < 2 ? 1.5 : 1); this.v(p.clone().addScaledVector(q, raios[k] * g), q, i / n * du, L * dv, .62 + .38 * Math.min(1, k / 3)); if (i < n && k) { const b = o + i, c = base + i; this.i.push(c, c + 1, b, c + 1, b + 1, b); } } base = o; }); }
  // cartão de folhas; célula do atlas em pixels (x, y, w, h)
  folha(p, tam, [x, y, w, h], centro, giro = V(sorte() * T, sorte() * T, sorte() * T), luz = 1, raio = 3) { const e = new THREE.Euler(giro.x, giro.y, giro.z), a = V(.5, 0, 0).applyEuler(e), b = V(0, .5 * h / w, 0).applyEuler(e), o = this.p.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = p.clone().addScaledVector(a, s * tam).addScaledVector(b, t * tam), n = q.clone().sub(centro); const r = n.length(); n.y += r * .35; n.normalize(); this.v(q, n, (x + (s + 1) / 2 * w) / 1024, 1 - (y + (1 - t) / 2 * h) / 1024, luz * (.5 + .5 * Math.min(1, (r / raio) ** 1.5))); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
// atlas de ramos (arvores.webp) e de ervas (folhas.webp), em pixels
const OLIVA = [0, 0, 512, 512], FIGO = [512, 0, 512, 512], PALMA = [0, 512, 512, 256], CIPRESTE = [0, 768, 256, 256], MATO = [256, 768, 256, 256], ARBUSTO = [512, 512, 512, 512];
const TRIGO = [768, 512, 256, 256], JUNCO = [768, 768, 256, 256];
// ramo: cartão curvado que nasce em p e cresce para dir; a base do desenho fica no galho
function ramo(f, p, dir, tam, [x, y, w, h], centro, raio, luz = 1, dobra = .28, partes = 2) {
  const d = dir.clone().normalize(), ref = V(sorte() - .5, 1.2, sorte() - .5).normalize(); let l = d.clone().cross(ref); if (l.length() < .1) l = V(1, 0, 0); l.normalize(); const g = (sorte() - .5) * 1.7; l.applyAxisAngle(d, g); const c = l.clone().cross(d).normalize();
  const o = f.p.length / 3; let q = p.clone(), v = d.clone();
  for (let j = 0; j <= partes; j++) { const t = j / partes;
    for (const s of [-1, 1]) { const P = q.clone().addScaledVector(l, s * tam * .5 * w / h).addScaledVector(c, -Math.abs(s) * .1 * tam), n = P.clone().sub(centro), r = n.length(); n.normalize().addScaledVector(V(0, 1, 0), .35).normalize(); f.v(P, n, (x + 2 + (s + 1) / 2 * (w - 4)) / 1024, 1 - (y + 2 + (1 - t) * (h - 4)) / 1024, luz * (.42 + .58 * Math.min(1, (r / raio) ** 1.6))); }
    if (j) { const a = o + j * 2; f.i.push(a - 2, a - 1, a, a - 1, a + 1, a); }
    v.addScaledVector(V(0, -1, 0), dobra * (.4 + sorte() * .8)).normalize(); q = q.clone().addScaledVector(v, tam / partes); }
}
// galho torto: pontos de uma curva que sai de p na direção d
const curva = (p, d, L, n, torto, sobe) => { const r = [p.clone()]; let v = d.clone().normalize(), q = p.clone(); for (let i = 0; i < n; i++) { v.add(V((sorte() - .5) * torto, (sorte() - .5) * torto * .6 + sobe, (sorte() - .5) * torto)).normalize(); q = q.clone().addScaledVector(v, L / n); r.push(q); } return r; };
// árvore em três ordens de galhos; os ramos de folhas nascem dos galhos finos e enchem a borda da copa
function arvore({ h, r, galhos, copa, achata, cel, n, tam, longe = 0, torto = .3, lado = .9, nodoso = .16 }) {
  const t = new Tec(), f = new Tec(), k = longe ? 3 : 8, pts = curva(V(0, -.35, 0), V((sorte() - .5) * torto, 1, (sorte() - .5) * torto), h + .35, k, torto, .25), raios = pts.map((_, i) => r * (1 - .34 * i / k) * (1 + (i ? .75 * Math.exp(-i * 9 / k) : 1.15)) * (1 + (sorte() - .5) * nodoso));
  t.tubo(pts, raios, longe ? 5 : 14, Math.max(1, Math.round(r * 5)), .6, nodoso * 1.3);
  const topo = pts[k], centro = V(topo.x, h + copa * achata * .62, topo.z), pontas = [];
  for (let g = 0; g < galhos; g++) { const a = g / galhos * T + sorte() * .8, alto = sorte(), d = V(Math.cos(a) * lado, .45 + alto * .8, Math.sin(a) * lado), b = curva(topo.clone().add(V(0, -.1 - sorte() * h * .22, 0)), d, copa * (.72 + sorte() * .3), longe ? 2 : 6, torto * 1.2, .02);
    if (!longe) t.tubo(b, b.map((_, i) => r * (.52 - .068 * i) * (.8 + sorte() * .3)), 7, 1, .6, .08);
    for (let q = 2; q < b.length; q++) { pontas.push([b[q], d]); if (longe) continue; for (let m = 0; m < 2; m++) { const a2 = a + (sorte() - .5) * 2.6, d2 = V(Math.cos(a2), (sorte() - .35) * .9, Math.sin(a2)), c = curva(b[q], d2, copa * (.26 + sorte() * .22), 3, torto, .03); t.tubo(c, c.map((_, i) => r * .13 * (1 - i * .24)), 4, 1, .6, 0); pontas.push([c[3], d2], [c[2], d2]); } } }
  for (let i = 0; i < n; i++) { let p, d;
    if (i < n * .5) { const [q, e] = pontas[i % pontas.length]; p = q.clone(); d = e.clone().multiplyScalar(.5).add(p.clone().sub(centro).normalize()).add(V(sorte() - .5, sorte() * .7 - .1, sorte() - .5)); }
    else { const a = sorte() * T, c = sorte() * 1.5 - .5, s = Math.sqrt(Math.max(0, 1 - c * c)), R = copa * (.5 + .36 * sorte() ** .6) * (.72 + .5 * ruido(a * 1.5 + h, c * 2 + 5)); p = V(centro.x + Math.cos(a) * s * R, centro.y + c * R * achata, centro.z + Math.sin(a) * s * R); d = p.clone().sub(centro).normalize().add(V((sorte() - .5) * 1.1, (sorte() - .3) * .8, (sorte() - .5) * 1.1)); }
    const limite = p.clone().sub(centro); limite.y /= achata; if (limite.length() > copa) p.sub(centro).multiplyScalar(copa / limite.length()).add(centro); ramo(f, p, d, tam * (.7 + sorte() * .55), cel, centro, copa * .95, .82 + sorte() * .32, .3, longe ? 1 : 2); }
  return [t.geo(), f.geo()];
}
function palmeira(longe) { // tronco anelado e folhas em arco, com as velhas pendendo
  const t = new Tec(), f = new Tec(), h = 8.2, k = longe ? 2 : 22, pts = []; for (let i = 0; i <= k; i++) { const s = i / k; pts.push(V(.9 * s * s, h * s - .3, .25 * Math.sin(s * 3))); }
  t.tubo(pts, pts.map((_, i) => (.24 - .06 * i / k + .14 * Math.exp(-i * 12 / k)) * (1 + (i % 2 ? .07 : -.04)) * (longe || i < k - 2 ? 1 : 1.35)), longe ? 5 : 10, 1, .5, .05); const c = pts[k], n = longe ? 13 : 38;
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + sorte() * .3, e = i / n, L = (3 + sorte() * .8) * (e > .82 ? .8 : 1), d = V(Math.cos(a), 0, Math.sin(a)), l = V(-d.z, 0, d.x), m = longe ? 3 : 7, w = .62, seco = e > .84 ? .6 : 1; let p = c.clone(), ang = 1.3 - 2.2 * e, o; const cai = 1.15 + sorte() * .5;
    for (let j = 0; j <= m; j++) { const s = j / m; for (const q of [-1, 0, 1]) { const P = p.clone().addScaledVector(l, q * w * (.8 + .2 * Math.cos(ang))).add(V(0, -Math.abs(q) * (.16 + s * .26), 0)), N = V(0, 1, 0).addScaledVector(l, q * .6).addScaledVector(d, .45).normalize(), id = f.v(P, N, (4 + s * 504) / 1024, 1 - (512 + 128 + q * 122) / 1024, (.5 + .55 * s) * seco); if (q == -1) { if (j) { const b = o; f.i.push(b, id, b + 1, b + 1, id, id + 1, b + 1, id + 1, b + 2, b + 2, id + 1, id + 2); } o = id; } } p = p.clone().addScaledVector(d, Math.cos(ang) * L / m).add(V(0, Math.sin(ang) * L / m, 0)); ang -= cai / m * (.5 + s); } }
  return [t.geo(), f.geo()]; }
function cipreste(longe) { const t = new Tec(), f = new Tec(); t.tubo([V(0, -.3, 0), V(.02, .5, 0), V(0, 1.4, .03)], [.24, .17, .14], 8); const n = longe ? 26 : 210; for (let i = 0; i < n; i++) { const s = ((i + .5) / n) ** .9, y = .45 + s * 7.9, R = .92 * Math.sin(Math.PI * (.14 + s * .86)) ** .75 * (.82 + .36 * ruido(i * 2.4, s * 9)), a = i * 2.39996; ramo(f, V(Math.cos(a) * R * .35, y, Math.sin(a) * R * .35), V(Math.cos(a) * .42, 1, Math.sin(a) * .42), (longe ? 2.1 : 1.1) * (.75 + sorte() * .5), CIPRESTE, V(0, y + .1, 0), .8, .8 + sorte() * .35, -.05, 1); } return [t.geo(), f.geo()]; }
function moita(cel, n, tam, h) { const f = new Tec(); for (let i = 0; i < n; i++) { const a = i * 2.4 + sorte(), e = .25 + sorte() * .95; ramo(f, V(Math.cos(a) * tam * .1, -.06, Math.sin(a) * tam * .1), V(Math.cos(a) * e, .9, Math.sin(a) * e), h * (.75 + sorte() * .5), cel, V(0, -.1, 0), tam * .75, .8 + sorte() * .35, .22); } return f.geo(); }
function tufo(cel, lar, n = 2) { const f = new Tec(); for (let i = 0; i < n; i++) { const o = f.p.length / 3; f.folha(V(0, lar * .47, 0), lar, cel, V(0, -2, 0), V(0, i * Math.PI / n + .3, 0), 1, .1); for (let k = 0; k < 4; k++) { f.n.splice((o + k) * 3, 3, 0, 1, 0); if (k < 2) for (let q = 0; q < 3; q++) f.c[(o + k) * 3 + q] = .55; } } return f.geo(); }
function ovelha(pasta) { // corpo de lã irregular, cabeça e pernas escuras
  const P = [], N = [], C = [], I = [], bola = (x, y, z, a, b, c, cor, ru, n = 12, rz = 0) => { const g = new THREE.SphereGeometry(1, n, Math.round(n * .7)), p = g.attributes.position, q = V(), o = P.length / 3, e = new THREE.Euler(0, 0, rz), w = new THREE.Color(cor); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const r = 1 + (ruido(q.x * 5 + 9 + x, q.y * 5 + q.z * 6 + 9) - .5) * ru; const nn = q.clone().applyEuler(e), k = .62 + .38 * Math.min(1, Math.max(0, (q.y + .9))); q.multiplyScalar(r).multiply(V(a, b, c)).applyEuler(e).add(V(x, y, z)); P.push(q.x, q.y, q.z); N.push(nn.x, nn.y, nn.z); C.push(w.r * k, w.g * k, w.b * k); } for (const i of g.index.array) I.push(i + o); };
  const la = '#d9ccb2', esc = '#4a382a'; bola(0, .62, 0, .52, .3, .27, la, .42, 20); bola(-.42, .6, 0, .2, .26, .22, la, .4, 12); bola(.44, .72, 0, .2, .22, .18, la, .4, 12); const [hx, hy, a] = pasta ? [.72, .34, -.95] : [.72, .9, -.35]; bola(.6, pasta ? .55 : .82, 0, .16, .15, .12, la, .3, 10, a); bola(hx, hy, 0, .17, .095, .085, esc, .05, 12, a); for (const s of [-1, 1]) { bola(hx - .1, hy + .07, s * .13, .035, .025, .08, esc, 0, 6); for (const x of [-.34, .34]) bola(x, .22, s * .14, .04, .25, .04, esc, 0, 7); } bola(-.64, .5, 0, .12, .18, .1, la, .3, 8);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }

export function criarNatureza(tex, leve) {
  semear(4321); const casca = Fosco({ map: tex('casca'), normalMap: tex('casca_n', false), roughness: .95, vertexColors: true, color: new THREE.Color(1.75, 1.95, 2.05) }), cp = Fosco({ map: tex('casca_palmeira'), normalMap: tex('casca_palmeira_n', false), roughness: .95, vertexColors: true });
  // folhas: a luz atravessa quando o sol está por trás, e o recorte não some com a distância
  const fol = Fosco({ map: tex('arvores'), alphaTest: .42, side: THREE.DoubleSide, roughness: .78, vertexColors: true });
  const balanca = (m, amp, chave, passa = .55, corte = ['.14', '.5']) => {
    m.onBeforeCompile = s => {
      s.uniforms.uV = vento; s.vertexShader = 'uniform float uV;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec4 w0=instanceMatrix*vec4(position,1.);transformed.xz+=${amp}*vec2(sin(uV*1.6+w0.x*.5+w0.z*.3),cos(uV*1.3+w0.z*.6));\n#endif`);
      s.fragmentShader = s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
        .replace('#include <alphatest_fragment>', `{ vec2 tx=vMapUv*vec2(textureSize(map,0)); float nv=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx))))); diffuseColor.a*=1.+nv*.32; vec3 pl=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); diffuseColor.a*=smoothstep(${corte[0]},${corte[1]},abs(dot(pl,normalize(vViewPosition)))); }\n#include <alphatest_fragment>`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{ float tras=max(0.,dot(-normal,directionalLights[0].direction)), olho=pow(max(0.,dot(-geometryViewDir,directionalLights[0].direction)),3.); reflectedLight.directDiffuse+=BRDF_Lambert(diffuseColor.rgb*vec3(1.15,1.2,.55))*directionalLights[0].color*(tras*.5+olho*.6+.12)*${passa}*vColor.r; }\n#endif`);
    }; m.customProgramCacheKey = () => chave; }; fol.color.setRGB(1.3, 1.28, 1.15); balanca(fol, '.018*position.y', 'folha');
  const ervas = fol.clone(); ervas.color.set('#fff'); ervas.map = tex('folhas'); balanca(ervas, '.09*max(0.,position.y)', 'erva', .12, ['-1.', '-.5']);
  const la = Fosco({ vertexColors: true, roughness: 1 });
  const ol = { h: 1.5, r: .36, galhos: 6, copa: 2.15, achata: .78, cel: OLIVA, torto: .55, nodoso: .34 }, fi = { h: 2, r: .72, galhos: 8, copa: 5.2, achata: .62, cel: FIGO, torto: .32, lado: 1.15, nodoso: .2 };
  const E = { oliveira: [arvore({ ...ol, n: 380, tam: 1.02 }), arvore({ ...ol, n: 90, tam: 1.75, longe: 1 }), casca], sicomoro: [arvore({ ...fi, n: 760, tam: 1.7 }), arvore({ ...fi, n: 170, tam: 3, longe: 1 }), casca], palmeira: [palmeira(0), palmeira(1), cp], cipreste: [cipreste(0), cipreste(1), casca] };
  const grupo = new THREE.Group(), itens = {}, malhas = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0), S = V(), O = V();
  const por = (k, x, z, s = 1, y = altura(x, z), cor) => { (itens[k] ??= []).push({ x, z, s, y, r: sorte() * T, cor }); };
  const novo = (g, m, n, som) => { const q = new THREE.InstancedMesh(g, m, n); q.castShadow = som; q.receiveShadow = true; q.frustumCulled = false; q.count = 0; grupo.add(q); return q; };
  function fechar() {
    for (const k in E) { const l = itens[k] || []; if (!l.length) continue; const np = leve ? 14 : 34; malhas[k] = [0, 1].map(d => [novo(E[k][d][0], E[k][2], d ? l.length : np, !d), novo(E[k][d][1], fol, d ? l.length : np, !d)]); malhas[k][0].forEach((q, i) => q.userData.magra = () => E[k][1][i]); }
    const fixos = { moita: [moita(ARBUSTO, 11, .95, 1), fol], mato: [moita(MATO, 5, .5, .5), fol], junco: [tufo(JUNCO, 1.9, 3), ervas], pedra: [rochaGeo(6, leve ? 1 : 2), materialRocha(tex)], trigo: [tufo(TRIGO, 1.15, 2), ervas], ovelha: [ovelha(0), la], pasta: [ovelha(1), la] };
    for (const k in fixos) { const l = itens[k]; if (!l) continue; // separa em blocos para o recorte pela câmera funcionar
      const bl = {}; for (const i of l) (bl[Math.floor(i.x / 60) + ',' + Math.floor(i.z / 60)] ??= []).push(i); for (const b of Object.values(bl)) { const m = novo(...fixos[k], b.length, !/trigo|junco/.test(k)); b.forEach((i, n) => { m.setMatrixAt(n, matriz(i)); if (k == 'pedra') m.setColorAt(n, new THREE.Color(i.cor || '#d9c9a8')); }); m.count = b.length; m.frustumCulled = true; m.computeBoundingSphere(); m.userData.ver = /trigo/.test(k) ? 75 : /mato/.test(k) ? (leve ? 40 : 60) : /pedra|moita|junco/.test(k) ? (leve ? 75 : 120) : 150; } }
  }
  const matriz = i => M.compose(O.set(i.x, i.y, i.z), Q.setFromAxisAngle(Y, i.r), S.setScalar(i.s)); let ux = 1e9, uz = 1e9;
  // chamada a cada quadro: refaz as listas só quando o jogador andou o bastante
  function atualizar(x, z) {
    for (const m of grupo.children) if (m.userData.ver) m.visible = Math.hypot(m.boundingSphere.center.x - x, m.boundingSphere.center.z - z) - m.boundingSphere.radius < m.userData.ver;
    if (Math.hypot(x - ux, z - uz) > 5) { ux = x; uz = z; for (const k in malhas) { const c = [0, 0], l = itens[k]; for (const i of l) i.d = (i.x - x) ** 2 + (i.z - z) ** 2; l.sort((a, b) => a.d - b.d); const lim = ((k == 'sicomoro' ? 42 : 32) * (leve ? .7 : 1)) ** 2, mx = malhas[k][0][0].instanceMatrix.count; for (const i of l) { const d = i.d < lim && c[0] < mx ? 0 : 1; if (d && i.d > 230 ** 2) continue; matriz(i); for (const q of malhas[k][d]) q.setMatrixAt(c[d], M); c[d]++; } malhas[k].forEach((par, d) => par.forEach(q => { q.count = c[d]; q.instanceMatrix.needsUpdate = true; })); } }
  }
  return { grupo, por, fechar, atualizar };
}
