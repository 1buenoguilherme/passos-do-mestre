// Aparência da terra: erosão, material do chão, montanhas ao longe, capim, flores, seixos e pedras.
// Não importa terreno.js (é terreno.js que usa este arquivo); as funções recebem o que precisam.
import * as THREE from 'three';
import { Fosco, CLARO } from './modo.js';
const suave = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const sorteio = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---- ruído de gradiente: relevo sem os degraus do ruído de valor ----
const per = new Uint8Array(512); { const r = sorteio(4177); for (let i = 0; i < 256; i++) per[i] = i; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0;[per[i], per[j]] = [per[j], per[i]]; } per.copyWithin(256, 0, 256); }
const GX = [], GZ = []; for (let i = 0; i < 256; i++) { const a = i / 256 * 6.28318; GX.push(Math.cos(a)); GZ.push(Math.sin(a)); }
export function onda(x, y) { // de -1 a 1
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = i & 255, b = j & 255, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  const p = per[per[a] + b], q = per[per[a + 1] + b], r = per[per[a] + b + 1], s = per[per[a + 1] + b + 1];
  const A = GX[p] * f + GZ[p] * g, B = GX[q] * (f - 1) + GZ[q] * g, C = GX[r] * f + GZ[r] * (g - 1), D = GX[s] * (f - 1) + GZ[s] * (g - 1);
  return 1.5 * (A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v);
}
export const nuvem = (x, y, o = 4) => { let s = 0, a = .5; for (; o--;) { s += a * onda(x, y); const t = x * 1.62 + y * 1.18 + 7.3; y = y * 1.62 - x * 1.18 + 3.1; x = t; a *= .5; } return s; };
// cristas: linhas de cumeada com vales entre elas
export const crista = (x, y, o = 4) => { let s = 0, a = .5, k = 1; for (; o--;) { const w = onda(x, y); let n = Math.max(0, 1.06 - Math.sqrt(w * w + .03) * 1.1); n *= n; s += n * a * k; k = Math.min(1, n * 1.6); const t = x * 1.62 + y * 1.18 + 1.7; y = y * 1.62 - x * 1.18 + 9.2; x = t; a *= .5; } return s; };

// Erosão por gotas de chuva: cava ravinas e deposita no sopé. `solto` (0 a 1) diz onde a terra pode mudar.
export function erodir(H, w, h, solto, gotas, semente = 77) {
  const r = sorteio(semente), mexe = (i, v) => { H[i] += v * solto[i]; };
  for (let n = 0; n < gotas; n++) {
    let x = 1 + r() * (w - 3), y = 1 + r() * (h - 3), dx = 0, dy = 0, vel = 1, agua = 1, terra = 0; if (solto[(y | 0) * w + (x | 0)] < .1) continue;
    for (let k = 0; k < 34; k++) {
      const i = x | 0, j = y | 0, u = x - i, v = y - j, o = j * w + i, a = H[o], b = H[o + 1], c = H[o + w], d = H[o + w + 1], alt = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
      dx = dx * .35 - ((b - a) * (1 - v) + (d - c) * v) * .65; dy = dy * .35 - ((c - a) * (1 - u) + (d - b) * u) * .65; const l = Math.hypot(dx, dy); if (l < 1e-4) break; dx /= l; dy /= l;
      const nx = x + dx, ny = y + dy; if (nx < 1 || ny < 1 || nx > w - 2.01 || ny > h - 2.01) break;
      const ni = nx | 0, nj = ny | 0, p = nx - ni, q = ny - nj, m = nj * w + ni, na = H[m] * (1 - p) * (1 - q) + H[m + 1] * p * (1 - q) + H[m + w] * (1 - p) * q + H[m + w + 1] * p * q, dh = na - alt;
      const cap = Math.max(-dh, .01) * vel * agua * 3.2;
      if (terra > cap || dh > 0) { const t = dh > 0 ? Math.min(dh, terra) : (terra - cap) * .25; terra -= t; mexe(o, t * (1 - u) * (1 - v)); mexe(o + 1, t * u * (1 - v)); mexe(o + w, t * (1 - u) * v); mexe(o + w + 1, t * u * v); }
      else { const t = Math.min((cap - terra) * .3, -dh); terra += t; mexe(o, -t * (1 - u) * (1 - v)); mexe(o + 1, -t * u * (1 - v)); mexe(o + w, -t * (1 - u) * v); mexe(o + w + 1, -t * u * v); }
      vel = Math.sqrt(Math.max(0, vel * vel - dh * 1.2)); agua *= .97; x = nx; y = ny;
    }
  }
}

// deslizamento: nenhuma encosta fica mais íngreme que `lim` (diferença entre vizinhos da grade)
export function assentar(H, w, h, solto, lim, voltas) {
  for (let n = 0; n < voltas; n++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const o = j * w + i; if (solto[o] < .05) continue; for (const q of [o - 1, o + 1, o - w, o + w]) { const d = H[o] - H[q] - lim * (.72 + .55 * onda(i * .055, j * .055) + .3 * onda(i * .17, j * .17)); if (d > 0) { const m = d * .25 * solto[o]; H[o] -= m; H[q] += m * Math.min(1, solto[q] * 4); } } }
  // cumes gastos pelo tempo: só o que é pontudo baixa, as ravinas ficam
  for (let n = 0; n < 14; n++) for (let j = 2; j < h - 2; j++) for (let i = 2; i < w - 2; i++) { const o = j * w + i, d = H[o] - (H[o - 2] + H[o + 2] + H[o - 2 * w] + H[o + 2 * w]) / 4 - .32; if (d > 0) H[o] -= d * .55 * solto[o]; }
  for (let n = 3; n >= 0; n--) { for (let j = 0; j < h; j++) { H[j * w + n] = H[j * w + n + 1]; H[j * w + w - 1 - n] = H[j * w + w - 2 - n]; } for (let i = 0; i < w; i++) { H[n * w + i] = H[(n + 1) * w + i]; H[(h - 1 - n) * w + i] = H[(h - 2 - n) * w + i]; } } // a beira do mapa segue a vizinha, sem degrau
}

