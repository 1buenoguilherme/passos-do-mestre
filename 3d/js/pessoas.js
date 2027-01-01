// Pessoas: malha com esqueleto lida de .json com os dados em base64, roupas coloridas por parte e animação calculada quadro a quadro.
import * as THREE from 'three';
import { Fosco } from './modo.js';
const PASTA = 'recursos/pessoas/';
const modelos = new Map();
const TIPOS = {  '<f4': Float32Array, '<i2': Int16Array, i1: Int8Array, u1: Uint8Array, '<u2': Uint16Array };

// Junta os vértices que caem na mesma casa de uma grade e descarta os triângulos que somem: mesma malha, menos triângulos
function enxuga(geo, cel) {
  const p = geo.attributes.position, c = geo.attributes.cor, o = geo.attributes.pano, casa = new Map(), ix = [], g = new THREE.BufferGeometry();
  const rep = i => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v / cel)).join() + ',' + Math.round(c.getY(i) * 10) + ',' + (o ? Math.round(o.getZ(i) * 10) : 0); if (!casa.has(k)) casa.set(k, i); return casa.get(k); };
  for (let t = 0; t < geo.index.count; t += 3) { const [a, b, d] = [0, 1, 2].map(k => rep(geo.index.getX(t + k))); if (a != b && b != d && a != d) ix.push(a, b, d); }
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1)); g.boundingSphere = geo.boundingSphere; return g;
}

export function carregarModelo(nome, carregador) {
  if (!modelos.has(nome)) modelos.set(nome, (async () => {
    dobra.value ??= Object.assign(carregador.load('recursos/texturas/dobra.webp'), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 2 });
    const [b, pele, pelos] = await Promise.all([
      fetch(PASTA + nome + '.json').then(r => { if (!r.ok) throw Error(nome); return r.json(); }).then(l => { const t = atob(l.join('')), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; }),
      carregador.loadAsync(PASTA + nome + '_pele.jpg'), carregador.loadAsync(PASTA + nome + '_pelos.webp')]);
    for (const t of [pele, pelos]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; }
    const n = new DataView(b).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), ini = 4 + n;
    const ler = ([o, q], tipo) => new TIPOS[tipo](b, ini + o, q);
    const niveis = info.niveis.map(nv => Object.fromEntries(Object.entries(nv).map(([g, d]) => {
      const geo = new THREE.BufferGeometry(), pos = new Float32Array(ler(d.pos, '<i2')).map(v => v / 16000);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(ler(d.nor, 'i1'), 3, true));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ler(d.uv, '<i2')).map(v => v / 4096), 2));
      geo.setAttribute('cor', new THREE.BufferAttribute(ler(d.cor, 'u1'), 2, true));
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(ler(d.oss, 'u1'), 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(ler(d.pes, 'u1'), 4, true));
      for (const k of ['pano', 'pis', 'boc']) if (d[k]) geo.setAttribute(k, new THREE.BufferAttribute(ler(d[k], k == 'pano' ? 'u1' : 'i1'), 4, true));
      geo.setIndex(new THREE.BufferAttribute(ler(d.idx, '<u2'), 1));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.5);
      return [g, geo];
    })));
    niveis.push(Object.fromEntries(Object.entries(niveis[1]).map(([g, geo]) => [g, enxuga(geo, g == 'pelos' ? .034 : .05)]))); // terceiro nível: para longe e para as sombras
    return { nome, info, niveis, pele, pelos, sentados: {} };
  })());
  return modelos.get(nome);
}

