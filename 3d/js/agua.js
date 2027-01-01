// Água: Mar da Galileia, Jordão e Mar Morto num só material; margem molhada, sal, barcos que balançam, poço e talhas.
// Não altera o relevo: lê altura() e distAgua() depois de prepararRelevo().
import * as THREE from 'three';
import { Fosco } from './modo.js';
import { altura, distAgua, pontosRio, X0, X1, Z0, Z1 } from './terreno.js';
import { Obra } from './construcoes.js';

const NIVEL = .05;                       // altura do espelho d'água
const CX = [8, 244], CZ = [-160, 262];   // retângulo que contém toda a água
const FINA = 1.25;            // passo da lâmina d'água e o da margem, que copia a malha do chão
const Z_RIO = [-3, 145];                 // onde o lago vira rio e o rio vira Mar Morto
const limita = (v, a, b) => Math.max(a, Math.min(b, v));

// funções comuns aos dois shaders (água e margem)
const COMUM = /* glsl */`
uniform sampler2D uProf,uOndas;uniform vec4 uCaixa;uniform float uT;
// x: altura do chão (m); y: distância à margem, negativa dentro da água (m)
vec2 fundo(vec2 p){vec2 q=texture2D(uProf,(p-uCaixa.xy)/uCaixa.zw).rg;return vec2(q.r*1.6-1.3,q.g*34.-28.);}
// vai e vem da lâmina d'água na beira
float maré(vec2 p,float calma){float n=texture2D(uOndas,p*.021).b-.5,m=texture2D(uOndas,p.yx*.13+.3).b-.5;return (.016*sin(uT*.85+n*14.+p.x*.05)+.05*n+.05*m)*mix(1.,.4,calma);}
`.replaceAll('maré', 'mare');