// ---- cores da terra, usadas pelo chão, pelo capim e pelas montanhas ----
const cor = h => { const c = new THREE.Color(h); return `vec3(${[c.r, c.g, c.b].map(v => v.toFixed(4)).join()})`; };
const TONS = `
const vec3 cVerde=${cor('#66763a')},cOliva=${cor('#8b874a')},cSeca=${cor('#b39a60')},cTerra=${cor('#a67c54')},cMarga=${cor('#c2a577')},cTrilha=${cor('#b99468')},cCalc=${cor('#bcb097')},cBas=${cor('#80776c')},cAreia=${cor('#cbb389')};
float h21(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float mac(vec2 p){return ru(p*.037)*.5+ru(p.yx*.11+7.)*.32+ru(p*.43+3.)*.18;}
vec3 corRelva(float v){return v<.5?mix(cSeca,cOliva,v*2.):mix(cOliva,cVerde,v*2.-1.);}
`;
const textura = (d, w, h, f, tipo, lin = true) => { const t = new THREE.DataTexture(d, w, h, f, tipo); t.minFilter = t.magFilter = lin ? THREE.LinearFilter : THREE.NearestFilter; t.needsUpdate = true; return t; };

// reg (256×256): R verdor, G deserto, B basalto, A vale (claro) ou crista (escuro)
export function mapaRegioes(caixa, LUGAR, altura, distAgua, inclina) {
  const N = 256, d = new Uint8Array(N * N * 4), [X0, Z0, lg, al] = caixa, alt = new Float32Array(N * N), [bx, bz] = LUGAR.betsaida, [jx, jz] = LUGAR.jerico, [cx, cz] = LUGAR.cafarnaum;
  const X = i => X0 + (i + .5) / N * lg, Z = j => Z0 + (j + .5) / N * al; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) alt[j * N + i] = altura(X(i), Z(j));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = X(i), z = Z(j), k = (j * N + i) * 4, q = (a, b) => alt[Math.max(0, Math.min(N - 1, j + b)) * N + Math.max(0, Math.min(N - 1, i + a))], ag = distAgua(x, z), oasis = suave(44, 20, Math.hypot(x - jx, z - jz));
    const desertoB = suave(12, 46, x + onda(x * .03, z * .03) * 10) * suave(60, 100, z + onda(x * .02 + 5, z * .02) * 14), deserto = desertoB * (1 - oasis * .9) * suave(2, 16, ag);
    const norte = (q(0, 2) - q(0, -2)) / (4 * al / N); // encosta voltada para o norte guarda umidade
    const conc = (q(3, 0) + q(-3, 0) + q(0, 3) + q(0, -3)) / 4 - alt[j * N + i], fino = (q(1, 0) + q(-1, 0) + q(0, 1) + q(0, -1)) / 4 - alt[j * N + i], vale = conc * .22 + fino * .5;
    let v = .30 + .42 * suave(20, -130, z) + norte * .35 + Math.max(-.2, Math.min(.35, vale * .5)) + nuvem(x * .018 + 11, z * .018, 3) * .5; v = Math.max(v, suave(24, 4, ag) * .85, suave(50, 20, Math.hypot(x - bx, z - bz)) * .95, oasis * .8) * (1 - deserto * .8);
    d[k] = 255 * Math.max(0, Math.min(1, v)); d[k + 1] = 255 * deserto; d[k + 2] = 255 * suave(135, 90, Math.hypot(x - cx - 20, z - cz + 20)); d[k + 3] = 255 * Math.max(0, Math.min(1, .5 + vale * .55));
  }
  return textura(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
}