// O atributo "cor" traz: x = sombra de contato (oclusão), y = parte da roupa (0 túnica, 1 manto, 2 véu, 3 cinto, 4 sandália, 5 borla)
// O atributo "pano" traz: x = prega (0 a 1), y = altura no pano (0 em cima, 1 na barra), z = tipo (1 saia, 2 manto ou véu, 3 e 4 mangas)
// O pano não tem ossos próprios: cada vértice é empurrado para fora das pernas e dos braços, na direção em que já estava.
// As funções abaixo existem duas vezes, em GLSL (quem anda) e em JS (pernas dobradas e multidões); mantenha as duas iguais.
const PANO_GLSL = `
uniform vec3 uPerna[6];uniform vec3 uBraco[6];uniform vec2 uAbre;uniform vec3 uBal;uniform float uT;uniform float uFixo;uniform vec4 uMed;uniform float uCai;attribute vec4 pano;attribute vec2 orig;
vec3 secao(vec3 A,vec3 B,vec3 C,float y){float s;if(y>B.y){s=clamp((A.y-y)/max(A.y-B.y,.03),0.,1.);return vec3(mix(A.xz,B.xz,s),mix(.088,.064,s));}s=clamp((B.y-y)/max(B.y-C.y,.03),0.,1.);return vec3(mix(B.xz,C.xz,s),mix(.064,.05,s));}
float sai(vec2 o,vec2 d,float R){float b=dot(o,d),k=R*R-dot(o,o)+b*b;return k>0.?b+sqrt(k):0.;}
float smax(float a,float b,float k){return .5*(a+b+sqrt((a-b)*(a-b)+k*k));}
float bracoSai(vec3 A,vec3 B,vec2 e,vec2 d,float y,float R){float s=clamp((A.y-y)/(abs(A.y-B.y)<.02?.02:A.y-B.y),0.,1.);vec3 q=mix(A,B,s);R=min(R,mix(R>.1*uMed.x?R:.080*uMed.x,R,s*2.));float h=y-q.y,k=R*R-h*h;return k>0.?sai(q.xz-e,d,sqrt(k)):0.;}
void vestir(inout vec3 P,inout vec3 N,mat4 M,float parte){
 float tipo=floor(pano.z*10.+.5),t=pano.y,f=pano.x*2.-1.,S=uMed.x;
 if(uFixo>.5&&(tipo==1.||tipo==2.&&parte<1.5||parte>4.5))return;
 if(tipo==2.){vec2 g=(P.xz-vec2(0.,uMed.y))/vec2(.30,.21);float a=atan(g.x,g.y),s=a<0.?-1.:1.,A=s>0.?uAbre.x:uAbre.y;a=abs(a);
  float n=A+(a-.62)/(3.1416-.62)*(3.1416-A);n=mix(a,n,step(.62,A)*smoothstep(.0,.16,t));float da=s*(n-a),cs=cos(da),sn=sin(da);g=vec2(g.x*cs+g.y*sn,g.y*cs-g.x*sn)*vec2(.30,.21);P.xz=g+vec2(0.,uMed.y);N.xz=vec2(N.x*cs+N.z*sn,N.z*cs-N.x*sn);}
 float ts=smoothstep(.03,.4,pow(clamp((uMed.z-P.y)/(uMed.z-uMed.w),0.,1.),1.11));vec3 e=(M*vec4(0.,P.y,uMed.y,1.)).xyz;P=(M*vec4(P,1.)).xyz;N=normalize(mat3(M)*N);
 if(tipo==3.||tipo==4.){int i=tipo==3.?0:3;vec3 v=normalize(uBraco[i+2]-uBraco[i+1]);P.y-=max(0.,-N.y)*(1.-v.y*v.y)*smoothstep(.45,1.,t)*uCai*S;return;}
 if(tipo<.5||t<=0.)return;
 vec2 d=P.xz-e.xz;float r0=length(d),r,w;vec2 u=d/max(r0,1e-4);vec2 n2=u;
 vec3 l=secao(uPerna[0],uPerna[1],uPerna[2],P.y),q=secao(uPerna[3],uPerna[4],uPerna[5],P.y);
 if(tipo==1.){
  vec2 h=(l.xy-q.xy)*.5,m=(l.xy+q.xy)*.5;float L=length(h);vec2 a=h/max(L,1e-4);float R=(l.z+q.z)*.5*S+(.020+.016*f*t)*S,c=dot(u,a),v=abs(u.x*a.y-u.y*a.x),rs;
  if(R*abs(c)<=L*v){rs=R/max(v,1e-4);n2=normalize(u-a*c);}else{float g=sign(c);rs=L*abs(c)+sqrt(max(R*R-L*L*v*v,0.));n2=normalize(u*rs-a*g*L);}
  float k=smoothstep(.03,.4,t),puxa=clamp((L-.10*S)/(.35*S),0.,1.)*.34;r=mix(r0,smax(r0*(1.-puxa*k*abs(u.x)),rs,.02),k);w=k*smoothstep(-.03,.03,rs-r0*(1.-puxa));
  P.xz=mix(e.xz,m,k*.9)+u*r;P.y+=max(0.,L-.16*S)*.22*t*t;
 }else{
  if(parte!=2.){vec2 m=((l.xy+q.xy)*.5-e.xz)*ts*.9;P.xz+=m;e.xz+=m;}float R=.064*S,y=P.y;r=r0;float a=0.;if(parte<1.5)for(int i=0;i<5;i++){vec3 c=mix(l,q,float(i)*.25);a=max(a,sai(c.xy-e.xz,u,c.z*S+R));}
  float b=max(max(bracoSai(uBraco[0],uBraco[1],e.xz,u,y,.094*S),bracoSai(uBraco[1],mix(uBraco[1],uBraco[2],.6),e.xz,u,y,.108*S)),max(bracoSai(uBraco[3],uBraco[4],e.xz,u,y,.094*S),bracoSai(uBraco[4],mix(uBraco[4],uBraco[5],.6),e.xz,u,y,.108*S)));
  b=min(b,r0+.22*S);a=max(a,b)+.010*f*S;w=smoothstep(-.02,.04,a-r0);r=mix(r0,smax(r0,a,.02),smoothstep(0.,.12,t));P.xz=e.xz+u*r;
 }
 float an=atan(u.x,u.y);P.xz+=u*sin(an*6.-uT*6.+t*5.)*t*t*uBal.z*.011*S+uBal.xy*t*t*(tipo==2.?1.5:.7);P.y=max(P.y,.012);
 N=normalize(N+vec3(n2.x-u.x,0.,n2.y-u.y)*w);
}
`;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lim = (v, a, b) => Math.max(a, Math.min(b, v)), deg = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mi = (a, b, t) => a + (b - a) * t;
function secao(A, B, C, y) { let s; if (y > B.y) { s = lim((A.y - y) / Math.max(A.y - B.y, .03), 0, 1); return [mi(A.x, B.x, s), mi(A.z, B.z, s), mi(.088, .064, s)]; } s = lim((B.y - y) / Math.max(B.y - C.y, .03), 0, 1); return [mi(B.x, C.x, s), mi(B.z, C.z, s), mi(.064, .05, s)]; }
const sai = (ox, oz, ux, uz, R) => { const b = ox * ux + oz * uz, k = R * R - ox * ox - oz * oz + b * b; return k > 0 ? b + Math.sqrt(k) : 0; }, smax = (a, b, k) => .5 * (a + b + Math.hypot(a - b, k));
function bracoSai(A, B, c, ex, ez, ux, uz, y, R, R0 = R) { const D = (A.y - B.y) * 1, s = lim((A.y - y) / (Math.abs(D) < .02 ? .02 : D), 0, 1) * c, x = mi(A.x, B.x, s), h = y - mi(A.y, B.y, s), z = mi(A.z, B.z, s); R = mi(R0, R, Math.min(1, s / c * 2)); const k = R * R - h * h; return k > 0 ? sai(x - ex, z - ez, ux, uz, Math.sqrt(k)) : 0; }
// Versão em JS de vestir(), para um vértice. P e N são Vector3 alterados no lugar; M é a matriz dos ossos.
const _e = V3(), _v = V3(), _n3 = new THREE.Matrix3();
function vestir(P, N, M, parte, pn, j, med) {
  const tipo = Math.round(pn[2] * 10), t = pn[1], f = pn[0] * 2 - 1, [S, cz] = med;
  if (tipo == 2) { const g = P.x / .3, h = (P.z - cz) / .21; let a = Math.atan2(g, h); const s = a < 0 ? -1 : 1, A = s > 0 ? j.abre[0] : j.abre[1]; a = Math.abs(a); if (A >= .62) { const n = mi(a, A + (a - .62) / (Math.PI - .62) * (Math.PI - A), deg(0, .16, t)), da = s * (n - a), c = Math.cos(da), q = Math.sin(da); P.x = (g * c + h * q) * .3; P.z = (h * c - g * q) * .21 + cz; N.set(N.x * c + N.z * q, N.y, N.z * c - N.x * q); } }
  const ts = deg(.03, .4, lim((med[2] - P.y) / (med[2] - med[3]), 0, 1) ** 1.11), e = _e.set(0, P.y, cz).applyMatrix4(M); P.applyMatrix4(M); N.applyMatrix3(_n3.setFromMatrix4(M)).normalize();
  if (tipo == 3 || tipo == 4) { const i = tipo == 3 ? 0 : 3; _v.copy(j.braco[i + 2]).sub(j.braco[i + 1]).normalize(); P.y -= Math.max(0, -N.y) * (1 - _v.y ** 2) * deg(.45, 1, t) * j.cai * S; return; }
  if (!tipo || t <= 0) return;
  let ux = P.x - e.x, uz = P.z - e.z; const r0 = Math.hypot(ux, uz) || 1e-4; ux /= r0; uz /= r0; let r, w, nx = ux, nz = uz; const l = secao(j.perna[0], j.perna[1], j.perna[2], P.y), q = secao(j.perna[3], j.perna[4], j.perna[5], P.y);
  if (tipo == 1) {
    const hx = (l[0] - q[0]) / 2, hz = (l[1] - q[1]) / 2, L = Math.hypot(hx, hz), ax = hx / (L || 1), az = hz / (L || 1), R = (l[2] + q[2]) / 2 * S + (.02 + .016 * f * t) * S, c = ux * ax + uz * az, v = Math.abs(ux * az - uz * ax); let rs;
    if (R * Math.abs(c) <= L * v) { rs = R / Math.max(v, 1e-4); nx = ux - ax * c; nz = uz - az * c; } else { const g = Math.sign(c); rs = L * Math.abs(c) + Math.sqrt(Math.max(R * R - L * L * v * v, 0)); nx = ux * rs - ax * g * L; nz = uz * rs - az * g * L; } const m = Math.hypot(nx, nz) || 1; nx /= m; nz /= m;
    const k = deg(.03, .4, t), p = lim((L - .094 * S) / (.35 * S), 0, 1) * .34; r = mi(r0, smax(r0 * (1 - p * k * Math.abs(ux)), rs, .02), k); w = k * deg(-.03, .03, rs - r0 * (1 - p)); P.x = mi(e.x, (l[0] + q[0]) / 2, k * .9) + ux * r; P.z = mi(e.z, (l[1] + q[1]) / 2, k * .9) + uz * r; P.y += Math.max(0, L - .16 * S) * .22 * t * t;
  } else {
    if (parte != 2) { const mx = ((l[0] + q[0]) / 2 - e.x) * ts * .9, mz = ((l[1] + q[1]) / 2 - e.z) * ts * .9; P.x += mx; P.z += mz; e.x += mx; e.z += mz; }
    let a = 0, b = 0; if (parte != 2) for (let i = 0; i < 5; i++) a = Math.max(a, sai(mi(l[0], q[0], i / 4) - e.x, mi(l[1], q[1], i / 4) - e.z, ux, uz, (mi(l[2], q[2], i / 4) + .064) * S)); const B = j.braco; for (const i of [0, 3]) b = Math.max(b, bracoSai(B[i], B[i + 1], 1, e.x, e.z, ux, uz, P.y, .094 * S, .08 * S), bracoSai(B[i + 1], B[i + 2], .6, e.x, e.z, ux, uz, P.y, .108 * S));
    b = Math.min(b, r0 + .22 * S); a = Math.max(a, b) + .01 * f * S; w = deg(-.02, .04, a - r0); r = mi(r0, smax(r0, a, .02), deg(0, .12, t)); P.x = e.x + ux * r; P.z = e.z + uz * r;
  }
  P.y = Math.max(P.y, .012); N.x += (nx - ux) * w; N.z += (nz - uz) * w; N.normalize();
}
// Pernas dobradas: a saia vira um pano estendido sobre as coxas e os joelhos, que cai até o chão.
const SENTADOS = /sentado|comer|remendar|banco|moer/;
function topo(x, z, caps) { let y = -9; for (const [A, B, R] of caps) { const dx = B.x - A.x, dz = B.z - A.z, L = dx * dx + dz * dz, s = L < 1e-6 ? 0 : lim(((x - A.x) * dx + (z - A.z) * dz) / L, 0, 1), d = Math.hypot(x - A.x - dx * s, z - A.z - dz * s); const h = d < R * .7 ? Math.sqrt(R * R - d * d) : R * .714 - (d - R * .7) * 1.15; y = Math.max(y, mi(A.y, B.y, s) + h); } return y; }
function panoSentado(p, geo) {
  const g = geo.clone(), og = new Float32Array(geo.attributes.position.count * 2); for (let i = 0; i < og.length / 2; i++) { og[i * 2] = geo.attributes.position.getX(i); og[i * 2 + 1] = geo.attributes.position.getY(i); } g.setAttribute('orig', new THREE.BufferAttribute(og, 2)); const a = g.attributes, n = a.position.count, [S, cz, WA, HEM] = p.med, j = p.juntas(), M = p.matrizes(), bones = p.nomes, pel = M[bones.indexOf('pelvis')], P = V3(), N = V3(), Mx = new THREE.Matrix4(), E = Mx.elements;
  const J = j.perna, caps = [[J[0], J[1], .098 * S], [J[1], J[2], .078 * S], [J[3], J[4], .098 * S], [J[4], J[5], .078 * S]]; for (const s of 'lr') { const f = p.ponta(s); caps.push([J[s == 'l' ? 2 : 5], f, .06 * S]); }
  const c = V3(0, WA, cz).applyMatrix4(pel), LT = WA - HEM, alc = []; // alcance do colo em cada direção
  for (let i = 0; i < 72; i++) { const b = i / 72 * 2 * Math.PI - Math.PI, ux = Math.sin(b), uz = Math.cos(b); let m = .15 * S; for (const [A, B, R] of caps) for (let k = 0; k <= 6; k++) m = Math.max(m, sai(mi(A.x, B.x, k / 6) - c.x, mi(A.z, B.z, k / 6) - c.z, ux, uz, R + .012)); alc.push(m); }
  const sv = (v, k) => v.map((_, i) => { let s = 0, w = 0; for (let d = -k; d <= k; d++) { const q = 1 + k - Math.abs(d); s += v[(i + d + 72) % 72] * q; w += q; } return s / w; }), A1 = sv(alc.map((v, i) => Math.max(v, alc[(i + 1) % 72] * .93, alc[(i + 71) % 72] * .93)), 3), alcance = b => { const q = (b + Math.PI) / 2 / Math.PI * 72, i = Math.floor(q), f = q - i; return mi(A1[(i + 72) % 72], A1[(i + 73) % 72], f); };
  const cur = {}; const curva = (b, rb) => { const k = Math.round(b * 40); if (cur[k]) return cur[k]; const ux = Math.sin(b), uz = Math.cos(b), R = alcance(b), pts = [[rb, c.y - .01]]; let y = c.y - .01; // do cinto até o alcance, depois para baixo
    for (let i = 1; i <= 24; i++) { const r = mi(rb, R, i / 24), h = Math.max(topo(c.x + ux * r, c.z + uz * r, caps) + .012, .014); y = Math.max(h, y - (R - rb) / 24 * 2.6 - .004); pts.push([r, y]); } for (let i = 0; i < 4; i++) for (let q = 2; q < pts.length - 1; q++) pts[q][1] = Math.max(pts[q][1], (pts[q - 1][1] + pts[q + 1][1]) / 2);
    for (let i = 1; i <= 14; i++) { const h = y - i * .045 * S; if (h < .016) { pts.push([R + .02, .014]); for (let q = 1; q < 7; q++) pts.push([R + .02 + q * .014, .013]); break; } pts.push([R + .012 * Math.min(i, 2), h]); } let L = 0; pts[0][2] = 0; for (let i = 1; i < pts.length; i++) pts[i][2] = L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return cur[k] = pts; };
  const em = (pts, l) => { let i = 1; while (i < pts.length - 1 && pts[i][2] < l) i++; const u = pts[i - 1], v = pts[i], f = lim((l - u[2]) / (v[2] - u[2] || 1), 0, 1); return [mi(u[0], v[0], f), mi(u[1], v[1], f)]; };
  const saia = new Set(), W = a.skinWeight, I = a.skinIndex;
  for (let i = 0; i < n; i++) {
    const tipo = Math.round(a.pano.getZ(i) * 10), parte = Math.round(a.cor.getY(i) * 10), t = a.pano.getY(i), f = a.pano.getX(i) * 2 - 1; if (!(tipo == 1 || tipo == 2 && parte < 2 || parte == 5)) continue;
    P.fromBufferAttribute(a.position, i); N.fromBufferAttribute(a.normal, i);
    if (tipo == 1) { const y0 = P.y; P.applyMatrix4(pel); const b = Math.atan2(P.x - c.x, P.z - c.z); const rb = Math.min(Math.hypot(P.x - c.x, P.z - c.z), .2 * S), l = Math.max(0, WA - y0), q = em(curva(b, Math.min(.165 * S, alcance(b) * .9)), l * (p.solto == 'banco' ? .84 : 1.06)), g2 = f * .013 * deg(.1, .5, t) * S; const k = deg(0, .1, t); P.x = mi(P.x, c.x + Math.sin(b) * (q[0] + g2 * .6), k); P.z = mi(P.z, c.z + Math.cos(b) * (q[0] + g2 * .6), k); P.y = mi(P.y, Math.max(q[1] + Math.abs(g2) * .7, .013), k); saia.add(i); }
    else { E.fill(0); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w) { const m = M[I.getComponent(i, k)].elements; for (let z = 0; z < 16; z++) E[z] += m[z] * w; } } vestir(P, N, Mx, 1, [a.pano.getX(i), t, .2], j, p.med); const h = topo(P.x, P.z, caps) + .035; if (P.y < h && P.y > .0) P.y = Math.max(P.y, Math.min(h, c.y + .2)); let y = P.y; if (y < .03) { const ux = P.x - c.x, uz = P.z - c.z, r = Math.hypot(ux, uz) || 1, ex = Math.max(0, t - .55) * .35 * S; P.x += ux / r * ex; P.z += uz / r * ex; P.y = .018 + Math.abs(f) * .022; } }
    a.position.setXYZ(i, P.x, P.y, P.z); a.normal.setXYZ(i, N.x, N.y, N.z); saia.add(i);
  }
  // normais novas só para o pano que mudou
  const nn = new Float32Array(n * 3), id = g.index.array, A = V3(), B = V3(), C = V3(); for (let i = 0; i < id.length; i += 3) { if (!saia.has(id[i]) || !saia.has(id[i + 1]) || !saia.has(id[i + 2])) continue; A.fromBufferAttribute(a.position, id[i]); B.fromBufferAttribute(a.position, id[i + 1]).sub(A); C.fromBufferAttribute(a.position, id[i + 2]).sub(A); B.cross(C); for (let k = 0; k < 3; k++) { const q = id[i + k] * 3; nn[q] += B.x; nn[q + 1] += B.y; nn[q + 2] += B.z; } }
  const solda = new Map(); for (const i of saia) { const k = [0, 1, 2].map(z => Math.round(a.position.getComponent(i, z) * 2000)).join(); const s = solda.get(k); if (s) { s.push(i); } else solda.set(k, [i]); }
  for (const l of solda.values()) { A.set(0, 0, 0); for (const i of l) { A.x += nn[i * 3]; A.y += nn[i * 3 + 1]; A.z += nn[i * 3 + 2]; } A.normalize(); for (const i of l) a.normal.setXYZ(i, A.x, A.y, A.z); }
  return g;
}
const PELE_GLSL = `attribute vec4 pis;attribute vec4 boc;uniform vec2 uExp;uniform vec4 uRosto;uniform vec4 uCab;
vec3 rosto(vec3 p){float k=smoothstep(uCab.w-.05,uCab.w+.01,p.y),q=uCab.y-p.y,m=exp(-dot((p-uCab.xyz)*vec3(1.1,.8,1.),(p-uCab.xyz)*vec3(1.1,.8,1.))/.0009);p.x*=1.+k*(uRosto.x+uRosto.y*smoothstep(-.01,.06,q));p.z+=uRosto.z*m;p.y+=k*q*-uRosto.w;return p;}
`;
function comCor(mat, chave, uniformes, trecho, extra = '') {
  const roupa = chave.startsWith('roupa') || chave.startsWith('sombra'), rosto = /^(pele|pelos)1/.test(chave), sombra = chave.startsWith('sombra');
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniformes);
    let v = (sombra ? 'attribute vec2 cor;\n' : 'attribute vec2 cor;varying vec2 vCor;varying vec3 vPos0;varying vec2 vUvT;varying vec2 vPrega;\n') + (roupa ? PANO_GLSL : rosto ? PELE_GLSL : '') + s.vertexShader;
    const osso = 'mat4 mO=bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix;vec3 gP=position,gN=normal;vestir(gP,gN,mO,floor(cor.y*10.+.5));\n';
    if (roupa && !sombra) v = v.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_NORMALMAP\nvNormalMapUv=uv*5.;\n#endif').replace('#include <skinnormal_vertex>', osso + 'objectNormal=gN;').replace('#include <skinning_vertex>', 'transformed=gP;');
    if (sombra) v = v.replace('#include <skinning_vertex>', osso + 'transformed=gP;');
    if (rosto) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=rosto(transformed+(pis.xyz*uExp.x+boc.xyz*uExp.y)*.03);');
    if (!sombra) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCor=cor;vUvT=uv;vPos0=' + (roupa ? 'uFixo>.5&&(pano.z>.05&&pano.z<.15)?vec3(orig,0.):position;' : 'position;'));
    if (roupa && !sombra) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPrega=vec2(pano.x,(pano.z>.05&&pano.z<.25&&cor.y<.15)?smoothstep(0.,.25,pano.y):0.);');
    s.vertexShader = v; if (sombra) return;
    s.fragmentShader = 'varying vec2 vPrega;varying vec2 vCor;varying vec3 vPos0;varying vec2 vUvT;uniform vec3 uPartes[6];uniform vec3 uFaixa;uniform vec3 uTom;uniform sampler2D uDobra;uniform vec2 uOlho;\n' +
      s.fragmentShader.replace('#include <map_fragment>', (chave.startsWith('pelos') ? '#ifdef USE_MAP\nvec2 uvO=vMapUv;if(uvO.x>.25&&uvO.x<.5&&uvO.y<.25)uvO+=uOlho;vec4 sampledDiffuseColor=texture2D(map,uvO);diffuseColor*=sampledDiffuseColor;\n#endif' : '#include <map_fragment>') + '\n' + trecho).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + extra).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (chave == 'pelos1' ? 'if(vUvT.x>.25&&vUvT.x<.5&&vUvT.y<.25)roughnessFactor=.13;' : ''));
  };
  mat.customProgramCacheKey = () => chave;
  return mat;
}
const TRECHO_PELE = 'diffuseColor.rgb*=uTom*mix(vec3(.42,.34,.30),vec3(1.),vCor.x);', TRECHO_PELOS = 'diffuseColor.rgb*=mix(.38,1.,vCor.x);';
const fixo = (tipo, parte) => tipo == 1 || tipo == 2 && parte < 2 || parte == 5;
const TRECHO_ROUPA = `int parte=int(vCor.y*10.+.5);vec3 pano=uPartes[0];
if(parte==1)pano=uPartes[1];else if(parte==2)pano=uPartes[2];else if(parte==3)pano=uPartes[3];else if(parte==4)pano=uPartes[4];else if(parte==5)pano=uPartes[5];
vec3 tr=parte>3?vec3(.5):texture2D(uDobra,vUvT*vec2(1.6,1.1)).rgb,fio=parte>3?vec3(.5):texture2D(uDobra,vUvT*vec2(9.,7.)).rgb;
if(parte==0){float f=smoothstep(.0095,.0075,abs(abs(vPos0.x)-.098));pano=mix(pano,uFaixa,f*.8);}
float sujo=smoothstep(.55,.05,vPos0.y)*(.18+.3*tr.b);
pano*=1.+vPrega.y*(vPrega.x-.62)*.62;
diffuseColor.rgb=pano*(.87+.14*tr.b+.11*fio.b)*mix(.30,1.,vCor.x)*(1.-sujo*(parte<3?.8:0.));
if(!gl_FrontFacing)diffuseColor.rgb*=.5;`;
const DOBRA_ROUPA = 'if(vCor.y<.35){vec3 q1=dFdx(vViewPosition),q2=dFdy(vViewPosition);vec2 s1=dFdx(vUvT),s2=dFdy(vUvT);vec3 Tg=normalize(q1*s2.y-q2*s1.y+vec3(1e-6)),Bt=normalize(q2*s1.x-q1*s2.x+vec3(1e-6));vec2 dn=(texture2D(uDobra,vUvT*vec2(1.6,1.1)).xy-.5)*.85+(texture2D(uDobra,vUvT*vec2(9.,7.)).xy-.5)*.30;float fd=s1.x*s2.y-s1.y*s2.x<0.?-1.:1.;normal=normalize(normal-(Tg*dn.x+Bt*dn.y)*fd*faceDirection);}';