const VERT = /* glsl */`
attribute vec2 rio;varying vec2 vM,vRio;varying vec3 vVista;
#include <common>
#include <fog_pars_vertex>
void main(){vM=position.xz;vRio=rio;vec4 mvPosition=modelViewMatrix*vec4(position,1.);vVista=position-cameraPosition;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;

const FRAG = /* glsl */`
varying vec2 vM,vRio;varying vec3 vVista;uniform sampler2D uCeu,uHor;uniform vec3 uSol,uCorSol;uniform float uGiro;
#include <common>
#include <fog_pars_fragment>
${COMUM}
// tangente da altura do horizonte vista da água, guardada em 16 rumos (quadro de 4 x 4)
float rumoH(vec2 q,float k){return texture2D(uHor,(vec2(mod(k,4.),floor(k/4.))+q)/4.).r;}
float horizonte(vec2 p,vec2 d){vec2 q=clamp((p-uCaixa.xy)/uCaixa.zw,vec2(.5/HW,.5/HH),vec2(1.-.5/HW,1.-.5/HH));float a=fract(atan(d.y,d.x)*.1591549)*16.,k=floor(a);return mix(rumoH(q,k),rumoH(q,mod(k+1.,16.)),a-k);}
vec3 onda(vec2 p){return texture2D(uOndas,p).rgb*2.-1.;}
vec3 ceu(vec3 d,float lod){float c=cos(uGiro),s=sin(uGiro);vec3 q=vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z);return textureLod(uCeu,vec2(atan(q.z,q.x)*.1591549+.5,asin(clamp(q.y,0.,1.))*.3183099+.5),lod).rgb;}
void main(){
  float dist=length(vVista);vec3 v=-vVista/dist;
  vec2 f=fundo(vM);float noRio=smoothstep(${(Z_RIO[0] - 9).toFixed(1)},${(Z_RIO[0] + 7).toFixed(1)},vM.y)*smoothstep(${(Z_RIO[1] + 7).toFixed(1)},${(Z_RIO[1] - 9).toFixed(1)},vM.y),morto=smoothstep(${(Z_RIO[1] - 9).toFixed(1)},${(Z_RIO[1] + 9).toFixed(1)},vM.y);
  // ondas: camadas que andam em rumos e ritmos diferentes
  float fina=1.-smoothstep(9.,46.,dist),media=1.-smoothstep(40.,170.,dist);
  vec3 a=onda(vM*.027+uT*vec2(.006,.0035)),b=onda(mat2(.82,-.57,.57,.82)*vM*.071-uT*vec2(.011,-.004));
  vec2 inc=a.xy*.5+b.xy*.55;float alt=a.z+b.z*.6;
  if(media>.01){vec3 c=onda(mat2(.42,.91,-.91,.42)*vM*.19+uT*vec2(.021,.013));inc+=c.xy*.5*media;alt+=c.z*.35*media;}
  if(fina>.01){inc+=onda(vM.yx*.53+uT*vec2(-.05,.037)).xy*.42*fina;}
  inc*=mix(1.,.42,morto);
  if(noRio>.01){ // correnteza: textura esticada no sentido do rio, mais rápida no meio
    float meio=1.-smoothstep(.0,3.4,abs(vRio.y));vec3 r1=onda(vec2(vRio.y*.16,vRio.x*.055-uT*.05)),r2=onda(vec2(vRio.y*.31+.4,vRio.x*.13-uT*.092)),r3=onda(vec2(vRio.y*.5,vRio.x*.3-uT*.16));
    inc=mix(inc,(r1.xy*.5+r2.xy*.6+r3.xy*.4*fina)*(.55+.45*meio),noRio);alt=mix(alt,r1.z+r2.z*.6,noRio);}
  float raso=smoothstep(.02,.5,-f.x);inc*=mix(.35,1.,raso);
  float forca=mix(.2,.11,smoothstep(15.,160.,dist));
  vec3 n=normalize(vec3(-inc.x*forca,1.,-inc.y*forca));
  float nv=max(dot(n,v),.0),F=.02+.98*pow(1.-max(nv,mix(.03,.12,smoothstep(10.,150.,dist))),5.);
  // céu refletido; as encostas em volta aparecem escuras no reflexo
  vec3 rf=reflect(-v,n);rf.y=sqrt(rf.y*rf.y+.028);rf=normalize(rf);vec3 refl=min(ceu(rf,mix(4.7,3.8,smoothstep(20.,120.,dist))),vec3(.92));
  {vec3 rh=reflect(-v,normalize(vec3(n.x*.42,n.y,n.z*.42)));rh.y=abs(rh.y);float sobe=rh.y/max(length(rh.xz),.05),e=smoothstep(.17,-.12,sobe-horizonte(vM,rh.xz)-(alt*.012));refl=mix(refl,mix(vec3(.25,.24,.18),vec3(.4,.39,.35),smoothstep(60.,260.,dist)),e*.8);}
  // cor da água: absorção cresce com a profundidade
  float mr=mare(vM,max(morto,noRio*.6)),pe=-f.x+mr,prof=max(pe,0.)+smoothstep(3.,16.,-f.y)*7.;
  float k=mix(mix(1.25,2.1,noRio),.8,morto);vec3 rasa=mix(mix(vec3(.12,.27,.22),vec3(.17,.21,.11),noRio),vec3(.17,.39,.37),morto),funda=mix(mix(vec3(.012,.075,.115),vec3(.07,.115,.07),noRio),vec3(.02,.15,.19),morto);
  vec3 corpo=mix(rasa,funda,1.-exp(-prof*.5))*(.8+.16*alt*raso);
  float passa=exp(-prof*k)*(1.-F);
  // brilho do sol: disco largo de longe, faíscas de perto
  vec3 hs=normalize(uSol+v);vec3 nb=normalize(vec3(n.x*1.55,n.y,n.z*1.55));float nh=max(dot(nb,hs),0.),duro=mix(900.,170.,smoothstep(8.,130.,dist));
  float brilho=pow(nh,duro)*duro*.011*(.25+F*4.);brilho+=pow(max(dot(n,hs),0.),60.)*.05;
  // luz dançando no fundo raso
  float ca=0.;if(fina>.01){float c1=onda(vM*.33+uT*.018).z,c2=onda(vM.yx*.29-uT*.021).z;ca=pow(max(0.,1.-abs(c1+c2)*1.7),3.)*smoothstep(.05,.3,prof)*smoothstep(1.3,.3,prof)*fina*(1.-noRio*.6);}
  // espuma só na beira, quebrada e discreta
  float q1=texture2D(uOndas,vM*.43+uT*.012).b,q2=texture2D(uOndas,vM.yx*1.3-uT*.02).b;float crespo=smoothstep(.42,.72,q1*.6+q2*.5);
  float espuma=(smoothstep(.085,.02,pe)*.8+smoothstep(.05,.0,abs(pe-.15-.05*sin(uT*.85+1.3)))*.35)*crespo*mix(1.,.25,max(noRio,morto));espuma+=noRio*smoothstep(.5,.95,alt*.5+q1*.5)*.1*smoothstep(.6,.2,pe);
  vec3 c=corpo*(1.-exp(-prof*k))*(1.-F)+refl*F+uCorSol*brilho+vec3(1.,.95,.8)*ca*.1*passa;
  float al=clamp(1.-passa+min(brilho,1.)*.5+ca*.06,0.,1.);c/=max(al,.02);
  c=mix(c,vec3(.8,.82,.78),clamp(espuma,0.,.7));al=max(al,espuma*.75);
  al*=smoothstep(.0,mix(.045,.09,smoothstep(20.,90.,dist)),pe);
  if(al<.004)discard;
  gl_FragColor=vec4(c,al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

// mapa fino da margem: R altura do chão, G distância à margem
function mapaFundo() {
  const W = 512, H = 1024, q = 4, w = W / q + 1, h = H / q + 1, L = CX[1] - CX[0], A = CZ[1] - CZ[0], dist = new Float32Array(w * h), d = new Uint8Array(W * H * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dist[j * w + i] = distAgua(CX[0] + i * q / W * L, CZ[0] + j * q / H * A);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = (i + .5) / q, v = (j + .5) / q, a = u | 0, b = v | 0, f = u - a, g = v - b, k = b * w + a, da = (dist[k] * (1 - f) + dist[k + 1] * f) * (1 - g) + (dist[k + w] * (1 - f) + dist[k + w + 1] * f) * g;
    const y = altura(CX[0] + (i + .5) / W * L, CZ[0] + (j + .5) / H * A), o = (j * W + i) * 4;
    d[o] = limita((y + 1.3) / 1.6, 0, 1) * 255; d[o + 1] = limita((da + 28) / 34, 0, 1) * 255; d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, W, H); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// horizonte das encostas visto de cada ponto da água: serve para refletir os morros sem desenhar a cena outra vez
const HW = 32, HH = 56;
function mapaHorizonte() {
  const d = new Uint8Array(HW * HH * 16 * 4), G = 96, mor = new Float32Array(G * G); // relevo em baixa resolução
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) mor[j * G + i] = altura(X0 + (i + .5) / G * (X1 - X0), Z0 + (j + .5) / G * (Z1 - Z0));
  const alt = (x, z) => { const u = (x - X0) / (X1 - X0) * G - .5, v = (z - Z0) / (Z1 - Z0) * G - .5; if (u < 0 || v < 0 || u >= G - 1 || v >= G - 1) return 0; const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * G + i; return (mor[k] * (1 - f) + mor[k + 1] * f) * (1 - g) + (mor[k + G] * (1 - f) + mor[k + G + 1] * f) * g; };
  for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) { const x = CX[0] + (i + .5) / HW * (CX[1] - CX[0]), z = CZ[0] + (j + .5) / HH * (CZ[1] - CZ[0]); let m = 0; for (let t = 5; t < 330; t *= 1.22) m = Math.max(m, alt(x + c * t, z + s * t) / t); const o = (((k >> 2) * HH + j) * HW * 4 + (k & 3) * HW + i) * 4; d[o] = Math.min(1, m) * 255; d[o + 3] = 255; } }
  const t = new THREE.DataTexture(d, HW * 4, HH * 4); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// coordenadas ao longo (metros) e através do rio
const passos = [0]; for (let i = 1; i < pontosRio.length; i++) passos.push(passos[i - 1] + Math.hypot(pontosRio[i][0] - pontosRio[i - 1][0], pontosRio[i][1] - pontosRio[i - 1][1]));
function noRio(x, z) { let m = 1e9, r = [0, 0]; const n = pontosRio.length - 1; for (let i = 0; i < n; i++) { const [a, b] = pontosRio[i], [c, d] = pontosRio[i + 1], ux = c - a, uz = d - b, l = Math.hypot(ux, uz); let t = ((x - a) * ux + (z - b) * uz) / (l * l); t = limita(t, i ? 0 : -9, i < n - 1 ? 1 : 9); const px = x - a - t * ux, pz = z - b - t * uz, e = Math.hypot(px, pz); if (e < m) { m = e; r = [passos[i] + t * l, (px * -uz + pz * ux) / l]; } } return r; }

// malha em grade só onde interessa; 'serve' recebe as alturas dos cantos e a distância à água
function malha(z0, z1, y, serve, rio, CEL = 2.5) {
  const p = [], r = [], ix = [], id = new Map(), i0 = Math.floor((CX[0] - X0) / CEL), i1 = Math.ceil((CX[1] - X0) / CEL), j0 = Math.round((z0 - Z0) / CEL), j1 = Math.round((z1 - Z0) / CEL);
  const no = (i, j) => { const k = j * 4096 + i; if (!id.has(k)) { const x = X0 + i * CEL, z = Z0 + j * CEL; id.set(k, p.length / 3); p.push(x, y(x, z), z); if (rio) r.push(...noRio(x, z)); } return id.get(k); };
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const x = X0 + i * CEL, z = Z0 + j * CEL, h = [altura(x, z), altura(x + CEL, z), altura(x, z + CEL), altura(x + CEL, z + CEL)]; if (!serve(Math.min(...h), Math.max(...h), distAgua(x + CEL / 2, z + CEL / 2))) continue; const a = no(i, j), b = no(i, j + 1), c = no(i + 1, j), d = no(i + 1, j + 1); ix.push(a, b, c, c, b, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (rio) g.setAttribute('rio', new THREE.Float32BufferAttribute(r, 2)); g.setIndex(ix); return g;
}

export function criarAgua(tex, leve) {
  const grupo = new THREE.Group(), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, uT = { value: 0 }, prof = mapaFundo(), ondas = tex('agua_ondas', false); ondas.anisotropy = leve ? 2 : 4;
  const caixa = new THREE.Vector4(CX[0], CZ[0], CX[1] - CX[0], CZ[1] - CZ[0]), comuns = { uProf: { value: prof }, uOndas: { value: ondas }, uCaixa: { value: caixa }, uT };

  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, defines: { HW: HW + '.', HH: HH + '.' }, vertexShader: VERT, fragmentShader: FRAG,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...comuns, uCeu: { value: null }, uHor: { value: mapaHorizonte() }, uSol: { value: new THREE.Vector3(0, 1, 0) }, uCorSol: { value: new THREE.Color(1, .9, .72) }, uGiro: { value: 0 } } });
  // o sol e o céu vêm da própria cena, para a água acompanhar qualquer mudança de luz
  let sol = null; const ler = (_, cena) => {
    if (!sol) cena.traverse(o => { if (o.isDirectionalLight && o.castShadow) sol = o; }); const u = mat.uniforms; u.uCeu.value = cena.background; u.uGiro.value = cena.backgroundRotation.y;
    if (sol) { const s = u.uSol.value.copy(sol.position).sub(sol.target.position).normalize(), e = Math.min(Math.asin(s.y), .47), r = Math.hypot(s.x, s.z) || 1; s.set(s.x / r * Math.cos(e), Math.sin(e), s.z / r * Math.cos(e)); u.uCorSol.value.copy(sol.color); }
  };
  const corpos = [[CZ[0], Z_RIO[0]], [Z_RIO[0], Z_RIO[1]], [Z_RIO[1], CZ[1]]].map(([a, b], i) => { const m = new THREE.Mesh(malha(a, b, () => NIVEL, (mn, mx, d) => mn < .16 && d < 4, true), mat); m.renderOrder = 2; m.onBeforeRender = ler; m.name = ['lago', 'jordao', 'marMorto'][i]; m.matrixAutoUpdate = false; grupo.add(m); return m; });

  // faixa da margem: areia molhada e, no Mar Morto, crosta de sal
  const margem = Fosco({ roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, envMapIntensity: .6 });
  margem.onBeforeCompile = s => { Object.assign(s.uniforms, comuns); s.vertexShader = 'varying vec2 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=position.xz;');
    s.fragmentShader = 'varying vec2 vM;float gMol,gSal;\n' + COMUM + s.fragmentShader
      .replace('#include <map_fragment>', `vec2 f=fundo(vM);float morto=smoothstep(${Z_RIO[1] - 9}.,${Z_RIO[1] + 9}.,vM.y),mr=mare(vM,morto),h=f.x-mr;float g1=texture2D(uOndas,vM*.09).b,g2=texture2D(uOndas,vM.yx*.47).b,g3=texture2D(uOndas,vM*1.9).b;
gMol=smoothstep(.2+.12*(g1-.5),.015,h)*(1.-morto*.5)*smoothstep(-.42,-.12,h);float cr=g1*.5+g2*.35+g3*.25;gSal=morto*smoothstep(.43,.55,cr+.16*smoothstep(.35,.0,abs(h-.07)))*smoothstep(.55,.12,h)*smoothstep(-.4,-.05,h)*smoothstep(3.2,1.4,f.y+g1);
vec3 sal=vec3(.83,.81,.75)*(.78+.34*g3);diffuseColor.rgb=mix(vec3(.085,.068,.045),sal,gSal);diffuseColor.a=max(gMol*.58,gSal*.92);if(diffuseColor.a<.01)discard;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.34,gMol*(1.-gSal)*smoothstep(.12,.02,h));')
      .replace('#include <normal_fragment_maps>', 'if(gSal>.01){vec2 k=(texture2D(uOndas,vM*1.9).rg-.5)*gSal*.9;normal=normalize(normal+(viewMatrix*vec4(k.x,0.,k.y,0.)).xyz);}'); };
  const gm = malha(CZ[0], CZ[1], altura, (mn, mx, d) => mx > -.6 && mn < .6 && d < 5, false, FINA); gm.computeVertexNormals(); const beira = new THREE.Mesh(gm, margem); beira.receiveShadow = true; beira.renderOrder = 1; beira.name = 'margem'; beira.matrixAutoUpdate = false; grupo.add(beira);

  // espelhos pequenos: poço e talhas
  const miudo = new THREE.MeshStandardMaterial({ color: 0x0d1c1c, roughness: .06, envMapIntensity: 1.5 }); miudo.onBeforeCompile = s => { Object.assign(s.uniforms, { uOndas: comuns.uOndas, uT }); s.vertexShader = 'varying vec2 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=(modelMatrix*vec4(position,1.)).xz;'); s.fragmentShader = 'varying vec2 vM;uniform sampler2D uOndas;uniform float uT;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', '{vec2 k=texture2D(uOndas,vM*.45+uT*.012).rg-.5+texture2D(uOndas,vM.yx*.7-uT*.016).rg-.5;normal=normalize((viewMatrix*vec4(k.x*.07,1.,k.y*.07,0.)).xyz);}'); };
  const disco = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);

  const barcos = [];
  return {
    grupo, corpos, nivel: NIVEL,
    // espelho d'água redondo dentro de um recipiente
    espelho(x, y, z, r) { const m = new THREE.Mesh(disco, miudo); m.position.set(x, y, z); m.scale.set(r, 1, r); m.receiveShadow = true; grupo.add(m); return m; },
    // barco solto, que balança; mesmos parâmetros de Obra.barco
    barco(mats, x, z, rot, { y = -.3, ...op } = {}) {
      const o = new Obra(); o.barco(0, 0, 0, { ...op, y: 0 }); const casco = o.terminar(mats), b = new THREE.Group(), L = op.L || 8.2, f = new THREE.Shape(); b.add(casco);
      // tampa invisível: impede que o lago apareça dentro do casco
      const lado = s => Array.from({ length: 21 }, (_, i) => { const t = (i / 20 * 2 - 1) * .9; return [t * L / 2, s * 1.12 * Math.max(.02, 1 - Math.abs(t) ** 2.6) ** .75 * .88]; }); [...lado(1), ...lado(-1).reverse()].forEach(([a, c], i) => i ? f.lineTo(a, c) : f.moveTo(a, c));
      const tampa = new THREE.Mesh(new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide })); tampa.position.y = .47; tampa.renderOrder = 1.5; b.add(tampa);
      b.position.set(x, y, z); b.rotation.order = 'YXZ'; b.rotation.y = rot; b.userData = { y, rot, f: barcos.length * 2.3 }; grupo.add(b); barcos.push(b); return b;
    },
    atualizar(t, x, z) {
      uT.value = calmo ? t * .12 : t;
      for (const b of barcos) { b.visible = Math.hypot(b.position.x - x, b.position.z - z) < 210; if (calmo || !b.visible) continue; const u = b.userData, s = t + u.f; b.position.y = u.y + .035 * Math.sin(s * .9) + .018 * Math.sin(s * 1.7 + 1); b.rotation.x = .035 * Math.sin(s * .75) + .012 * Math.sin(s * 1.9); b.rotation.z = .014 * Math.sin(s * .6 + 2); b.rotation.y = u.rot + .03 * Math.sin(s * .17); }
    }
  };
}