// ---- material do chão ----
// cor do solo ponto a ponto: bonita, mas cara demais para refazer a cada quadro no celular
const BLOCO = `{vec2 p=vMundo.xz,uvM=(p-uCaixa.xy)/uCaixa.zw;vec4 m=texture2D(tMasc,uvM),g=texture2D(tReg,uvM);vec3 N=normalize(vNor);
float d=length(vViewPosition),longe=smoothstep(18.,75.,d),perto=1.-smoothstep(14.,45.,d),ma=mac(p),incl=1.-N.y;const float K=3.13;
mat2 gira=mat2(.799,.602,-.602,.799);
vec3 re=mix(texture2D(tRelva,p*.40).rgb,texture2D(tRelva,gira*p*.13).rgb,.35+.3*longe);
vec3 te=mix(texture2D(tTerra,p*.36).rgb,texture2D(tTerra,gira*p*.11+.3).rgb,.3+.3*longe);
float gr=re.g*K-1.;re=pow(re*K,vec3(1.45))/K;float verdor=clamp(g.r+(ma-.5)*.55,0.,1.);
vec3 solo=mix(cTerra,cMarga,max(g.g,.35+.3*ma))*te*K;solo=mix(solo,solo*vec3(.78,.76,.76),g.b*.5);
float cobre=smoothstep(.12,.52,g.r*.9+.16+(ma-.5)*.7+gr*.55)*(1.-g.g*.55);
vec3 c=mix(solo,corRelva(verdor)*re*K*(.78+.3*ru(p*1.9)+.18*ru(p*6.1)*perto),cobre);
// estratos de calcário acompanham a curva de nível: a textura gira conforme o lado para onde a encosta olha
float lado=smoothstep(-.06,.06,abs(N.x)-abs(N.z)+(ru(p*.06)-.5)*.1);vec2 ua=p*.052,ub=p.yx*.052+.41;vec4 ea=texture2D(tEnc,ua),eb=texture2D(tEnc,ub),en=mix(ea,eb,lado);
vec3 pedra=mix(mix(cCalc,cMarga*1.05,g.g*.75),cBas,g.b*.62)*(.86+.28*ru(p*.021+4.));
float af=smoothstep(.50,.74,en.a*.5+smoothstep(.04,.34,incl)*.46+(ma-.5)*.6+(.5-g.a)*.5)*(1.-smoothstep(.1,.4,m.r))*smoothstep(.008,.05,incl);
c=mix(c,pedra*en.rgb*K,af*.92);
// paredões: projeção por três lados, sem esticar
float pa=smoothstep(.34,.50,incl+(ma-.5)*.12)*(1.-m.r);vec3 b3=pow(abs(N),vec3(5.));b3/=b3.x+b3.y+b3.z;
vec3 ro=texture2D(tRocha,vMundo.zy*.085).rgb*b3.x+texture2D(tRocha,p*.085).rgb*b3.y+texture2D(tRocha,vMundo.xy*.085+.37).rgb*b3.z;c=mix(c,pedra*ro*K*1.02,pa);
// trilha batida: borda que se desfaz no capim
vec3 ca=mix(texture2D(tCasc,p*.33).rgb,texture2D(tTerra,gira*p*.21).rgb,smoothstep(.3,.7,ru(p*.33+5.))*.7);ca=pow(ca*K,vec3(1.7))/K;ca*=.86+.24*ru(p*.55)+.1*ru(p*2.3);float tri=smoothstep(.26,.74,m.r+(ma-.5)*.34-gr*.28);
vec3 ct=mix(mix(cTrilha,cMarga*1.04,g.g*.6),cTrilha*vec3(.84,.82,.81),g.b*.5);c=mix(c,ct*ca*K*(.93+.14*ru(p*.9)),tri);
c=mix(c,cAreia*mix(te,ca,.5)*K,m.b*.9*(1.-tri*.6));c*=mix(vec3(1.),vec3(.52,.5,.47),smoothstep(.62,1.,m.b)*.6);
c*=1.-(g.a-.5)*.42*(1.-tri);c*=.86+.28*ma;diffuseColor.rgb=c;
vec3 nc=texture2D(nCasc,p*.33).xyz*2.-1.,na=texture2D(nEnc,ua).xyz*2.-1.,nb=texture2D(nEnc,ub).xyz*2.-1.;float fn=(.45+.75*tri+.25*m.b)*(1.-af)*(1.-pa);
vec3 w=N+vec3(nc.x,0.,nc.y)*fn*mix(1.,.35,longe)+mix(vec3(na.x,0.,na.y),vec3(nb.y,0.,nb.x),lado)*af*(1.-pa)*.95;
if(pa>.02){vec3 e;if(b3.x>b3.z&&b3.x>b3.y){vec3 t=texture2D(nRocha,vMundo.zy*.085).xyz*2.-1.;e=vec3(0.,t.y,t.x);}else if(b3.y>b3.z){vec3 t=texture2D(nRocha,p*.085).xyz*2.-1.;e=vec3(t.x,0.,t.y);}else{vec3 t=texture2D(nRocha,vMundo.xy*.085+.37).xyz*2.-1.;e=vec3(t.x,t.y,0.);}w+=e*pa*.8;}
gN=normalize(w);}`;
const UNIF = 'uniform sampler2D tMasc,tReg,tTerra,tRelva,tCasc,tRocha,tEnc,nCasc,nRocha,nEnc;uniform vec4 uCaixa;vec3 gN;';
// Celular: o solo inteiro é pintado uma vez numa imagem só (uAssado) e, por quadro, recebe apenas o grão de perto.
// RGB guarda a raiz da cor; A diz se ali é relva (0) ou terra, pedra e areia (1).
export function chaoLeve(tex, mascara, regioes, caixa) {
  const pesado = materialChao(tex, mascara, regioes, caixa), U = pesado.userData.U, alvo = new THREE.WebGLRenderTarget(2048, 2048, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 });
  const pintar = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    vertexShader: 'uniform vec4 uCaixa;varying vec3 vMundo,vNor;void main(){vMundo=position;vNor=normal;gl_Position=vec4((position.xz-uCaixa.xy)/uCaixa.zw*2.-1.,0.,1.);}',
    fragmentShader: `varying vec3 vMundo,vNor;${UNIF}${TONS}\nvoid main(){vec3 vViewPosition=vec3(0.,0.,26.);vec4 diffuseColor=vec4(1.);float nu=0.;${BLOCO.replace('af*.92', 'af*.5').replace('gN=normalize(w);}', 'gN=normalize(w);nu=max(max(tri,1.-cobre),max(max(af,pa),m.b));}')}
vec3 L=normalize(vec3(.5,.9,.3));float luz=clamp(dot(gN,L)/max(dot(normalize(vNor),L),.3),.6,1.35);gl_FragColor=vec4(sqrt(clamp(diffuseColor.rgb*luz,0.,1.)),nu);}` });
  const mat = new THREE.MeshLambertMaterial(); mat.defines = { ...CLARO }; const V2 = { tRelva: U.tRelva, tCasc: U.tCasc, nCasc: U.nCasc, uCaixa: U.uCaixa, uAssado: { value: alvo.texture } };
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, V2);
    s.vertexShader = 'varying vec3 vMundo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo=position;');
    s.fragmentShader = 'varying vec3 vMundo;uniform sampler2D tRelva,tCasc,nCasc,uAssado;uniform vec4 uCaixa;float nu;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `vec2 p=vMundo.xz+vMundo.y*vec2(.45,.7);vec4 as=texture2D(uAssado,(vMundo.xz-uCaixa.xy)/uCaixa.zw);nu=as.a;