let panoNormal = null, dobra = { value: null };
export const definirTecido = t => { panoNormal = t; };
const suave = (h, k) => { const c = new THREE.Color(h), l = c.r * .25 + c.g * .65 + c.b * .1; return c.lerp(new THREE.Color(l, l, l), k); };
const C = h => suave(h, .12), TOM = h => suave(h, .5); // tintas vegetais e pele menos saturadas

const e = new THREE.Euler(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), va = V3(), vb = V3(), vc = V3(), EX = V3(1, 0, 0), G = Math.PI / 180;
const sorte = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };

export class Pessoa {
  constructor(modelo, { tunica = '#cfc3a8', manto = '#7a5a3c', veu = '#8a7a62', cinto = '#5a3c26', sandalia = '#4a3020', borla = '#e8e2d2', faixa = null, tom = '#ffffff', cabelo = '#ffffff', escala = 1 } = {}) {
    // Cada roupa dá sempre o mesmo rosto: queixo, comprimento, nariz, altura e tom variam um pouco a partir dela
    const sr = sorte(modelo.nome + tunica + manto + veu + faixa + tom + cabelo), eu = modelo.nome == 'jesus', v = k => eu ? 0 : (sr() * 2 - 1) * k; sr();
    const rosto = new THREE.Vector4(v(.06), v(.15), v(.006), v(.12)); escala *= 1 + v(.03);
    this.grupo = new THREE.Group(); this.grupo.scale.setScalar(escala);
    this.modelo = modelo; const { info } = modelo; this.nomes = info.ossos.map(o => o[0]); this.med = [info.S, info.cz, info.cinto, info.barra]; this.pisca = 2.6 + sr() * 2.4; this.altura = info.altura * escala;
    this.ossos = {}; const lista = [], cab = {};
    for (const [n, pai, p] of info.ossos) {
      const o = new THREE.Bone(); o.name = n; cab[n] = p; const a = pai ? cab[pai] : [0, 0, 0];
      o.position.set(p[0] - a[0], p[1] - a[1], p[2] - a[2]); o.userData.base = o.position.clone();
      (pai ? this.ossos[pai] : this.grupo).add(o); this.ossos[n] = o; lista.push(o);
    }
    this.grupo.updateMatrixWorld(true);
    const inv = info.ossos.map(([, , p]) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
    this.esqueleto = new THREE.Skeleton(lista, inv);
    // jeito de usar o manto: jogado para trás dos braços, meio aberto ou fechado sobre eles
    const jeito = eu ? 2.05 : [1.9, 1.35, .62][sr() * 3 | 0];
    const v3 = n => Array.from({ length: n }, () => V3()), pelo = new THREE.Color(cabelo).multiplyScalar(1 + v(.22));
    this.j = { perna: v3(6), braco: v3(6), abre: [.62, .62], cai: info.manto ? .03 : .07, jeito: info.manto ? jeito : .62 }; this.pes = {}; this.bal = V3(); this.vb = V3(); this.ult = null;
    for (const s of 'lr') { const o = this.ossos, a = o['foot_' + s], b = o['ball_' + s]; this.pes[s] = { a: o['calf_' + s].userData.base, b: a.userData.base, tor: V3(...cab['foot_' + s]), bola: V3(...cab['ball_' + s]), quadril: o['thigh_' + s].userData.base }; }
    const u = this.u = { uPartes: { value: [tunica, manto, veu, cinto, sandalia, borla].map(C) }, uFaixa: { value: C(faixa || tunica) }, uTom: { value: TOM(tom).multiplyScalar(1 + v(.06)) }, uDobra: dobra, uOlho: { value: new THREE.Vector2() }, uExp: { value: new THREE.Vector2() }, uRosto: { value: rosto }, uCab: { value: new THREE.Vector4(...info.nariz, info.queixo) },
      uPerna: { value: this.j.perna }, uBraco: { value: this.j.braco }, uAbre: { value: this.j.abre }, uBal: { value: this.bal }, uT: { value: 0 }, uFixo: { value: 0 }, uMed: { value: new THREE.Vector4(...this.med) }, uCai: { value: info.manto ? .03 : .07 } };
    const pele = comCor(Fosco({ map: modelo.pele, roughness: .56 }), 'pele1', u, TRECHO_PELE);
    const pelos = comCor(Fosco({ map: modelo.pelos, color: pelo, roughness: .68, alphaTest: .36, side: THREE.DoubleSide }), 'pelos1', u, TRECHO_PELOS);
    const roupa = comCor(Fosco({ roughness: .95, side: THREE.DoubleSide, normalMap: panoNormal, normalScale: new THREE.Vector2(.35, .35) }), 'roupa', u, TRECHO_ROUPA, DOBRA_ROUPA);
    const sombra = comCor(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), 'sombra', u, '');
    this.malhas = modelo.niveis.map((nv, i) => Object.entries(nv).map(([g, geo]) => {
      const m = new THREE.SkinnedMesh(geo, { pele, pelos, roupa }[g]); m.bind(this.esqueleto, new THREE.Matrix4()); if (g == 'roupa') m.customDepthMaterial = sombra;
      m.castShadow = i == 0 ? g != 'pelos' : g == 'roupa'; if (i < 2 && g != 'pelos') m.userData.magra = () => g == 'roupa' ? this.geoRoupa(2) : modelo.niveis[2][g]; // malha leve só para a sombra
      m.receiveShadow = i == 0; m.visible = i == 0; m.frustumCulled = true; this.grupo.add(m); m.userData.g = g; return m;
    }));
    this.nivel = 0; this.fase = Math.random(); this.t = Math.random() * 20; this.anda = 0; this.acao = 'parado'; this.peso = {};
  }
  // Quem se senta ou se ajoelha troca a saia e o manto por um pano já estendido sobre as pernas, calculado uma vez por pose
  pano(a) { const s = SENTADOS.test(a) ? a : ''; if (s != (this.solto || '')) { this.solto = s; this.u.uFixo.value = s ? 1 : 0; this.malhas.forEach((l, i) => l.forEach(m => { if (m.userData.g == 'roupa') m.geometry = this.geoRoupa(i); })); } }
  geoRoupa(i) { const o = this.modelo.niveis[i].roupa; if (!this.solto) return o; const s = this.modelo.sentados; if (i == 2) return s[this.solto + 2] ??= Object.assign(this.geoRoupa(1).clone(), { index: o.index }); return s[this.solto + i] ??= panoSentado(this, o); }
  matrizes() { const { ossos, nomes, modelo } = this, L = this.loc ??= nomes.map(() => new THREE.Matrix4()), K = this.pele_ ??= nomes.map(() => new THREE.Matrix4()); nomes.forEach((n, i) => { const o = ossos[n], pai = modelo.info.ossos[i][1]; o.updateMatrix(); pai ? L[i].multiplyMatrices(L[nomes.indexOf(pai)], o.matrix) : L[i].copy(o.matrix); K[i].multiplyMatrices(L[i], this.esqueleto.boneInverses[i]); }); return K; }
  ponto(n, v) { return v.setFromMatrixPosition(this.loc[this.nomes.indexOf(n)]); }
  ponta(s) { return this.ponto('ball_' + s, V3()); }
  juntas() { // onde estão pernas e braços agora, para o pano se ajustar a eles
    this.matrizes(); const j = this.j, S = this.med[0]; ['thigh', 'calf', 'foot'].forEach((n, i) => { this.ponto(n + '_l', j.perna[i]); this.ponto(n + '_r', j.perna[i + 3]); }); ['upperarm', 'lowerarm', 'hand'].forEach((n, i) => { this.ponto(n + '_l', j.braco[i]); this.ponto(n + '_r', j.braco[i + 3]); });
    for (const i of [0, 3]) { const [A, B, C] = [j.perna[i], j.perna[i + 1], j.perna[i + 2]], z = mi(A.z, C.z, (A.y - B.y) / Math.max(A.y - C.y, .1)); if (!this.solto && z < B.z && C.z < A.z) B.z = mi(B.z, z, .75); } // perna de trás: o pano cai reto do quadril ao calcanhar
    for (const i of [0, 1]) { const o = j.braco[i * 3], m = j.braco[i * 3 + 2], c = j.braco[i * 3 + 1]; j.abre[i] = j.jeito + Math.max(0, 1.77 - j.jeito) * deg(.18, .34, Math.max(m.z - o.z, (c.z - o.z) * 1.6) / S); } return j;
  }
  detalhe(n) { if (n != this.nivel) { this.nivel = n; this.malhas.forEach((l, i) => l.forEach(m => m.visible = i == n)); } }
  r(n, x = 0, y = 0, z = 0) { // graus; acumulado sobre a pose
    const o = this.ossos[n]; if (!o) return; const k = Math.PI / 180; e.set(x * k, y * k, z * k, 'YXZ'); o.quaternion.multiply(q.setFromEuler(e));
  }
  // Um passo: o pé pousa pelo calcanhar, fica parado no chão enquanto o corpo passa e sai pela ponta. A perna é resolvida a partir do pé.
  perna(s, c, E, apoio, a, S, corre) {
    const P = this.pes[s], B = this.ossos; c = ((c % 1) + 1) % 1; let x, y = 0, f; const sobe = 42 + 14 * corre;
    if (c < apoio) { const k = c / apoio; x = E * (.5 - k); f = k < .16 ? -17 * (1 - k / .16) : k < .55 ? 0 : sobe * ((k - .55) / .45) ** 1.7; }
    else { const k = (c - apoio) / (1 - apoio), m = -E * (1 - apoio) / apoio, k2 = k * k, k3 = k2 * k; x = -E / 2 * (2 * k3 - 3 * k2 + 1) + E / 2 * (3 * k2 - 2 * k3) + m * (k3 - 2 * k2 + k) + m * (k3 - k2); y = Math.sin(Math.PI * k) * (.035 + .09 * corre) * S; f = k < .5 ? mi(sobe, -6, deg(0, .5, k)) : mi(-6, -17, deg(.5, 1, k)); }
    f *= G * a; const pv = f > 0 ? P.bola.z : P.tor.z - .045 * S, hy = f > 0 ? P.bola.y * .6 : 0, oz = P.tor.z - pv, oy = P.tor.y - hy, cs = Math.cos(f), sn = Math.sin(f);
    return { x: mi(P.tor.x, 0, .28 * a), y: hy + oy * cs - oz * sn + y * a, z: pv + oz * cs + oy * sn + x * a, f };
  }
  dobrar(s, t) { // joelho e coxa que levam o tornozelo ao alvo t
    const P = this.pes[s], B = this.ossos, p = B.pelvis, qi = q2.copy(p.quaternion).invert(), v = va.set(t.x, t.y, t.z).sub(p.position).applyQuaternion(qi).sub(P.quadril), a = P.a, b = P.b;
    const K = a.x * b.x, A = a.y * b.y + a.z * b.z, D = a.z * b.y - a.y * b.z, H = Math.hypot(A, D), d2 = v.lengthSq(), c = lim(((d2 - a.lengthSq() - b.lengthSq()) / 2 - K) / H, -1, .9985), th = Math.atan2(D, A) + Math.acos(c);
    const cf = B['calf_' + s], cx = B['thigh_' + s]; cf.quaternion.setFromAxisAngle(EX, th); vb.copy(b).applyQuaternion(cf.quaternion).add(a).normalize(); cx.quaternion.setFromUnitVectors(vb, v.normalize());
    B['foot_' + s].quaternion.copy(p.quaternion).multiply(cx.quaternion).multiply(cf.quaternion).invert().multiply(q.setFromAxisAngle(EX, t.f)); if (t.f > .1) B['ball_' + s].quaternion.setFromAxisAngle(EX, -Math.min(t.f * .8, .6));
  }
  // vel em m/s; dt em segundos; olhar em graus (giro da cabeça); fala: mexe a boca
  animar(dt, vel = 0, acao = this.acao, olhar = 0, fala = acao == 'falar') {
    this.t += dt; const t = this.t, B = this.ossos, S = this.med[0], esc = this.grupo.scale.x; vel /= esc;
    olhar = this.ol = (this.ol || 0) + (olhar - (this.ol || 0)) * Math.min(1, dt * 5);
    for (const n in B) B[n].quaternion.identity();
    B.pelvis.position.copy(B.pelvis.userData.base);
    const alvo = Math.min(vel / .45, 1); this.anda += (alvo - this.anda) * Math.min(1, dt * 9); const a = this.anda, corre = .45 * deg(2.3, 3.4, vel);
    const passo = (.84 + .33 * vel) * S * (1 + .12 * corre), apoio = .62 - .06 * deg(1.2, 2.4, vel) - .12 * corre; this.fase += dt * vel / passo; const f = this.fase, ph = f * 2 * Math.PI;
    if (a > .01) {
      const pv = B.pelvis, amp = a * (.75 + .25 * Math.min(vel / 1.4, 1.4)); pv.position.x += Math.sin(ph + .35) * .017 * S * a; pv.position.y += (Math.cos(ph * 2 - 2.6 * corre) * -.014 * (1 + corre) - .012 - .03 * corre) * S * a; pv.position.z += .012 * S * a;
      this.r('pelvis', (1.5 + 5 * corre) * a, Math.cos(ph) * -7 * amp, Math.sin(ph + .5) * -2.6 * a);
      const E = apoio * passo, L = this.perna('l', f, E, apoio, a, S, corre), R = this.perna('r', f + .5, E, apoio, a, S, corre); let desce = 0;
      for (const [s, p] of [['l', L], ['r', R]]) { const P = this.pes[s], h = va.copy(P.quadril).applyQuaternion(pv.quaternion).add(pv.position), m = (P.a.length() + P.b.length()) * .996, dx = p.x - h.x, dz = p.z - h.z, k = Math.sqrt(Math.max(m * m - dx * dx - dz * dz, .01)); desce = Math.max(desce, h.y - p.y - k); }
      // quadril quase na mesma altura o passo todo: o joelho cede no meio do apoio, em vez de o corpo subir e afundar
      this.pico = Math.max(desce, (this.pico || 0) * Math.exp(-dt * .9)); { const u = this.pico * .86, d = desce - u, e = .012 * S; desce = u + (d + Math.sqrt(d * d + e * e)) / 2; }
      pv.position.y -= desce; this.dobrar('l', L); this.dobrar('r', R);
      for (const [s, g, d] of [['l', .5, 1], ['r', 0, -1]]) { const arm = Math.cos((f + g) * 2 * Math.PI - .25), cot = Math.cos((f + g) * 2 * Math.PI - .7); this.r('upperarm_' + s, (-arm * (17 + 8 * corre) * (arm < 0 && this.j.jeito > 1.5 ? .4 : 1) + 3) * amp, 0, 1.5 * d * a); this.r('lowerarm_' + s, -(13 + 9 * cot + 52 * corre) * amp); this.r('hand_' + s, cot * 4 * amp); this.r('clavicle_' + s, 0, arm * 2 * d * a, 0); }
      this.r('spine_01', .5 * a, Math.cos(ph) * 4 * amp, Math.sin(ph + .5) * 1.6 * a); this.r('spine_02', .5 * a, Math.cos(ph) * 4 * amp, Math.sin(ph + .5) * .8 * a); this.r('spine_03', 0, Math.cos(ph) * 3 * amp, 0); this.r('neck_01', (1 - 2 * corre) * a); this.r('head', (-2.5 - 2 * corre + Math.cos(ph * 2) * .8) * a, Math.cos(ph) * -4 * amp + olhar * a * .6, 0);
    }
    const resp = Math.sin(t * 1.5), b = 1 - a; this.r('spine_02', resp * .6 * b); this.r('spine_03', resp * .8 * b); this.r('clavicle_l', 0, 0, resp * .9 * b); this.r('clavicle_r', 0, 0, -resp * .9 * b);
    this.r('head', Math.sin(t * .37) * 2 * b, (Math.sin(t * .23 + 1) * (fala ? 2.5 : 7) + olhar * .6) * b, Math.sin(t * .31) * 1.5 * b); this.r('neck_01', 0, olhar * .4 * b, 0);
    if (a < .5 && POSES[acao]) POSES[acao](this, t, 1 - a * 2);
    this.pano(a < .5 ? acao : 'parado'); this.juntas();
    // rosto: piscar (às vezes duas vezes), boca e pequenos desvios do olhar
    const c = t % this.pisca, bl = x => x < 0 || x > .22 ? 0 : x < .07 ? x / .07 : 1 - deg(.1, .22, x), u = this.u, sl = Math.floor(t * .7); u.uExp.value.set(acao == 'deitar' ? 1 : Math.max(bl(c), sl % 3 ? 0 : bl(c - .32), .06), fala ? (this.boca_ = .5 * (1 + Math.sin(t * 13.1)) * (.45 + .55 * Math.sin(t * 5.3) ** 2) * deg(-.75, -.2, Math.sin(t * 1.9))) : 0);
    u.uOlho.value.set(Math.sin(sl * 12.9) * .006, Math.sin(sl * 7.3) * .003);
    // barra da roupa: atrasa na corrida e nas curvas, com uma mola
    if (dt > 0) { const g = this.grupo.rotation.y, d = this.ult == null ? 0 : Math.atan2(Math.sin(g - this.ult), Math.cos(g - this.ult)) / dt; this.ult = g; const ax = lim(-d * .012, -.05, .05) * S + Math.sin(ph + .9) * .010 * S * a, az = -lim(vel * .014, 0, .05) * S, h = Math.min(dt, .04), B2 = this.bal, W = this.vb; W.x += ((ax - B2.x) * 70 - W.x * 9) * h; W.y += ((az - B2.y) * 70 - W.y * 9) * h; B2.x += W.x * h; B2.y += W.y * h; B2.z = .25 + Math.min(vel, 3) * .35; u.uT.value = (t * (.25 + a * .6)) % 628.3185; }
  }
  soltar() { this.malhas.flat().forEach(m => m.material.dispose()); }
}