float gr=mix(texture2D(tRelva,p*.4).g,texture2D(tCasc,p*.33).g,nu)*3.13;gr=mix(1.,gr*gr*.5+gr*.5,.8);diffuseColor.rgb=as.rgb*as.rgb*gr;`)
      .replace('#include <normal_fragment_maps>', 'vec2 nc=texture2D(nCasc,p*.33).xy*2.-1.;normal=normalize(normal+(viewMatrix*vec4(nc.x,0.,nc.y,0.)).xyz*(.35+.55*nu));'); };
  // desenha o mapa do solo; chamar depois que as texturas chegarem
  mat.userData.assar = (r, blocos) => { const cena = new THREE.Scene(), cam = new THREE.Camera(); for (const b of blocos) { const m = new THREE.Mesh(b.geos[0], pintar); m.frustumCulled = false; cena.add(m); } r.setRenderTarget(alvo); r.render(cena, cam); r.setRenderTarget(null); pintar.dispose(); };
  return mat;
}
export function materialChao(tex, mascara, regioes, caixa) {
  const U = { tMasc: { value: mascara }, tReg: { value: regioes }, uCaixa: { value: new THREE.Vector4(...caixa) } };
  for (const [u, n, c] of [['tTerra', 'chao_terra', 1], ['tRelva', 'chao_relva', 1], ['tCasc', 'chao_cascalho', 1], ['tRocha', 'chao_rocha', 1], ['tEnc', 'chao_encosta', 1], ['nCasc', 'chao_cascalho_n'], ['nRocha', 'chao_rocha_n'], ['nEnc', 'chao_encosta_n']]) { const t = tex(n, !!c); t.anisotropy = 8; U[u] = { value: t }; }
  const mat = new THREE.MeshStandardMaterial({ roughness: .97, metalness: 0 }); mat.userData.U = U;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vMundo,vNor;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo=position;vNor=normal;');
    s.fragmentShader = `varying vec3 vMundo,vNor;uniform sampler2D tMasc,tReg,tTerra,tRelva,tCasc,tRocha,tEnc,nCasc,nRocha,nEnc;uniform vec4 uCaixa;vec3 gN;${TONS}\n` + s.fragmentShader
      .replace('#include <map_fragment>', BLOCO)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);');
  };
  return mat;
}

// malha em blocos de 60 m com três níveis de detalhe; a aba esconde a emenda entre níveis
export function malhaChao(H, NX, NZ, PASSO, X0, Z0, mat, leve) {
  const g = new THREE.Group(), B = 48, blocos = [], indices = {}, q = (i, j) => H[Math.max(0, Math.min(NZ - 1, j)) * NX + Math.max(0, Math.min(NX - 1, i))];
  const indice = (w, h, s) => indices[[w, h, s]] ??= (() => { const ix = [], n = w + 1, borda = []; for (let j = 0; j < h; j += s) for (let i = 0; i < w; i += s) { const k = j * n + i; ix.push(k, k + n * s, k + s, k + s, k + n * s, k + n * s + s); }
    const base = n * (h + 1), aba = (a, b, o, p) => { ix.push(a, b, o, b, p, o); }; for (let i = 0; i < w; i += s) { aba(i, i + s, base + i, base + i + s); aba(h * n + i + s, h * n + i, base + n + i + s, base + n + i); } for (let j = 0; j < h; j += s) { aba((j + s) * n, j * n, base + 2 * n + j + s, base + 2 * n + j); aba(j * n + w, (j + s) * n + w, base + 2 * n + h + 1 + j, base + 2 * n + h + 1 + j + s); } return new THREE.BufferAttribute(new Uint16Array(ix), 1); })();
  for (let cj = 0; cj < NZ - 1; cj += B) for (let ci = 0; ci < NX - 1; ci += B) {
    const w = Math.min(B, NX - 1 - ci), h = Math.min(B, NZ - 1 - cj), pos = [], nor = [], v = (i, j, y) => { const a = ci + i, b = cj + j, nx = q(a - 1, b) - q(a + 1, b), nz = q(a, b - 1) - q(a, b + 1), l = 1 / Math.hypot(nx, 2 * PASSO, nz); pos.push(X0 + a * PASSO, q(a, b) - y, Z0 + b * PASSO); nor.push(nx * l, 2 * PASSO * l, nz * l); };
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) v(i, j, 0); for (const j of [0, h]) for (let i = 0; i <= w; i++) v(i, j, 1.6); for (const i of [0, w]) for (let j = 0; j <= h; j++) v(i, j, 1.6);
    const ps = new THREE.Float32BufferAttribute(pos, 3), ns = new THREE.Float32BufferAttribute(nor, 3), geos = [1, 2, 4].map(s => { const o = new THREE.BufferGeometry(); o.setAttribute('position', ps); o.setAttribute('normal', ns); o.setIndex(indice(w, h, s)); return o; }); geos[0].computeBoundingSphere(); geos[1].boundingSphere = geos[2].boundingSphere = geos[0].boundingSphere;
    const m = new THREE.Mesh(geos[1], mat); m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m); blocos.push({ m, geos, x: X0 + (ci + w / 2) * PASSO, z: Z0 + (cj + h / 2) * PASSO });
  }
  return { grupo: g, blocos, atualizar(x, z) { for (const b of blocos) { const d = Math.max(Math.abs(b.x - x), Math.abs(b.z - z)) - B * PASSO / 2; b.m.geometry = b.geos[d < 14 ? 0 : d < (leve ? 55 : 95) ? 1 : 2]; } } };
}

// ---- montanhas ao longe, em volta do mapa ----
// Norte: Alta Galileia e Hermom nevado. Leste: escarpa de Galaade e Moabe. Sul: Judeia e seu deserto. Oeste: colinas até o mar.
export function montanhas(tex, altura, [X0, Z0, lg, al]) {
  const X1 = X0 + lg, Z1 = Z0 + al, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, NA = 384, NR = 46, g = new THREE.Group(), LIM = 1500;
  const alta = (x, z) => {
    const wx = x + nuvem(x * .0024, z * .0024 + 4, 3) * 130, wz = z + nuvem(x * .0024 + 8, z * .0024, 3) * 130, cr = crista(wx * .0036, wz * .0036, 6), ma = .5 + .5 * nuvem(x * .0016 + 2, z * .0016, 2);
    const le = suave(10, 260, x - X1 + onda(z * .006, 2) * 60), no = suave(0, 380, Z0 - z), oe = suave(0, 300, X0 - x), su = suave(0, 320, z - Z1);
    let y = 8 + cr * 26 * (.5 + ma);
    y += no * (1 - le * .5) * (20 + 62 * cr * (.45 + ma)) + oe * (8 + 34 * cr * ma) + su * (1 - le) * (18 + 50 * cr * (.4 + ma * .7));
    y += le * (58 + 30 * ma + 40 * cr); // planalto cortado por vales
    const u = ((x - 250) * .5 + (z + 1180) * -.866) / 250, t = ((x - 250) * .866 + (z + 1180) * .5) / 430, he = Math.exp(-(u * u + t * t)); y += he * (200 + 90 * cr) * suave(0, 250, Z0 - z);
    return y; };
  const P = [], sema = (a, j) => { const s = Math.sin(a), c = Math.cos(a), e = Math.min(lg / 2 / Math.max(1e-6, Math.abs(c)), al / 2 / Math.max(1e-6, Math.abs(s))), d = LIM * (j / (NR - 1)) ** 2; return [cx + c * (e + d), cz + s * (e + d), d, cx + c * (e - .05), cz + s * (e - .05)]; };
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const [x, z, d, bx, bz] = sema(i / NA * 6.283185, j), b = altura(bx, bz), y = d < 1 ? b - .4 : b + (alta(x, z) - b) * suave(0, 150, d); P.push(x, y, z); }
  const k = (i, j) => j * NA + (i + NA) % NA, nor = new Float32Array(P.length), vale = new Float32Array(NR * NA), A = new THREE.Vector3(), B = new THREE.Vector3(), pt = (q, v) => v.set(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]), C = new THREE.Vector3();
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = k(i - 1, j), b = k(i + 1, j), c = k(i, Math.max(0, j - 1)), d = k(i, Math.min(NR - 1, j + 1)), o = k(i, j); pt(b, A).sub(pt(a, C)); pt(d, B).sub(pt(c, C)); A.cross(B).normalize(); if (A.y < 0) A.negate(); nor.set([A.x, A.y, A.z], o * 3); vale[o] = Math.max(-1, Math.min(1, ((P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1] + P[d * 3 + 1]) / 4 - P[o * 3 + 1]) / 7)); }
  const mat = new THREE.MeshLambertMaterial(), U = { tEnc: { value: tex('chao_encosta') }, nEnc: { value: tex('chao_encosta_n', false) } };
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute float vale;varying float vVale;varying vec3 vMundo,vNor;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo=position;vNor=normal;vVale=vale;');
    s.fragmentShader = `varying float vVale;varying vec3 vMundo,vNor;uniform sampler2D tEnc,nEnc;vec3 gN;float gNv;${TONS}` + s.fragmentShader.replace('#include <map_fragment>', `{vec2 p=vMundo.xz;vec3 N=normalize(vNor);float ma=ru(p*.011)*.55+ru(p*.041)*.3+ru(p*.13)*.15,incl=1.-N.y,d=length(vViewPosition);
float lado=smoothstep(-.06,.06,abs(N.x)-abs(N.z));vec2 uv=mix(p,p.yx,step(.5,lado))*.021;vec4 e=texture2D(tEnc,uv),f=texture2D(tEnc,p*.0061);
float sul=smoothstep(40.,220.,p.y)*smoothstep(-120.,120.,p.x),norte=smoothstep(120.,-260.,p.y);
vec3 c=corRelva(clamp(.18+norte*.5-sul*.3+(ma-.5)*.9+vVale*.35,0.,1.));c=mix(c,cMarga,sul*.8);vec3 pe=mix(cCalc,cMarga,sul*.6)*(.8+.3*ma);
float af=smoothstep(.42,.72,e.a*.35+f.a*.15+smoothstep(.05,.34,incl)*.62+(ma-.5)*.5-vVale*.25);c=mix(c*(.75+.8*f.g)*.95,pe*e.rgb*2.9,af*.85);
float mata=smoothstep(.55,.7,ru(p*.06)*.6+ru(p*.19)*.4+vVale*.25)*(1.-sul)*(1.-af);c=mix(c,vec3(.055,.068,.03),mata*.6);
float nv=smoothstep(122.,172.,vMundo.y+(ma-.5)*90.+(f.g-.6)*90.+(e.a-.5)*-36.-incl*70.+vVale*26.);gNv=nv;c=mix(c,vec3(.95,.97,1.),nv);c*=1.-vVale*.22;diffuseColor.rgb=c;
vec3 t=texture2D(nEnc,uv).xyz*2.-1.;gN=normalize(N+(lado>.5?vec3(t.y,0.,t.x):vec3(t.x,0.,t.y))*.5*(1.-nv*.7));}`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <opaque_fragment>', `{outgoingLight=mix(outgoingLight,vec3(.80,.85,.93)*(.55+.6*max(0.,dot(gN,normalize(vec3(-.5,.6,.5))))),gNv*.7);}\n#include <opaque_fragment>`); };
  const ps = new THREE.Float32BufferAttribute(P, 3), ns = new THREE.BufferAttribute(nor, 3), vs = new THREE.BufferAttribute(vale, 1);
  for (let q = 0; q < 12; q++) { const ix = []; for (let i = q * NA / 12; i < (q + 1) * NA / 12; i++) for (let j = 0; j < NR - 1; j++) { const a = k(i, j), b = k(i + 1, j), c = k(i, j + 1), d = k(i + 1, j + 1); ix.push(a, b, c, b, d, c); } const o = new THREE.BufferGeometry(); o.setAttribute('position', ps); o.setAttribute('normal', ns); o.setAttribute('vale', vs); o.setIndex(ix); // esfera só deste setor
    const bb = new THREE.Box3(); for (const i of ix) bb.expandByPoint(pt(i, A)); o.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); mat.side = THREE.DoubleSide; const m = new THREE.Mesh(o, mat); m.matrixAutoUpdate = false; g.add(m); }
  return g;
}

// ---- pedras arredondadas ----
export function rochaGeo(semente = 1, det = 3, achata = .68) {
  const o = new THREE.IcosahedronGeometry(1, det), p = o.attributes.position, v = new THREE.Vector3(), id = new Map(), nor = new Float32Array(p.count * 3), soma = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); v.x = Math.sign(v.x) * Math.abs(v.x) ** .8; v.z = Math.sign(v.z) * Math.abs(v.z) ** .8; const a = onda(v.x * 1.3 + semente * 7.1, v.y * 1.3 + v.z * 1.1) * .30 + onda(v.z * 2.3 + semente * 3.7, v.x * 1.9 - v.y * 1.6) * .17 + onda(v.y * 5 + v.x * 2, v.z * 5 + semente) * .11 + onda(v.x * 9 + semente, v.z * 9 + v.y * 6) * .05; let r = 1 + a; v.multiplyScalar(r); v.y = Math.sign(v.y) * Math.min(Math.abs(v.y), .62 + .25 * Math.max(0, Math.abs(v.y) - .62)); v.y *= achata; v.x *= 1.16; p.setXYZ(i, v.x, v.y, v.z); }
  const ch = i => `${Math.round(p.getX(i) * 1e3)},${Math.round(p.getY(i) * 1e3)},${Math.round(p.getZ(i) * 1e3)}`, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); B.cross(C); for (let k = 0; k < 3; k++) { const c = ch(i + k); (id.get(c) || id.set(c, new THREE.Vector3()).get(c)).add(B); } }
  for (let i = 0; i < p.count; i++) { const n = id.get(ch(i)); A.copy(n).normalize(); nor.set([A.x, A.y, A.z], i * 3); } o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.deleteAttribute('uv'); return o;
}
export function materialRocha(tex) {
  const mat = Fosco({ roughness: .95 }), U = { tRocha: { value: tex('chao_rocha') }, nRocha: { value: tex('chao_rocha_n', false) } };
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vMundo,vNor;varying float vPe;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nmat4 mi=modelMatrix;\n#ifdef USE_INSTANCING\nmi=modelMatrix*instanceMatrix;\n#endif\nvMundo=(mi*vec4(position,1.)).xyz;vNor=normalize(mat3(mi)*(normal/vec3(dot(mi[0].xyz,mi[0].xyz),dot(mi[1].xyz,mi[1].xyz),dot(mi[2].xyz,mi[2].xyz))));vPe=position.y;');
    s.fragmentShader = `varying vec3 vMundo,vNor;varying float vPe;uniform sampler2D tRocha,nRocha;vec3 gN;${TONS}` + s.fragmentShader.replace('#include <map_fragment>', `{vec3 N=normalize(vNor),b=pow(abs(N),vec3(4.));b/=b.x+b.y+b.z;const float S=.34;vec3 c=texture2D(tRocha,vMundo.zy*S).rgb*b.x+texture2D(tRocha,vMundo.xz*S).rgb*b.y+texture2D(tRocha,vMundo.xy*S+.37).rgb*b.z;c=mix(c,vec3(.319),.35);
float liq=smoothstep(.52,.72,ru(vMundo.xz*3.1+vMundo.y)*.6+ru(vMundo.zy*8.)*.4)*.5;diffuseColor.rgb=c*3.1*mix(vec3(1.),vec3(.86,.83,.62),liq)*(.9+.2*ru(vMundo.xz*.7));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.62,.5),smoothstep(.12,-.3,vPe));
vec3 t=texture2D(nRocha,(b.x>b.z?vMundo.zy:vMundo.xy+.37/S)*S).xyz*2.-1.;gN=normalize(N+(b.y>.5?vec3(t.x,0.,t.y):b.x>b.z?vec3(0.,t.y,t.x):vec3(t.x,t.y,0.))*.45);}`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);'); };
  return mat;
}
// lajes de calcário que afloram nas encostas, deitadas na curva de nível
export function afloramentos(tex, { altura, inclinacao, distEstrada, distAgua, livre, solidos, caixa: [X0, Z0, lg, al], basalto }, n = 120) {
  const r = sorteio(991), g = new THREE.Group(), mat = materialRocha(tex), geos = [1, 2, 3].map(s => rochaGeo(s, 3, .62)), longe = [1, 2, 3].map(s => rochaGeo(s, 1, .62)), lotes = {}, O = new THREE.Object3D(), c = new THREE.Color(), BA = new THREE.Color('#80776c');
  const por = (x, z, s, a, fx) => { const k = [Math.floor(x / 80), Math.floor(z / 80), r() * 3 | 0]; (lotes[k] ??= []).push([x, z, s, a, fx, r()]); if (s > .5) solidos.push({ x, z, r: s * .95, topo: altura(x, z) + s * .5 }); };
  for (let t = 0, f = 0; t < n * 14 && f < n; t++) { const x = X0 + 30 + r() * (lg - 60), z = Z0 + 24 + r() * (al - 48), i = inclinacao(x, z); if (i < .2 || i > .7 || distEstrada(x, z) < 7 || distEstrada(x, z) > 70 || distAgua(x, z) < 6 || !livre(x, z, 2.2)) continue; f++;
    const a = Math.atan2(altura(x, z + 1) - altura(x, z - 1), altura(x + 1, z) - altura(x - 1, z)), lx = -Math.sin(a), lz = Math.cos(a), m = 2 + (r() * 5 | 0); let p = 0; for (let q = 0; q < m; q++) { const s = .4 + r() ** 1.6 * 1.3; por(x + lx * p + (r() - .5) * 1.5, z + lz * p + (r() - .5) * 1.5, s, Math.atan2(-lz, lx) + (r() - .5) * .3, .95 + r() * .35); p += s * 1.3; } }
  const pares = []; for (const k in lotes) { const v = +k.split(',')[2], l = lotes[k], ms = [geos[v], longe[v]].map((geo, nv) => { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach(([x, z, s, a, fx, q], i) => { O.position.set(x, Math.min(altura(x, z), ...[0, 1.57, 3.14, 4.71].map(t => altura(x + Math.cos(t) * s, z + Math.sin(t) * s) + s * .2)) - s * .04, z); O.rotation.set((q - .5) * .25, a, (q * 7 % 1 - .5) * .2); O.scale.set(s * fx, s * (.7 + .4 * q), s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, c.set('#bdb198').lerp(BA, basalto(x, z) * .62).multiplyScalar(.95 + .2 * q)); }); m.castShadow = !nv; m.receiveShadow = true; m.computeBoundingSphere(); m.visible = false; g.add(m); return m; }); pares.push(ms); }
  return { grupo: g, atualizar(x, z) { for (const [p, l] of pares) { const b = p.boundingSphere, d = Math.hypot(b.center.x - x, b.center.z - z) - b.radius; p.visible = d < 26; l.visible = !p.visible && d < 190; } } };
}