// Poses e trabalhos. p.r(osso, x, y, z): x negativo leva braço e perna para a frente.
const agachar = (p, h, y) => { p.ossos.pelvis.position.y -= y * p.altura / 1.75; };
const POSES = {
  parado(p, t, k) { const s = Math.sin(t * .4) * 2; p.r('pelvis', 0, 0, s * k); p.r('thigh_l', 0, 0, -s * k); p.r('thigh_r', 0, 0, -s * k); p.r('spine_01', 0, 0, -s * k); p.r('lowerarm_l', -8 * k); p.r('lowerarm_r', -6 * k); },
  falar(p, t, k) { const g = Math.sin(t * 1.7) * .5 + Math.sin(t * 2.9) * .5; p.r('upperarm_r', (-22 - g * 7) * k, 0, 4 * k); p.r('lowerarm_r', (-62 - g * 14) * k, -20 * k, 0); p.r('hand_r', g * 14 * k, 30 * k, 0); p.r('upperarm_l', -8 * k); p.r('lowerarm_l', (-22 + g * 5) * k); p.r('head', g * 3 * k, 0, g * 2 * k); p.r('spine_02', 2 * k); },
  pedir(p, t, k) { const g = Math.sin(t * 1.3); for (const [s, d] of [['l', 1], ['r', -1]]) { p.r('upperarm_' + s, (-38 + g * 4) * k, 0, -4 * d * k); p.r('lowerarm_' + s, (-58 + g * 5) * k, 14 * d * k, 0); p.r('hand_' + s, 0, -50 * d * k, 0); } p.r('spine_02', 7 * k); p.r('head', -5 * k); },
  chorar(p, t, k) { const g = Math.sin(t * 2.2); for (const [s, d] of [['l', 1], ['r', -1]]) { p.r('upperarm_' + s, -44 * k, 0, -6 * d * k); p.r('lowerarm_' + s, (-112 + g * 2) * k, -26 * d * k, 0); } p.r('spine_02', (12 + g * 1.5) * k); p.r('spine_03', 8 * k); p.r('head', (20 + g * 2) * k); },
  oferecer(p, t, k) { for (const [s, d] of [['l', 1], ['r', -1]]) { p.r('upperarm_' + s, -30 * k, 0, -7 * d * k); p.r('lowerarm_' + s, -66 * k, -18 * d * k, 0); p.r('hand_' + s, 0, 70 * d * k, 0); } p.r('head', -12 * k); },
  cajado(p, t, k) { p.r('upperarm_r', -24 * k, 0, -5 * k); p.r('lowerarm_r', -76 * k, 6 * k, 0); POSES.parado(p, t, k * .5); },
  jarro(p, t, k) { p.r('upperarm_r', -150 * k, 0, -12 * k); p.r('lowerarm_r', -58 * k, 0, 0); p.r('spine_02', 0, 0, 2 * k); },
  sentado(p, t, k) { agachar(p, 0, .76 * k); for (const [s, d] of [['l', 1], ['r', -1]]) { p.r('thigh_' + s, -84 * k, 44 * d * k, 0); p.r('thigh_' + s, 0, 74 * d * k, 0); p.r('calf_' + s, 122 * k, 0, 0); p.r('foot_' + s, 30 * k); p.r('upperarm_' + s, -30 * k); p.r('lowerarm_' + s, -42 * k, -8 * d * k); } p.r('pelvis', 4 * k); p.r('spine_02', 8 * k); },
  comer(p, t, k) { POSES.sentado(p, t, k); const g = Math.max(0, Math.sin(t * .8)) ** 2; p.r('upperarm_r', -22 * g * k); p.r('lowerarm_r', -62 * g * k, 10 * g * k); p.r('head', 8 * g * k); },
  banco(p, t, k) { agachar(p, 0, .42 * k); for (const [s, d] of [['l', 1], ['r', -1]]) { p.r('thigh_' + s, -84 * k, 6 * d * k); p.r('calf_' + s, 84 * k); p.r('upperarm_' + s, -28 * k); p.r('lowerarm_' + s, -52 * k, -10 * d * k); } p.r('spine_02', 8 * k); },
  remendar(p, t, k) { POSES.sentado(p, t, k); const g = Math.sin(t * 2.6); p.r('upperarm_r', (-14 - g * 8) * k, 0, g * 5 * k); p.r('lowerarm_r', (-22 - g * 16) * k, 12 * k); p.r('lowerarm_l', -18 * k); p.r('spine_03', 10 * k); p.r('head', 16 * k); },
  moer(p, t, k) { agachar(p, 0, .5 * k); for (const s of 'lr') { p.r('thigh_' + s, -34 * k); p.r('calf_' + s, 122 * k); p.r('foot_' + s, 40 * k); } const c = Math.cos(t * 3), n = Math.sin(t * 3); p.r('spine_01', 14 * k); p.r('spine_02', (16 + c * 5) * k, n * 5 * k); for (const [s, d] of [['l', 1], ['r', -1]]) { p.r('upperarm_' + s, (-52 + c * 12) * k, 0, (-9 * d + n * 7) * k); p.r('lowerarm_' + s, (-40 - c * 16) * k); } p.r('head', 12 * k); },
  ceifar(p, t, k) { const c = Math.sin(t * 2.3), g = (c + 1) / 2; p.r('thigh_l', -24 * k); p.r('calf_l', 26 * k); p.r('thigh_r', -12 * k); p.r('calf_r', 24 * k); agachar(p, 0, .07 * k); p.r('spine_01', 32 * k); p.r('spine_02', 20 * k, c * 16 * k); p.r('upperarm_r', (-62 + 16 * g) * k, 0, (-18 * c - 6) * k); p.r('lowerarm_r', -28 * k); p.r('upperarm_l', -66 * k, 0, -12 * k); p.r('lowerarm_l', -26 * k); },
  tecer(p, t, k) { const c = Math.sin(t * 2), g = (c + 1) / 2; p.r('upperarm_r', (-66 - g * 30) * k, 0, c * 9 * k); p.r('lowerarm_r', -46 * k); p.r('upperarm_l', -64 * k, 0, c * 7 * k); p.r('lowerarm_l', -48 * k); p.r('head', -4 * k, c * 8 * k); },
  puxar(p, t, k) { const c = Math.sin(t * 1.9); p.r('thigh_l', -22 * k); p.r('calf_l', 20 * k); p.r('thigh_r', 8 * k); p.r('spine_01', (16 - c * 9) * k); for (const s of 'lr') { p.r('upperarm_' + s, (-52 - c * 14) * k); p.r('lowerarm_' + s, (-34 + c * 26) * k); } },
  bater(p, t, k) { const c = Math.max(0, Math.sin(t * 3.4)); p.r('upperarm_r', (-38 - 62 * c) * k); p.r('lowerarm_r', -58 * k); p.r('upperarm_l', -42 * k); p.r('lowerarm_l', -40 * k); p.r('spine_02', 20 * k); p.r('head', 12 * k); },
  deitar() {},
};