// ---- capim, flores e seixos em volta do jogador ----
// As posições são fixas no mundo e se repetem num ladrilho de 2R metros; a placa de vídeo calcula altura e densidade, sem trabalho por quadro na CPU.
export function rasteiro({ H, NX, NZ, PASSO, X0, Z0, caixa, mascara, regioes, solidos, distAgua, leve, vento }) {
  const N = 1024, d = new Uint8Array(N * N * 2), mk = mascara.image.data, [, , lg, al] = caixa;
  for (let i = 0; i < N * N; i++) { const t = mk[i * 4] / 255, a = mk[i * 4 + 2] / 255, f = mk[i * 4 + 3]; d[i * 2] = f ? 0 : 255 * Math.max(suave(.62, .12, t), .10 * suave(1, .8, t)) * (1 - a * .92); d[i * 2 + 1] = f ? 0 : 255 * Math.min(1, suave(0, .3, t) * suave(.95, .45, t) + a * .8 + .16); }
  for (const s of solidos) { const R = (s.r || Math.hypot(s.w, s.d)) + .3, a = Math.floor((s.x - R - X0) / lg * N), b = Math.ceil((s.x + R - X0) / lg * N), e = Math.floor((s.z - R - Z0) / al * N), f = Math.ceil((s.z + R - Z0) / al * N); for (let j = Math.max(0, e); j <= Math.min(N - 1, f); j++) for (let i = Math.max(0, a); i <= Math.min(N - 1, b); i++) { const x = X0 + (i + .5) / N * lg - s.x, z = Z0 + (j + .5) / N * al - s.z, dentro = s.r ? Math.hypot(x, z) < s.r + .05 : Math.abs(s.c * x - s.s * z) < s.w + .12 && Math.abs(s.s * x + s.c * z) < s.d + .12; if (dentro) d[(j * N + i) * 2] = d[(j * N + i) * 2 + 1] = 0; } }
  const dens = textura(d, N, N, THREE.RGFormat, THREE.UnsignedByteType), alt = textura(H, NX, NZ, THREE.RedFormat, THREE.FloatType, false), U = { tAlt: { value: alt }, tDens: { value: dens }, tReg: { value: regioes }, uCaixa: { value: new THREE.Vector4(...caixa) }, uC: { value: new THREE.Vector2() }, uV: vento };
  const g = new THREE.Group(), r = sorteio(313);
  const VERT = `attribute vec4 iO;attribute vec2 alto;uniform sampler2D tDens,tReg;uniform highp sampler2D tAlt;uniform vec4 uCaixa;uniform vec2 uC;uniform float uV,uL;varying vec3 vCor;${TONS}
float hAlt(vec2 p){vec2 u=(p-uCaixa.xy)/${PASSO.toFixed(4)};ivec2 i=ivec2(u);vec2 f=fract(u);float a=texelFetch(tAlt,i,0).r,b=texelFetch(tAlt,i+ivec2(1,0),0).r,c=texelFetch(tAlt,i+ivec2(0,1),0).r,d=texelFetch(tAlt,i+ivec2(1,1),0).r;return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}\n`;
  const faz = (geo, n, R, corpo, sombraRecebe = true) => { const o = new THREE.InstancedBufferGeometry(); o.index = geo.index; for (const k in geo.attributes) o.setAttribute(k, geo.attributes[k]); if (!o.attributes.alto) o.setAttribute('alto', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); const i = new Float32Array(n * 4); for (let k = 0; k < n * 4; k += 4) { i[k] = r() * 2 * R; i[k + 1] = r() * 2 * R; i[k + 2] = r(); i[k + 3] = r(); } o.setAttribute('iO', new THREE.InstancedBufferAttribute(i, 4)); o.instanceCount = n;
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uL: { value: 2 * R } }); s.vertexShader = VERT + s.vertexShader.replace('#include <beginnormal_vertex>', `vec2 q=iO.xy+floor((uC-iO.xy)/uL+.5)*uL,uvM=(q-uCaixa.xy)/uCaixa.zw;float dist=length(q-uC)/(uL*.5),borda=smoothstep(1.,.72,dist)*smoothstep(.7,2.2,distance(q,cameraPosition.xz));vec2 den=texture2D(tDens,uvM).rg;vec4 reg=texture2D(tReg,uvM);float an=iO.w*6.2832,ca=cos(an),sa=sin(an),esc=0.;mat2 rot=mat2(ca,sa,-sa,ca);vec3 objectNormal=vec3(0.,1.,0.);vCor=vec3(1.);vec3 pl=position;${corpo}
#ifdef USE_TANGENT\nvec3 objectTangent=vec3(0.);\n#endif`).replace('#include <begin_vertex>', 'vec3 transformed=esc>0.?vec3(pl.x,pl.y+hAlt(q),pl.z)+vec3(q.x,0.,q.y):vec3(0.,-900.,0.);'); s.fragmentShader = 'varying vec3 vCor;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=vCor;').replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; mat.customProgramCacheKey = () => 'ras' + corpo.length;
    const m = new THREE.Mesh(o, mat); m.frustumCulled = false; m.receiveShadow = sombraRecebe; m.matrixAutoUpdate = false; g.add(m); return m; };
  // moita de lâminas finas e curvas
  const lam = (n, h, l, raio, sem) => { const q = sorteio(sem), p = [], a = [], ix = []; for (let i = 0; i < n; i++) { const t = q() * 6.283, d0 = Math.sqrt(q()) * raio, x = Math.cos(t) * d0, z = Math.sin(t) * d0, dir = t + (q() - .5) * 1.6, H2 = h * (.5 + .5 * q()), cur = H2 * (.18 + .5 * q()), px = -Math.sin(dir) * l, pz = Math.cos(dir) * l, b = p.length / 3, pt = (k, w) => { const c = cur * k * k, y = H2 * (k - .18 * k * k); for (const s of w ? [-1, 1] : [0]) { p.push(x + Math.cos(dir) * c + px * s * w, y, z + Math.sin(dir) * c + pz * s * w); a.push(k, i / n); } }; pt(0, 1); pt(.5, .8); pt(1, 0); ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length), 3)); o.setAttribute('alto', new THREE.Float32BufferAttribute(a, 2)); o.setIndex(ix); return o; };
  const campo = `float tu=ru(q*.55)*.6+ru(q*.17+9.)*.4,vv=clamp(reg.r+(mac(q)-.5)*.55,0.,1.);float de=den.x*smoothstep(.1,.55,reg.r*.8+.18+(tu-.5)*1.1)*(1.-reg.g*.75);esc=step(iO.z,de)*borda*(.55+.75*fract(iO.z*37.)*(.55+.75*vv))*(.7+.6*tu);`;
  faz(lam(leve ? 8 : 10, .29, .007, .2, 5), leve ? 2600 : 7000, leve ? 9.5 : 14, campo + `pl.xz=rot*pl.xz;pl*=esc;float vb=sin(uV*1.7+q.x*.6+q.y*.35)*.5+sin(uV*2.9+q.y*1.1)*.25;pl.xz+=alto.x*alto.x*.055*vb*esc;vec3 co=corRelva(clamp(vv+(alto.y-.5)*.35,0.,1.));vCor=mix(co*1.,co*1.75+vec3(.03,.03,0.),alto.x)*(.85+.3*fract(iO.z*91.));`);
  faz(lam(7, .62, .0065, .1, 9), leve ? 380 : 1000, leve ? 15 : 22, campo.replace('step(iO.z,de)', 'step(iO.z,de*.6*smoothstep(.5,.72,tu))') + `pl.xz=rot*pl.xz;pl*=esc;pl.xz+=alto.x*alto.x*.11*sin(uV*1.5+q.x*.5+q.y*.3)*esc;vCor=mix(cOliva*.85,cSeca*1.6,alto.x)*(.85+.3*fract(iO.z*91.));`);
  // flores: haste e cinco pétalas; anêmona, crisântemo amarelo e margarida
  { const p = [], a = [], ix = []; p.push(-.004, 0, 0, .004, 0, 0, .004, .2, 0, -.004, .2, 0); a.push(0, 0, 0, 0, 0, 1, 0, 1); ix.push(0, 1, 2, 0, 2, 3); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283, c = (e, r0, y) => { p.push(Math.cos(t + e) * r0, .2 + y, Math.sin(t + e) * r0); a.push(1, 0); }, b = p.length / 3; c(0, .004, 0); c(-.42, .026, .007); c(0, .036, .011); c(.42, .026, .007); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } const b = p.length / 3; for (let i = 0; i < 5; i++) { p.push(Math.cos(i * 1.257) * .009, .207, Math.sin(i * 1.257) * .009); a.push(1, 1); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3, b, b + 3, b + 4);
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length), 3)); o.setAttribute('alto', new THREE.Float32BufferAttribute(a, 2)); o.setIndex(ix);
    faz(o, leve ? 420 : 1400, leve ? 11 : 17, `float mc=smoothstep(.56,.74,ru(q*.28+21.)*.7+ru(q*.9)*.3),ti=ru(q*.13+50.);esc=step(iO.z,den.x*mc*smoothstep(.35,.7,reg.r))*borda*(.8+.7*fract(iO.z*53.));pl.xz=rot*pl.xz;pl*=esc;pl.y*=1.+.35*fract(iO.z*17.);pl.xz+=pl.y*.18*sin(uV*1.6+q.x*.6)*esc;vec3 pe=ti<.42?vec3(.52,.02,.03):ti<.62?vec3(.78,.5,.04):vec3(.78,.76,.68);vCor=alto.x<.5?cVerde*.7:alto.y>.5?(ti<.42?vec3(.02,.012,.02):vec3(.5,.28,.02)):pe;`); }
  // seixos
  { const o = rochaGeo(4, 1, .78); faz(o, leve ? 200 : 700, leve ? 7 : 12, `esc=step(iO.z,den.y*(.35+.9*ru(q*.7)))*borda;float ta=.014+.055*pow(fract(iO.z*71.),4.);pl*=ta*esc;pl.xz=rot*pl.xz;objectNormal=normal;objectNormal.xz=rot*objectNormal.xz;pl.y+=ta*.12;vCor=mix(mix(cCalc,cMarga,.35*fract(iO.z*13.)),cBas,reg.b*.6)*(1.35+.5*fract(iO.z*29.));`); }
  return { grupo: g, atualizar(x, z) { U.uC.value.set(x, z); } };
}