// Congela uma pessoa numa pose e devolve geometrias comuns, para desenhar multidões de uma vez (InstancedMesh)
const comuns = new Map();
export function assar(modelo, roupas, acao, t, nivel) {
  const p = new Pessoa(modelo, roupas); p.t = t; p.animar(0, 0, acao); const mats_ = p.matrizes(), j = p.juntas(), u = p.u;
  const cores = u.uPartes.value, tom = u.uTom.value, faixa = u.uFaixa.value, pelo = p.malhas[0].find(m => m.userData.g == 'pelos').material.color, v = V3(), n = V3(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3();
  const mats = ['pele', 'pelos'].map(k => { const id = modelo[k].uuid; if (!comuns.has(id)) comuns.set(id, Fosco({ map: modelo[k], vertexColors: true, roughness: k == 'pele' ? .58 : .7, ...(k == 'pelos' ? { alphaTest: .36, side: THREE.DoubleSide } : {}) })); return comuns.get(id); });
  if (!comuns.has('r')) comuns.set('r', Fosco({ vertexColors: true, roughness: .95, side: THREE.DoubleSide, normalMap: panoNormal, normalScale: new THREE.Vector2(.35, .35) }));
  const r = Object.entries(modelo.niveis[nivel]).map(([g, geo0]) => {
    const roupa = g == 'roupa', geo = roupa ? p.geoRoupa(nivel) : geo0, a = geo.attributes, a0 = geo0.attributes, q = a.position.count, P = new Float32Array(q * 3), O = new Float32Array(q * 3), K = new Float32Array(q * 3), e = M.elements;
    for (let i = 0; i < q; i++) {
      e.fill(0); for (let k = 0; k < 4; k++) { const w = a.skinWeight.getComponent(i, k); if (!w) continue; const B = mats_[a.skinIndex.getComponent(i, k)].elements; for (let z = 0; z < 16; z++) e[z] += B[z] * w; }
      v.fromBufferAttribute(a.position, i); n.fromBufferAttribute(a.normal, i); const parte = Math.round(a.cor.getY(i) * 10), tipo = roupa ? Math.round(a.pano.getZ(i) * 10) : 0;
      if (!(p.solto && fixo(tipo, parte))) { if (roupa) vestir(v, n, M, parte, [a.pano.getX(i), a.pano.getY(i), tipo / 10], j, p.med); else { v.applyMatrix4(M); n.applyMatrix3(N3.setFromMatrix4(M)).normalize(); } }
      v.toArray(P, i * 3); n.toArray(O, i * 3);
      const ao = a.cor.getX(i); let c = g == 'pele' ? tom : g == 'pelos' ? pelo : cores[parte]; if (roupa && !parte && Math.abs(Math.abs(a0.position.getX(i)) - .098) < .012) c = faixa; const s = (roupa ? .3 + .7 * ao : .45 + .55 * ao) * (roupa ? .94 : 1) * ((tipo == 1 || tipo == 2) && parte < 2 ? 1 + deg(0, .25, a.pano.getY(i)) * (a.pano.getX(i) - .62) * .62 : 1); K[i * 3] = c.r * s; K[i * 3 + 1] = c.g * s; K[i * 3 + 2] = c.b * s;
    }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(O, 3)); r.setAttribute('uv', a.uv); r.setAttribute('color', new THREE.BufferAttribute(K, 3)); r.setIndex(geo.index); r.scale(...p.grupo.scale.toArray());
    return [r, g == 'pele' ? mats[0] : g == 'pelos' ? mats[1] : comuns.get('r')];
  });
  p.soltar(); return r;
}
